import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CreditCard, Plus, Receipt, Search } from 'lucide-react';
import { SubFormShell } from '@/src/components/AppShell';
import { DataStateWrapper, PageHeader, StatusBadge } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Cliente, Membresia, Plan } from '@/src/types/api';
import {
  classifyMembershipWithPayment,
  formatCOP,
  formatDate,
  formatFullName,
  todayISO,
} from '@/src/utils/format';
import {
  fetchMembershipPaymentSummary,
  isMembershipPaid,
} from '@/src/utils/payments';

export function PlanesMembresiasPage({
  onStartPaymentForMembership,
}: {
  onStartPaymentForMembership: (idMembresia: number) => void;
}) {
  const { api, isAdmin, navigate, deferredGlobalSearch } = useApp();

  const [planes, setPlanes] = useState<Plan[]>([]);
  const [membresias, setMembresias] = useState<Membresia[]>([]);
  const [paidTotals, setPaidTotals] = useState<Map<number, number>>(new Map());
  const [paymentKnown, setPaymentKnown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'todas' | 'pendiente_pago' | 'activa' | 'por_vencer' | 'inactiva'
  >('todas');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [planesRes, memRes] = await Promise.all([
        api.listarPlanes(),
        api.listarMembresias(),
      ]);
      const paymentSummary = await fetchMembershipPaymentSummary(api, memRes, 500);
      setPlanes(planesRes);
      setMembresias(memRes);
      setPaidTotals(paymentSummary.paidTotals);
      setPaymentKnown(paymentSummary.known);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar los planes y membresías.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const query = (localSearch || deferredGlobalSearch).trim().toLowerCase();

  const filteredMembresias = useMemo(() => {
    return membresias.filter((m) => {
      const rowKnown = paymentKnown && paidTotals.has(m.id_membresia);
      const cls = classifyMembershipWithPayment(m.estado, m.fecha_fin, {
        paymentKnown: rowKnown,
        totalPagado: paidTotals.get(m.id_membresia) ?? 0,
        valorTotal: m.valor,
      });
      if (statusFilter === 'pendiente_pago' && cls.key !== 'pendiente_pago') {
        return false;
      }
      if (statusFilter === 'activa' && cls.key !== 'activa') return false;
      if (statusFilter === 'por_vencer' && cls.key !== 'por_vencer') return false;
      if (
        statusFilter === 'inactiva' &&
        cls.key !== 'inactiva' &&
        cls.key !== 'vencida'
      ) {
        return false;
      }

      if (!query) return true;
      const full = `${m.nombre_cliente} ${m.apellido_cliente}`.toLowerCase();
      return (
        m.documento_cliente.toLowerCase().includes(query) || full.includes(query)
      );
    });
  }, [membresias, paidTotals, paymentKnown, statusFilter, query]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Planes y Membresías"
        description="Catálogo oficial de planes disponibles y control de vigencia de membresías activas."
        action={
          <button
            type="button"
            onClick={() => navigate('membresias_nueva')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nueva membresía
          </button>
        }
      />

      <DataStateWrapper
        loading={loading}
        error={error}
        onRetry={() => void loadData()}
        skeletonRows={4}
      >
        {/* Planes Grid */}
        <section>
          <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC] mb-3">
            Planes registrados ({planes.length})
          </h3>
          {planes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#2E3340] bg-[#161920] p-6 text-xs text-[#A1A1AA]">
              No hay planes configurados en el sistema.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {planes.map((plan) => (
                <div
                  key={plan.id_plan}
                  className="rounded-xl border border-[#2E3340] bg-[#161920] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-display text-xl font-bold uppercase tracking-tight text-[#F8FAFC]">
                        {plan.nombre}
                      </h4>
                      <StatusBadge
                        tone={plan.estado === 'activo' ? 'success' : 'neutral'}
                        label={plan.estado === 'activo' ? 'Activo' : 'Inactivo'}
                      />
                    </div>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
                      {formatCOP(plan.precio)}
                    </p>
                    <p className="mt-1 text-xs font-mono text-[#A1A1AA]">
                      Duración: {plan.duracion_dias} días ·{' '}
                      {plan.incluye_rutina ? 'Incluye rutina' : 'Sin rutina'}
                    </p>
                    {plan.descripcion ? (
                      <p className="mt-3 text-xs text-[#CBD5E1] leading-relaxed">
                        {plan.descripcion}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Membresías Table */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
              Historial de membresías ({filteredMembresias.length})
            </h3>
          </div>

          <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Buscar por cliente o documento..."
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] pl-9 pr-3.5 py-2 text-xs sm:text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'todas', label: 'Todas' },
                  { id: 'pendiente_pago', label: 'Pendientes de pago' },
                  { id: 'activa', label: 'Activas' },
                  { id: 'por_vencer', label: 'Por vencer' },
                  { id: 'inactiva', label: 'Vencidas / Inactivas' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    statusFilter === f.id
                      ? 'bg-[#FACC15] text-[#0F1115]'
                      : 'border border-[#2E3340] bg-[#0B0D10] text-[#A1A1AA] hover:text-[#F8FAFC]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredMembresias.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#2E3340] bg-[#161920] p-8 text-center text-xs text-[#A1A1AA]">
              No se encontraron membresías con los filtros seleccionados.
            </div>
          ) : (
            <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#0B0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    <tr>
                      <th className="px-4 py-3.5 font-medium">Cliente</th>
                      <th className="px-4 py-3.5 font-medium">Documento</th>
                      <th className="px-4 py-3.5 font-medium">Inicio</th>
                      <th className="px-4 py-3.5 font-medium">Fin</th>
                      <th className="px-4 py-3.5 font-medium text-right">Valor</th>
                      <th className="px-4 py-3.5 font-medium">Estado</th>
                      {isAdmin ? (
                        <th className="px-4 py-3.5 font-medium text-right">Acción</th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2E3340]">
                    {filteredMembresias.map((m) => {
                      const rowKnown = paymentKnown && paidTotals.has(m.id_membresia);
                      const totalPagado = paidTotals.get(m.id_membresia) ?? 0;
                      const isPaid = rowKnown && isMembershipPaid(m, totalPagado);
                      const cls = classifyMembershipWithPayment(m.estado, m.fecha_fin, {
                        paymentKnown: rowKnown,
                        totalPagado,
                        valorTotal: m.valor,
                      });
                      const tone =
                        cls.key === 'activa'
                          ? 'success'
                          : cls.key === 'por_vencer' || cls.key === 'pendiente_pago'
                            ? 'warning'
                            : 'danger';
                      return (
                        <tr key={m.id_membresia} className="hover:bg-[#1C2029]">
                          <td className="px-4 py-3.5 font-medium text-[#F8FAFC]">
                            {m.nombre_cliente} {m.apellido_cliente}
                          </td>
                          <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                            {m.documento_cliente}
                          </td>
                          <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                            {formatDate(m.fecha_inicio)}
                          </td>
                          <td className="px-4 py-3.5 font-mono tabular-nums text-[#F8FAFC]">
                            {formatDate(m.fecha_fin)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#FACC15]">
                            {formatCOP(m.valor)}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge tone={tone} label={cls.label} />
                          </td>
                          {isAdmin ? (
                            <td className="px-4 py-3.5 text-right">
                              {isPaid ? (
                                <StatusBadge tone="success" label="Pagada" />
                              ) : m.estado === 'inactivo' ? (
                                <span className="text-xs text-[#71717A]">—</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onStartPaymentForMembership(m.id_membresia)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-1.5 text-xs text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
                                >
                                  <Receipt className="h-3.5 w-3.5 text-[#FACC15]" />
                                  Pagar
                                </button>
                              )}
                            </td>
                          ) : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </DataStateWrapper>
    </div>
  );
}

export function RegistroMembresiaPage() {
  const { api, navigate, notify } = useApp();

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [idPlan, setIdPlan] = useState<number | ''>('');
  const [fechaInicio, setFechaInicio] = useState(todayISO());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([api.listarClientes(), api.listarPlanes()])
      .then(([cliRes, planRes]) => {
        setClientes(cliRes.filter((c) => c.estado === 'activo'));
        const activos = planRes.filter((p) => p.estado === 'activo');
        setPlanes(activos);
        if (activos.length > 0) setIdPlan(activos[0].id_plan);
      })
      .catch(() => {
        notify('error', 'No se pudieron cargar clientes y planes disponibles.');
      });
  }, [api, notify]);

  const selectedPlan = planes.find((p) => p.id_plan === Number(idPlan)) ?? null;
  const selectedCliente =
    clientes.find((c) => c.numero_documento === numeroDocumento.trim()) ?? null;

  const estimatedEndDate = useMemo(() => {
    if (!selectedPlan || !fechaInicio) return '—';
    const base = new Date(`${fechaInicio}T00:00:00`);
    if (Number.isNaN(base.getTime())) return '—';
    base.setDate(base.getDate() + Math.max(0, selectedPlan.duracion_dias - 1));
    return formatDate(base.toISOString().slice(0, 10));
  }, [selectedPlan, fechaInicio]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!numeroDocumento.trim() || idPlan === '') return;
    setSubmitting(true);
    try {
      await api.crearMembresia({
        numero_documento: numeroDocumento.trim(),
        id_plan: Number(idPlan),
        fecha_inicio: fechaInicio,
      });
      notify(
        'success',
        `Membresía registrada para ${
          selectedCliente ? formatFullName(selectedCliente) : numeroDocumento.trim()
        }. Quedará activa al registrar su pago.`
      );
      navigate('planes');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible crear la membresía.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SubFormShell
      backLabel="Volver a Planes y Membresías"
      onBack={() => navigate('planes')}
      moduleName="Planes y Membresías"
    >
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          CREAR MEMBRESÍA
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Asigna un plan activo a un cliente registrado. La vigencia y el valor se calculan
          automáticamente desde el plan seleccionado.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#FACC15]" />
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                DATOS DE LA MEMBRESÍA
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
              ASIGNACIÓN
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Cliente (documento) *
              </label>
              <input
                list="lista_clientes_membresia"
                type="text"
                value={numeroDocumento}
                onChange={(e) => setNumeroDocumento(e.target.value)}
                placeholder="Escribe o selecciona el documento del cliente..."
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
              <datalist id="lista_clientes_membresia">
                {clientes.map((c) => (
                  <option key={c.numero_documento} value={c.numero_documento}>
                    {formatFullName(c)}
                  </option>
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Plan *
                </label>
                <select
                  value={idPlan}
                  onChange={(e) => setIdPlan(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                >
                  {planes.map((p) => (
                    <option key={p.id_plan} value={p.id_plan}>
                      {p.nombre} — {formatCOP(p.precio)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Fecha de inicio *
                </label>
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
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
              <StatusBadge tone="accent" label="MEMBRESÍA" />
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Cliente</dt>
                <dd className="text-right text-[#F8FAFC]">
                  {selectedCliente
                    ? formatFullName(selectedCliente)
                    : numeroDocumento.trim() || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Plan</dt>
                <dd className="text-right text-[#F8FAFC]">
                  {selectedPlan?.nombre || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Fin estimado</dt>
                <dd className="font-mono text-[#F8FAFC]">{estimatedEndDate}</dd>
              </div>
            </dl>

            <div className="rounded-lg border border-[#2E3340] bg-[#0B0D10] p-4 flex items-center justify-between">
              <span className="text-xs text-[#A1A1AA]">Valor total</span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
                {selectedPlan ? formatCOP(selectedPlan.precio) : '$0'}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || planes.length === 0}
              className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Registrando...' : 'Registrar membresía'}
            </button>
          </div>
        </aside>
      </form>
    </SubFormShell>
  );
}
