import type {
  Area,
  Asistencia,
  ClaseCrearPayload,
  ClaseGrupal,
  ClaseInscrito,
  Cliente,
  ClienteCrearPayload,
  Ejercicio,
  EjercicioCrearPayload,
  Empleado,
  EmpleadoCrearPayload,
  Equipo,
  EquipoCrearPayload,
  HealthResponse,
  LoginResponse,
  Mantenimiento,
  MantenimientoCrearPayload,
  Membresia,
  MembresiaCrearPayload,
  MetodoPago,
  Pago,
  PagoRegistrarPayload,
  Plan,
  Producto,
  ProductoCrearPayload,
  ProductoStockBajo,
  Rutina,
  RutinaCrearPayload,
  TipoDocumento,
  UsuarioCrearPayload,
  Venta,
  VentaCrearPayload,
  VentaDetalleItem,
} from '@/src/types/api';
import { normalizeBaseUrl } from '@/src/utils/format';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface ListResponse<T> {
  total?: number;
  data: T[];
}

function sanitizeMessage(msg: string): string {
  // Never surface internal SQL procedure or function identifiers in UI notifications
  return msg
    .replace(/\b(?:sp|fn|trg|v)_[a-z0-9_]+\b/gi, 'el servicio')
    .replace(/mediante el servicio\.?/gi, 'correctamente.')
    .trim();
}

