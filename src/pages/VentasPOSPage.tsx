import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Minus, Plus, ShoppingCart, Trash2, XCircle } from 'lucide-react';
import {
  DataStateWrapper,
  Modal,
  PaymentMethodSelect,
  StatusBadge,
} from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type {
  Cliente,
  Empleado,
  Producto,
  Venta,
  VentaDetalleItem,
} from '@/src/types/api';
import {
  formatCOP,
  formatDateTime,
  formatFullName,
  toNumber,
} from '@/src/utils/format';

interface CartLine {
  producto: Producto;
  cantidad: number;
}

export function VentasPOSPage() {
  const { api, usuario, deferredGlobalSearch, notify } = useApp();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartLine[]>([]);
  const [idEmpleado, setIdEmpleado] = useState<number>(usuario?.id_empleado || 1);
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [idMetodoPago, setIdMetodoPago] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  const [detailVenta, setDetailVenta] = useState<Venta | null>(null);
  const [detailItems, setDetailItems] = useState<VentaDetalleItem[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadPOS = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, cliRes, empRes, venRes] = await Promise.all([
        api.listarProductos(),
        api.listarClientes(),
        api.listarEmpleados(),
        api.listarVentas(),
      ]);
      setProductos(prodRes.filter((p) => p.estado === 'activo' && p.stock_actual > 0));
      const activeCli = cliRes.filter((c) => c.estado === 'activo');
      setClientes(activeCli);
      const activeEmp = empRes.filter((e) => e.estado === 'activo');
      setEmpleados(activeEmp);
      if (
        activeEmp.length > 0 &&
        !activeEmp.some((e) => e.id_empleado === idEmpleado)
      ) {
        setIdEmpleado(activeEmp[0].id_empleado);
      }
      setVentas(venRes);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el punto de venta.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadPOS();
  }, [loadPOS]);

  const query = deferredGlobalSearch.trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    if (!query) return productos;
    return productos.filter(
      (p) =>
        p.nombre.toLowerCase().includes(query) ||
        p.codigo.toLowerCase().includes(query)
    );
  }, [productos, query]);

  const addToCart = (producto: Producto) => {
    if (producto.stock_actual <= 0) {
      notify('error', `'${producto.nombre}' no tiene existencias disponibles.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((l) => l.producto.id_producto === producto.id_producto);
      if (existing) {
        if (existing.cantidad >= producto.stock_actual) {
          notify('error', `Stock máximo alcanzado para '${producto.nombre}'.`);
          return prev;
        }
        return prev.map((l) =>
          l.producto.id_producto === producto.id_producto
            ? { ...l, cantidad: l.cantidad + 1 }
            : l
        );
      }
      return [...prev, { producto, cantidad: 1 }];
    });
  };

  const updateCartQty = (idProducto: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) => {
          if (l.producto.id_producto !== idProducto) return l;
          const next = l.cantidad + delta;
          if (next > l.producto.stock_actual) {
            notify('error', 'No hay suficiente stock disponible.');
            return l;
          }
          return { ...l, cantidad: next };
        })
        .filter((l) => l.cantidad > 0)
    );
  };

  const totalVenta = useMemo(
    () =>
      cart.reduce(
        (acc, line) => acc + toNumber(line.producto.precio_venta) * line.cantidad,
        0
      ),
    [cart]
  );

  const handleConfirmSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      notify('error', 'Agrega al menos un producto al resumen de venta.');
      return;
    }
    if (!numeroDocumento.trim()) {
      notify('error', 'Selecciona o ingresa el documento del cliente comprador.');
      return;
    }

    setSubmitting(true);
    try {
      await api.crearVenta({
        id_metodo_pago: idMetodoPago,
        numero_documento: numeroDocumento.trim(),
        id_empleado: Number(idEmpleado),
        items: cart.map((l) => ({
          id_producto: l.producto.id_producto,
          cantidad: l.cantidad,
        })),
      });
      notify('success', 'Venta confirmada e inventario actualizado.');
      setCart([]);
      setNumeroDocumento('');
      await loadPOS();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No se pudo procesar la venta.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDetail = async (v: Venta) => {
    setDetailVenta(v);
    setLoadingDetail(true);
    try {
      const items = await api.consultarDetalleVenta(v.id_compra);
      setDetailItems(items);
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No se pudo consultar el detalle.'
      );
      setDetailItems([]);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleVoidSale = async (v: Venta) => {
    try {
      await api.anularVenta(v.id_compra);
      notify(
        'success',
        'Venta anulada y existencias devueltas al inventario.'
      );
      setDetailVenta(null);
      await loadPOS();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible anular la venta.'
      );
    }
  };

  return (
    <div className="space-y-8">
      <DataStateWrapper
        loading={loading}
        error={error}
        onRetry={() => void loadPOS()}
        skeletonRows={5}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Product Grid */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">
                Productos Disponibles
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Selecciona un producto para agregarlo al resumen de venta. El inventario se
                valida en tiempo real.
              </p>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#2E3340] bg-[#161920] p-8 text-center text-xs text-[#A1A1AA]">
                No hay productos activos disponibles.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredProducts.map((p) => {
                  const isLow = p.stock_actual <= p.stock_minimo;
                  const out = p.stock_actual <= 0;
                  return (
                    <button
                      key={p.id_producto}
                      type="button"
                      disabled={out}
                      onClick={() => addToCart(p)}
                      className="rounded-xl border border-[#2E3340] bg-[#161920] p-4 text-left hover:border-[#FACC15]/60 hover:bg-[#1C2029] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-mono text-[#A1A1AA]">{p.codigo}</span>
                        <span
                          className={`font-mono font-medium tabular-nums ${
                            out
                              ? 'text-[#EF4444]'
                              : isLow
                                ? 'text-[#F59E0B]'
                                : 'text-[#22C55E]'
                          }`}
                        >
                          Stock: {p.stock_actual}
                        </span>
                      </div>
                      <p className="text-sm sm:text-base font-semibold text-[#F8FAFC]">
                        {p.nombre}
                      </p>
                      <p className="mt-2 font-mono text-xl font-bold tabular-nums text-[#FACC15]">
                        {formatCOP(p.precio_venta)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Cart & Checkout Summary */}
          <form
            onSubmit={handleConfirmSale}
            className="lg:col-span-5 xl:col-span-4 sticky top-20 rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-[#FACC15]" />
                <h2 className="font-display text-xl font-bold uppercase tracking-tight text-[#F8FAFC]">
                  RESUMEN DE VENTA
                </h2>
              </div>
              <span className="font-mono text-xs text-[#FACC15]">
                {cart.reduce((a, b) => a + b.cantidad, 0)} items
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                  Empleado responsable *
                </label>
                <select
                  value={idEmpleado}
                  onChange={(e) => setIdEmpleado(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-xs sm:text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                >
                  {empleados.map((emp) => (
                    <option key={emp.id_empleado} value={emp.id_empleado}>
                      {formatFullName(emp)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                  Cliente comprador (documento) *
                </label>
                <input
                  list="pos_clientes_list"
                  type="text"
                  value={numeroDocumento}
                  onChange={(e) => setNumeroDocumento(e.target.value)}
                  placeholder="Documento del cliente activo..."
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-xs sm:text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
                <datalist id="pos_clientes_list">
                  {clientes.map((c) => (
                    <option key={c.numero_documento} value={c.numero_documento}>
                      {formatFullName(c)}
                    </option>
                  ))}
                </datalist>
              </div>
            </div>

            {/* Cart Items */}
            <div className="border-y border-[#2E3340] py-3 space-y-2.5 max-h-60 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="text-xs text-[#71717A] py-4 text-center">
                  Haz clic en cualquier producto para agregarlo al carrito.
                </p>
              ) : (
                cart.map((line) => (
                  <div
                    key={line.producto.id_producto}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#F8FAFC] truncate">
                        {line.producto.nombre}
                      </p>
                      <p className="font-mono text-[11px] text-[#A1A1AA]">
                        {line.cantidad} x {formatCOP(line.producto.precio_venta)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(line.producto.id_producto, -1)}
                        className="rounded border border-[#2E3340] bg-[#0B0D10] p-1 text-[#A1A1AA] hover:text-[#F8FAFC] cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-mono text-[#F8FAFC]">
                        {line.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(line.producto.id_producto, 1)}
                        className="rounded border border-[#2E3340] bg-[#0B0D10] p-1 text-[#A1A1AA] hover:text-[#F8FAFC] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(line.producto.id_producto, -line.cantidad)
                        }
                        className="rounded p-1 text-[#EF4444] hover:bg-[#7F1D1D]/30 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                Método de pago *
              </label>
              <PaymentMethodSelect
                value={idMetodoPago}
                onChange={setIdMetodoPago}
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-sm font-medium text-[#F8FAFC]">Total a pagar</span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
                {formatCOP(totalVenta)}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {submitting ? 'Procesando venta...' : 'Confirmar venta'}
            </button>
          </form>
        </div>

        {/* Sales History Table */}
        <section className="space-y-3 pt-4">
          <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
            Historial de Ventas ({ventas.length})
          </h3>
          {ventas.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#2E3340] bg-[#161920] p-6 text-center text-xs text-[#A1A1AA]">
              Aún no se han registrado ventas en el punto de venta.
            </div>
          ) : (
            <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#0B0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    <tr>
                      <th className="px-4 py-3.5 font-medium">Fecha</th>
                      <th className="px-4 py-3.5 font-medium">Cliente</th>
                      <th className="px-4 py-3.5 font-medium">Vendedor</th>
                      <th className="px-4 py-3.5 font-medium">Método</th>
                      <th className="px-4 py-3.5 font-medium text-right">Total</th>
                      <th className="px-4 py-3.5 font-medium">Estado</th>
                      <th className="px-4 py-3.5 font-medium text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2E3340]">
                    {ventas.map((v) => (
                      <tr key={v.id_compra} className="hover:bg-[#1C2029]">
                        <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                          {formatDateTime(v.fecha_hora)}
                        </td>
                        <td className="px-4 py-3.5 text-[#F8FAFC]">
                          {v.cliente}{' '}
                          <span className="font-mono text-[11px] text-[#A1A1AA]">
                            ({v.numero_documento})
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-[#CBD5E1]">{v.empleado}</td>
                        <td className="px-4 py-3.5 text-[#A1A1AA]">{v.metodo_pago}</td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-[#FACC15]">
                          {formatCOP(v.total)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge
                            tone={
                              v.estado === 'pagado'
                                ? 'success'
                                : v.estado === 'anulado'
                                  ? 'danger'
                                  : 'warning'
                            }
                            label={
                              v.estado === 'pagado'
                                ? 'Pagado'
                                : v.estado === 'anulado'
                                  ? 'Anulado'
                                  : 'Pendiente'
                            }
                          />
                        </td>
                        <td className="px-4 py-3.5 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => void handleOpenDetail(v)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#2E3340] bg-[#1C2029] px-2.5 py-1.5 text-xs text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Detalle
                          </button>
                          {v.estado === 'pendiente' ? (
                            <button
                              type="button"
                              onClick={() => void handleVoidSale(v)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/40 bg-[#7F1D1D]/20 px-2.5 py-1.5 text-xs text-[#FECACA] hover:bg-[#7F1D1D]/40 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Anular
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </DataStateWrapper>

      {/* Sale Detail Modal */}
      <Modal
        open={Boolean(detailVenta)}
        title={detailVenta ? 'Detalle de Venta' : ''}
        subtitle={
          detailVenta
            ? `${detailVenta.cliente} · ${formatDateTime(detailVenta.fecha_hora)}`
            : undefined
        }
        onClose={() => setDetailVenta(null)}
      >
        {loadingDetail ? (
          <div className="h-24 animate-pulse rounded-lg bg-[#0B0D10]" />
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              {detailItems.map((it) => (
                <div
                  key={it.id_producto}
                  className="flex items-center justify-between rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-[#F8FAFC]">
                      {it.nombre_producto}
                    </p>
                    <p className="font-mono text-[#A1A1AA]">
                      {it.cantidad} x {formatCOP(it.precio_unitario)}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-[#FACC15]">
                    {formatCOP(it.subtotal)}
                  </span>
                </div>
              ))}
            </div>
            {detailVenta ? (
              <div className="flex items-center justify-between border-t border-[#2E3340] pt-3 text-sm">
                <span className="text-[#A1A1AA]">Total venta</span>
                <span className="font-mono text-xl font-bold text-[#FACC15]">
                  {formatCOP(detailVenta.total)}
                </span>
              </div>
            ) : null}
          </div>
        )}
      </Modal>
    </div>
  );
}
