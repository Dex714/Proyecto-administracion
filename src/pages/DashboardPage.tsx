import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CreditCard,
  DollarSign,
  Package,
  QrCode,
  RefreshCw,
  ShoppingCart,
  Users,
  Wrench,
} from 'lucide-react';
import { DataStateWrapper, StatusBadge } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type {
  Asistencia,
  ClaseGrupal,
  Cliente,
  Equipo,
  Membresia,
  ProductoStockBajo,
  Venta,
} from '@/src/types/api';
import {
  classifyMembershipWithPayment,
  formatCOP,
  formatDate,
  formatDateTime,
  formatTime,
  getEffectiveClassStatus,
  toNumber,
} from '@/src/utils/format';
import {
  fetchAllPayments,
  fetchMembershipPaymentSummary,
  type PagoConCliente,
} from '@/src/utils/payments';

export function DashboardPage() {
  const { api, isAdmin, navigate, notify } = useApp();

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [membresias, setMembresias] = useState<Membresia[]>([]);
  const [clases, setClases] = useState<ClaseGrupal[]>([]);
  const [asistencias, setAsistencias] = useState<Asistencia[]>([]);
  const [stockBajo, setStockBajo] = useState<ProductoStockBajo[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [pagos, setPagos] = useState<PagoConCliente[]>([]);
  const [paidTotals, setPaidTotals] = useState<Map<number, number>>(new Map());
  const [paymentKnown, setPaymentKnown] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cliRes, memRes, claRes, asiRes, sbRes, eqRes] = await Promise.all([
        api.listarClientes(),
        api.listarMembresias(),
        api.listarClases(),
        api.listarAsistencias(),
        api.listarProductosStockBajo(),
        api.listarEquipos(),
      ]);

      setClientes(cliRes);
      setMembresias(memRes);
      setClases(claRes);
      setAsistencias(asiRes);
      setStockBajo(sbRes);
      setEquipos(eqRes);

      if (isAdmin) {
        const [ventasRes, pagosRes, summary] = await Promise.all([
          api.listarVentas(),
          fetchAllPayments(api, memRes, 200),
          fetchMembershipPaymentSummary(api, memRes, 500),
        ]);
        setVentas(ventasRes);
        setPagos(pagosRes);
        setPaidTotals(summary.paidTotals);
        setPaymentKnown(summary.known);
      } else {
        const summary = await fetchMembershipPaymentSummary(api, memRes, 500);
        setVentas([]);
        setPagos([]);
        setPaidTotals(summary.paidTotals);
        setPaymentKnown(summary.known);
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar la información del panel.';
      setError(msg);
      notify('error', msg);
    } finally {
      setLoading(false);
    }
  }, [api, isAdmin, notify]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const activeClientes = useMemo(
    () => clientes.filter((c) => c.estado === 'activo').length,
    [clientes]
  );

  const memStats = useMemo(() => {
    let activas = 0;
    let porVencer = 0;
    let vencidasOInactivas = 0;
    const expiringSoon: (Membresia & { daysRemaining: number | null; label: string })[] = [];

    for (const m of membresias) {
      const rowKnown = paymentKnown && paidTotals.has(m.id_membresia);
      const cls = classifyMembershipWithPayment(m.estado, m.fecha_fin, {
        paymentKnown: rowKnown,
        totalPagado: paidTotals.get(m.id_membresia) ?? 0,
        valorTotal: m.valor,
      });
      if (cls.key === 'activa') {
        activas += 1;
      } else if (cls.key === 'por_vencer') {
        activas += 1;
        porVencer += 1;
        expiringSoon.push({ ...m, daysRemaining: cls.daysRemaining, label: cls.label });
      } else {
        vencidasOInactivas += 1;
      }
    }

    expiringSoon.sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));
    return { activas, porVencer, vencidasOInactivas, expiringSoon };
  }, [membresias, paidTotals, paymentKnown]);

  const openAsistencias = useMemo(
    () => asistencias.filter((a) => a.fecha_hora_salida === null),
    [asistencias]
  );

  const todayAsistencias = useMemo(() => {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    return asistencias.filter((a) => a.fecha_hora_entrada.startsWith(todayPrefix)).length;
  }, [asistencias]);

  const clasesProgramadas = useMemo(
    () => clases.filter((c) => getEffectiveClassStatus(c) === 'programada'),
    [clases]
  );

  const financialTotals = useMemo(() => {
    const totalPagos = pagos.reduce((acc, p) => acc + toNumber(p.valor), 0);
    const totalVentas = ventas
      .filter((v) => v.estado !== 'anulado')
      .reduce((acc, v) => acc + toNumber(v.total), 0);
    return {
      totalPagos,
      totalVentas,
      totalGeneral: totalPagos + totalVentas,
    };
  }, [pagos, ventas]);

  const monthlyRevenue = useMemo(() => {
    const buckets = new Map<string, { label: string; pagos: number; ventas: number }>();

    const addBucket = (dateStr: string, kind: 'pagos' | 'ventas', amount: number) => {
      if (!dateStr || dateStr.length < 7) return;
      const ym = dateStr.slice(0, 7);
      const existing = buckets.get(ym) ?? { label: ym, pagos: 0, ventas: 0 };
      existing[kind] += amount;
      buckets.set(ym, existing);
    };

    for (const p of pagos) addBucket(p.fecha, 'pagos', toNumber(p.valor));
    for (const v of ventas) {
      if (v.estado !== 'anulado') addBucket(v.fecha_hora, 'ventas', toNumber(v.total));
    }

    return Array.from(buckets.values())
      .sort((a, b) => a.label.localeCompare(b.label))
      .slice(-6);
  }, [pagos, ventas]);

  const equipmentStats = useMemo(() => {
    const operativo = equipos.filter((e) => e.estado === 'operativo').length;
    const mantenimiento = equipos.filter((e) => e.estado === 'en_mantenimiento').length;
    const fuera = equipos.filter((e) => e.estado === 'fuera_de_servicio').length;
    return { operativo, mantenimiento, fuera, total: equipos.length };
  }, [equipos]);

  const recentTransactions = useMemo(() => {
    const items: {
      id: string;
      tipo: 'Membresía' | 'Venta POS';
      concepto: string;
      metodo: string;
      fecha: string;
      valor: number;
    }[] = [
      ...pagos.map((p) => ({
        id: `PAG-${p.id_pago}`,
        tipo: 'Membresía' as const,
        concepto: p.clienteNombre || 'Pago de membresía',
        metodo: p.metodo_pago,
        fecha: p.fecha,
        valor: toNumber(p.valor),
      })),
      ...ventas
        .filter((v) => v.estado !== 'anulado')
        .map((v) => ({
          id: `VTA-${v.id_compra}`,
          tipo: 'Venta POS' as const,
          concepto: v.cliente,
          metodo: v.metodo_pago,
          fecha: v.fecha_hora,
          valor: toNumber(v.total),
        })),
    ];
    return items
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .slice(0, 6);
  }, [pagos, ventas]);

  const maxChartValue = Math.max(
    1,
    ...monthlyRevenue.map((m) => m.pagos + m.ventas)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
            {isAdmin ? 'RESUMEN ADMINISTRATIVO' : 'PANEL OPERATIVO'}
          </h2>
          <p className="text-sm text-[#A1A1AA]">
            Métricas en tiempo real calculadas directamente desde la información registrada.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#2E3340] bg-[#161920] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#252A36] disabled:opacity-50 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar datos
        </button>
      </div>

      {/* Quick Actions for Employee / Reception */}
      {!isAdmin ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => navigate('asistencias')}
            className="flex items-center justify-between rounded-xl border border-[#FACC15]/40 bg-[#FACC15]/10 p-4 text-left hover:bg-[#FACC15]/15 transition-colors cursor-pointer"
          >
            <div>
              <p className="text-xs text-[#FACC15] font-medium">Recepción</p>
              <p className="mt-0.5 text-sm font-semibold text-[#F8FAFC]">
                Control de asistencias
              </p>
            </div>
            <QrCode className="h-5 w-5 text-[#FACC15] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => navigate('membresias_nueva')}
            className="flex items-center justify-between rounded-xl border border-[#2E3340] bg-[#161920] p-4 text-left hover:bg-[#1C2029] transition-colors cursor-pointer"
          >
            <div>
              <p className="text-xs text-[#A1A1AA]">Membresías</p>
              <p className="mt-0.5 text-sm font-semibold text-[#F8FAFC]">
                Activar membresía
              </p>
            </div>
            <CreditCard className="h-5 w-5 text-[#FACC15] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => navigate('clases')}
            className="flex items-center justify-between rounded-xl border border-[#2E3340] bg-[#161920] p-4 text-left hover:bg-[#1C2029] transition-colors cursor-pointer"
          >
            <div>
              <p className="text-xs text-[#A1A1AA]">Horarios</p>
              <p className="mt-0.5 text-sm font-semibold text-[#F8FAFC]">
                Inscribir en clase
              </p>
            </div>
            <CalendarDays className="h-5 w-5 text-[#FACC15] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => navigate('ventas')}
            className="flex items-center justify-between rounded-xl border border-[#2E3340] bg-[#161920] p-4 text-left hover:bg-[#1C2029] transition-colors cursor-pointer"
          >
            <div>
              <p className="text-xs text-[#A1A1AA]">Comercial</p>
              <p className="mt-0.5 text-sm font-semibold text-[#F8FAFC]">
                Abrir Punto de Venta
              </p>
            </div>
            <ShoppingCart className="h-5 w-5 text-[#FACC15] shrink-0" />
          </button>
        </div>
      ) : null}

      <DataStateWrapper
        loading={loading}
        error={error}
        onRetry={() => void loadDashboard()}
        skeletonRows={5}
      >
        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-5">
            <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
              <span>Clientes activos</span>
              <Users className="h-4 w-4 text-[#FACC15]" />
            </div>
            <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-[#F8FAFC]">
              {activeClientes}
            </p>
            <p className="mt-1 text-xs text-[#A1A1AA] font-mono tabular-nums">
              Total registrados: {clientes.length}
            </p>
          </div>

          <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-5">
            <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
              <span>Membresías vigentes</span>
              <CreditCard className="h-4 w-4 text-[#FACC15]" />
            </div>
            <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-[#F8FAFC]">
              {memStats.activas}
            </p>
            <p className="mt-1 text-xs text-[#F59E0B] font-mono tabular-nums">
              {memStats.porVencer} próximas a vencer (≤ 7 días)
            </p>
          </div>

          {isAdmin ? (
            <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-5">
              <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                <span>Ingresos registrados</span>
                <DollarSign className="h-4 w-4 text-[#FACC15]" />
              </div>
              <p className="mt-3 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#FACC15]">
                {formatCOP(financialTotals.totalGeneral)}
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA] font-mono tabular-nums">
                Pagos: {formatCOP(financialTotals.totalPagos)} · POS:{' '}
                {formatCOP(financialTotals.totalVentas)}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-5">
              <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                <span>Clases programadas</span>
                <CalendarDays className="h-4 w-4 text-[#FACC15]" />
              </div>
              <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-[#F8FAFC]">
                {clasesProgramadas.length}
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA] font-mono tabular-nums">
                Total sesiones: {clases.length}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-5">
            <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
              <span>En gimnasio ahora</span>
              <QrCode className="h-4 w-4 text-[#22C55E]" />
            </div>
            <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-[#22C55E]">
              {openAsistencias.length}
            </p>
            <p className="mt-1 text-xs text-[#A1A1AA] font-mono tabular-nums">
              Entradas hoy: {todayAsistencias} · Stock bajo: {stockBajo.length}
            </p>
          </div>
        </div>

        {/* Admin Charts Row */}
        {isAdmin ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-xl border border-[#2E3340] bg-[#161920] p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                    INGRESOS MENSUALES (PAGOS + POS)
                  </h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Agrupación real de pagos de membresías y ventas activas por mes.
                  </p>
                </div>
              </div>

              {monthlyRevenue.length === 0 ? (
                <div className="h-52 flex items-center justify-center rounded-lg border border-dashed border-[#2E3340] bg-[#0B0D10] text-xs text-[#A1A1AA]">
                  Sin pagos o ventas registradas para graficar aún.
                </div>
              ) : (
                <div className="h-56 flex items-end gap-4 pt-6 pb-2 px-2">
                  {monthlyRevenue.map((item) => {
                    const total = item.pagos + item.ventas;
                    const heightPct = Math.max(8, Math.round((total / maxChartValue) * 100));
                    return (
                      <div
                        key={item.label}
                        className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                      >
                        <span className="font-mono text-[11px] tabular-nums text-[#FACC15] text-center">
                          {formatCOP(total)}
                        </span>
                        <div className="w-full max-w-[56px] flex-1 flex items-end">
                          <div
                            className="w-full rounded-t-md bg-[#FACC15] transition-all"
                            style={{ height: `${heightPct}%` }}
                            title={`${item.label}: Pagos ${formatCOP(item.pagos)} + Ventas ${formatCOP(item.ventas)}`}
                          />
                        </div>
                        <span className="font-mono text-xs text-[#A1A1AA]">{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
              <div>
                <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                  ESTADO OPERATIVO
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Distribución actual de equipos e inventario.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[#CBD5E1] flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5 text-[#22C55E]" />
                      Equipos operativos
                    </span>
                    <span className="font-mono tabular-nums text-[#F8FAFC]">
                      {equipmentStats.operativo} / {equipmentStats.total}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0B0D10] overflow-hidden">
                    <div
                      className="h-full bg-[#22C55E]"
                      style={{
                        width: `${
                          equipmentStats.total > 0
                            ? (equipmentStats.operativo / equipmentStats.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[#CBD5E1]">Equipos en mantenimiento</span>
                    <span className="font-mono tabular-nums text-[#F59E0B]">
                      {equipmentStats.mantenimiento}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0B0D10] overflow-hidden">
                    <div
                      className="h-full bg-[#F59E0B]"
                      style={{
                        width: `${
                          equipmentStats.total > 0
                            ? (equipmentStats.mantenimiento / equipmentStats.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[#CBD5E1]">Fuera de servicio</span>
                    <span className="font-mono tabular-nums text-[#EF4444]">
                      {equipmentStats.fuera}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0B0D10] overflow-hidden">
                    <div
                      className="h-full bg-[#EF4444]"
                      style={{
                        width: `${
                          equipmentStats.total > 0
                            ? (equipmentStats.fuera / equipmentStats.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-[#2E3340] pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[#F8FAFC] flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B]" />
                    Productos con stock bajo
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('productos')}
                    className="text-xs text-[#FACC15] hover:underline cursor-pointer"
                  >
                    Ver inventario
                  </button>
                </div>
                {stockBajo.length === 0 ? (
                  <p className="text-xs text-[#22C55E]">Todo el inventario sobre el mínimo.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {stockBajo.slice(0, 3).map((item) => (
                      <li
                        key={item.id_producto}
                        className="flex items-center justify-between text-[#A1A1AA]"
                      >
                        <span className="truncate pr-2">{item.nombre}</span>
                        <span className="font-mono tabular-nums text-[#F59E0B] shrink-0">
                          {item.stock_actual} / mín. {item.stock_minimo}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* Bottom Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Próximas a vencer / Clases */}
          {isAdmin ? (
            <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#2E3340]">
                <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                  MEMBRESÍAS POR VENCER
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('planes')}
                  className="inline-flex items-center gap-1 text-xs text-[#FACC15] hover:underline cursor-pointer"
                >
                  Ver todas <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              {memStats.expiringSoon.length === 0 ? (
                <p className="p-6 text-xs text-[#A1A1AA]">
                  No hay membresías activas próximas a vencer en los próximos 7 días.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0B0D10] text-[#A1A1AA] uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3 font-medium">Cliente</th>
                        <th className="px-4 py-3 font-medium">Documento</th>
                        <th className="px-4 py-3 font-medium">Vence</th>
                        <th className="px-4 py-3 font-medium text-right">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2E3340]">
                      {memStats.expiringSoon.slice(0, 5).map((m) => (
                        <tr key={m.id_membresia} className="hover:bg-[#1C2029]">
                          <td className="px-4 py-3 font-medium text-[#F8FAFC]">
                            {m.nombre_cliente} {m.apellido_cliente}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-[#A1A1AA]">
                            {m.documento_cliente}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-[#F8FAFC]">
                            {formatDate(m.fecha_fin)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <StatusBadge
                              tone="warning"
                              label={
                                m.daysRemaining === 0
                                  ? 'Hoy'
                                  : `En ${m.daysRemaining} d`
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#2E3340]">
                <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                  CLASES GRUPALES PROGRAMADAS
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('clases')}
                  className="inline-flex items-center gap-1 text-xs text-[#FACC15] hover:underline cursor-pointer"
                >
                  Gestionar <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              {clasesProgramadas.length === 0 ? (
                <p className="p-6 text-xs text-[#A1A1AA]">
                  No hay clases programadas actualmente.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0B0D10] text-[#A1A1AA] uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3 font-medium">Clase</th>
                        <th className="px-4 py-3 font-medium">Inicio</th>
                        <th className="px-4 py-3 font-medium">Instructor</th>
                        <th className="px-4 py-3 font-medium text-right">Cupos</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2E3340]">
                      {clasesProgramadas.slice(0, 6).map((c) => (
                        <tr key={c.id_clase} className="hover:bg-[#1C2029]">
                          <td className="px-4 py-3 font-medium text-[#F8FAFC]">
                            {c.nombre}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-[#FACC15]">
                            {formatDateTime(c.fecha_hora_inicio)} — {formatTime(c.fecha_hora_fin)}
                          </td>
                          <td className="px-4 py-3 text-[#A1A1AA]">
                            {c.empleado_responsable}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-[#F8FAFC]">
                            {c.inscritos} / {c.capacidad_maxima}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Second Card: Recent Transactions (Admin) OR Low Stock (Employee) */}
          {isAdmin ? (
            <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#2E3340]">
                <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                  ÚLTIMOS INGRESOS REGISTRADOS
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('pagos')}
                  className="inline-flex items-center gap-1 text-xs text-[#FACC15] hover:underline cursor-pointer"
                >
                  Ver historial <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              {recentTransactions.length === 0 ? (
                <p className="p-6 text-xs text-[#A1A1AA]">
                  Aún no hay pagos ni ventas registradas.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0B0D10] text-[#A1A1AA] uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3 font-medium">Tipo</th>
                        <th className="px-4 py-3 font-medium">Cliente</th>
                        <th className="px-4 py-3 font-medium">Método</th>
                        <th className="px-4 py-3 font-medium text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2E3340]">
                      {recentTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-[#1C2029]">
                          <td className="px-4 py-3">
                            <StatusBadge
                              tone={tx.tipo === 'Membresía' ? 'accent' : 'success'}
                              label={tx.tipo}
                            />
                          </td>
                          <td className="px-4 py-3 text-[#F8FAFC]">{tx.concepto}</td>
                          <td className="px-4 py-3 text-[#A1A1AA]">{tx.metodo}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#FACC15]">
                            {formatCOP(tx.valor)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#2E3340]">
                <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC] flex items-center gap-2">
                  <Package className="h-4 w-4 text-[#F59E0B]" />
                  ALERTAS DE STOCK BAJO
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('productos')}
                  className="inline-flex items-center gap-1 text-xs text-[#FACC15] hover:underline cursor-pointer"
                >
                  Ir a inventario <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              {stockBajo.length === 0 ? (
                <p className="p-6 text-xs text-[#22C55E]">
                  Todos los productos tienen existencias suficientes.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0B0D10] text-[#A1A1AA] uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3 font-medium">Código</th>
                        <th className="px-4 py-3 font-medium">Producto</th>
                        <th className="px-4 py-3 font-medium text-right">Stock</th>
                        <th className="px-4 py-3 font-medium text-right">Mínimo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2E3340]">
                      {stockBajo.map((p) => (
                        <tr key={p.id_producto} className="hover:bg-[#1C2029]">
                          <td className="px-4 py-3 font-mono text-[#A1A1AA]">{p.codigo}</td>
                          <td className="px-4 py-3 text-[#F8FAFC]">{p.nombre}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-[#F59E0B] font-semibold">
                            {p.stock_actual}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-[#A1A1AA]">
                            {p.stock_minimo}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </DataStateWrapper>
    </div>
  );
}
