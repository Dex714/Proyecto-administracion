import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LogIn, LogOut, RefreshCw, UserCheck } from 'lucide-react';
import { DataStateWrapper, PageHeader, StatusBadge } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Asistencia, Cliente, Membresia } from '@/src/types/api';
import {
  classifyMembershipWithPayment,
  formatDate,
  formatDateTime,
  formatFullName,
} from '@/src/utils/format';
import { fetchMembershipPaymentSummary } from '@/src/utils/payments';

export function AsistenciasPage() {
  const { api, deferredGlobalSearch, notify } = useApp();

  const [asistencias, setAsistencias] = useState<Asistencia[]>([]);
  const [membresias, setMembresias] = useState<Membresia[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [paidTotals, setPaidTotals] = useState<Map<number, number>>(new Map());
  const [paymentKnown, setPaymentKnown] = useState(false);
  const [soloAbiertas, setSoloAbiertas] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [clientDocInput, setClientDocInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [asiRes, memRes, cliRes] = await Promise.all([
        api.listarAsistencias({ solo_abiertas: soloAbiertas }),
        api.listarMembresias(),
        api.listarClientes(),
      ]);
      const summary = await fetchMembershipPaymentSummary(api, memRes, 500);
      setAsistencias(asiRes);
      setMembresias(memRes);
      setClientes(cliRes);
      setPaidTotals(summary.paidTotals);
      setPaymentKnown(summary.known);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el control de asistencias.'
      );
    } finally {
      setLoading(false);
    }
  }, [api, soloAbiertas]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const memMap = useMemo(() => {
    const map = new Map<number, Membresia>();
    for (const m of membresias) map.set(m.id_membresia, m);
    return map;
  }, [membresias]);

  const clienteMap = useMemo(() => {
    const map = new Map<string, Cliente>();
    for (const c of clientes) map.set(c.numero_documento.toLowerCase(), c);
    return map;
  }, [clientes]);

  const classifyMem = useCallback(
    (m: Membresia) =>
      classifyMembershipWithPayment(m.estado, m.fecha_fin, {
        paymentKnown: paymentKnown && paidTotals.has(m.id_membresia),
        totalPagado: paidTotals.get(m.id_membresia) ?? 0,
        valorTotal: m.valor,
      }),
    [paidTotals, paymentKnown]
  );

  // Active, paid, and non-expired membership per client document (latest fecha_fin first)
  const activeMemByDoc = useMemo(() => {
    const map = new Map<string, Membresia>();
    const activeSorted = membresias
      .filter((m) => {
        const cls = classifyMem(m);
        return cls.key === 'activa' || cls.key === 'por_vencer';
      })
      .slice()
      .sort((a, b) => b.fecha_fin.localeCompare(a.fecha_fin));
    for (const m of activeSorted) {
      const key = m.documento_cliente.toLowerCase();
      if (!map.has(key)) map.set(key, m);
    }
    return map;
  }, [membresias, classifyMem]);

  const unpaidMemDocs = useMemo(() => {
    const set = new Set<string>();
    for (const m of membresias) {
      if (classifyMem(m).key === 'pendiente_pago') {
        set.add(m.documento_cliente.toLowerCase());
      }
    }
    return set;
  }, [membresias, classifyMem]);

  const expiredMemDocs = useMemo(() => {
    const set = new Set<string>();
    for (const m of membresias) {
      const k = classifyMem(m).key;
      if (k === 'vencida' || k === 'inactiva') {
        set.add(m.documento_cliente.toLowerCase());
      }
    }
    return set;
  }, [membresias, classifyMem]);

  // Only list clients with an active membership for check-in selection
  const clientOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: { documento: string; nombre: string; detalle: string }[] = [];

    for (const [, activeMem] of activeMemByDoc) {
      const key = activeMem.documento_cliente.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const cli = clienteMap.get(key);
      list.push({
        documento: activeMem.documento_cliente,
        nombre: cli
          ? formatFullName(cli)
          : `${activeMem.nombre_cliente} ${activeMem.apellido_cliente}`.trim(),
        detalle: `Membresía activa hasta ${formatDate(activeMem.fecha_fin)}`,
      });
    }

    return list;
  }, [activeMemByDoc, clienteMap]);

  const query = deferredGlobalSearch.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!query) return asistencias;
    return asistencias.filter((a) => {
      const mem = memMap.get(a.id_membresia);
      const cli = mem ? clienteMap.get(mem.documento_cliente.toLowerCase()) : undefined;
      const clientText = [
        mem?.nombre_cliente,
        mem?.apellido_cliente,
        mem?.documento_cliente,
        cli ? formatFullName(cli) : '',
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return clientText.includes(query);
    });
  }, [asistencias, memMap, clienteMap, query]);

  const getClientLabel = (doc: string, mem?: Membresia) => {
    const cli = clienteMap.get(doc.toLowerCase());
    if (cli) return formatFullName(cli);
    if (mem) return `${mem.nombre_cliente} ${mem.apellido_cliente}`.trim();
    return doc;
  };

  const handleEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = clientDocInput.trim();
    if (!doc) {
      notify('error', 'Ingresa o selecciona el documento del cliente.');
      return;
    }

    const docKey = doc.toLowerCase();
    const activeMem = activeMemByDoc.get(docKey);
    if (!activeMem) {
      if (unpaidMemDocs.has(docKey)) {
        notify(
          'error',
          'La membresía de este cliente está pendiente de pago y aún no se encuentra activa.'
        );
        return;
      }
      if (expiredMemDocs.has(docKey)) {
        notify(
          'error',
          'La membresía de este cliente se encuentra vencida o inactiva. No puede ingresar.'
        );
        return;
      }
      const clientExists =
        clienteMap.has(docKey) ||
        membresias.some((m) => m.documento_cliente.toLowerCase() === docKey);
      notify(
        'error',
        clientExists
          ? 'Solo pueden registrar entrada los clientes con una membresía activa.'
          : 'No se encontró un cliente registrado con ese documento.'
      );
      return;
    }

    const clientName = getClientLabel(doc, activeMem);
    setSubmitting(true);
    try {
      await api.registrarEntrada(activeMem.id_membresia);
      notify('success', `Entrada registrada para ${clientName}.`);
      setClientDocInput('');
      await loadData();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible registrar la entrada.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleExitByClient = async () => {
    const doc = clientDocInput.trim();
    if (!doc) {
      notify('error', 'Ingresa o selecciona el documento del cliente.');
      return;
    }

    const docKey = doc.toLowerCase();
    const openAttendance = asistencias.find((a) => {
      if (a.fecha_hora_salida !== null) return false;
      const mem = memMap.get(a.id_membresia);
      return mem?.documento_cliente.toLowerCase() === docKey;
    });

    const fallbackMem =
      activeMemByDoc.get(docKey) ||
      membresias.find((m) => m.documento_cliente.toLowerCase() === docKey);

    const targetMembershipId = openAttendance?.id_membresia ?? fallbackMem?.id_membresia;
    if (!targetMembershipId) {
      notify(
        'error',
        'No se encontró una asistencia abierta ni una membresía asociada para este cliente.'
      );
      return;
    }

    const mem = memMap.get(targetMembershipId) ?? fallbackMem;
    const clientName = getClientLabel(doc, mem);

    setSubmitting(true);
    try {
      await api.registrarSalida(targetMembershipId);
      notify('success', `Salida registrada para ${clientName}.`);
      setClientDocInput('');
      await loadData();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible registrar la salida.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleExitRow = async (idMembresia: number) => {
    const mem = memMap.get(idMembresia);
    const clientName = mem
      ? getClientLabel(mem.documento_cliente, mem)
      : 'el cliente';

    setSubmitting(true);
    try {
      await api.registrarSalida(idMembresia);
      notify('success', `Salida registrada para ${clientName}.`);
      if (
        mem &&
        clientDocInput.trim().toLowerCase() === mem.documento_cliente.toLowerCase()
      ) {
        setClientDocInput('');
      }
      await loadData();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible registrar la salida.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Control de Asistencias"
        description="Registro en tiempo real de ingresos y salidas mediante el documento del cliente."
        action={
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2E3340] bg-[#161920] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </button>
        }
      />

      {/* Quick Check-in / Check-out Bar */}
      <form
        onSubmit={handleEntry}
        className="rounded-xl border border-[#2E3340] bg-[#161920] p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4"
      >
        <div className="flex-1">
          <label
            htmlFor="asistencia_cliente_input"
            className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
          >
            Documento del cliente para registrar ingreso o salida *
          </label>
          <div className="relative">
            <UserCheck className="h-4 w-4 text-[#FACC15] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="asistencia_cliente_input"
              list="clientes_asistencia_list"
              type="text"
              value={clientDocInput}
              onChange={(e) => setClientDocInput(e.target.value)}
              placeholder="Documento del cliente o busca por nombre..."
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] pl-10 pr-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              required
            />
            <datalist id="clientes_asistencia_list">
              {clientOptions.map((opt) => (
                <option key={opt.documento} value={opt.documento}>
                  {opt.nombre} · {opt.detalle}
                </option>
              ))}
            </datalist>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            Registrar entrada
          </button>
          <button
            type="button"
            disabled={submitting || !clientDocInput.trim()}
            onClick={() => void handleExitByClient()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#F8FAFC] hover:bg-[#252A36] disabled:opacity-50 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Registrar salida
          </button>
        </div>
      </form>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoloAbiertas(false)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              !soloAbiertas
                ? 'bg-[#FACC15] text-[#0F1115]'
                : 'border border-[#2E3340] bg-[#161920] text-[#A1A1AA] hover:text-[#F8FAFC]'
            }`}
          >
            Historial completo
          </button>
          <button
            type="button"
            onClick={() => setSoloAbiertas(true)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              soloAbiertas
                ? 'bg-[#FACC15] text-[#0F1115]'
                : 'border border-[#2E3340] bg-[#161920] text-[#A1A1AA] hover:text-[#F8FAFC]'
            }`}
          >
            Solo abiertas (en sede)
          </button>
        </div>
        <span className="text-xs font-mono text-[#A1A1AA] tabular-nums">
          {filtered.length} registros
        </span>
      </div>

      <DataStateWrapper
        loading={loading}
        error={error}
        isEmpty={!loading && !error && filtered.length === 0}
        emptyTitle="Sin asistencias registradas"
        emptyDescription="Registra una entrada con el documento de un cliente con membresía activa para iniciar el control de aforo."
        onRetry={() => void loadData()}
      >
        <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#0B0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Cliente</th>
                  <th className="px-4 py-3.5 font-medium">Documento</th>
                  <th className="px-4 py-3.5 font-medium">Entrada</th>
                  <th className="px-4 py-3.5 font-medium">Salida</th>
                  <th className="px-4 py-3.5 font-medium">Estado</th>
                  <th className="px-4 py-3.5 font-medium text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E3340]">
                {filtered.map((a) => {
                  const mem = memMap.get(a.id_membresia);
                  const isOpen = a.fecha_hora_salida === null;
                  return (
                    <tr key={a.id} className="hover:bg-[#1C2029]">
                      <td className="px-4 py-3.5 font-medium text-[#F8FAFC]">
                        {mem ? getClientLabel(mem.documento_cliente, mem) : 'Cliente registrado'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#A1A1AA]">
                        {mem ? mem.documento_cliente : '—'}
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-[#F8FAFC]">
                        {formatDateTime(a.fecha_hora_entrada)}
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                        {a.fecha_hora_salida
                          ? formatDateTime(a.fecha_hora_salida)
                          : '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          tone={isOpen ? 'success' : 'neutral'}
                          label={isOpen ? 'En gimnasio' : 'Finalizada'}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {isOpen ? (
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => void handleExitRow(a.id_membresia)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-1.5 text-xs text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
                          >
                            <LogOut className="h-3.5 w-3.5 text-[#FACC15]" />
                            Marcar salida
                          </button>
                        ) : (
                          <span className="text-xs text-[#71717A]">Completada</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </DataStateWrapper>
    </div>
  );
}
