import React, {
  createContext,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ApiError, TitanApiClient } from '@/src/services/apiClient';
import type {
  AppRoute,
  Empleado,
  HealthResponse,
  MetodoPago,
  RolUsuario,
  TipoDocumento,
  UsuarioSesion,
} from '@/src/types/api';
import { normalizeBaseUrl } from '@/src/utils/format';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  apiBaseUrl: string;
  setApiBaseUrl: (url: string) => void;
  api: TitanApiClient;
  token: string | null;
  usuario: UsuarioSesion | null;
  empleadoActual: Empleado | null;
  isStaffSession: boolean;
  isAdmin: boolean;
  loginWithCredentials: (nombreUsuario: string, contrasena: string) => Promise<void>;
  enterOpenAccessMode: (rol: RolUsuario, empleado?: Empleado | null) => void;
  logout: () => void;
  health: HealthResponse | null;
  healthLoading: boolean;
  healthError: string | null;
  refreshHealth: () => Promise<HealthResponse | null>;
  tiposDocumento: TipoDocumento[];
  metodosPago: MetodoPago[];
  catalogosStatus: 'idle' | 'ok' | 'unavailable';
  refreshCatalogs: () => Promise<void>;
  globalSearch: string;
  deferredGlobalSearch: string;
  setGlobalSearch: (q: string) => void;
  toasts: ToastItem[];
  notify: (type: ToastItem['type'], message: string) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const STORAGE_URL_KEY = 'titan_gym_api_url';
const STORAGE_TOKEN_KEY = 'titan_gym_token';
const STORAGE_USER_KEY = 'titan_gym_user';

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [apiBaseUrl, setApiBaseUrlState] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_URL_KEY);
    return normalizeBaseUrl(saved || DEFAULT_API_URL);
  });

  const [token, setToken] = useState<string | null>(() => {
    return sessionStorage.getItem(STORAGE_TOKEN_KEY);
  });

  const [usuario, setUsuario] = useState<UsuarioSesion | null>(() => {
    const raw = sessionStorage.getItem(STORAGE_USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UsuarioSesion;
    } catch {
      return null;
    }
  });

  const [route, setRoute] = useState<AppRoute>(() => {
    const rawUser = sessionStorage.getItem(STORAGE_USER_KEY);
    return rawUser ? 'dashboard' : 'landing';
  });

  const [empleadoActual, setEmpleadoActual] = useState<Empleado | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(false);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [tiposDocumento, setTiposDocumento] = useState<TipoDocumento[]>([]);
  const [metodosPago, setMetodosPago] = useState<MetodoPago[]>([]);
  const [catalogosStatus, setCatalogosStatus] = useState<'idle' | 'ok' | 'unavailable'>('idle');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const deferredGlobalSearch = useDeferredValue(globalSearch);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const api = useMemo(() => {
    const client = new TitanApiClient(apiBaseUrl);
    client.setToken(token);
    return client;
  }, [apiBaseUrl, token]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastItem['type'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 5000);
    },
    [dismissToast]
  );

  const setApiBaseUrl = useCallback(
    (url: string) => {
      const normalized = normalizeBaseUrl(url || DEFAULT_API_URL);
      setApiBaseUrlState(normalized);
      localStorage.setItem(STORAGE_URL_KEY, normalized);
      api.setBaseUrl(normalized);
    },
    [api]
  );

  const refreshHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const res = await api.health();
      setHealth(res);
      return res;
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Sin conexión con la API.';
      setHealth(null);
      setHealthError(msg);
      return null;
    } finally {
      setHealthLoading(false);
    }
  }, [api]);

  const refreshCatalogs = useCallback(async () => {
    try {
      const [docs, metodos] = await Promise.all([
        api.listarTiposDocumento(),
        api.listarMetodosPago(),
      ]);
      setTiposDocumento(docs);
      setMetodosPago(metodos);
      setCatalogosStatus('ok');
    } catch {
      setCatalogosStatus('unavailable');
    }
  }, [api]);

  useEffect(() => {
    void refreshHealth();
    void refreshCatalogs();
  }, [refreshHealth, refreshCatalogs]);

  useEffect(() => {
    if (!usuario) {
      setEmpleadoActual(null);
      return;
    }
    let cancelled = false;
    api
      .listarEmpleados()
      .then((list) => {
        if (cancelled) return;
        const found = list.find((e) => e.id_empleado === usuario.id_empleado) ?? null;
        setEmpleadoActual(found);
      })
      .catch(() => {
        if (!cancelled) setEmpleadoActual(null);
      });
    return () => {
      cancelled = true;
    };
  }, [api, usuario]);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loginWithCredentials = useCallback(
    async (nombreUsuario: string, contrasena: string) => {
      const res = await api.login(nombreUsuario, contrasena);
      api.setToken(res.access_token);
      setToken(res.access_token);
      setUsuario(res.usuario);
      sessionStorage.setItem(STORAGE_TOKEN_KEY, res.access_token);
      sessionStorage.setItem(STORAGE_USER_KEY, JSON.stringify(res.usuario));
      notify('success', `Bienvenido, ${res.usuario.nombre_usuario}.`);
      setRoute('dashboard');
      void refreshCatalogs();
    },
    [api, notify, refreshCatalogs]
  );

  const enterOpenAccessMode = useCallback(
    (rol: RolUsuario, empleado?: Empleado | null) => {
      const fallbackUser: UsuarioSesion = {
        id_usuario: 0,
        nombre_usuario: empleado
          ? `${empleado.nombre1} ${empleado.apellido1}`.trim()
          : rol === 'administrador'
            ? 'Administrador'
            : 'Personal operativo',
        rol,
        id_empleado: empleado?.id_empleado ?? 1,
      };
      api.setToken(null);
      setToken(null);
      setUsuario(fallbackUser);
      sessionStorage.removeItem(STORAGE_TOKEN_KEY);
      sessionStorage.setItem(STORAGE_USER_KEY, JSON.stringify(fallbackUser));
      setRoute('dashboard');
    },
    [api]
  );

  const logout = useCallback(() => {
    api.setToken(null);
    setToken(null);
    setUsuario(null);
    setEmpleadoActual(null);
    sessionStorage.removeItem(STORAGE_TOKEN_KEY);
    sessionStorage.removeItem(STORAGE_USER_KEY);
    setGlobalSearch('');
    setRoute('login');
  }, [api]);

  const isStaffSession = Boolean(usuario);
  const isAdmin = usuario?.rol === 'administrador';

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      apiBaseUrl,
      setApiBaseUrl,
      api,
      token,
      usuario,
      empleadoActual,
      isStaffSession,
      isAdmin,
      loginWithCredentials,
      enterOpenAccessMode,
      logout,
      health,
      healthLoading,
      healthError,
      refreshHealth,
      tiposDocumento,
      metodosPago,
      catalogosStatus,
      refreshCatalogs,
      globalSearch,
      deferredGlobalSearch,
      setGlobalSearch,
      toasts,
      notify,
      dismissToast,
    }),
    [
      route,
      navigate,
      apiBaseUrl,
      setApiBaseUrl,
      api,
      token,
      usuario,
      empleadoActual,
      isStaffSession,
      isAdmin,
      loginWithCredentials,
      enterOpenAccessMode,
      logout,
      health,
      healthLoading,
      healthError,
      refreshHealth,
      tiposDocumento,
      metodosPago,
      catalogosStatus,
      refreshCatalogs,
      globalSearch,
      deferredGlobalSearch,
      toasts,
      notify,
      dismissToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe utilizarse dentro de AppProvider');
  return ctx;
}
