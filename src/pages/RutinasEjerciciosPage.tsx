import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Dumbbell, Edit2, Eye, Plus, Trash2 } from 'lucide-react';
import { SubFormShell } from '@/src/components/AppShell';
import { DataStateWrapper, Modal, PageHeader, StatusBadge } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type {
  Cliente,
  Ejercicio,
  Empleado,
  Rutina,
  RutinaEjercicioItem,
} from '@/src/types/api';
import { formatDate, formatFullName } from '@/src/utils/format';

export function RutinasEjerciciosPage() {
  const { api, navigate, deferredGlobalSearch, notify } = useApp();

  const [tab, setTab] = useState<'rutinas' | 'ejercicios'>('rutinas');
  const [rutinas, setRutinas] = useState<Rutina[]>([]);
  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [grupoFilter, setGrupoFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedRutina, setSelectedRutina] = useState<Rutina | null>(null);

  // Exercise Create/Edit Modal
  const [ejModalOpen, setEjModalOpen] = useState(false);
  const [editingEj, setEditingEj] = useState<Ejercicio | null>(null);
  const [ejNombre, setEjNombre] = useState('');
  const [ejDesc, setEjDesc] = useState('');
  const [ejGrupos, setEjGrupos] = useState('');
  const [ejInstrucciones, setEjInstrucciones] = useState('');
  const [ejSubmitting, setEjSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rutRes, ejRes, cliRes, empRes] = await Promise.all([
        api.listarRutinas(),
        api.listarEjercicios(),
        api.listarClientes(),
        api.listarEmpleados(),
      ]);
      setRutinas(rutRes);
      setEjercicios(ejRes);
      setClientes(cliRes);
      setEmpleados(empRes);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar la información de rutinas y ejercicios.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const clienteMap = useMemo(() => {
    const m = new Map<string, Cliente>();
    for (const c of clientes) m.set(c.numero_documento, c);
    return m;
  }, [clientes]);

  const empleadoMap = useMemo(() => {
    const m = new Map<number, Empleado>();
    for (const e of empleados) m.set(e.id_empleado, e);
    return m;
  }, [empleados]);

  const ejercicioMap = useMemo(() => {
    const m = new Map<string, Ejercicio>();
    for (const e of ejercicios) m.set(e.id, e);
    return m;
  }, [ejercicios]);

  const allMuscleGroups = useMemo(() => {
    const set = new Set<string>();
    for (const e of ejercicios) {
      for (const g of e.grupo_muscular) set.add(g);
    }
    return Array.from(set).sort();
  }, [ejercicios]);

  const query = deferredGlobalSearch.trim().toLowerCase();

  const filteredRutinas = useMemo(() => {
    if (!query) return rutinas;
    return rutinas.filter((r) => {
      const cli = clienteMap.get(r.numero_documento);
      const cliName = cli ? formatFullName(cli).toLowerCase() : '';
      return (
        r.nombre.toLowerCase().includes(query) ||
        r.numero_documento.toLowerCase().includes(query) ||
        cliName.includes(query)
      );
    });
  }, [rutinas, clienteMap, query]);

  const filteredEjercicios = useMemo(() => {
    return ejercicios.filter((e) => {
      if (grupoFilter && !e.grupo_muscular.includes(grupoFilter)) return false;
      if (!query) return true;
      return (
        e.nombre.toLowerCase().includes(query) ||
        e.grupo_muscular.some((g) => g.toLowerCase().includes(query))
      );
    });
  }, [ejercicios, grupoFilter, query]);

  const openNewExercise = () => {
    setEditingEj(null);
    setEjNombre('');
    setEjDesc('');
    setEjGrupos('');
    setEjInstrucciones('');
    setEjModalOpen(true);
  };

  const openEditExercise = (ej: Ejercicio) => {
    setEditingEj(ej);
    setEjNombre(ej.nombre);
    setEjDesc(ej.descripcion);
    setEjGrupos(ej.grupo_muscular.join(', '));
    setEjInstrucciones(ej.instrucciones.join('\n'));
    setEjModalOpen(true);
  };

  const handleSaveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    const grupos = ejGrupos
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (grupos.length === 0) {
      notify('error', 'Indica al menos un grupo muscular.');
      return;
    }
    const instrucciones = ejInstrucciones
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    setEjSubmitting(true);
    try {
      if (editingEj) {
        await api.actualizarEjercicio(editingEj.id, {
          nombre: ejNombre.trim(),
          descripcion: ejDesc.trim(),
          grupo_muscular: grupos,
          instrucciones,
        });
        notify('success', 'Ejercicio actualizado.');
      } else {
        await api.crearEjercicio({
          nombre: ejNombre.trim(),
          descripcion: ejDesc.trim(),
          grupo_muscular: grupos,
          imagenes: [],
          instrucciones,
        });
        notify('success', 'Ejercicio agregado al catálogo.');
      }
      setEjModalOpen(false);
      await loadData();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No se pudo guardar el ejercicio.'
      );
    } finally {
      setEjSubmitting(false);
    }
  };

  const handleDeleteExercise = async (ej: Ejercicio) => {
    try {
      await api.eliminarEjercicio(ej.id);
      notify('success', `Ejercicio '${ej.nombre}' eliminado.`);
      await loadData();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible eliminar el ejercicio.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rutinas y Ejercicios"
        description="Planes de entrenamiento asignados a clientes y catálogo maestro de ejercicios."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openNewExercise}
              className="inline-flex items-center gap-2 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#FACC15]" />
              Nuevo ejercicio
            </button>
            <button
              type="button"
              onClick={() => navigate('rutinas_nueva')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Crear rutina
            </button>
          </div>
        }
      />

      {/* Tabs + Muscle Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('rutinas')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'rutinas'
                ? 'bg-[#FACC15] text-[#0F1115]'
                : 'border border-[#2E3340] bg-[#161920] text-[#A1A1AA] hover:text-[#F8FAFC]'
            }`}
          >
            Rutinas asignadas ({filteredRutinas.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ejercicios')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'ejercicios'
                ? 'bg-[#FACC15] text-[#0F1115]'
                : 'border border-[#2E3340] bg-[#161920] text-[#A1A1AA] hover:text-[#F8FAFC]'
            }`}
          >
            Catálogo de ejercicios ({filteredEjercicios.length})
          </button>
        </div>

        {tab === 'ejercicios' ? (
          <select
            value={grupoFilter}
            onChange={(e) => setGrupoFilter(e.target.value)}
            className="rounded-lg border border-[#2E3340] bg-[#161920] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
          >
            <option value="">Todos los grupos musculares</option>
            {allMuscleGroups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <DataStateWrapper
        loading={loading}
        error={error}
        isEmpty={
          !loading &&
          !error &&
          (tab === 'rutinas'
            ? filteredRutinas.length === 0
            : filteredEjercicios.length === 0)
        }
        emptyTitle={
          tab === 'rutinas'
            ? 'No hay rutinas asignadas'
            : 'No hay ejercicios en el catálogo'
        }
        emptyDescription={
          tab === 'rutinas'
            ? 'Crea una rutina seleccionando un cliente activo y ejercicios del catálogo.'
            : 'Agrega ejercicios al catálogo para poder asignarlos a las rutinas.'
        }
        onRetry={() => void loadData()}
      >
        {tab === 'rutinas' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredRutinas.map((rut) => {
              const cli = clienteMap.get(rut.numero_documento);
              const emp = empleadoMap.get(rut.id_empleado);
              const activeRoutineExercises = rut.ejercicios.filter((item) =>
                ejercicioMap.has(item.id_ejercicio)
              );
              return (
                <div
                  key={rut.id}
                  className="rounded-xl border border-[#2E3340] bg-[#161920] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-xl font-bold uppercase tracking-tight text-[#F8FAFC]">
                        {rut.nombre}
                      </h3>
                      <StatusBadge
                        tone="accent"
                        label={`${activeRoutineExercises.length} ejercicios`}
                      />
                    </div>
                    <dl className="mt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <dt className="text-[#A1A1AA]">Cliente</dt>
                        <dd className="text-[#F8FAFC] font-medium">
                          {cli ? formatFullName(cli) : rut.numero_documento}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#A1A1AA]">Documento</dt>
                        <dd className="font-mono text-[#A1A1AA]">
                          {rut.numero_documento}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#A1A1AA]">Entrenador</dt>
                        <dd className="text-[#CBD5E1]">
                          {emp ? formatFullName(emp) : 'Entrenador asignado'}
                        </dd>
                      </div>
                      {rut.fecha_creacion ? (
                        <div className="flex justify-between">
                          <dt className="text-[#A1A1AA]">Creación</dt>
                          <dd className="font-mono text-[#A1A1AA]">
                            {formatDate(rut.fecha_creacion)}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedRutina(rut)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#FACC15]" />
                    Ver detalle de ejercicios
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredEjercicios.map((ej) => (
              <div
                key={ej.id}
                className="rounded-xl border border-[#2E3340] bg-[#161920] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <h3 className="text-base font-semibold text-[#F8FAFC]">
                    {ej.nombre}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#FACC15]">
                    {ej.grupo_muscular.join(' · ')}
                  </p>
                  <p className="mt-2.5 text-xs text-[#A1A1AA] leading-relaxed">
                    {ej.descripcion}
                  </p>
                  {ej.instrucciones.length > 0 ? (
                    <ul className="mt-3 space-y-1 text-[11px] text-[#CBD5E1] list-disc list-inside">
                      {ej.instrucciones.slice(0, 3).map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#2E3340]">
                  <button
                    type="button"
                    onClick={() => openEditExercise(ej)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-1.5 text-xs text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
                  >
                    <Edit2 className="h-3 w-3" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteExercise(ej)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/40 bg-[#7F1D1D]/20 px-3 py-1.5 text-xs text-[#FECACA] hover:bg-[#7F1D1D]/40 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DataStateWrapper>

      {/* Routine Detail Modal */}
      <Modal
        open={Boolean(selectedRutina)}
        title={selectedRutina ? selectedRutina.nombre : ''}
        subtitle={
          selectedRutina
            ? `Cliente documento: ${selectedRutina.numero_documento}`
            : undefined
        }
        onClose={() => setSelectedRutina(null)}
        maxWidth="max-w-2xl"
      >
        {selectedRutina ? (
          <div className="space-y-2.5">
            {(() => {
              const activeItems = selectedRutina.ejercicios
                .filter((item) => ejercicioMap.has(item.id_ejercicio))
                .slice()
                .sort((a, b) => a.orden - b.orden);
              if (activeItems.length === 0) {
                return (
                  <p className="text-xs text-[#A1A1AA]">
                    Esta rutina no tiene ejercicios activos en el catálogo.
                  </p>
                );
              }
              return activeItems.map((item, idx) => {
                const ej = ejercicioMap.get(item.id_ejercicio)!;
                return (
                  <div
                    key={`${item.id_ejercicio}-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[#2E3340] bg-[#0B0D10] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#F8FAFC]">
                        <span className="font-mono text-[#FACC15] mr-2">
                          #{idx + 1}
                        </span>
                        {ej.nombre}
                      </p>
                      <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                        {ej.grupo_muscular.join(' · ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 font-mono tabular-nums text-[#CBD5E1]">
                      <span>{item.series} series</span>
                      <span>{item.repeticiones} reps</span>
                      <span className="text-[#FACC15]">{item.carga_kg} kg</span>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        ) : null}
      </Modal>

      {/* Exercise Create/Edit Modal */}
      <Modal
        open={ejModalOpen}
        title={editingEj ? 'Editar ejercicio' : 'Nuevo ejercicio'}
        subtitle="Define nombre, grupos musculares e instrucciones técnicas."
        onClose={() => setEjModalOpen(false)}
      >
        <form onSubmit={handleSaveExercise} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Nombre del ejercicio *
            </label>
            <input
              type="text"
              maxLength={120}
              value={ejNombre}
              onChange={(e) => setEjNombre(e.target.value)}
              placeholder="Ej. Sentadilla libre con barra"
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Grupos musculares (separados por coma) *
            </label>
            <input
              type="text"
              value={ejGrupos}
              onChange={(e) => setEjGrupos(e.target.value)}
              placeholder="Ej. Cuádriceps, Glúteos, Core"
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Descripción *
            </label>
            <textarea
              rows={2}
              value={ejDesc}
              onChange={(e) => setEjDesc(e.target.value)}
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Instrucciones (una por línea)
            </label>
            <textarea
              rows={3}
              value={ejInstrucciones}
              onChange={(e) => setEjInstrucciones(e.target.value)}
              placeholder="Paso 1...&#10;Paso 2..."
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEjModalOpen(false)}
              className="rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2 text-xs text-[#F8FAFC] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={ejSubmitting}
              className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {ejSubmitting ? 'Guardando...' : 'Guardar ejercicio'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function RegistroRutinaPage() {
  const { api, usuario, navigate, notify } = useApp();

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);

  const [nombre, setNombre] = useState('');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [idEmpleado, setIdEmpleado] = useState<number>(usuario?.id_empleado || 1);
  const [derechoRutina, setDerechoRutina] = useState<boolean | null>(null);
  const [items, setItems] = useState<RutinaEjercicioItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      api.listarClientes(),
      api.listarEmpleados(),
      api.listarEjercicios(),
    ])
      .then(([cliRes, empRes, ejRes]) => {
        setClientes(cliRes.filter((c) => c.estado === 'activo'));
        const activeEmp = empRes.filter((e) => e.estado === 'activo');
        setEmpleados(activeEmp);
        if (
          activeEmp.length > 0 &&
          !activeEmp.some((e) => e.id_empleado === idEmpleado)
        ) {
          setIdEmpleado(activeEmp[0].id_empleado);
        }
        setEjercicios(ejRes);
        if (ejRes.length > 0 && items.length === 0) {
          setItems([
            {
              id_ejercicio: ejRes[0].id,
              orden: 1,
              series: 4,
              repeticiones: 10,
              carga_kg: 20,
            },
          ]);
        }
      })
      .catch(() => {
        notify('error', 'No se pudieron cargar clientes, entrenadores o ejercicios.');
      });
  }, [api, notify]);

  useEffect(() => {
    const doc = numeroDocumento.trim();
    if (!doc) {
      setDerechoRutina(null);
      return;
    }
    let cancelled = false;
    api
      .verificarDerechoRutina(doc)
      .then((res) => {
        if (!cancelled) setDerechoRutina(res.incluye_rutina);
      })
      .catch(() => {
        if (!cancelled) setDerechoRutina(null);
      });
    return () => {
      cancelled = true;
    };
  }, [api, numeroDocumento]);

  const addItem = () => {
    if (ejercicios.length === 0) return;
    setItems((prev) => [
      ...prev,
      {
        id_ejercicio: ejercicios[0].id,
        orden: prev.length + 1,
        series: 3,
        repeticiones: 12,
        carga_kg: 10,
      },
    ]);
  };

  const updateItem = (idx: number, patch: Partial<RutinaEjercicioItem>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const removeItem = (idx: number) => {
    setItems((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((item, i) => ({ ...item, orden: i + 1 }))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      notify('error', 'Agrega al menos un ejercicio a la rutina.');
      return;
    }
    setSubmitting(true);
    try {
      await api.crearRutina({
        nombre: nombre.trim(),
        numero_documento: numeroDocumento.trim(),
        id_empleado: Number(idEmpleado),
        ejercicios: items.map((it, idx) => ({
          ...it,
          orden: idx + 1,
          series: Number(it.series),
          carga_kg: Number(it.carga_kg),
        })),
      });
      notify('success', `Rutina '${nombre.trim()}' creada correctamente.`);
      navigate('rutinas');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible guardar la rutina.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SubFormShell
      backLabel="Volver a Rutinas y Ejercicios"
      onBack={() => navigate('rutinas')}
      moduleName="Rutinas y Ejercicios"
    >
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          CREAR RUTINA PERSONALIZADA
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Asigna ejercicios, series, repeticiones y cargas sugeridas para un cliente activo.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
              <div className="flex items-center gap-2">
                <Dumbbell className="h-4 w-4 text-[#FACC15]" />
                <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                  DATOS GENERALES
                </h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                RUTINA
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Nombre de la rutina *
              </label>
              <input
                type="text"
                maxLength={120}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Hipertrofia Tren Superior A"
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Documento del cliente *
                </label>
                <input
                  list="clientes_rutina_list"
                  type="text"
                  value={numeroDocumento}
                  onChange={(e) => setNumeroDocumento(e.target.value)}
                  placeholder="Documento del cliente..."
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
                <datalist id="clientes_rutina_list">
                  {clientes.map((c) => (
                    <option key={c.numero_documento} value={c.numero_documento}>
                      {formatFullName(c)}
                    </option>
                  ))}
                </datalist>
                {derechoRutina !== null ? (
                  <p
                    className={`mt-1.5 text-[11px] ${
                      derechoRutina ? 'text-[#22C55E]' : 'text-[#F59E0B]'
                    }`}
                  >
                    {derechoRutina
                      ? 'Cliente con plan vigente que incluye rutina.'
                      : 'Nota: la membresía actual de este cliente no indica rutina incluida.'}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Entrenador responsable *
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
            </div>
          </div>

          <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                EJERCICIOS DE LA RUTINA ({items.length})
              </h2>
              <button
                type="button"
                onClick={addItem}
                disabled={ejercicios.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-1.5 text-xs font-medium text-[#FACC15] hover:bg-[#252A36] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar ejercicio
              </button>
            </div>

            {ejercicios.length === 0 ? (
              <p className="text-xs text-[#F59E0B]">
                No hay ejercicios en el catálogo. Crea primero al menos un ejercicio en
                Rutinas y Ejercicios.
              </p>
            ) : (
              <div className="space-y-3">
                {items.map((it, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[#2E3340] bg-[#0B0D10] p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                  >
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] text-[#A1A1AA] mb-1">
                        Ejercicio #{idx + 1}
                      </label>
                      <select
                        value={it.id_ejercicio}
                        onChange={(e) =>
                          updateItem(idx, { id_ejercicio: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#2E3340] bg-[#161920] px-2.5 py-2 text-xs text-[#F8FAFC]"
                      >
                        {ejercicios.map((ej) => (
                          <option key={ej.id} value={ej.id}>
                            {ej.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-[#A1A1AA] mb-1">
                        Series
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={it.series}
                        onChange={(e) =>
                          updateItem(idx, { series: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-[#2E3340] bg-[#161920] px-2.5 py-2 text-xs font-mono text-[#F8FAFC]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-[#A1A1AA] mb-1">
                        Reps
                      </label>
                      <input
                        type="text"
                        value={it.repeticiones}
                        onChange={(e) =>
                          updateItem(idx, {
                            repeticiones: /^\d+$/.test(e.target.value)
                              ? Number(e.target.value)
                              : e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[#2E3340] bg-[#161920] px-2.5 py-2 text-xs font-mono text-[#F8FAFC]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-[#A1A1AA] mb-1">
                        Carga (kg)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={it.carga_kg}
                        onChange={(e) =>
                          updateItem(idx, { carga_kg: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-[#2E3340] bg-[#161920] px-2.5 py-2 text-xs font-mono text-[#F8FAFC]"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="rounded-lg p-2 text-[#EF4444] hover:bg-[#7F1D1D]/30 cursor-pointer"
                        aria-label="Quitar ejercicio"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-1">
          <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                RESUMEN
              </h2>
              <StatusBadge tone="accent" label="RUTINA" />
            </div>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Nombre</dt>
                <dd className="text-right text-[#F8FAFC]">{nombre.trim() || '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Cliente</dt>
                <dd className="font-mono text-[#F8FAFC]">
                  {numeroDocumento.trim() || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Ejercicios</dt>
                <dd className="font-mono text-[#FACC15]">{items.length}</dd>
              </div>
            </dl>
            <button
              type="submit"
              disabled={submitting || items.length === 0}
              className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Guardando...' : 'Guardar rutina'}
            </button>
          </div>
        </aside>
      </form>
    </SubFormShell>
  );
}
