import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Receipt, Search } from 'lucide-react';
import { SubFormShell } from '@/src/components/AppShell';
import {
  DataStateWrapper,
  PageHeader,
  PaymentMethodSelect,
  StatusBadge,
} from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Membresia } from '@/src/types/api';
import { formatCOP, formatDate, toNumber } from '@/src/utils/format';
import {
  fetchAllPayments,
  fetchMembershipPaymentSummary,
  isMembershipPaid,
  type PagoConCliente,
} from '@/src/utils/payments';

export function PagosHistorialPage() {
  const { api, deferredGlobalSearch } = useApp();

  const [membresias, setMembresias] = useState<Membresia[]>([]);
  const [pagos, setPagos] = useState<PagoConCliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [localSearch, setLocalSearch] = useState('');
  const [selectedMemFilter, setSelectedMemFilter] = useState<string>('todas');

  const loadPagos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const memList = await api.listarMembresias();
      setMembresias(memList);

      const all = await fetchAllPayments(api, memList, 200);
      setPagos(all);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el historial de pagos.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadPagos();
  }, [loadPagos]);

  const query = (localSearch || deferredGlobalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return pagos.filter((p) => {
      if (
        selectedMemFilter !== 'todas' &&
        String(p.id_membresia) !== selectedMemFilter
      ) {
        return false;
      }
      if (!query) return true;
      return (
        p.clienteNombre.toLowerCase().includes(query) ||
        p.documentoCliente.toLowerCase().includes(query) ||
        p.metodo_pago.toLowerCase().includes(query)
      );
    });
  }, [pagos, selectedMemFilter, query]);

  const totalRecaudado = useMemo(
    () => filtered.reduce((acc, p) => acc + toNumber(p.valor), 0),
    [filtered]
  );

  return (
    <div>
      <PageHeader
        title="Pagos e Historial"
        description="Registro cronológico de abonos y pagos efectuados sobre membresías."
      />

      <div className="mb-5 rounded-xl border border-[#2E3340] bg-[#161920] p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Buscar por cliente, documento o método..."
            className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] pl-9 pr-3.5 py-2 text-xs sm:text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedMemFilter}
            onChange={(e) => setSelectedMemFilter(e.target.value)}
            className="rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
          >
            <option value="todas">Todas las membresías</option>
            {membresias.map((m) => (
              <option key={m.id_membresia} value={String(m.id_membresia)}>
                {m.nombre_cliente} {m.apellido_cliente} ({m.documento_cliente}) ·{' '}
                {formatDate(m.fecha_inicio)} - {formatDate(m.fecha_fin)}
              </option>
            ))}
          </select>

          <div className="rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2 text-xs">
            <span className="text-[#A1A1AA] mr-2">Total filtrado:</span>
            <span className="font-mono font-bold tabular-nums text-[#FACC15]">
              {formatCOP(totalRecaudado)}
            </span>
          </div>
        </div>
      </div>

      <DataStateWrapper
        loading={loading}
        error={error}
        isEmpty={!loading && !error && filtered.length === 0}
        emptyTitle="Sin pagos registrados"
        emptyDescription="Los pagos aparecen aquí cuando se registran desde Planes y Membresías sobre un cliente con membresía pendiente de pago."
        onRetry={() => void loadPagos()}
      >
        <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#0B0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Cliente</th>
                  <th className="px-4 py-3.5 font-medium">Documento</th>
                  <th className="px-4 py-3.5 font-medium">Fecha</th>
                  <th className="px-4 py-3.5 font-medium">Método</th>
                  <th className="px-4 py-3.5 font-medium text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E3340]">
                {filtered.map((p) => (
                  <tr key={p.id_pago} className="hover:bg-[#1C2029]">
                    <td className="px-4 py-3.5 font-medium text-[#F8FAFC]">
                      {p.clienteNombre}
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                      {p.documentoCliente}
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                      {formatDate(p.fecha)}
                    </td>
                    <td className="px-4 py-3.5 text-[#CBD5E1]">{p.metodo_pago}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-[#FACC15]">
                      {formatCOP(p.valor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </DataStateWrapper>
    </div>
  );
}

export function RegistroPagoPage({
  preselectedMembershipId,
  onClearPreselection,
}: {
  preselectedMembershipId: number | null;
  onClearPreselection?: () => void;
}) {
  const { api, metodosPago, navigate, notify } = useApp();

  const [membresias, setMembresias] = useState<Membresia[]>([]);
  const [paidTotals, setPaidTotals] = useState<Map<number, number>>(new Map());
  const [paymentKnown, setPaymentKnown] = useState(false);
  const [loadingMems, setLoadingMems] = useState(true);
  const [idMembresia, setIdMembresia] = useState<number | ''>(
    preselectedMembershipId ?? ''
  );
  const [idMetodoPago, setIdMetodoPago] = useState<number>(1);
  const [valor, setValor] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingMems(true);
    api
      .listarMembresias()
      .then(async (list) => {
        if (cancelled) return;
        const summary = await fetchMembershipPaymentSummary(api, list, 500);
        if (cancelled) return;

        setMembresias(list);
        setPaidTotals(summary.paidTotals);
        setPaymentKnown(summary.known);

        const pendingList = list.filter((m) => {
          if (m.estado === 'inactivo') return false;
          if (!summary.known || !summary.paidTotals.has(m.id_membresia)) return true;
          return !isMembershipPaid(m, summary.paidTotals.get(m.id_membresia) ?? 0);
        });

        const target =
          (preselectedMembershipId &&
            pendingList.find((m) => m.id_membresia === preselectedMembershipId)) ||
          pendingList[0];

        if (target) {
          const alreadyPaid = summary.paidTotals.get(target.id_membresia) ?? 0;
          const remaining = Math.max(0, toNumber(target.valor) - alreadyPaid);
          setIdMembresia(target.id_membresia);
          setValor(String(remaining > 0 ? remaining : toNumber(target.valor)));
        } else {
          setIdMembresia('');
          setValor('');
        }
      })
      .catch(() => {
        if (!cancelled) notify('error', 'No se pudieron cargar las membresías.');
      })
      .finally(() => {
        if (!cancelled) setLoadingMems(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, preselectedMembershipId, notify]);

  const unpaidMemberships = useMemo(() => {
    return membresias.filter((m) => {
      if (m.estado === 'inactivo') return false;
      if (!paymentKnown || !paidTotals.has(m.id_membresia)) return true;
      return !isMembershipPaid(m, paidTotals.get(m.id_membresia) ?? 0);
    });
  }, [membresias, paidTotals, paymentKnown]);

  const selectedMembresia =
    unpaidMemberships.find((m) => m.id_membresia === Number(idMembresia)) ?? null;

  const selectedMethodName =
    metodosPago.find((mp) => mp.id_metodo_pago === idMetodoPago)?.metodo_pago ||
    'Método seleccionado';

  const handleMembershipChange = (newId: number) => {
    setIdMembresia(newId);
    const found = unpaidMemberships.find((m) => m.id_membresia === newId);
    if (found) {
      const alreadyPaid = paidTotals.get(found.id_membresia) ?? 0;
      const remaining = Math.max(0, toNumber(found.valor) - alreadyPaid);
      setValor(String(remaining > 0 ? remaining : toNumber(found.valor)));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (idMembresia === '' || Number(valor) <= 0 || !selectedMembresia) return;
    setSubmitting(true);
    try {
      await api.registrarPago({
        id_membresia: Number(idMembresia),
        id_metodo_pago: idMetodoPago,
        valor: Number(valor),
      });
      notify('success', 'Pago registrado correctamente.');
      const cameFromMembership = preselectedMembershipId !== null;
      onClearPreselection?.();
      navigate(cameFromMembership ? 'planes' : 'pagos');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible registrar el pago.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    const cameFromMembership = preselectedMembershipId !== null;
    onClearPreselection?.();
    navigate(cameFromMembership ? 'planes' : 'pagos');
  };

  return (
    <SubFormShell
      backLabel={
        preselectedMembershipId !== null
          ? 'Volver a Planes y Membresías'
          : 'Volver a Pagos e Historial'
      }
      onBack={handleBack}
      moduleName="Pagos e Historial"
    >
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          REGISTRAR PAGO
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Registra un pago asociado a una membresía pendiente con su método de pago correspondiente.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[#FACC15]" />
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                DETALLE DEL PAGO
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
              RECAUDO
            </span>
          </div>

          {!loadingMems && unpaidMemberships.length === 0 ? (
            <p className="rounded-lg border border-[#22C55E]/40 bg-[#14532D]/20 px-4 py-3 text-xs text-[#86EFAC]">
              Todas las membresías activas ya se encuentran pagadas en su totalidad.
            </p>
          ) : null}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Membresía pendiente *
              </label>
              <select
                value={idMembresia}
                onChange={(e) => handleMembershipChange(Number(e.target.value))}
                disabled={loadingMems || unpaidMemberships.length === 0}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              >
                {loadingMems ? (
                  <option value="">Cargando membresías...</option>
                ) : unpaidMemberships.length === 0 ? (
                  <option value="">No hay membresías pendientes de pago</option>
                ) : (
                  unpaidMemberships.map((m) => {
                    const alreadyPaid = paidTotals.get(m.id_membresia) ?? 0;
                    const remaining = Math.max(0, toNumber(m.valor) - alreadyPaid);
                    return (
                      <option key={m.id_membresia} value={m.id_membresia}>
                        {m.nombre_cliente} {m.apellido_cliente} ({m.documento_cliente}) ·{' '}
                        Vigencia {formatDate(m.fecha_fin)} —{' '}
                        {alreadyPaid > 0
                          ? `Saldo ${formatCOP(remaining)}`
                          : formatCOP(m.valor)}
                      </option>
                    );
                  })
                )}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Método de pago *
                </label>
                <PaymentMethodSelect
                  value={idMetodoPago}
                  onChange={setIdMetodoPago}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Valor a pagar (COP) *
                </label>
                <input
                  type="number"
                  min={0.01}
                  step="any"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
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
              <StatusBadge tone="accent" label="PAGO" />
            </div>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Cliente</dt>
                <dd className="text-right text-[#F8FAFC]">
                  {selectedMembresia
                    ? `${selectedMembresia.nombre_cliente} ${selectedMembresia.apellido_cliente}`
                    : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Vigencia</dt>
                <dd className="font-mono text-[#F8FAFC]">
                  {selectedMembresia
                    ? `${formatDate(selectedMembresia.fecha_inicio)} — ${formatDate(
                        selectedMembresia.fecha_fin
                      )}`
                    : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Método</dt>
                <dd className="text-right text-[#F8FAFC]">{selectedMethodName}</dd>
              </div>
            </dl>
            <div className="rounded-lg border border-[#2E3340] bg-[#0B0D10] p-4 flex items-center justify-between">
              <span className="text-xs text-[#A1A1AA]">Total a registrar</span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
                {formatCOP(valor || 0)}
              </span>
            </div>
            <button
              type="submit"
              disabled={submitting || loadingMems || unpaidMemberships.length === 0}
              className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Registrando...' : 'Confirmar pago'}
            </button>
          </div>
        </aside>
      </form>
    </SubFormShell>
  );
}
