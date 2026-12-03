import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Dumbbell,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  DataStateWrapper,
  Modal,
  StatusBadge,
  TitanLogo,
} from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Area, ClaseGrupal, Empleado, Plan } from '@/src/types/api';
import {
  formatCOP,
  formatDateTime,
  formatFullName,
  formatTime,
  getEffectiveClassStatus,
  getInitials,
} from '@/src/utils/format';
import heroGymImg from '@/src/assets/images/titan_hero_gym_1796220831680.jpg';
import musculacionImg from '@/src/assets/images/titan_musculacion_1796220831945.jpg';
import funcionalImg from '@/src/assets/images/titan_funcional_1796220832144.jpg';

export function LandingPage({
  onSelectPlanForSignup,
}: {
  onSelectPlanForSignup: (planId: number) => void;
}) {
  const { api, navigate, notify } = useApp();

  const [areas, setAreas] = useState<Area[]>([]);
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [clases, setClases] = useState<ClaseGrupal[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [enrollModalClass, setEnrollModalClass] = useState<ClaseGrupal | null>(null);
  const [docInput, setDocInput] = useState('');
  const [enrollSubmitting, setEnrollSubmitting] = useState(false);

  const loadPublicData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [areasRes, planesRes, clasesRes, empleadosRes] = await Promise.all([
        api.listarAreas(),
        api.listarPlanes(),
        api.listarClases(),
        api.listarEmpleados(),
      ]);
      setAreas(areasRes);
      setPlanes(planesRes.filter((p) => p.estado === 'activo'));
      setClases(clasesRes);
      setEmpleados(empleadosRes.filter((e) => e.estado === 'activo'));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar la información pública desde la API.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  const entrenadores = empleados.filter((e) => {
    const c = e.cargo.toLowerCase();
    return (
      c.includes('entrenador') ||
      c.includes('coach') ||
      c.includes('instructor') ||
      c.includes('preparador')
    );
  });
  const teamToShow = entrenadores.length > 0 ? entrenadores : empleados;
  const openClasses = clases.filter((c) => c.estado === 'programada');

  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollModalClass || !docInput.trim()) return;
    setEnrollSubmitting(true);
    try {
      await api.inscribirClienteClase(enrollModalClass.id_clase, docInput.trim());
      notify(
        'success',
        `Inscripción confirmada en ${enrollModalClass.nombre} para el documento ${docInput.trim()}.`
      );
      setEnrollModalClass(null);
      setDocInput('');
      await loadPublicData();
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible completar la inscripción.'
      );
    } finally {
      setEnrollSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1115] text-[#F8FAFC] flex flex-col">
      {/* 3-Zone Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#2E3340] bg-[#0F1115]/90 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <TitanLogo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#A1A1AA]">
            <a href="#inicio" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap">
              Inicio
            </a>
            <a href="#servicios" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap">
              Áreas
            </a>
            <a href="#planes" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap">
              Planes
            </a>
            <a href="#clases" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap">
              Clases
            </a>
            <a href="#equipo" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap">
              Equipo
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('inscripcion')}
              className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] transition-colors whitespace-nowrap cursor-pointer"
            >
              Inscribirme
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="inicio" className="relative overflow-hidden border-b border-[#2E3340]">
        <div className="absolute inset-0">
          <img
            src={heroGymImg}
            alt="Instalaciones de entrenamiento TITAN GYM"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1115] via-[#0F1115]/85 to-[#0F1115]/35" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-20 sm:py-28">
          <div className="max-w-2xl">
            <h1 className="font-display text-5xl sm:text-7xl font-extrabold uppercase tracking-tight leading-[0.95] text-[#F8FAFC]">
              SUPERA TUS <span className="text-[#FACC15]">LÍMITES</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#CBD5E1] leading-relaxed">
              Entrenamiento de fuerza, acondicionamiento físico y acompañamiento técnico con
              registro directo de membresías, clases grupales y rutinas personalizadas.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#planes"
                className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-5 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] transition-colors"
              >
                Conoce nuestros planes
                <ArrowRight className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => navigate('inscripcion')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#2E3340] bg-[#161920]/90 px-5 py-3 text-sm font-medium text-[#F8FAFC] hover:bg-[#252A36] transition-colors cursor-pointer"
              >
                Registrar inscripción
              </button>
            </div>

            {/* Real API Metrics Strip */}
            <div className="mt-12 grid grid-cols-3 gap-6 border-t border-[#2E3340] pt-6 max-w-lg">
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#FACC15]">
                  {loading ? '—' : areas.length}
                </p>
                <p className="mt-1 text-xs text-[#A1A1AA]">Áreas disponibles</p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#F8FAFC]">
                  {loading ? '—' : planes.length}
                </p>
                <p className="mt-1 text-xs text-[#A1A1AA]">Planes activos</p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#F8FAFC]">
                  {loading ? '—' : openClasses.length}
                </p>
                <p className="mt-1 text-xs text-[#A1A1AA]">Clases programadas</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Sections */}
      <div className="mx-auto max-w-7xl w-full px-4 sm:px-6 py-16 space-y-20">
        {error ? (
          <div className="rounded-xl border border-[#EF4444]/40 bg-[#161920] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                No se pudo conectar con la API del gimnasio
              </h2>
              <p className="mt-1 text-sm text-[#A1A1AA]">{error}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void loadPublicData()}
                className="inline-flex items-center gap-2 rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reintentar
              </button>
              <button
                type="button"
                onClick={() => navigate('login')}
                className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] cursor-pointer"
              >
                Configurar API
              </button>
            </div>
          </div>
        ) : null}

        {/* Áreas y Espacios */}
        <section id="servicios" className="scroll-mt-20">
          <div className="mb-8">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
              ÁREAS DE ENTRENAMIENTO
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Espacios y zonas activas registradas en el sistema del gimnasio.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
            <div className="overflow-hidden rounded-xl border border-[#2E3340] bg-[#161920]">
              <div className="aspect-video overflow-hidden bg-[#0B0D10]">
                <img
                  src={musculacionImg}
                  alt="Zona de musculación y fuerza"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 text-[#FACC15]">
                  <Dumbbell className="h-4 w-4" />
                  <h3 className="font-display text-xl font-bold uppercase tracking-tight text-[#F8FAFC]">
                    Fuerza y Musculación
                  </h3>
                </div>
                <p className="mt-2 text-sm text-[#A1A1AA]">
                  Equipamiento selectorizado, barras olímpicas y racks de potencia monitoreados por
                  mantenimiento preventivo continuo.
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#2E3340] bg-[#161920]">
              <div className="aspect-video overflow-hidden bg-[#0B0D10]">
                <img
                  src={funcionalImg}
                  alt="Zona de entrenamiento funcional"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 text-[#FACC15]">
                  <MapPin className="h-4 w-4" />
                  <h3 className="font-display text-xl font-bold uppercase tracking-tight text-[#F8FAFC]">
                    Acondicionamiento y Clases
                  </h3>
                </div>
                <p className="mt-2 text-sm text-[#A1A1AA]">
                  Zonas funcionales y salones grupales con control de cupos en tiempo real y
                  seguimiento de rutinas.
                </p>
              </div>
            </div>
          </div>

          <DataStateWrapper
            loading={loading}
            error={null}
            isEmpty={!loading && !error && areas.length === 0}
            emptyTitle="Aún no hay áreas registradas"
            emptyDescription="Las áreas registradas desde el panel administrativo aparecerán aquí."
            skeletonRows={2}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {areas.map((area) => (
                <div
                  key={area.id_area}
                  className="rounded-xl border border-[#2E3340] bg-[#161920] p-5"
                >
                  <h3 className="text-base font-semibold text-[#F8FAFC]">{area.nombre}</h3>
                  {area.descripcion ? (
                    <p className="mt-2 text-sm text-[#A1A1AA] leading-relaxed">
                      {area.descripcion}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </DataStateWrapper>
        </section>

        {/* Planes y Membresías */}
        <section id="planes" className="scroll-mt-20">
          <div className="mb-8">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
              PLANES Y MEMBRESÍAS
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Tarifas vigentes y duración oficial de cada plan disponible.
            </p>
          </div>

          <DataStateWrapper
            loading={loading}
            error={null}
            isEmpty={!loading && !error && planes.length === 0}
            emptyTitle="No hay planes activos publicados"
            emptyDescription="Consulta con recepción o intenta recargar cuando el backend esté disponible."
            skeletonRows={3}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {planes.map((plan) => (
                <div
                  key={plan.id_plan}
                  className={`rounded-xl border p-6 flex flex-col justify-between bg-[#161920] ${
                    plan.incluye_rutina
                      ? 'border-[#FACC15]'
                      : 'border-[#2E3340]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-2xl font-bold uppercase tracking-tight text-[#F8FAFC]">
                        {plan.nombre}
                      </h3>
                      {plan.incluye_rutina ? (
                        <StatusBadge tone="accent" label="Incluye rutina" />
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-[#A1A1AA] font-mono tabular-nums">
                      Duración: {plan.duracion_dias} días
                    </p>
                    <p className="mt-4 font-mono text-3xl font-bold tabular-nums text-[#FACC15]">
                      {formatCOP(plan.precio)}
                    </p>
                    {plan.descripcion ? (
                      <p className="mt-4 text-sm text-[#CBD5E1] leading-relaxed">
                        {plan.descripcion}
                      </p>
                    ) : null}
                    <ul className="mt-5 space-y-2 text-xs text-[#A1A1AA]">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#FACC15]" />
                        Vigencia de {plan.duracion_dias} días calendario
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#FACC15]" />
                        {plan.incluye_rutina
                          ? 'Incluye asignación de rutina personalizada'
                          : 'Acceso a instalaciones y clases según cupo'}
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectPlanForSignup(plan.id_plan)}
                    className={`mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                      plan.incluye_rutina
                        ? 'bg-[#FACC15] text-[#0F1115] hover:bg-[#EAB308]'
                        : 'border border-[#2E3340] bg-[#1C2029] text-[#F8FAFC] hover:bg-[#252A36]'
                    }`}
                  >
                    Adquirir plan
                  </button>
                </div>
              ))}
            </div>
          </DataStateWrapper>
        </section>

        {/* Clases Grupales */}
        <section id="clases" className="scroll-mt-20">
          <div className="mb-8">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
              CLASES GRUPALES
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Horarios programados y cupos disponibles en tiempo real.
            </p>
          </div>

          <DataStateWrapper
            loading={loading}
            error={null}
            isEmpty={!loading && !error && clases.length === 0}
            emptyTitle="No hay clases grupales programadas"
            emptyDescription="Las sesiones creadas por los entrenadores se mostrarán aquí."
            skeletonRows={3}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {clases.map((clase) => {
                const disponibles = Math.max(0, clase.capacidad_maxima - clase.inscritos);
                const canEnroll =
                  getEffectiveClassStatus(clase) === 'programada' && disponibles > 0;
                return (
                  <div
                    key={clase.id_clase}
                    className="rounded-xl border border-[#2E3340] bg-[#161920] p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-semibold text-[#F8FAFC]">
                          {clase.nombre}
                        </h3>
                        <StatusBadge
                          tone={
                            disponibles > 4
                              ? 'success'
                              : disponibles > 0
                                ? 'warning'
                                : 'danger'
                          }
                          label={
                            disponibles > 0 ? `${disponibles} cupos` : 'Sin cupos'
                          }
                        />
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs text-[#A1A1AA]">
                        <p className="flex items-center gap-2 text-[#FACC15] font-mono tabular-nums">
                          <Calendar className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {formatDateTime(clase.fecha_hora_inicio)} —{' '}
                            {formatTime(clase.fecha_hora_fin)}
                          </span>
                        </p>
                        <p>Instructor: {clase.empleado_responsable}</p>
                        <p className="font-mono tabular-nums">
                          Capacidad: {clase.inscritos} / {clase.capacidad_maxima} inscritos
                        </p>
                      </div>

                      {clase.descripcion ? (
                        <p className="mt-3 text-xs text-[#A1A1AA] leading-relaxed">
                          {clase.descripcion}
                        </p>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      disabled={!canEnroll}
                      onClick={() => setEnrollModalClass(clase)}
                      className="mt-5 w-full rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#252A36] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      {canEnroll ? 'Reservar cupo con documento' : 'Inscripción cerrada'}
                    </button>
                  </div>
                );
              })}
            </div>
          </DataStateWrapper>
        </section>

        {/* Equipo de Entrenadores */}
        <section id="equipo" className="scroll-mt-20">
          <div className="mb-8">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
              EQUIPO DE ENTRENADORES Y STAFF
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Personal activo vinculado al gimnasio.
            </p>
          </div>

          <DataStateWrapper
            loading={loading}
            error={null}
            isEmpty={!loading && !error && teamToShow.length === 0}
            emptyTitle="Aún no hay personal registrado"
            emptyDescription="Los instructores y colaboradores activos aparecerán aquí."
            skeletonRows={2}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {teamToShow.map((emp) => {
                const nombre = formatFullName(emp);
                return (
                  <div
                    key={emp.id_empleado}
                    className="rounded-xl border border-[#2E3340] bg-[#161920] p-5 flex items-center gap-4"
                  >
                    <div className="h-12 w-12 rounded-xl bg-[#252A36] border border-[#2E3340] text-[#FACC15] font-display text-lg font-extrabold flex items-center justify-center shrink-0">
                      {getInitials(nombre)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#F8FAFC] truncate">
                        {nombre}
                      </h3>
                      <p className="text-xs font-medium text-[#FACC15] truncate">
                        {emp.cargo}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </DataStateWrapper>
        </section>
      </div>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#2E3340] bg-[#0B0D10]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A1A1AA]">
          <div className="flex items-center gap-3">
            <TitanLogo />
            <span>· Plataforma de gestión deportiva</span>
          </div>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('inscripcion')}
              className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              Inscripción de clientes
            </button>
            <button
              type="button"
              onClick={() => navigate('login')}
              className="inline-flex items-center gap-1.5 font-medium text-[#FACC15] hover:underline cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Acceso personal administrativo
            </button>
          </div>
        </div>
      </footer>

      {/* Class Enrollment Modal */}
      <Modal
        open={Boolean(enrollModalClass)}
        title={enrollModalClass ? `Reservar en ${enrollModalClass.nombre}` : ''}
        subtitle="Ingresa tu número de documento de cliente activo para confirmar tu cupo."
        onClose={() => {
          setEnrollModalClass(null);
          setDocInput('');
        }}
      >
        <form onSubmit={handleEnrollSubmit} className="space-y-4">
          {enrollModalClass ? (
            <div className="rounded-lg border border-[#2E3340] bg-[#0B0D10] p-3 text-xs text-[#A1A1AA] space-y-1">
              <p className="text-[#F8FAFC] font-medium">
                Instructor: {enrollModalClass.empleado_responsable}
              </p>
              <p className="font-mono tabular-nums">
                Horario: {formatDateTime(enrollModalClass.fecha_hora_inicio)} —{' '}
                {formatTime(enrollModalClass.fecha_hora_fin)}
              </p>
              <p className="font-mono tabular-nums">
                Cupos ocupados: {enrollModalClass.inscritos} /{' '}
                {enrollModalClass.capacidad_maxima}
              </p>
            </div>
          ) : null}

          <div>
            <label
              htmlFor="landing_doc_clase"
              className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
            >
              Número de documento del cliente *
            </label>
            <input
              id="landing_doc_clase"
              type="text"
              value={docInput}
              onChange={(e) => setDocInput(e.target.value)}
              placeholder="Ej. 1020304050"
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setEnrollModalClass(null);
                setDocInput('');
              }}
              className="rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enrollSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              <Users className="h-3.5 w-3.5" />
              {enrollSubmitting ? 'Inscribiendo...' : 'Confirmar cupo'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
