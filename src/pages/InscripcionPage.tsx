import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, UserPlus } from 'lucide-react';
import { DocTypeSelect, StatusBadge, TitanLogo } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Plan } from '@/src/types/api';
import { formatCOP, todayISO } from '@/src/utils/format';

export function InscripcionPage({
  preselectedPlanId,
}: {
  preselectedPlanId: number | null;
}) {
  const { api, navigate, notify } = useApp();

  const [planes, setPlanes] = useState<Plan[]>([]);
  const [loadingPlanes, setLoadingPlanes] = useState(true);

  const [idTipoDoc, setIdTipoDoc] = useState<number>(1);
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [nombre1, setNombre1] = useState('');
  const [nombre2, setNombre2] = useState('');
  const [apellido1, setApellido1] = useState('');
  const [apellido2, setApellido2] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState<number | ''>(
    preselectedPlanId ?? ''
  );
  const [fechaInicio, setFechaInicio] = useState(todayISO());
  const [submitting, setSubmitting] = useState(false);

  const [successData, setSuccessData] = useState<{
    documento: string;
    nombreCompleto: string;
    planNombre: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedPlanId !== null) {
      setSelectedPlanId(preselectedPlanId);
    } else if (planes.length > 0) {
      setSelectedPlanId((prev) => (prev === '' ? planes[0].id_plan : prev));
    }
  }, [preselectedPlanId, planes]);

  useEffect(() => {
    let cancelled = false;
    api
      .listarPlanes()
      .then((res) => {
        if (cancelled) return;
        const activePlans = res.filter((p) => p.estado === 'activo');
        setPlanes(activePlans);
        setSelectedPlanId((prev) => {
          if (prev !== '' && activePlans.some((p) => p.id_plan === Number(prev))) {
            return prev;
          }
          if (
            preselectedPlanId !== null &&
            activePlans.some((p) => p.id_plan === preselectedPlanId)
          ) {
            return preselectedPlanId;
          }
          return activePlans.length > 0 ? activePlans[0].id_plan : '';
        });
      })
      .catch(() => {
        if (!cancelled) setPlanes([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingPlanes(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, preselectedPlanId]);

  const chosenPlan =
    selectedPlanId !== ''
      ? planes.find((p) => p.id_plan === Number(selectedPlanId)) ?? null
      : null;

  const fullNamePreview = [nombre1, nombre2, apellido1, apellido2]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' ');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!numeroDocumento.trim() || !nombre1.trim() || !apellido1.trim()) {
      notify('error', 'Completa documento, primer nombre y primer apellido.');
      return;
    }
    if (!chosenPlan) {
      notify('error', 'Debes seleccionar un plan para tu membresía inicial.');
      return;
    }

    setSubmitting(true);
    try {
      await api.crearCliente({
        numero_documento: numeroDocumento.trim(),
        id_tipo_documento: idTipoDoc,
        nombre1: nombre1.trim(),
        nombre2: nombre2.trim() ? nombre2.trim() : null,
        apellido1: apellido1.trim(),
        apellido2: apellido2.trim() ? apellido2.trim() : null,
      });

      await api.crearMembresia({
        numero_documento: numeroDocumento.trim(),
        id_plan: chosenPlan.id_plan,
        fecha_inicio: fechaInicio,
      });

      setSuccessData({
        documento: numeroDocumento.trim(),
        nombreCompleto: fullNamePreview,
        planNombre: chosenPlan.nombre,
      });
      notify('success', 'Inscripción y membresía inicial registradas en el sistema.');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError
          ? err.message
          : 'No se pudo completar la inscripción.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSuccessData(null);
    setNumeroDocumento('');
    setNombre1('');
    setNombre2('');
    setApellido1('');
    setApellido2('');
    setFechaInicio(todayISO());
    setSelectedPlanId(
      preselectedPlanId ?? (planes.length > 0 ? planes[0].id_plan : '')
    );
  };

  return (
    <div className="min-h-screen bg-[#0F1115] text-[#F8FAFC] flex flex-col">
      <header className="h-16 border-b border-[#2E3340] bg-[#0B0D10] px-4 sm:px-8 flex items-center justify-between">
        <TitanLogo onClick={() => navigate('landing')} />
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al inicio
        </button>
      </header>

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-8 py-10">
        <div className="mb-8">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
            FORMULARIO DE INSCRIPCIÓN
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Registra tus datos personales como cliente y selecciona el plan para generar tu membresía inicial.
          </p>
        </div>

        {successData ? (
          <div className="rounded-xl border border-[#22C55E]/40 bg-[#161920] p-8 max-w-2xl">
            <div className="flex items-center gap-3 text-[#22C55E]">
              <CheckCircle2 className="h-7 w-7" />
              <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-[#F8FAFC]">
                ¡Registro completado!
              </h2>
            </div>
            <p className="mt-3 text-sm text-[#CBD5E1]">
              Los datos fueron guardados correctamente en el sistema de TITAN GYM. Tu membresía quedará activa una vez realices el pago en recepción.
            </p>

            <dl className="mt-6 space-y-2.5 rounded-lg border border-[#2E3340] bg-[#0B0D10] p-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#A1A1AA]">Cliente</dt>
                <dd className="font-medium text-[#F8FAFC]">{successData.nombreCompleto}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#A1A1AA]">Documento</dt>
                <dd className="font-mono text-[#FACC15]">{successData.documento}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#A1A1AA]">Plan seleccionado</dt>
                <dd className="text-[#F8FAFC]">{successData.planNombre}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#A1A1AA]">Estado de membresía</dt>
                <dd className="font-medium text-[#F59E0B]">Pendiente de pago</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('landing')}
                className="rounded-lg bg-[#FACC15] px-5 py-2.5 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] cursor-pointer"
              >
                Volver al sitio público
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-[#2E3340] bg-[#1C2029] px-5 py-2.5 text-sm font-medium text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
              >
                Registrar otra persona
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Datos Personales */}
              <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
                  <div className="flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-[#FACC15]" />
                    <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                      DATOS DE IDENTIFICACIÓN
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                    CLIENTE
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="ins_tipo_doc"
                      className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                    >
                      Tipo de documento *
                    </label>
                    <DocTypeSelect
                      id="ins_tipo_doc"
                      value={idTipoDoc}
                      onChange={setIdTipoDoc}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ins_num_doc"
                      className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                    >
                      Número de documento *
                    </label>
                    <input
                      id="ins_num_doc"
                      type="text"
                      maxLength={20}
                      value={numeroDocumento}
                      onChange={(e) => setNumeroDocumento(e.target.value)}
                      placeholder="Ej. 1037654210"
                      className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="ins_nombre1"
                      className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                    >
                      Primer nombre *
                    </label>
                    <input
                      id="ins_nombre1"
                      type="text"
                      maxLength={50}
                      value={nombre1}
                      onChange={(e) => setNombre1(e.target.value)}
                      placeholder="Ej. Camila"
                      className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ins_nombre2"
                      className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                    >
                      Segundo nombre (opcional)
                    </label>
                    <input
                      id="ins_nombre2"
                      type="text"
                      maxLength={50}
                      value={nombre2}
                      onChange={(e) => setNombre2(e.target.value)}
                      placeholder="Ej. Andrea"
                      className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ins_apellido1"
                      className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                    >
                      Primer apellido *
                    </label>
                    <input
                      id="ins_apellido1"
                      type="text"
                      maxLength={50}
                      value={apellido1}
                      onChange={(e) => setApellido1(e.target.value)}
                      placeholder="Ej. Torres"
                      className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ins_apellido2"
                      className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                    >
                      Segundo apellido (opcional)
                    </label>
                    <input
                      id="ins_apellido2"
                      type="text"
                      maxLength={50}
                      value={apellido2}
                      onChange={(e) => setApellido2(e.target.value)}
                      placeholder="Ej. Gómez"
                      className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Membresía inicial obligatoria */}
              <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
                  <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                    MEMBRESÍA INICIAL
                  </h2>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#FACC15]">
                    OBLIGATORIA
                  </span>
                </div>

                {!loadingPlanes && planes.length === 0 ? (
                  <p className="rounded-lg border border-[#F59E0B]/40 bg-[#78350F]/20 px-3.5 py-2.5 text-xs text-[#FDE68A]">
                    No hay planes activos disponibles en este momento para completar la inscripción.
                  </p>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="ins_plan"
                      className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                    >
                      Seleccionar plan *
                    </label>
                    <select
                      id="ins_plan"
                      value={selectedPlanId}
                      onChange={(e) =>
                        setSelectedPlanId(e.target.value ? Number(e.target.value) : '')
                      }
                      disabled={loadingPlanes || planes.length === 0}
                      className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                      required
                    >
                      {loadingPlanes ? (
                        <option value="">Cargando planes...</option>
                      ) : planes.length === 0 ? (
                        <option value="">Sin planes disponibles</option>
                      ) : (
                        planes.map((plan) => (
                          <option key={plan.id_plan} value={plan.id_plan}>
                            {plan.nombre} — {formatCOP(plan.precio)} ({plan.duracion_dias} días)
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ins_fecha_inicio"
                      className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                    >
                      Fecha de inicio *
                    </label>
                    <input
                      id="ins_fecha_inicio"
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

            {/* Summary Card */}
            <aside className="lg:col-span-1">
              <div className="sticky top-8 rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                    RESUMEN
                  </h2>
                  <StatusBadge tone="accent" label="INSCRIPCIÓN" />
                </div>

                <dl className="space-y-2.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#A1A1AA]">Documento</dt>
                    <dd className="font-mono text-[#F8FAFC]">
                      {numeroDocumento.trim() || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#A1A1AA]">Nombre</dt>
                    <dd className="text-right text-[#F8FAFC]">
                      {fullNamePreview || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#A1A1AA]">Plan</dt>
                    <dd className="text-right text-[#F8FAFC]">
                      {chosenPlan ? chosenPlan.nombre : '—'}
                    </dd>
                  </div>
                </dl>

                <div className="rounded-lg border border-[#2E3340] bg-[#0B0D10] p-4 flex items-center justify-between">
                  <span className="text-xs text-[#A1A1AA]">Valor del plan</span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
                    {chosenPlan ? formatCOP(chosenPlan.precio) : '—'}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || loadingPlanes || !chosenPlan}
                  className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {submitting ? 'Procesando...' : 'Completar inscripción'}
                </button>
              </div>
            </aside>
          </form>
        )}
      </main>
    </div>
  );
}
