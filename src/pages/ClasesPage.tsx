import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Plus, UserPlus, Users } from 'lucide-react';
import { SubFormShell } from '@/src/components/AppShell';
import { DataStateWrapper, Modal, PageHeader, StatusBadge } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { ClaseGrupal, ClaseInscrito, Cliente, Empleado } from '@/src/types/api';
import {
  formatDate,
  formatDateTime,
  formatFullName,
  formatTime,
  getEffectiveClassStatus,
  toDateTimeLocalInput,
} from '@/src/utils/format';

export function ClasesPage() {
  const { api, navigate, deferredGlobalSearch, notify } = useApp();

  const [clases, setClases] = useState<ClaseGrupal[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [enrollClass, setEnrollClass] = useState<ClaseGrupal | null>(null);
  const [docCliente, setDocCliente] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  const [viewAttendeesClass, setViewAttendeesClass] = useState<ClaseGrupal | null>(null);
  const [inscritos, setInscritos] = useState<ClaseInscrito[]>([]);
  const [loadingInscritos, setLoadingInscritos] = useState(false);

  const loadClases = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [claRes, cliRes] = await Promise.all([
        api.listarClases(),
        api.listarClientes(),
      ]);
      setClases(claRes);
      setClientes(cliRes.filter((c) => c.estado === 'activo'));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar las clases grupales.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  const [, setClockTick] = useState(0);

  useEffect(() => {
    void loadClases();
  }, [loadClases]);

  useEffect(() => {
    const id = window.setInterval(() => setClockTick((t) => t + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  const query = deferredGlobalSearch.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!query) return clases;
    return clases.filter(
      (c) =>
        c.nombre.toLowerCase().includes(query) ||
        c.empleado_responsable.toLowerCase().includes(query)
    );
  }, [clases, query]);

  const openAttendees = async (clase: ClaseGrupal) => {
    setViewAttendeesClass(clase);
    setLoadingInscritos(true);
    try {
      const list = await api.listarInscritosClase(clase.id_clase);
      setInscritos(list);
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No se pudieron consultar los inscritos.'
      );
      setInscritos([]);
    } finally {
      setLoadingInscritos(false);
    }
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollClass || !docCliente.trim()) return;
    setEnrolling(true);
    try {
      await api.inscribirClienteClase(enrollClass.id_clase, docCliente.trim());
      notify('success', `Cliente inscrito en ${enrollClass.nombre}.`);
      setEnrollClass(null);
      setDocCliente('');
      await loadClases();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible realizar la inscripción.'
      );
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Clases Grupales"
        description="Programación de sesiones grupales, control de cupos máximos e inscripción de clientes."
        action={
          <button
            type="button"
            onClick={() => navigate('clases_nueva')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Programar clase
          </button>
        }
      />

      <DataStateWrapper
        loading={loading}
        error={error}
        isEmpty={!loading && !error && filtered.length === 0}
        emptyTitle="No hay clases programadas"
        emptyDescription="Programa la primera clase grupal asignando un instructor y capacidad máxima."
        emptyAction={
          <button
            type="button"
            onClick={() => navigate('clases_nueva')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Programar clase
          </button>
        }
        onRetry={() => void loadClases()}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((clase) => {
            const pct = Math.min(
              100,
              Math.round((clase.inscritos / Math.max(1, clase.capacidad_maxima)) * 100)
            );
            const disponibles = Math.max(0, clase.capacidad_maxima - clase.inscritos);
            const effectiveEstado = getEffectiveClassStatus(clase);
            const statusTone =
              effectiveEstado === 'programada'
                ? 'success'
                : effectiveEstado === 'en_curso'
                  ? 'accent'
                  : 'neutral';

            return (
              <div
                key={clase.id_clase}
                className="rounded-xl border border-[#2E3340] bg-[#161920] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-xl font-bold uppercase tracking-tight text-[#F8FAFC]">
                      {clase.nombre}
                    </h3>
                    <StatusBadge
                      tone={statusTone}
                      label={
                        effectiveEstado === 'programada'
                          ? 'Programada'
                          : effectiveEstado === 'en_curso'
                            ? 'En curso'
                            : 'Finalizada'
                      }
                    />
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-[#A1A1AA]">
                    <p className="font-mono tabular-nums text-[#FACC15]">
                      {formatDateTime(clase.fecha_hora_inicio)} —{' '}
                      {formatTime(clase.fecha_hora_fin)}
                    </p>
                    <p>Instructor: {clase.empleado_responsable}</p>
                    {clase.descripcion ? (
                      <p className="pt-1 text-[#CBD5E1]">{clase.descripcion}</p>
                    ) : null}
                  </div>

                  <div className="mt-4">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#A1A1AA]">Ocupación</span>
                      <span className="font-mono tabular-nums text-[#F8FAFC]">
                        {clase.inscritos} / {clase.capacidad_maxima} ({disponibles} libres)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0B0D10] overflow-hidden">
                      <div
                        className={`h-full ${
                          disponibles === 0 ? 'bg-[#EF4444]' : 'bg-[#FACC15]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#2E3340]">
                  <button
                    type="button"
                    onClick={() => void openAttendees(clase)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Inscritos ({clase.inscritos})
                  </button>
                  <button
                    type="button"
                    disabled={effectiveEstado !== 'programada' || disponibles === 0}
                    onClick={() => setEnrollClass(clase)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FACC15] px-3 py-2 text-xs font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Inscribir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </DataStateWrapper>

      {/* Enroll Client Modal */}
      <Modal
        open={Boolean(enrollClass)}
        title={enrollClass ? `Inscribir en ${enrollClass.nombre}` : ''}
        subtitle="El sistema valida que el cliente esté activo y que exista cupo disponible."
        onClose={() => {
          setEnrollClass(null);
          setDocCliente('');
        }}
      >
        <form onSubmit={handleEnroll} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
              Documento del cliente *
            </label>
            <input
              list="clientes_inscribir_clase"
              type="text"
              value={docCliente}
              onChange={(e) => setDocCliente(e.target.value)}
              placeholder="Escribe o selecciona el documento..."
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              required
            />
            <datalist id="clientes_inscribir_clase">
              {clientes.map((c) => (
                <option key={c.numero_documento} value={c.numero_documento}>
                  {formatFullName(c)}
                </option>
              ))}
            </datalist>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEnrollClass(null)}
              className="rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2 text-xs text-[#F8FAFC] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enrolling}
              className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {enrolling ? 'Inscribiendo...' : 'Confirmar inscripción'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Attendees Modal */}
      <Modal
        open={Boolean(viewAttendeesClass)}
        title={viewAttendeesClass ? `Inscritos · ${viewAttendeesClass.nombre}` : ''}
        subtitle={
          viewAttendeesClass
            ? `Capacidad: ${viewAttendeesClass.inscritos} / ${viewAttendeesClass.capacidad_maxima}`
            : undefined
        }
        onClose={() => setViewAttendeesClass(null)}
      >
        {loadingInscritos ? (
          <div className="space-y-2">
            <div className="h-10 rounded-lg bg-[#0B0D10] animate-pulse" />
            <div className="h-10 rounded-lg bg-[#0B0D10] animate-pulse" />
          </div>
        ) : inscritos.length === 0 ? (
          <p className="text-xs text-[#A1A1AA]">
            Aún no hay clientes inscritos en esta clase.
          </p>
        ) : (
          <div className="space-y-2">
            {inscritos.map((ins) => (
              <div
                key={ins.numero_documento}
                className="flex items-center justify-between rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-medium text-[#F8FAFC]">
                    {formatFullName(ins)}
                  </p>
                  <p className="font-mono text-[#A1A1AA]">
                    {ins.numero_documento} · Inscrito {formatDate(ins.fecha_inscripcion)}
                  </p>
                </div>
                <StatusBadge
                  tone={ins.estado === 'inscrito' ? 'success' : 'neutral'}
                  label={ins.estado === 'inscrito' ? 'Inscrito' : 'Cancelado'}
                />
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

export function RegistroClasePage() {
  const { api, navigate, notify } = useApp();

  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [nombre, setNombre] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [capacidad, setCapacidad] = useState('20');
  const [idEmpleado, setIdEmpleado] = useState<number | ''>('');
  const [descripcion, setDescripcion] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .listarEmpleados()
      .then((list) => {
        const active = list.filter((e) => e.estado === 'activo');
        setEmpleados(active);
        if (active.length > 0) setIdEmpleado(active[0].id_empleado);
      })
      .catch(() => {
        notify('error', 'No se pudo cargar el listado de instructores.');
      });
  }, [api, notify]);

  const selectedInstructor =
    empleados.find((e) => e.id_empleado === Number(idEmpleado)) ?? null;

  const minDateTime = toDateTimeLocalInput();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (idEmpleado === '') return;

    const currentMin = toDateTimeLocalInput();
    const startMs = new Date(fechaInicio).getTime();
    const endMs = new Date(fechaFin).getTime();

    if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
      notify('error', 'Selecciona fechas y horas válidas para la clase.');
      return;
    }
    if (fechaInicio < currentMin) {
      notify('error', 'No se pueden programar clases en fechas u horas pasadas.');
      return;
    }
    if (endMs <= startMs) {
      notify(
        'error',
        'La fecha y hora de finalización debe ser posterior a la de inicio.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await api.crearClase({
        nombre: nombre.trim(),
        fecha_hora_inicio: fechaInicio,
        fecha_hora_fin: fechaFin,
        capacidad_maxima: Number(capacidad),
        descripcion: descripcion.trim() || null,
        id_empleado: Number(idEmpleado),
      });
      notify('success', `Clase '${nombre.trim()}' programada correctamente.`);
      navigate('clases');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible programar la clase.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SubFormShell
      backLabel="Volver a Clases Grupales"
      onBack={() => navigate('clases')}
      moduleName="Clases Grupales"
    >
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          PROGRAMAR CLASE GRUPAL
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Define horario, instructor responsable y límite de cupos para una nueva sesión.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#FACC15]" />
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                DATOS DE LA SESIÓN
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
              CLASE
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Nombre de la clase *
              </label>
              <input
                type="text"
                maxLength={80}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. HIIT Metabólico Nocturno"
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Fecha y hora de inicio *
                </label>
                <input
                  type="datetime-local"
                  min={minDateTime}
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Fecha y hora de finalización *
                </label>
                <input
                  type="datetime-local"
                  min={fechaInicio || minDateTime}
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Instructor responsable *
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
                  Capacidad máxima *
                </label>
                <input
                  type="number"
                  min={1}
                  value={capacidad}
                  onChange={(e) => setCapacidad(e.target.value)}
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Descripción (opcional)
              </label>
              <textarea
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Nivel recomendado, implementos o enfoque de la sesión..."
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
              <StatusBadge tone="accent" label="PROGRAMADA" />
            </div>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Clase</dt>
                <dd className="text-right text-[#F8FAFC]">{nombre.trim() || '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Instructor</dt>
                <dd className="text-right text-[#F8FAFC]">
                  {selectedInstructor ? formatFullName(selectedInstructor) : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Cupos</dt>
                <dd className="font-mono text-[#FACC15]">{capacidad || 0}</dd>
              </div>
            </dl>
            <button
              type="submit"
              disabled={submitting || empleados.length === 0}
              className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Guardando...' : 'Programar clase'}
            </button>
          </div>
        </aside>
      </form>
    </SubFormShell>
  );
}
