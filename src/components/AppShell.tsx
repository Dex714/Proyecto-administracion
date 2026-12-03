import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  CreditCard,
  Dumbbell,
  ExternalLink,
  IdCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  QrCode,
  Receipt,
  Settings,
  ShoppingCart,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { Modal, StatusBadge, TitanLogo } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import type { AppRoute } from '@/src/types/api';
import { formatFullName, getInitials } from '@/src/utils/format';

interface NavItem {
  route: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

interface NavGroup {
  title?: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'PERSONAS',
    items: [
      { route: 'clientes', label: 'Clientes', icon: Users },
      { route: 'empleados', label: 'Empleados', icon: IdCard, adminOnly: true },
    ],
  },
  {
    title: 'MEMBRESÍAS',
    items: [
      { route: 'planes', label: 'Planes y membresías', icon: CreditCard },
      { route: 'pagos', label: 'Pagos e historial', icon: Receipt, adminOnly: true },
      { route: 'asistencias', label: 'Asistencias', icon: QrCode },
    ],
  },
  {
    title: 'OPERACIÓN',
    items: [
      { route: 'clases', label: 'Clases grupales', icon: CalendarDays },
      { route: 'rutinas', label: 'Rutinas y ejercicios', icon: Dumbbell },
      { route: 'equipos', label: 'Áreas y equipos', icon: MapPin },
      { route: 'mantenimiento', label: 'Mantenimiento', icon: Wrench },
    ],
  },
  {
    title: 'COMERCIAL',
    items: [
      { route: 'productos', label: 'Productos', icon: Package },
      { route: 'ventas', label: 'Ventas (POS)', icon: ShoppingCart },
    ],
  },
];

