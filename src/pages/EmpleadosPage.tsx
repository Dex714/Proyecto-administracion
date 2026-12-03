import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound, Plus, Search, UserCheck } from 'lucide-react';
import { SubFormShell } from '@/src/components/AppShell';
import {
  DataStateWrapper,
  DocTypeSelect,
  Modal,
  PageHeader,
  StatusBadge,
} from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Empleado, RolUsuario } from '@/src/types/api';
import { formatCOP, formatDate, formatFullName } from '@/src/utils/format';

export function EmpleadosPage() {
  const { api, navigate, deferredGlobalSearch, notify } = useApp();

  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localSearch, setLocalSearch] = useState('');

  const [userModalEmp, setUserModalEmp] = useState<Empleado | null>(null);
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [rol, setRol] = useState<RolUsuario>('empleado');
  const [creatingUser, setCreatingUser] = useState(false);

  const loadEmpleados = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listarEmpleados();
      setEmpleados(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo cargar el personal.'
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadEmpleados();
  }, [loadEmpleados]);

  const query = (localSearch || deferredGlobalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!query) return empleados;
    return empleados.filter((e) => {
      const full = formatFullName(e).toLowerCase();
      return (
        full.includes(query) ||
        e.numero_documento.toLowerCase().includes(query) ||
        e.cargo.toLowerCase().includes(query)
      );
    });
  }, [empleados, query]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userModalEmp) return;
    setCreatingUser(true);
    try {
      await api.crearUsuario({
        nombre_usuario: nombreUsuario.trim(),
        contrasena,
        rol,
        id_empleado: userModalEmp.id_empleado,
      });
      notify(
        'success',
        `Usuario '${nombreUsuario.trim()}' habilitado para ${formatFullName(userModalEmp)}.`
      );
      setUserModalEmp(null);
      setNombreUsuario('');
      setContrasena('');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError
          ? err.message
          : 'No se pudo crear la cuenta de acceso.'
      );
    } finally {
      setCreatingUser(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Empleados y Entrenadores"
        description="Equipo de trabajo vinculado, cargos, salarios registrados y credenciales de acceso al panel."
        action={
          <button
            type="button"
            onClick={() => navigate('empleados_nuevo')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Registrar empleado
          </button>
        }
      />

      <div className="mb-5 rounded-xl border border-[#2E3340] bg-[#161920] p-4">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Buscar por nombre, documento o cargo..."
            className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] pl-9 pr-3.5 py-2 text-xs sm:text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
          />
        </div>
      </div>

      <DataStateWrapper
        loading={loading}
        error={error}
        isEmpty={!loading && !error && filtered.length === 0}
        emptyTitle="No hay empleados registrados"
        emptyDescription="Registra entrenadores, personal técnico o administrativo desde el botón superior."
        emptyAction={
          <button
            type="button"
            onClick={() => navigate('empleados_nuevo')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Registrar empleado
          </button>
        }
        onRetry={() => void loadEmpleados()}
      >
        <div className="rounded-xl border border-[#2E3340] bg-[#161920] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#0B0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Documento</th>
                  <th className="px-4 py-3.5 font-medium">Nombre completo</th>
                  <th className="px-4 py-3.5 font-medium">Cargo</th>
                  <th className="px-4 py-3.5 font-medium text-right">Salario</th>
                  <th className="px-4 py-3.5 font-medium">Ingreso</th>
                  <th className="px-4 py-3.5 font-medium">Estado</th>
                  <th className="px-4 py-3.5 font-medium text-right">Acceso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E3340]">
                {filtered.map((emp) => (
                  <tr key={emp.id_empleado} className="hover:bg-[#1C2029]">
                    <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                      {emp.numero_documento}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#F8FAFC]">
                      {formatFullName(emp)}
                    </td>
                    <td className="px-4 py-3.5 text-[#CBD5E1]">{emp.cargo}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#FACC15]">
                      {formatCOP(emp.salario)}
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums text-[#A1A1AA]">
                      {formatDate(emp.fecha_ingreso)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        tone={emp.estado === 'activo' ? 'success' : 'danger'}
                        label={emp.estado === 'activo' ? 'Activo' : 'Inactivo'}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setUserModalEmp(emp);
                          setNombreUsuario('');
                          setContrasena('');
                          setRol('empleado');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-1.5 text-xs text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[#FACC15]" />
                        Crear usuario
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </DataStateWrapper>

      {/* Create Staff Login Account Modal */}
      <Modal
        open={Boolean(userModalEmp)}
        title="Habilitar usuario de acceso"
        subtitle={
          userModalEmp
            ? `Vincular credenciales a ${formatFullName(userModalEmp)} (Doc. ${userModalEmp.numero_documento})`
            : undefined
        }
        onClose={() => setUserModalEmp(null)}
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Nombre de usuario * (mín. 3 caracteres)
            </label>
            <input
              type="text"
              minLength={3}
              maxLength={40}
              value={nombreUsuario}
              onChange={(e) => setNombreUsuario(e.target.value)}
              placeholder="Ej. carlos.coach"
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Contraseña * (mín. 8 caracteres)
            </label>
            <input
              type="password"
              minLength={8}
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Rol asignado *
            </label>
            <select
              value={rol}
              onChange={(e) => setRol(e.target.value as RolUsuario)}
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
            >
              <option value="empleado">Empleado operativo</option>
              <option value="administrador">Administrador general</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUserModalEmp(null)}
              className="rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2 text-xs text-[#F8FAFC] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creatingUser}
              className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {creatingUser ? 'Guardando...' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function RegistroEmpleadoPage() {
  const { api, navigate, notify } = useApp();

  const [idTipoDoc, setIdTipoDoc] = useState(1);
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [nombre1, setNombre1] = useState('');
  const [nombre2, setNombre2] = useState('');
  const [apellido1, setApellido1] = useState('');
  const [apellido2, setApellido2] = useState('');
  const [cargo, setCargo] = useState('');
  const [salario, setSalario] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fullName = [nombre1, nombre2, apellido1, apellido2]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' ');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.crearEmpleado({
        numero_documento: numeroDocumento.trim(),
        id_tipo_documento: idTipoDoc,
        nombre1: nombre1.trim(),
        nombre2: nombre2.trim() || null,
        apellido1: apellido1.trim(),
        apellido2: apellido2.trim() || null,
        cargo: cargo.trim(),
        salario: Number(salario || 0),
      });
      notify(
        'success',
        `Empleado ${nombre1.trim()} ${apellido1.trim()} registrado correctamente.`
      );
      navigate('empleados');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'No fue posible registrar el empleado.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SubFormShell
      backLabel="Volver a Empleados"
      onBack={() => navigate('empleados')}
      moduleName="Empleados y Entrenadores"
    >
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          REGISTRAR EMPLEADO
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Vincula un nuevo entrenador, técnico de mantenimiento o asesor comercial al sistema.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-[#2E3340] bg-[#161920] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#2E3340] pb-3">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#FACC15]" />
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#F8FAFC]">
                DATOS DEL EMPLEADO
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
              PERSONAL
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Tipo de documento *
              </label>
              <DocTypeSelect value={idTipoDoc} onChange={setIdTipoDoc} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Número de documento *
              </label>
              <input
                type="text"
                maxLength={20}
                value={numeroDocumento}
                onChange={(e) => setNumeroDocumento(e.target.value)}
                placeholder="Ej. 1037654210"
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Primer nombre *
              </label>
              <input
                type="text"
                maxLength={50}
                value={nombre1}
                onChange={(e) => setNombre1(e.target.value)}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Segundo nombre
              </label>
              <input
                type="text"
                maxLength={50}
                value={nombre2}
                onChange={(e) => setNombre2(e.target.value)}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Primer apellido *
              </label>
              <input
                type="text"
                maxLength={50}
                value={apellido1}
                onChange={(e) => setApellido1(e.target.value)}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Segundo apellido
              </label>
              <input
                type="text"
                maxLength={50}
                value={apellido2}
                onChange={(e) => setApellido2(e.target.value)}
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Cargo *
              </label>
              <input
                type="text"
                maxLength={60}
                value={cargo}
                onChange={(e) => setCargo(e.target.value)}
                placeholder="Ej. Entrenador Funcional / Recepción"
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Salario mensual (COP) *
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={salario}
                onChange={(e) => setSalario(e.target.value)}
                placeholder="Ej. 2200000"
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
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
              <StatusBadge tone="accent" label="EMPLEADO" />
            </div>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Nombre</dt>
                <dd className="text-right text-[#F8FAFC]">{fullName || '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Documento</dt>
                <dd className="font-mono text-[#F8FAFC]">
                  {numeroDocumento.trim() || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Cargo</dt>
                <dd className="text-right text-[#F8FAFC]">{cargo.trim() || '—'}</dd>
              </div>
            </dl>
            <div className="rounded-lg border border-[#2E3340] bg-[#0B0D10] p-4 flex items-center justify-between">
              <span className="text-xs text-[#A1A1AA]">Salario</span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
                {formatCOP(salario || 0)}
              </span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Guardando...' : 'Guardar empleado'}
            </button>
          </div>
        </aside>
      </form>
    </SubFormShell>
  );
}
