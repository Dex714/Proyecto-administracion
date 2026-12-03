import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MapPin, Plus, Search } from 'lucide-react';
import { SubFormShell } from '@/src/components/AppShell';
import { DataStateWrapper, PageHeader, StatusBadge } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Area, Equipo } from '@/src/types/api';
import { formatDate } from '@/src/utils/format';

export function EquiposPage() {
  const { api, navigate, deferredGlobalSearch } = useApp();

  const [areas, setAreas] = useState<Area[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [areaFilter, setAreaFilter] = useState<string>('todas');
  const [estadoFilter, setEstadoFilter] = useState<string>('todos');
  const [localSearch, setLocalSearch] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [areasRes, eqRes] = await Promise.all([
        api.listarAreas(),
        api.listarEquipos(),
      ]);
      setAreas(areasRes);
      setEquipos(eqRes);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar las áreas y equipos.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const query = (localSearch || deferredGlobalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return equipos.filter((eq) => {
      if (areaFilter !== 'todas' && String(eq.id_area) !== areaFilter) return false;
      if (estadoFilter !== 'todos' && eq.estado !== estadoFilter) return false;
      if (!query) return true;
      return (
        eq.nombre.toLowerCase().includes(query) ||
        (eq.marca || '').toLowerCase().includes(query) ||
        eq.nombre_area.toLowerCase().includes(query)
      );
    });
  }, [equipos, areaFilter, estadoFilter, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Áreas y Equipos"
        description="Zonas registradas del gimnasio y estado operativo del equipamiento."
        action={
          <button
            type="button"
            onClick={() => navigate('equipos_nuevo')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Registrar equipo
          </button>
        }
      />

      <DataStateWrapper
        loading={loading}
        error={error}
        onRetry={() => void loadData()}
        skeletonRows={4}
      >
        {/* Areas Summary */}
        <section>
          <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC] mb-3">
            Áreas registradas ({areas.length})
          </h3>
          {areas.length === 0 ? (
            <p className="text-xs text-[#A1A1AA]">No hay áreas registradas aún.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {areas.map((a) => {
                const count = equipos.filter((e) => e.id_area === a.id_area).length;
                return (
                  <button
                    key={a.id_area}
                    type="button"
                    onClick={() =>
                      setAreaFilter(
                        areaFilter === String(a.id_area) ? 'todas' : String(a.id_area)
                      )
                    }
                    className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                      areaFilter === String(a.id_area)
                        ? 'border-[#FACC15] bg-[#FACC15]/10'
                        : 'border-[#2E3340] bg-[#161920] hover:bg-[#1C2029]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#F8FAFC]">
                        {a.nombre}
                      </span>
                      <span className="font-mono text-xs text-[#FACC15] tabular-nums">
                        {count} eq.
                      </span>
                    </div>
                    {a.descripcion ? (
                      <p className="mt-1 text-xs text-[#A1A1AA] line-clamp-2">
                        {a.descripcion}
                      </p>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Equipment Filters */}
        <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Buscar equipo por nombre, marca o área..."
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] pl-9 pr-3.5 py-2 text-xs sm:text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-xs text-[#F8FAFC]"
            >
              <option value="todas">Todas las áreas</option>
              {areas.map((a) => (
                <option key={a.id_area} value={String(a.id_area)}>
                  {a.nombre}
                </option>
              ))}
            </select>
            <select
              value={estadoFilter}
              onChange={(e) => setEstadoFilter(e.target.value)}
              className="rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-xs text-[#F8FAFC]"
            >
              <option value="todos">Todos los estados</option>
              <option value="operativo">Operativo</option>
              <option value="en_mantenimiento">En mantenimiento</option>
              <option value="fuera_de_servicio">Fuera de servicio</option>
            </select>
          </div>
        </div>

        {/* Equipment Table */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#2E3340] bg-[#161920] p-8 text-center text-xs text-[#A1A1AA]">
            No se encontraron equipos con los filtros aplicados.
          </div>
        ) : (
          <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#0B0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                  <tr>
                    <th className="px-4 py-3.5 font-medium">Equipo</th>
                    <th className="px-4 py-3.5 font-medium">Marca</th>
                    <th className="px-4 py-3.5 font-medium">Área</th>
                    <th className="px-4 py-3.5 font-medium">Adquisición</th>
                    <th className="px-4 py-3.5 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E3340]">
                  {filtered.map((eq) => {
                    const tone =
                      eq.estado === 'operativo'
                        ? 'success'
                        : eq.estado === 'en_mantenimiento'
                          ? 'warning'
                          : 'danger';
                    const label =
                      eq.estado === 'operativo'
                        ? 'Operativo'
                        : eq.estado === 'en_mantenimiento'
                          ? 'En mantenimiento'
                          : 'Fuera de servicio';
                    return (
                      <tr key={eq.id_equipo} className="hover:bg-[#1C2029]">
                        <td className="px-4 py-3.5 font-medium text-[#F8FAFC]">
                          {eq.nombre}
                        </td>
                        <td className="px-4 py-3.5 text-[#A1A1AA]">
                          {eq.marca || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-[#CBD5E1]">
                          {eq.nombre_area}
                        </td>
                        <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                          {formatDate(eq.fecha_adquisicion)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge tone={tone} label={label} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </DataStateWrapper>
    </div>
  );
}

export function RegistroEquipoPage() {
  const { api, navigate, notify } = useApp();

  const [areas, setAreas] = useState<Area[]>([]);
  const [nombre, setNombre] = useState('');
  const [marca, setMarca] = useState('');
  const [fechaAdquisicion, setFechaAdquisicion] = useState('');
  const [idArea, setIdArea] = useState<number | ''>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .listarAreas()
      .then((list) => {
        setAreas(list);
        if (list.length > 0) setIdArea(list[0].id_area);
      })
      .catch(() => {
        notify('error', 'No se pudieron cargar las áreas.');
      });
  }, [api, notify]);

  const selectedArea = areas.find((a) => a.id_area === Number(idArea)) ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (idArea === '') return;
    setSubmitting(true);
    try {
      await api.crearEquipo({
        nombre: nombre.trim(),
        marca: marca.trim() || null,
        fecha_adquisicion: fechaAdquisicion || null,
        id_area: Number(idArea),
      });
      notify('success', `Equipo '${nombre.trim()}' registrado correctamente.`);
      navigate('equipos');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible registrar el equipo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SubFormShell
      backLabel="Volver a Áreas y Equipos"
      onBack={() => navigate('equipos')}
      moduleName="Áreas y Equipos"
    >
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          REGISTRAR EQUIPO
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Agrega una máquina o equipo al inventario físico asignándolo a su área correspondiente.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#FACC15]" />
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                DATOS DEL EQUIPO
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
              EQUIPO
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Nombre del equipo *
              </label>
              <input
                type="text"
                maxLength={100}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Caminadora Curva #02"
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Marca (opcional)
              </label>
              <input
                type="text"
                maxLength={60}
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
                placeholder="Ej. Technogym"
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Área asignada *
              </label>
              <select
                value={idArea}
                onChange={(e) => setIdArea(Number(e.target.value))}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              >
                {areas.map((a) => (
                  <option key={a.id_area} value={a.id_area}>
                    {a.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Fecha de adquisición (opcional)
              </label>
              <input
                type="date"
                value={fechaAdquisicion}
                onChange={(e) => setFechaAdquisicion(e.target.value)}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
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
              <StatusBadge tone="success" label="OPERATIVO" />
            </div>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Equipo</dt>
                <dd className="text-right text-[#F8FAFC]">{nombre.trim() || '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Marca</dt>
                <dd className="text-right text-[#F8FAFC]">{marca.trim() || '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Área</dt>
                <dd className="text-right text-[#FACC15]">
                  {selectedArea?.nombre || '—'}
                </dd>
              </div>
            </dl>
            <button
              type="submit"
              disabled={submitting || areas.length === 0}
              className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Guardando...' : 'Guardar equipo'}
            </button>
          </div>
        </aside>
      </form>
    </SubFormShell>
  );
}
