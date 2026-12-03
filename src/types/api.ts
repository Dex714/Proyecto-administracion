export type RolUsuario = 'administrador' | 'empleado';

export interface UsuarioSesion {
  id_usuario: number;
  nombre_usuario: string;
  rol: RolUsuario;
  id_empleado: number;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  usuario: UsuarioSesion;
}

export interface HealthResponse {
  estado: string;
  postgresql_sp_ok: boolean;
  postgresql_detalle: string;
  mongodb_ok: boolean;
  mongodb_detalle: string;
  usuario_postgres?: string;
  base_mongo?: string;
}

export interface TipoDocumento {
  id_tipo_documento: number;
  abreviatura: string;
  nombre_completo: string;
}

export interface MetodoPago {
  id_metodo_pago: number;
  metodo_pago: string;
}

export interface Cliente {
  numero_documento: string;
  id_tipo_documento: number;
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string | null;
  fecha_registro: string;
  estado: 'activo' | 'inactivo';
}

export interface ClienteCrearPayload {
  numero_documento: string;
  id_tipo_documento: number;
  nombre1: string;
  nombre2?: string | null;
  apellido1: string;
  apellido2?: string | null;
}

export interface Empleado {
  id_empleado: number;
  numero_documento: string;
  id_tipo_documento: number;
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string | null;
  cargo: string;
  salario: number | string;
  fecha_ingreso: string;
  estado: 'activo' | 'inactivo';
}

export interface EmpleadoCrearPayload {
  numero_documento: string;
  id_tipo_documento: number;
  nombre1: string;
  nombre2?: string | null;
  apellido1: string;
  apellido2?: string | null;
  cargo: string;
  salario: number;
}

export interface UsuarioCrearPayload {
  nombre_usuario: string;
  contrasena: string;
  rol: RolUsuario;
  id_empleado: number;
}

export interface Plan {
  id_plan: number;
  nombre: string;
  descripcion: string | null;
  precio: number | string;
  duracion_dias: number;
  estado: 'activo' | 'inactivo';
  incluye_rutina: boolean;
}

export interface Membresia {
  id_membresia: number;
  documento_cliente: string;
  nombre_cliente: string;
  apellido_cliente: string;
  fecha_inicio: string;
  fecha_fin: string;
  valor: number | string;
  estado: 'activo' | 'inactivo';
}

export interface MembresiaCrearPayload {
  numero_documento: string;
  id_plan: number;
  fecha_inicio: string;
}

export interface Pago {
  id_pago: number;
  fecha: string;
  metodo_pago: string;
  valor: number | string;
  id_membresia: number;
}

export interface PagoRegistrarPayload {
  id_membresia: number;
  id_metodo_pago: number;
  valor: number;
}

export interface ClaseGrupal {
  id_clase: number;
  nombre: string;
  fecha_hora_inicio: string;
  fecha_hora_fin: string;
  capacidad_maxima: number;
  descripcion: string | null;
  estado: 'programada' | 'en_curso' | 'finalizada';
  id_empleado: number;
  empleado_responsable: string;
  inscritos: number;
}

export interface ClaseCrearPayload {
  nombre: string;
  fecha_hora_inicio: string;
  fecha_hora_fin: string;
  capacidad_maxima: number;
  descripcion?: string | null;
  id_empleado: number;
}

export interface ClaseInscrito {
  numero_documento: string;
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string | null;
  fecha_inscripcion: string;
  estado: 'inscrito' | 'cancelado';
}

export interface Area {
  id_area: number;
  nombre: string;
  descripcion: string | null;
}

export interface Equipo {
  id_equipo: number;
  nombre: string;
  marca: string | null;
  fecha_adquisicion: string | null;
  estado: 'operativo' | 'en_mantenimiento' | 'fuera_de_servicio';
  id_area: number;
  nombre_area: string;
}

export interface EquipoCrearPayload {
  nombre: string;
  marca?: string | null;
  fecha_adquisicion?: string | null;
  id_area: number;
}

export interface Mantenimiento {
  id_mantenimiento: number;
  fecha_mantenimiento: string;
  tipo_mantenimiento: 'preventivo' | 'correctivo';
  descripcion: string | null;
  costo: number | string;
  estado: 'programado' | 'en_proceso' | 'finalizado';
  id_equipo: number;
  nombre_equipo: string;
  id_empleado: number;
}

export interface MantenimientoCrearPayload {
  id_equipo: number;
  id_empleado: number;
  fecha_mantenimiento: string;
  tipo_mantenimiento: 'preventivo' | 'correctivo';
  descripcion?: string | null;
  costo: number;
  estado: 'programado' | 'en_proceso' | 'finalizado';
}

export interface Producto {
  id_producto: number;
  nombre: string;
  codigo: string;
  stock_actual: number;
  stock_minimo: number;
  precio_venta: number | string;
  estado: 'activo' | 'inactivo';
}

export interface ProductoStockBajo {
  id_producto: number;
  nombre: string;
  codigo: string;
  stock_actual: number;
  stock_minimo: number;
}

export interface ProductoCrearPayload {
  nombre: string;
  codigo: string;
  stock_inicial: number;
  stock_minimo: number;
  precio_venta: number;
}

export interface Venta {
  id_compra: number;
  fecha_hora: string;
  estado: 'pagado' | 'pendiente' | 'anulado';
  numero_documento: string;
  cliente: string;
  id_empleado: number;
  empleado: string;
  metodo_pago: string;
  total: number | string;
}

export interface VentaDetalleItem {
  id_producto: number;
  nombre_producto: string;
  cantidad: number;
  precio_unitario: number | string;
  subtotal: number | string;
}

export interface VentaCrearPayload {
  id_metodo_pago: number;
  numero_documento: string;
  id_empleado: number;
  items: { id_producto: number; cantidad: number }[];
}

export interface Ejercicio {
  id: string;
  nombre: string;
  descripcion: string;
  grupo_muscular: string[];
  imagenes: string[];
  instrucciones: string[];
}

export interface EjercicioCrearPayload {
  nombre: string;
  descripcion: string;
  grupo_muscular: string[];
  imagenes: string[];
  instrucciones: string[];
}

export interface RutinaEjercicioItem {
  id_ejercicio: string;
  orden: number;
  series: number;
  repeticiones: number | string;
  carga_kg: number;
}

export interface Rutina {
  id: string;
  nombre: string;
  numero_documento: string;
  id_empleado: number;
  ejercicios: RutinaEjercicioItem[];
  fecha_creacion?: string;
}

export interface RutinaCrearPayload {
  nombre: string;
  numero_documento: string;
  id_empleado: number;
  ejercicios: RutinaEjercicioItem[];
}

export interface Asistencia {
  id: string;
  id_membresia: number;
  fecha_hora_entrada: string;
  fecha_hora_salida: string | null;
}

export type AppRoute =
  | 'landing'
  | 'inscripcion'
  | 'login'
  | 'dashboard'
  | 'clientes'
  | 'empleados'
  | 'empleados_nuevo'
  | 'planes'
  | 'membresias_nueva'
  | 'pagos'
  | 'pagos_nuevo'
  | 'asistencias'
  | 'clases'
  | 'clases_nueva'
  | 'rutinas'
  | 'rutinas_nueva'
  | 'equipos'
  | 'equipos_nuevo'
  | 'mantenimiento'
  | 'mantenimiento_nuevo'
  | 'productos'
  | 'productos_nuevo'
  | 'ventas';
