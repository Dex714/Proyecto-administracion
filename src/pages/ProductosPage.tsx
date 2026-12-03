import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Package, Plus, Search } from 'lucide-react';
import { SubFormShell } from '@/src/components/AppShell';
import { DataStateWrapper, Modal, PageHeader, StatusBadge } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Producto } from '@/src/types/api';
import { formatCOP } from '@/src/utils/format';

export function ProductosPage() {
  const { api, navigate, deferredGlobalSearch, notify } = useApp();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [localSearch, setLocalSearch] = useState('');
  const [nivelFilter, setNivelFilter] = useState<'todos' | 'bajo'>('todos');

  const [adjustTarget, setAdjustTarget] = useState<Producto | null>(null);
  const [cantidadAjuste, setCantidadAjuste] = useState('1');
  const [adjusting, setAdjusting] = useState(false);

  const loadProductos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listarProductos();
      setProductos(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el inventario de productos.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadProductos();
  }, [loadProductos]);

  const query = (localSearch || deferredGlobalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return productos.filter((p) => {
      const isLow = p.stock_actual <= p.stock_minimo;
      if (nivelFilter === 'bajo' && !isLow) return false;
      if (!query) return true;
      return (
        p.nombre.toLowerCase().includes(query) ||
        p.codigo.toLowerCase().includes(query)
      );
    });
  }, [productos, nivelFilter, query]);

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const delta = Number(cantidadAjuste);
    if (!Number.isInteger(delta) || delta === 0) {
      notify('error', 'Ingresa un número entero diferente de cero.');
      return;
    }
    setAdjusting(true);
    try {
      await api.ajustarStockProducto(adjustTarget.id_producto, delta);
      notify(
        'success',
        `Stock de '${adjustTarget.nombre}' ajustado en ${delta > 0 ? `+${delta}` : delta} unidades.`
      );
      setAdjustTarget(null);
      await loadProductos();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible ajustar el stock.'
      );
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Productos e Inventario"
        description="Catálogo de productos disponibles para la venta en recepción, con alertas visuales cuando el stock alcanza el mínimo permitido."
        action={
          <button
            type="button"
            onClick={() => navigate('productos_nuevo')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Registrar producto
          </button>
        }
      />

      <div className="mb-5 rounded-xl border border-[#2E3340] bg-[#161920] p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            Buscar por nombre o código
          </label>
          <div className="relative">
            <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Ej. Proteína Whey o COD-PRO-001"
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] pl-9 pr-3.5 py-2 text-xs sm:text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            Nivel de inventario
          </label>
          <select
            value={nivelFilter}
            onChange={(e) => setNivelFilter(e.target.value as 'todos' | 'bajo')}
            className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2 text-xs sm:text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
          >
            <option value="todos">Todos los productos</option>
            <option value="bajo">Solo stock bajo</option>
          </select>
        </div>
      </div>

      <DataStateWrapper
        loading={loading}
        error={error}
        isEmpty={!loading && !error && filtered.length === 0}
        emptyTitle="No hay productos que coincidan"
        emptyDescription="Registra un producto en inventario o ajusta los filtros de búsqueda."
        emptyAction={
          <button
            type="button"
            onClick={() => navigate('productos_nuevo')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Registrar producto
          </button>
        }
        onRetry={() => void loadProductos()}
      >
        <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#0B0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Código</th>
                  <th className="px-4 py-3.5 font-medium">Producto</th>
                  <th className="px-4 py-3.5 font-medium text-right">Precio venta</th>
                  <th className="px-4 py-3.5 font-medium text-right">Stock actual</th>
                  <th className="px-4 py-3.5 font-medium text-right">Stock mínimo</th>
                  <th className="px-4 py-3.5 font-medium">Estado</th>
                  <th className="px-4 py-3.5 font-medium text-right">Ajuste</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E3340]">
                {filtered.map((p) => {
                  const isInactive = p.estado === 'inactivo' || p.stock_actual <= 0;
                  const isLow = !isInactive && p.stock_actual <= p.stock_minimo;
                  const tone = isInactive
                    ? 'danger'
                    : isLow
                      ? 'warning'
                      : 'success';
                  const label = isInactive
                    ? 'Inactivo'
                    : isLow
                      ? 'Stock bajo'
                      : 'Activo';
                  return (
                    <tr key={p.id_producto} className="hover:bg-[#1C2029]">
                      <td className="px-4 py-3.5 font-mono text-[#F8FAFC]">
                        {p.codigo}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#F8FAFC]">
                        {p.nombre}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#FACC15]">
                        {formatCOP(p.precio_venta)}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-mono tabular-nums font-semibold ${
                          p.stock_actual <= 0
                            ? 'text-[#EF4444]'
                            : isLow
                              ? 'text-[#F59E0B]'
                              : 'text-[#F8FAFC]'
                        }`}
                      >
                        {p.stock_actual}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#A1A1AA]">
                        {p.stock_minimo}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={tone} label={label} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustTarget(p);
                            setCantidadAjuste('5');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-1.5 text-xs text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
                        >
                          <ArrowUpDown className="h-3.5 w-3.5 text-[#FACC15]" />
                          Ajustar stock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </DataStateWrapper>

      {/* Adjust Stock Modal */}
      <Modal
        open={Boolean(adjustTarget)}
        title={adjustTarget ? `Ajustar stock · ${adjustTarget.nombre}` : ''}
        subtitle={
          adjustTarget
            ? `Stock actual: ${adjustTarget.stock_actual} unidades (${adjustTarget.codigo})`
            : undefined
        }
        onClose={() => setAdjustTarget(null)}
      >
        <form onSubmit={handleAdjustStock} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
              Cantidad de ajuste (positivo para ingresar, negativo para descontar) *
            </label>
            <input
              type="number"
              step={1}
              value={cantidadAjuste}
              onChange={(e) => setCantidadAjuste(e.target.value)}
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAdjustTarget(null)}
              className="rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2 text-xs text-[#F8FAFC] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={adjusting}
              className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {adjusting ? 'Aplicando...' : 'Aplicar ajuste'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function RegistroProductoPage() {
  const { api, navigate, notify } = useApp();

  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState('');
  const [precioVenta, setPrecioVenta] = useState('');
  const [stockInicial, setStockInicial] = useState('0');
  const [stockMinimo, setStockMinimo] = useState('5');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.crearProducto({
        nombre: nombre.trim(),
        codigo: codigo.trim(),
        precio_venta: Number(precioVenta || 0),
        stock_inicial: Number(stockInicial || 0),
        stock_minimo: Number(stockMinimo || 0),
      });
      notify('success', `Producto '${nombre.trim()}' registrado en inventario.`);
      navigate('productos');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible registrar el producto.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SubFormShell
      backLabel="Volver a Inventario"
      onBack={() => navigate('productos')}
      moduleName="Productos e Inventario"
    >
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          REGISTRAR PRODUCTO EN INVENTARIO
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Agrega un artículo al catálogo comercial con su código, precio de venta, stock
          inicial y umbral mínimo de alerta.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#FACC15]" />
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                DATOS DEL PRODUCTO
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
              PRODUCTO
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Nombre del producto *
              </label>
              <input
                type="text"
                maxLength={100}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Proteína Whey Isolate 2lb"
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Código SKU *
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  placeholder="Ej. COD-PRO-008"
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Precio unitario (COP) *
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={precioVenta}
                  onChange={(e) => setPrecioVenta(e.target.value)}
                  placeholder="165000"
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Stock inicial *
                </label>
                <input
                  type="number"
                  min={0}
                  value={stockInicial}
                  onChange={(e) => setStockInicial(e.target.value)}
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Stock mínimo de alerta *
                </label>
                <input
                  type="number"
                  min={0}
                  value={stockMinimo}
                  onChange={(e) => setStockMinimo(e.target.value)}
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
              </div>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-1">
          <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                RESUMEN
              </h2>
              <StatusBadge tone="accent" label="PRODUCTO" />
            </div>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Código</dt>
                <dd className="font-mono text-[#FACC15]">{codigo.trim() || '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Producto</dt>
                <dd className="text-right text-[#F8FAFC]">{nombre.trim() || '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Stock inicial</dt>
                <dd className="font-mono text-[#F8FAFC]">
                  {stockInicial || 0} und (Mín. {stockMinimo || 0})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Estado inicial</dt>
                <dd>
                  <StatusBadge
                    tone={Number(stockInicial || 0) <= 0 ? 'danger' : 'success'}
                    label={Number(stockInicial || 0) <= 0 ? 'Inactivo' : 'Activo'}
                  />
                </dd>
              </div>
            </dl>
            <div className="rounded-lg border border-[#2E3340] bg-[#0B0D10] p-4 flex items-center justify-between">
              <span className="text-xs text-[#A1A1AA]">Precio</span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
                {formatCOP(precioVenta || 0)}
              </span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Guardando...' : 'Guardar producto'}
            </button>
          </div>
        </aside>
      </form>
    </SubFormShell>
  );
}
