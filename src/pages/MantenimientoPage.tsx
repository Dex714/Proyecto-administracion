import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Wrench } from 'lucide-react';
import { SubFormShell } from '@/src/components/AppShell';
import { DataStateWrapper, PageHeader, StatusBadge } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Empleado, Equipo, Mantenimiento } from '@/src/types/api';
import {
  formatCOP,
  formatDate,
  formatFullName,
  getComputedMaintenanceStatus,
  todayISO,
} from '@/src/utils/format';

export function MantenimientoPage() {
  const { api, navigate, deferredGlobalSearch } = useApp();

  const [mantenimientos, setMantenimientos] = useState<Mantenimiento[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [manRes, empRes] = await Promise.all([
        api.listarMantenimientos(),
        api.listarEmpleados(),
      ]);
      setMantenimientos(manRes);
      setEmpleados(empRes);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el historial de mantenimiento.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const empleadoMap = useMemo(() => {
    const map = new Map<number, Empleado>();
    for (const e of empleados) map.set(e.id_empleado, e);
    return map;
  }, [empleados]);

  const query = deferredGlobalSearch.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!query) return mantenimientos;
    return mantenimientos.filter((m) => {
      const emp = empleadoMap.get(m.id_empleado);
      const empName = emp ? formatFullName(emp).toLowerCase() : '';
      return (
        m.nombre_equipo.toLowerCase().includes(query) ||
        m.tipo_mantenimiento.toLowerCase().includes(query) ||
        (m.descripcion || '').toLowerCase().includes(query) ||
        empName.includes(query)
      );
    });
  }, [mantenimientos, empleadoMap, query]);

  return (
    <div>
      <PageHeader
        title="Mantenimiento de Equipos"
        description="Registra intervenciones preventivas o correctivas y consulta el historial técnico por equipo."
        action={
          <button
            type="button"
            onClick={() => navigate('mantenimiento_nuevo')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] transition-colors cursor-pointer"
          >
            <Wrench className="h-4 w-4" />
            Registrar mantenimiento
          </button>
        }
      />

      <DataStateWrapper
        loading={loading}
        error={error}
        isEmpty={!loading && !error && filtered.length === 0}
        emptyTitle="Sin mantenimientos registrados"
        emptyDescription="Programa o reporta una intervención preventiva o correctiva sobre un equipo."
        emptyAction={
          <button
            type="button"
            onClick={() => navigate('mantenimiento_nuevo')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] cursor-pointer"
          >
            <Wrench className="h-4 w-4" />
            Registrar mantenimiento
          </button>
        }
        onRetry={() => void loadData()}
      >
        <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
          <div className="border-b border-[#2E3340] px-5 py-4">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">
              Historial de Mantenimiento por Equipo
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#0B0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Equipo</th>
                  <th className="px-4 py-3.5 font-medium">Responsable</th>
                  <th className="px-4 py-3.5 font-medium">Fecha</th>
                  <th className="px-4 py-3.5 font-medium">Tipo / Descripción</th>
                  <th className="px-4 py-3.5 font-medium text-right">Costo</th>
                  <th className="px-4 py-3.5 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E3340]">
                {filtered.map((m) => {
                  const emp = empleadoMap.get(m.id_empleado);
                  const effectiveEstado = getComputedMaintenanceStatus(
                    m.fecha_mantenimiento
                  );
                  const tone =
                    effectiveEstado === 'finalizado'
                      ? 'success'
                      : effectiveEstado === 'en_proceso'
                        ? 'warning'
                        : 'accent';
                  const estadoLabel =
                    effectiveEstado === 'finalizado'
                      ? 'Finalizado'
                      : effectiveEstado === 'en_proceso'
                        ? 'En proceso'
                        : 'Programado';
                  return (
                    <tr key={m.id_mantenimiento} className="hover:bg-[#1C2029]">
                      <td className="px-4 py-3.5">
                        <span className="font-medium text-[#F8FAFC]">
                          {m.nombre_equipo}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-[#CBD5E1]">
                        {emp ? formatFullName(emp) : 'Personal asignado'}
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                        {formatDate(m.fecha_mantenimiento)}
                      </td>
                      <td className="px-4 py-3.5 text-[#F8FAFC]">
                        <span className="capitalize font-medium">
                          {m.tipo_mantenimiento}
                        </span>
                        {m.descripcion ? (
                          <span className="text-[#A1A1AA]"> · {m.descripcion}</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#FACC15]">
                        {formatCOP(m.costo)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={tone} label={estadoLabel} />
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

export function RegistroMantenimientoPage() {
  const { api, usuario, navigate, notify } = useApp();

  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);

  const [idEquipo, setIdEquipo] = useState<number | ''>('');
  const [tipo, setTipo] = useState<'preventivo' | 'correctivo'>('preventivo');
  const [idEmpleado, setIdEmpleado] = useState<number>(usuario?.id_empleado || 1);
  const [fecha, setFecha] = useState(todayISO());
  const [costo, setCosto] = useState('0');
  const [descripcion, setDescripcion] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const estado = getComputedMaintenanceStatus(fecha);

  useEffect(() => {
    Promise.all([api.listarEquipos(), api.listarEmpleados()])
      .then(([eqRes, empRes]) => {
        setEquipos(eqRes);
        if (eqRes.length > 0) setIdEquipo(eqRes[0].id_equipo);
        const activeEmp = empRes.filter((e) => e.estado === 'activo');
        setEmpleados(activeEmp);
        if (
          activeEmp.length > 0 &&
          !activeEmp.some((e) => e.id_empleado === idEmpleado)
        ) {
          setIdEmpleado(activeEmp[0].id_empleado);
        }
      })
      .catch(() => {
        notify('error', 'No se pudieron cargar los equipos o técnicos.');
      });
  }, [api, notify]);

  const selectedEmpleado =
    empleados.find((e) => e.id_empleado === Number(idEmpleado)) ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (idEquipo === '') return;
    setSubmitting(true);
    try {
      await api.crearMantenimiento({
        id_equipo: Number(idEquipo),
        id_empleado: Number(idEmpleado),
        fecha_mantenimiento: fecha,
        tipo_mantenimiento: tipo,
        descripcion: descripcion.trim() || null,
        costo: Number(costo || 0),
        estado,
      });
      notify('success', 'Orden de mantenimiento registrada correctamente.');
      navigate('mantenimiento');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError
          ? err.message
          : 'No fue posible registrar el mantenimiento.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SubFormShell
      backLabel="Volver a Mantenimiento"
      onBack={() => navigate('mantenimiento')}
      moduleName="Mantenimiento de Equipos"
    >
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          REGISTRAR MANTENIMIENTO
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Programa o documenta una intervención preventiva o correctiva sobre un equipo del
          gimnasio.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#FACC15]" />
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                DETALLE TÉCNICO
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
              MANTENIMIENTO
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Equipo intervenido *
              </label>
              <select
                value={idEquipo}
                onChange={(e) => setIdEquipo(Number(e.target.value))}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              >
                {equipos.map((eq) => (
                  <option key={eq.id_equipo} value={eq.id_equipo}>
                    {eq.nombre} ({eq.nombre_area})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Tipo de intervención *
                </label>
                <select
                  value={tipo}
                  onChange={(e) =>
                    setTipo(e.target.value as 'preventivo' | 'correctivo')
                  }
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                >
                  <option value="preventivo">Preventivo</option>
                  <option value="correctivo">Correctivo</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Responsable técnico *
                </label>
                <select
                  value={idEmpleado}
                  onChange={(e) => setIdEmpleado(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                >
                  {empleados.map((emp) => (
                    <option key={emp.id_empleado} value={emp.id_empleado}>
                      {formatFullName(emp)} — {emp.cargo}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Fecha de intervención *
                </label>
                <input
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
                <p className="mt-1 text-[11px] text-[#71717A]">
                  Estado automático: futura = Programado, hoy = En proceso, pasada = Finalizado.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Costo estimado / real (COP) *
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={costo}
                  onChange={(e) => setCosto(e.target.value)}
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Descripción del trabajo
              </label>
              <textarea
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Ej. Ajuste de tensión de banda, lubricación de rodillos y calibración de sensor."
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        <aside className="lg:col-span-1">
          <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                RESUMEN
              </h2>
              <StatusBadge tone="accent" label="ORDEN" />
            </div>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Tipo</dt>
                <dd className="capitalize text-[#FACC15] font-medium">{tipo}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Responsable</dt>
                <dd className="text-right text-[#F8FAFC]">
                  {selectedEmpleado ? formatFullName(selectedEmpleado) : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Estado</dt>
                <dd>
                  <StatusBadge
                    tone={
                      estado === 'finalizado'
                        ? 'success'
                        : estado === 'en_proceso'
                          ? 'warning'
                          : 'accent'
                    }
                    label={
                      estado === 'finalizado'
                        ? 'Finalizado'
                        : estado === 'en_proceso'
                          ? 'En proceso'
                          : 'Programado'
                    }
                  />
                </dd>
              </div>
            </dl>
            <div className="rounded-lg border border-[#2E3340] bg-[#0B0D10] p-4 flex items-center justify-between">
              <span className="text-xs text-[#A1A1AA]">Costo</span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
                {formatCOP(costo || 0)}
              </span>
            </div>
            <button
              type="submit"
              disabled={submitting || equipos.length === 0}
              className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Guardando...' : 'Guardar orden'}
            </button>
          </div>
        </aside>
      </form>
    </SubFormShell>
  );
}
