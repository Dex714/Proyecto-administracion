import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Server,
  Shield,
} from 'lucide-react';
import { TitanLogo } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { ApiError } from '@/src/services/apiClient';
import type { Empleado, RolUsuario } from '@/src/types/api';
import { formatFullName } from '@/src/utils/format';

export function LoginPage() {
  const {
    api,
    apiBaseUrl,
    setApiBaseUrl,
    health,
    healthError,
    refreshHealth,
    refreshCatalogs,
    loginWithCredentials,
    enterOpenAccessMode,
    navigate,
    notify,
  } = useApp();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showApiConfig, setShowApiConfig] = useState(false);
  const [tempUrl, setTempUrl] = useState(apiBaseUrl);

  const [showOpenMode, setShowOpenMode] = useState(false);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [openRole, setOpenRole] = useState<RolUsuario>('administrador');
  const [selectedEmpId, setSelectedEmpId] = useState<number>(1);

  useEffect(() => {
    setTempUrl(apiBaseUrl);
  }, [apiBaseUrl]);

  const loadEmpleadosForOpenMode = async () => {
    try {
      const list = await api.listarEmpleados();
      const active = list.filter((e) => e.estado === 'activo');
      setEmpleados(active);
      if (active.length > 0) {
        setSelectedEmpId(active[0].id_empleado);
      }
    } catch {
      setEmpleados([]);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginWithCredentials(username.trim(), password);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'No se pudo iniciar sesión. Verifica tus credenciales.';
      setErrorMsg(msg);
      if (err instanceof ApiError && err.status === 501) {
        setShowOpenMode(true);
        void loadEmpleadosForOpenMode();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveServerUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiBaseUrl(tempUrl);
    const res = await refreshHealth();
    await refreshCatalogs();
    if (res) {
      notify('success', 'Conexión verificada con el servidor API.');
      setShowApiConfig(false);
    } else {
      notify('error', 'No se pudo establecer conexión con esa URL.');
    }
  };

  const handleOpenModeEnter = () => {
    const emp = empleados.find((e) => e.id_empleado === selectedEmpId) ?? null;
    enterOpenAccessMode(openRole, emp);
    notify('info', 'Sesión operativa iniciada sin token JWT.');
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
          Volver al sitio público
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md space-y-4">
          <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-7 shadow-2xl">
            <div className="mb-6">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#FACC15]/15 border border-[#FACC15]/30 text-[#FACC15] mb-3">
                <KeyRound className="h-5 w-5" />
              </div>
              <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
                ACCESO DE PERSONAL
              </h1>
              <p className="mt-1 text-sm text-[#A1A1AA]">
                Ingresa con tu usuario y contraseña para acceder al panel administrativo u operativo.
              </p>
            </div>

            {errorMsg ? (
              <div className="mb-4 rounded-lg border border-[#EF4444]/40 bg-[#7F1D1D]/30 px-3.5 py-2.5 text-xs text-[#FECACA]">
                {errorMsg}
              </div>
            ) : null}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login_usuario"
                  className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                >
                  Nombre de usuario *
                </label>
                <input
                  id="login_usuario"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ej. admin_titan"
                  className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="login_password"
                  className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
                >
                  Contraseña *
                </label>
                <div className="relative">
                  <input
                    id="login_password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 pr-10 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#F8FAFC] cursor-pointer"
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#FACC15] px-4 py-3 text-sm font-semibold text-[#0F1115] hover:bg-[#EAB308] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting ? 'Validando credenciales...' : 'Iniciar sesión'}
              </button>
            </form>

            {/* Footer Controls */}
            <div className="mt-6 pt-4 border-t border-[#2E3340] flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowApiConfig((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[#A1A1AA] hover:text-[#F8FAFC] cursor-pointer"
              >
                <Server className="h-3.5 w-3.5" />
                <span>
                  API:{' '}
                  <span
                    className={
                      health?.estado === 'operativo'
                        ? 'text-[#22C55E]'
                        : healthError
                          ? 'text-[#EF4444]'
                          : 'text-[#F59E0B]'
                    }
                  >
                    {health?.estado === 'operativo' ? 'En línea' : 'Verificar'}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !showOpenMode;
                  setShowOpenMode(next);
                  if (next) void loadEmpleadosForOpenMode();
                }}
                className="inline-flex items-center gap-1.5 text-[#A1A1AA] hover:text-[#FACC15] cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Acceso API sin autenticación</span>
              </button>
            </div>
          </div>

          {/* API URL Config Drawer */}
          {showApiConfig ? (
            <form
              onSubmit={handleSaveServerUrl}
              className="rounded-xl border border-[#2E3340] bg-[#161920] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">
                  Dirección del servidor API
                </h2>
                <button
                  type="button"
                  onClick={() => void refreshHealth()}
                  className="text-xs text-[#FACC15] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Comprobar
                </button>
              </div>
              <input
                type="url"
                value={tempUrl}
                onChange={(e) => setTempUrl(e.target.value)}
                placeholder="http://localhost:8000"
                className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-xs font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                required
              />
              <button
                type="submit"
                className="w-full rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
              >
                Guardar dirección API
              </button>
            </form>
          ) : null}

          {/* Optional Open Mode when Backend REQUIRE_AUTH=false */}
          {showOpenMode ? (
            <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-5 space-y-3">
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Si tu servidor backend tiene desactivada la autenticación obligatoria, selecciona el
                rol y el empleado con el que operarás en el panel:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOpenRole('administrador')}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                    openRole === 'administrador'
                      ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                      : 'border-[#2E3340] bg-[#0B0D10] text-[#A1A1AA]'
                  }`}
                >
                  Administrador
                </button>
                <button
                  type="button"
                  onClick={() => setOpenRole('empleado')}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                    openRole === 'empleado'
                      ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                      : 'border-[#2E3340] bg-[#0B0D10] text-[#A1A1AA]'
                  }`}
                >
                  Empleado
                </button>
              </div>
              {empleados.length > 0 ? (
                <div>
                  <label
                    htmlFor="open_emp"
                    className="block text-[11px] text-[#A1A1AA] mb-1"
                  >
                    Empleado operador
                  </label>
                  <select
                    id="open_emp"
                    value={selectedEmpId}
                    onChange={(e) => setSelectedEmpId(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
                  >
                    {empleados.map((emp) => (
                      <option key={emp.id_empleado} value={emp.id_empleado}>
                        {formatFullName(emp)} — {emp.cargo}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              <button
                type="button"
                onClick={handleOpenModeEnter}
                className="w-full rounded-lg bg-[#1C2029] border border-[#2E3340] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
              >
                Ingresar al panel
              </button>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
