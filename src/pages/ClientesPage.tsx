import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Plus, Search, ShieldCheck } from 'lucide-react';
import {
  DataStateWrapper,
  DocTypeSelect,
  Modal,
  PageHeader,
  StatusBadge,
} from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Cliente, Membresia } from '@/src/types/api';
import {
  classifyMembershipWithPayment,
  formatCOP,
  formatDate,
  formatFullName,
} from '@/src/utils/format';
import {
  fetchMembershipPaymentSummary,
  isMembershipPaid,
} from '@/src/utils/payments';

export function ClientesPage() {
  const { api, tiposDocumento, deferredGlobalSearch, notify } = useApp();

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [membresias, setMembresias] = useState<Membresia[]>([]);
  const [paidTotals, setPaidTotals] = useState<Map<number, number>>(new Map());
  const [paymentKnown, setPaymentKnown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [localSearch, setLocalSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<'todos' | 'activo' | 'inactivo'>('todos');

  const [createOpen, setCreateOpen] = useState(false);
  const [idTipoDoc, setIdTipoDoc] = useState(1);
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [nombre1, setNombre1] = useState('');
  const [nombre2, setNombre2] = useState('');
  const [apellido1, setApellido1] = useState('');
  const [apellido2, setApellido2] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [detailCliente, setDetailCliente] = useState<Cliente | null>(null);
  const [derechoRutina, setDerechoRutina] = useState<boolean | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadClientes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cliRes, memRes] = await Promise.all([
        api.listarClientes(),
        api.listarMembresias(),
      ]);
      const summary = await fetchMembershipPaymentSummary(api, memRes, 500);
      setClientes(cliRes);
      setMembresias(memRes);
      setPaidTotals(summary.paidTotals);
      setPaymentKnown(summary.known);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo cargar el listado de clientes.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadClientes();
  }, [loadClientes]);

  const docTypeMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const td of tiposDocumento) m.set(td.id_tipo_documento, td.abreviatura);
    return m;
  }, [tiposDocumento]);

  const membershipStatusByDoc = useMemo(() => {
    const map = new Map<
      string,
      { paidActive: Membresia | null; pendingPayment: Membresia | null }
    >();
    for (const m of membresias) {
      if (m.estado !== 'activo') continue;
      const entry = map.get(m.documento_cliente) ?? {
        paidActive: null,
        pendingPayment: null,
      };
      const rowKnown = paymentKnown && paidTotals.has(m.id_membresia);
      const paid = !rowKnown || isMembershipPaid(m, paidTotals.get(m.id_membresia) ?? 0);
      if (paid && !entry.paidActive) {
        entry.paidActive = m;
      } else if (!paid && !entry.pendingPayment) {
        entry.pendingPayment = m;
      }
      map.set(m.documento_cliente, entry);
    }
    return map;
  }, [membresias, paidTotals, paymentKnown]);

  const combinedQuery = (localSearch || deferredGlobalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return clientes.filter((c) => {
      if (estadoFilter !== 'todos' && c.estado !== estadoFilter) return false;
      if (!combinedQuery) return true;
      const full = formatFullName(c).toLowerCase();
      return (
        c.numero_documento.toLowerCase().includes(combinedQuery) ||
        full.includes(combinedQuery)
      );
    });
  }, [clientes, estadoFilter, combinedQuery]);

  const handleOpenDetail = async (c: Cliente) => {
    setDetailCliente(c);
    setDerechoRutina(null);
    setDetailLoading(true);
    try {
      const [fresh, rutinaCheck] = await Promise.all([
        api.consultarCliente(c.numero_documento),
        api.verificarDerechoRutina(c.numero_documento).catch(() => null),
      ]);
      setDetailCliente(fresh);
      setDerechoRutina(rutinaCheck ? rutinaCheck.incluye_rutina : null);
    } catch {
      // Keep list row snapshot if detail lookup fails
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.crearCliente({
        numero_documento: numeroDocumento.trim(),
        id_tipo_documento: idTipoDoc,
        nombre1: nombre1.trim(),
        nombre2: nombre2.trim() || null,
        apellido1: apellido1.trim(),
        apellido2: apellido2.trim() || null,
      });
      notify('success', `Cliente ${nombre1.trim()} ${apellido1.trim()} registrado.`);
      setCreateOpen(false);
      setNumeroDocumento('');
      setNombre1('');
      setNombre2('');
      setApellido1('');
      setApellido2('');
      await loadClientes();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible registrar el cliente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const detailMemberships = detailCliente
    ? membresias.filter((m) => m.documento_cliente === detailCliente.numero_documento)
    : [];

  return (
    <div>
      <PageHeader
        title="Gestión de Clientes"
        description="Consulta de clientes registrados, estado de vigencia, membresías asociadas y derecho a rutina."
        action={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Registrar cliente
          </button>
        }
      />

      {/* Filter Toolbar */}
      <div className="mb-5 rounded-xl border border-[#2E3340] bg-[#161920] p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filtrar por documento o nombre completo..."
            className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] pl-9 pr-3.5 py-2 text-xs sm:text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
          />
        </div>
        <div className="flex items-center gap-2">
          {(['todos', 'activo', 'inactivo'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setEstadoFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                estadoFilter === st
                  ? 'bg-[#FACC15] text-[#0F1115]'
                  : 'border border-[#2E3340] bg-[#0B0D10] text-[#A1A1AA] hover:text-[#F8FAFC]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <DataStateWrapper
        loading={loading}
        error={error}
        isEmpty={!loading && !error && filtered.length === 0}
        emptyTitle="No se encontraron clientes"
        emptyDescription="Ajusta los filtros de búsqueda o registra el primer cliente del gimnasio."
        emptyAction={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Registrar cliente
          </button>
        }
        onRetry={() => void loadClientes()}
      >
        <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#0B0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Documento</th>
                  <th className="px-4 py-3.5 font-medium">Nombre completo</th>
                  <th className="px-4 py-3.5 font-medium">Fecha registro</th>
                  <th className="px-4 py-3 font-medium">Membresía activa</th>
                  <th className="px-4 py-3.5 font-medium">Estado</th>
                  <th className="px-4 py-3.5 font-medium text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E3340]">
                {filtered.map((c) => {
                  const memInfo = membershipStatusByDoc.get(c.numero_documento);
                  const mem = memInfo?.paidActive ?? null;
                  const pendingMem = memInfo?.pendingPayment ?? null;
                  const tipoAbbr = docTypeMap.get(c.id_tipo_documento);
                  return (
                    <tr key={c.numero_documento} className="hover:bg-[#1C2029]">
                      <td className="px-4 py-3.5 font-mono tabular-nums text-[#F8FAFC]">
                        {tipoAbbr ? (
                          <span className="text-[#A1A1AA] mr-1.5">{tipoAbbr}</span>
                        ) : null}
                        {c.numero_documento}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#F8FAFC]">
                        {formatFullName(c)}
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                        {formatDate(c.fecha_registro)}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {mem ? (
                          <span className="font-mono text-[#FACC15]">
                            Activa · hasta {formatDate(mem.fecha_fin)}
                          </span>
                        ) : pendingMem ? (
                          <span className="font-medium text-[#F59E0B]">
                            Pendiente de pago
                          </span>
                        ) : (
                          <span className="text-[#71717A]">Sin membresía activa</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          tone={c.estado === 'activo' ? 'success' : 'danger'}
                          label={c.estado === 'activo' ? 'Activo' : 'Inactivo'}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => void handleOpenDetail(c)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-1.5 text-xs text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Ver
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

      {/* Register Client Modal */}
      <Modal
        open={createOpen}
        title="Registrar nuevo cliente"
        subtitle="Ingresa el documento de identidad y nombres completos."
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                Tipo documento *
              </label>
              <DocTypeSelect value={idTipoDoc} onChange={setIdTipoDoc} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                Número documento *
              </label>
              <input
                type="text"
                maxLength={20}
                value={numeroDocumento}
                onChange={(e) => setNumeroDocumento(e.target.value)}
                placeholder="Ej. 1020304050"
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                Primer nombre *
              </label>
              <input
                type="text"
                maxLength={50}
                value={nombre1}
                onChange={(e) => setNombre1(e.target.value)}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                Segundo nombre
              </label>
              <input
                type="text"
                maxLength={50}
                value={nombre2}
                onChange={(e) => setNombre2(e.target.value)}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                Primer apellido *
              </label>
              <input
                type="text"
                maxLength={50}
                value={apellido1}
                onChange={(e) => setApellido1(e.target.value)}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                Segundo apellido
              </label>
              <input
                type="text"
                maxLength={50}
                value={apellido2}
                onChange={(e) => setApellido2(e.target.value)}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2 text-xs text-[#F8FAFC] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Guardando...' : 'Guardar cliente'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Client Detail Modal */}
      <Modal
        open={Boolean(detailCliente)}
        title={detailCliente ? formatFullName(detailCliente) : ''}
        subtitle={
          detailCliente ? `Documento: ${detailCliente.numero_documento}` : undefined
        }
        onClose={() => setDetailCliente(null)}
      >
        {detailCliente ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#2E3340] bg-[#0B0D10] p-4">
              <div>
                <p className="text-[#A1A1AA]">Estado</p>
                <div className="mt-1">
                  <StatusBadge
                    tone={detailCliente.estado === 'activo' ? 'success' : 'danger'}
                    label={detailCliente.estado === 'activo' ? 'Activo' : 'Inactivo'}
                  />
                </div>
              </div>
              <div>
                <p className="text-[#A1A1AA]">Fecha de registro</p>
                <p className="mt-1 font-mono text-[#F8FAFC]">
                  {formatDate(detailCliente.fecha_registro)}
                </p>
              </div>
              <div className="col-span-2 pt-2 border-t border-[#2E3340] flex items-center justify-between">
                <span className="text-[#A1A1AA] flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#FACC15]" />
                  Derecho a rutina personalizada
                </span>
                {detailLoading ? (
                  <span className="text-[#71717A]">Verificando...</span>
                ) : derechoRutina === null ? (
                  <span className="text-[#71717A]">No disponible</span>
                ) : (
                  <StatusBadge
                    tone={derechoRutina ? 'success' : 'neutral'}
                    label={derechoRutina ? 'Habilitado' : 'No incluido'}
                  />
                )}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-2">
                Historial de membresías ({detailMemberships.length})
              </h4>
              {detailMemberships.length === 0 ? (
                <p className="text-[#71717A]">Sin membresías registradas.</p>
              ) : (
                <div className="space-y-2">
                  {detailMemberships.map((m) => {
                    const rowKnown = paymentKnown && paidTotals.has(m.id_membresia);
                    const cls = classifyMembershipWithPayment(m.estado, m.fecha_fin, {
                      paymentKnown: rowKnown,
                      totalPagado: paidTotals.get(m.id_membresia) ?? 0,
                      valorTotal: m.valor,
                    });
                    return (
                      <div
                        key={m.id_membresia}
                        className="flex items-center justify-between rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2.5"
                      >
                        <div>
                          <p className="font-medium text-[#FACC15]">
                            Membresía registrada
                          </p>
                          <p className="text-[#A1A1AA] font-mono">
                            {formatDate(m.fecha_inicio)} — {formatDate(m.fecha_fin)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-semibold text-[#F8FAFC]">
                            {formatCOP(m.valor)}
                          </p>
                          <p className="text-[11px] text-[#A1A1AA]">{cls.label}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