const ROUTE_TITLES: Record<AppRoute, string> = {
  landing: 'Inicio',
  inscripcion: 'Inscripción',
  login: 'Acceso Personal',
  dashboard: 'Panel General',
  clientes: 'Gestión de Clientes',
  empleados: 'Empleados y Entrenadores',
  empleados_nuevo: 'Registrar Empleado',
  planes: 'Planes y Membresías',
  membresias_nueva: 'Nueva Membresía',
  pagos: 'Pagos e Historial',
  pagos_nuevo: 'Registrar Pago',
  asistencias: 'Control de Asistencias',
  clases: 'Clases Grupales',
  clases_nueva: 'Programar Clase Grupal',
  rutinas: 'Rutinas y Ejercicios',
  rutinas_nueva: 'Crear Rutina',
  equipos: 'Áreas y Equipos',
  equipos_nuevo: 'Registrar Equipo',
  mantenimiento: 'Mantenimiento de Equipos',
  mantenimiento_nuevo: 'Registrar Mantenimiento',
  productos: 'Productos e Inventario',
  productos_nuevo: 'Registrar Producto',
  ventas: 'Punto de Venta (POS)',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    route,
    navigate,
    usuario,
    empleadoActual,
    isAdmin,
    logout,
    globalSearch,
    setGlobalSearch,
    health,
    healthError,
    apiBaseUrl,
    setApiBaseUrl,
    refreshHealth,
    refreshCatalogs,
    notify,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [tempApiUrl, setTempApiUrl] = useState(apiBaseUrl);

  const displayName = empleadoActual
    ? formatFullName({
        nombre1: empleadoActual.nombre1,
        apellido1: empleadoActual.apellido1,
      })
    : usuario?.nombre_usuario || 'Personal TITAN';

  const fullName = empleadoActual
    ? formatFullName(empleadoActual)
    : usuario?.nombre_usuario || 'Personal TITAN';

  const roleLabel = isAdmin ? 'Administrador' : 'Empleado';

  const handleSaveApiUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiBaseUrl(tempApiUrl);
    const res = await refreshHealth();
    await refreshCatalogs();
    if (res) {
      notify('success', 'Conexión con la API verificada correctamente.');
      setConfigOpen(false);
    } else {
      notify('error', 'No se pudo contactar la API en esa dirección.');
    }
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#0B0D10] border-r border-[#2E3340]">
      <div>
        <div className="flex h-16 items-center justify-between px-5 border-b border-[#2E3340]">
          <TitanLogo
            subtitle={isAdmin ? 'ADMIN' : 'STAFF'}
            onClick={() => {
              navigate('dashboard');
              setMobileMenuOpen(false);
            }}
          />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden rounded-lg p-1 text-[#A1A1AA] hover:text-[#F8FAFC]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="p-3 space-y-5 overflow-y-auto max-h-[calc(100vh-8rem)]">
          {NAV_GROUPS.map((group, idx) => {
            const visibleItems = group.items.filter(
              (item) => !item.adminOnly || isAdmin
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={idx}>
                {group.title ? (
                  <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-[#71717A]">
                    {group.title}
                  </p>
                ) : null}
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active =
                      route === item.route ||
                      (item.route === 'empleados' && route === 'empleados_nuevo') ||
                      (item.route === 'planes' && route === 'membresias_nueva') ||
                      (item.route === 'pagos' && route === 'pagos_nuevo') ||
                      (item.route === 'clases' && route === 'clases_nueva') ||
                      (item.route === 'rutinas' && route === 'rutinas_nueva') ||
                      (item.route === 'equipos' && route === 'equipos_nuevo') ||
                      (item.route === 'mantenimiento' && route === 'mantenimiento_nuevo') ||
                      (item.route === 'productos' && route === 'productos_nuevo');

                    return (
                      <button
                        key={item.route}
                        type="button"
                        onClick={() => {
                          navigate(item.route);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FACC15] text-[#0F1115] font-semibold'
                            : 'text-[#A1A1AA] hover:bg-[#161920] hover:text-[#F8FAFC]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#2E3340] p-3">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-[#A1A1AA] hover:bg-[#161920] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          <span>Ver sitio público</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0F1115] text-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/70 backdrop-blur-xs flex"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-72 h-full">{renderSidebarContent()}</div>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#0F1115]/90 backdrop-blur border-b border-[#2E3340] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg border border-[#2E3340] bg-[#161920] p-2 text-[#F8FAFC] cursor-pointer"
              aria-label="Abrir menú"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="font-display text-lg sm:text-2xl font-extrabold uppercase tracking-tight text-[#F8FAFC] truncate">
              {ROUTE_TITLES[route]}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Box */}
            <div className="hidden md:flex items-center relative">
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Buscar documento, nombre o código..."
                className="w-60 xl:w-72 rounded-lg border border-[#2E3340] bg-[#161920] px-3.5 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#71717A] focus:border-[#FACC15] focus:outline-hidden"
              />
            </div>

            {/* API Connection Settings Button */}
            <button
              type="button"
              onClick={() => {
                setTempApiUrl(apiBaseUrl);
                setConfigOpen(true);
              }}
              title="Configurar conexión API"
              className="inline-flex items-center gap-2 rounded-lg border border-[#2E3340] bg-[#161920] px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-[#F8FAFC] hover:border-[#3F4658] transition-colors cursor-pointer"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.estado === 'operativo'
                    ? 'bg-[#22C55E]'
                    : healthError
                      ? 'bg-[#EF4444]'
                      : 'bg-[#F59E0B]'
                }`}
              />
              <Settings className="h-3.5 w-3.5" />
            </button>

            {/* User Profile Popover Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-lg border border-transparent hover:border-[#2E3340] hover:bg-[#161920] px-2 py-1 transition-colors cursor-pointer"
              >
                <span className="h-8 w-8 rounded-full bg-[#FACC15] text-[#0F1115] font-display text-sm font-extrabold flex items-center justify-center shrink-0">
                  {getInitials(displayName)}
                </span>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-[#F8FAFC] truncate max-w-[140px]">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-[#A1A1AA]">{roleLabel}</p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[#A1A1AA]" />
              </button>

              {profileOpen ? (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setProfileOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#2E3340] bg-[#161920] p-4 shadow-2xl z-40">
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#2E3340]">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="h-10 w-10 rounded-full bg-[#FACC15] text-[#0F1115] font-display text-base font-extrabold flex items-center justify-center shrink-0">
                          {getInitials(fullName)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F8FAFC] truncate">
                            {fullName}
                          </p>
                          <p className="text-xs text-[#A1A1AA] truncate">
                            {empleadoActual?.cargo || roleLabel}
                          </p>
                        </div>
                      </div>
                      <StatusBadge
                        tone={
                          empleadoActual?.estado === 'inactivo'
                            ? 'danger'
                            : 'success'
                        }
                        label={
                          empleadoActual?.estado === 'inactivo'
                            ? 'Inactivo'
                            : 'Activo'
                        }
                      />
                    </div>

                    <dl className="mt-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <dt className="text-[#A1A1AA]">Usuario</dt>
                        <dd className="font-mono text-[#F8FAFC]">
                          {usuario?.nombre_usuario}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-[#A1A1AA]">Documento</dt>
                        <dd className="font-mono tabular-nums text-[#F8FAFC]">
                          {empleadoActual?.numero_documento || '—'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-[#A1A1AA]">Rol de acceso</dt>
                        <dd className="text-[#FACC15] font-medium">{roleLabel}</dd>
                      </div>
                    </dl>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#2E3340] bg-[#1C2029] px-3 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#252A36] transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Cerrar sesión
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* API Connection Modal */}
      <Modal
        open={configOpen}
        title="Conexión con el servidor API"
        subtitle="Configura la dirección base del backend REST para consultar los datos reales."
        onClose={() => setConfigOpen(false)}
      >
        <form onSubmit={handleSaveApiUrl} className="space-y-4">
          <div>
            <label
              htmlFor="api_base_url"
              className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
            >
              URL base de la API
            </label>
            <input
              id="api_base_url"
              type="url"
              value={tempApiUrl}
              onChange={(e) => setTempApiUrl(e.target.value)}
              placeholder="http://localhost:8000"
              className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
              required
            />
          </div>

          <div className="rounded-lg border border-[#2E3340] bg-[#0B0D10] p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[#A1A1AA]">Estado del servicio</span>
              <span
                className={
                  health?.estado === 'operativo'
                    ? 'text-[#22C55E] font-medium'
                    : 'text-[#EF4444] font-medium'
                }
              >
                {health ? health.estado.toUpperCase() : 'SIN CONEXIÓN'}
              </span>
            </div>
            {health ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[#A1A1AA]">Motor relacional</span>
                  <span className="text-[#F8FAFC]">
                    {health.postgresql_sp_ok ? 'Operativo' : 'Degradado'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#A1A1AA]">Motor documental</span>
                  <span className="text-[#F8FAFC]">
                    {health.mongodb_ok ? 'Operativo' : 'Degradado'}
                  </span>
                </div>
              </>
            ) : healthError ? (
              <p className="text-[#EF4444]">{healthError}</p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setConfigOpen(false)}
              className="rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#252A36] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-[#0F1115] hover:bg-[#EAB308] cursor-pointer"
            >
              Guardar y verificar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SubFormShell({
  backLabel,
  onBack,
  moduleName,
  children,
}: {
  backLabel: string;
  onBack: () => void;
  moduleName: string;
  children: React.ReactNode;
}) {
  const { isAdmin } = useApp();
  return (
    <div className="min-h-screen bg-[#0F1115] text-[#F8FAFC] flex flex-col">
      <header className="h-16 border-b border-[#2E3340] bg-[#0B0D10] px-4 sm:px-8 flex items-center justify-between">
        <TitanLogo subtitle={isAdmin ? 'ADMIN' : 'STAFF'} onClick={onBack} />
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </button>
      </header>
      <main className="flex-1 px-4 sm:px-8 py-8 max-w-5xl w-full mx-auto">
        {children}
      </main>
      <footer className="border-t border-[#2E3340] px-4 sm:px-8 py-4 flex items-center justify-between text-xs text-[#71717A]">
        <span>TITAN GYM · {moduleName}</span>
        <span>{isAdmin ? 'Módulo Administrativo' : 'Módulo Operativo'}</span>
      </footer>
    </div>
  );
}