export class TitanApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = normalizeBaseUrl(baseUrl);
  }

  setBaseUrl(url: string) {
    this.baseUrl = normalizeBaseUrl(url);
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    if (!headers.has('Accept')) headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (this.token) {
      headers.set('Authorization', `Bearer ${this.token}`);
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers,
      });
    } catch {
      throw new ApiError(
        `No fue posible conectar con el servidor API en ${this.baseUrl}. Verifica que el backend esté en ejecución.`,
        0
      );
    }

    const text = await response.text();
    let payload: unknown = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = text;
      }
    }

    if (!response.ok) {
      let detail = `Error del servidor (${response.status})`;
      if (payload && typeof payload === 'object' && 'detail' in payload) {
        const rawDetail = (payload as { detail: unknown }).detail;
        if (typeof rawDetail === 'string') {
          detail = sanitizeMessage(rawDetail);
        } else if (Array.isArray(rawDetail) && rawDetail.length > 0) {
          detail = rawDetail
            .map((err) => {
              if (err && typeof err === 'object' && 'msg' in err) {
                return String((err as { msg: unknown }).msg);
              }
              return JSON.stringify(err);
            })
            .join(' · ');
        }
      }
      throw new ApiError(detail, response.status);
    }

    return payload as T;
  }

  // Sistema y Autenticación
  health(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/api/v1/health');
  }

  login(nombre_usuario: string, contrasena: string): Promise<LoginResponse> {
    return this.request<LoginResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ nombre_usuario, contrasena }),
    });
  }

  crearUsuario(payload: UsuarioCrearPayload): Promise<{ mensaje: string; id_usuario: number }> {
    return this.request('/api/v1/auth/usuarios', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Catálogos
  async listarTiposDocumento(): Promise<TipoDocumento[]> {
    const res = await this.request<ListResponse<TipoDocumento>>('/api/v1/catalogos/tipos-documento');
    return res.data ?? [];
  }

  async listarMetodosPago(): Promise<MetodoPago[]> {
    const res = await this.request<ListResponse<MetodoPago>>('/api/v1/catalogos/metodos-pago');
    return res.data ?? [];
  }

  // Clientes
  async listarClientes(): Promise<Cliente[]> {
    const res = await this.request<ListResponse<Cliente>>('/api/v1/clientes');
    return res.data ?? [];
  }

  async consultarCliente(numeroDocumento: string): Promise<Cliente> {
    const res = await this.request<{ data: Cliente }>(
      `/api/v1/clientes/${encodeURIComponent(numeroDocumento)}`
    );
    return res.data;
  }

  verificarClienteExiste(numeroDocumento: string): Promise<{ numero_documento: string; activo: boolean }> {
    return this.request(`/api/v1/clientes/${encodeURIComponent(numeroDocumento)}/existe`);
  }

  verificarDerechoRutina(numeroDocumento: string): Promise<{ numero_documento: string; incluye_rutina: boolean }> {
    return this.request(`/api/v1/clientes/${encodeURIComponent(numeroDocumento)}/derecho-rutina`);
  }

  crearCliente(payload: ClienteCrearPayload): Promise<{ mensaje: string; numero_documento: string }> {
    return this.request('/api/v1/clientes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Empleados
  async listarEmpleados(): Promise<Empleado[]> {
    const res = await this.request<ListResponse<Empleado>>('/api/v1/empleados');
    return res.data ?? [];
  }

  crearEmpleado(payload: EmpleadoCrearPayload): Promise<{ mensaje: string; id_empleado: number }> {
    return this.request('/api/v1/empleados', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Planes, Membresías y Pagos
  async listarPlanes(): Promise<Plan[]> {
    const res = await this.request<ListResponse<Plan>>('/api/v1/planes');
    return res.data ?? [];
  }

  async listarMembresias(): Promise<Membresia[]> {
    const res = await this.request<ListResponse<Membresia>>('/api/v1/membresias');
    return res.data ?? [];
  }

  crearMembresia(payload: MembresiaCrearPayload): Promise<{ mensaje: string; id_membresia: number }> {
    return this.request('/api/v1/membresias', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async listarPagosMembresia(idMembresia: number): Promise<Pago[]> {
    const res = await this.request<ListResponse<Pago>>(`/api/v1/membresias/${idMembresia}/pagos`);
    return res.data ?? [];
  }

  registrarPago(payload: PagoRegistrarPayload): Promise<{ mensaje: string; id_pago: number }> {
    return this.request('/api/v1/pagos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Clases Grupales
  async listarClases(): Promise<ClaseGrupal[]> {
    const res = await this.request<ListResponse<ClaseGrupal>>('/api/v1/clases');
    return res.data ?? [];
  }

  crearClase(payload: ClaseCrearPayload): Promise<{ mensaje: string; id_clase: number }> {
    return this.request('/api/v1/clases', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async listarInscritosClase(idClase: number): Promise<ClaseInscrito[]> {
    const res = await this.request<ListResponse<ClaseInscrito>>(`/api/v1/clases/${idClase}/inscritos`);
    return res.data ?? [];
  }

  inscribirClienteClase(idClase: number, numero_documento: string): Promise<{ mensaje: string }> {
    return this.request(`/api/v1/clases/${idClase}/inscribir`, {
      method: 'POST',
      body: JSON.stringify({ numero_documento }),
    });
  }

  // Áreas, Equipos y Mantenimiento
  async listarAreas(): Promise<Area[]> {
    const res = await this.request<ListResponse<Area>>('/api/v1/areas');
    return res.data ?? [];
  }

  async listarEquipos(): Promise<Equipo[]> {
    const res = await this.request<ListResponse<Equipo>>('/api/v1/equipos');
    return res.data ?? [];
  }

  crearEquipo(payload: EquipoCrearPayload): Promise<{ mensaje: string; id_equipo: number }> {
    return this.request('/api/v1/equipos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async listarMantenimientos(): Promise<Mantenimiento[]> {
    const res = await this.request<ListResponse<Mantenimiento>>('/api/v1/mantenimientos');
    return res.data ?? [];
  }

  crearMantenimiento(
    payload: MantenimientoCrearPayload
  ): Promise<{ mensaje: string; id_mantenimiento: number }> {
    return this.request('/api/v1/mantenimientos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Inventario y Ventas
  async listarProductos(): Promise<Producto[]> {
    const res = await this.request<ListResponse<Producto>>('/api/v1/productos');
    return res.data ?? [];
  }

  async listarProductosStockBajo(): Promise<ProductoStockBajo[]> {
    const res = await this.request<ListResponse<ProductoStockBajo>>('/api/v1/productos/stock-bajo');
    return res.data ?? [];
  }

  crearProducto(payload: ProductoCrearPayload): Promise<{ mensaje: string; id_producto: number }> {
    return this.request('/api/v1/productos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  ajustarStockProducto(idProducto: number, cantidad: number): Promise<{ mensaje: string }> {
    return this.request(`/api/v1/productos/${idProducto}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ cantidad }),
    });
  }

  async listarVentas(): Promise<Venta[]> {
    const res = await this.request<ListResponse<Venta>>('/api/v1/ventas');
    return res.data ?? [];
  }

  async consultarDetalleVenta(idCompra: number): Promise<VentaDetalleItem[]> {
    const res = await this.request<{ id_compra: number; items: VentaDetalleItem[] }>(
      `/api/v1/ventas/${idCompra}`
    );
    return res.items ?? [];
  }

  crearVenta(payload: VentaCrearPayload): Promise<{ mensaje: string; id_compra: number }> {
    return this.request('/api/v1/ventas', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  anularVenta(idCompra: number): Promise<{ mensaje: string; id_compra: number }> {
    return this.request(`/api/v1/ventas/${idCompra}/anular`, {
      method: 'POST',
    });
  }

  // Ejercicios, Rutinas y Asistencias
  async listarEjercicios(grupoMuscular?: string): Promise<Ejercicio[]> {
    const qs = grupoMuscular ? `?grupo_muscular=${encodeURIComponent(grupoMuscular)}` : '';
    const res = await this.request<ListResponse<Ejercicio>>(`/api/v1/ejercicios${qs}`);
    return res.data ?? [];
  }

  crearEjercicio(payload: EjercicioCrearPayload): Promise<{ mensaje: string; data: Ejercicio }> {
    return this.request('/api/v1/ejercicios', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  actualizarEjercicio(
    idEjercicio: string,
    payload: Partial<EjercicioCrearPayload>
  ): Promise<{ mensaje: string; data: Ejercicio }> {
    return this.request(`/api/v1/ejercicios/${encodeURIComponent(idEjercicio)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  eliminarEjercicio(idEjercicio: string): Promise<{ mensaje: string }> {
    return this.request(`/api/v1/ejercicios/${encodeURIComponent(idEjercicio)}`, {
      method: 'DELETE',
    });
  }

  async listarRutinas(numeroDocumento?: string): Promise<Rutina[]> {
    const qs = numeroDocumento ? `?numero_documento=${encodeURIComponent(numeroDocumento)}` : '';
    const res = await this.request<ListResponse<Rutina>>(`/api/v1/rutinas${qs}`);
    return res.data ?? [];
  }

  crearRutina(payload: RutinaCrearPayload): Promise<{ mensaje: string; data: Rutina }> {
    return this.request('/api/v1/rutinas', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async listarAsistencias(params?: { id_membresia?: number; solo_abiertas?: boolean }): Promise<Asistencia[]> {
    const sp = new URLSearchParams();
    if (params?.id_membresia) sp.set('id_membresia', String(params.id_membresia));
    if (params?.solo_abiertas) sp.set('solo_abiertas', 'true');
    const qs = sp.toString() ? `?${sp.toString()}` : '';
    const res = await this.request<ListResponse<Asistencia>>(`/api/v1/asistencias${qs}`);
    return res.data ?? [];
  }

  registrarEntrada(id_membresia: number): Promise<{ mensaje: string; data: Asistencia }> {
    return this.request('/api/v1/asistencias/entrada', {
      method: 'POST',
      body: JSON.stringify({ id_membresia }),
    });
  }

  registrarSalida(id_membresia: number): Promise<{ mensaje: string; data: Asistencia }> {
    return this.request('/api/v1/asistencias/salida', {
      method: 'POST',
      body: JSON.stringify({ id_membresia }),
    });
  }
}
