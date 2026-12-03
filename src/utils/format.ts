export function formatCOP(value: number | string | null | undefined): string {
  const num = typeof value === 'string' ? parseFloat(value) : Number(value ?? 0);
  if (!Number.isFinite(num)) return '$0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(num);
}

export function toNumber(value: number | string | null | undefined): number {
  const num = typeof value === 'string' ? parseFloat(value) : Number(value ?? 0);
  return Number.isFinite(num) ? num : 0;
}

export function formatFullName(person: {
  nombre1?: string | null;
  nombre2?: string | null;
  apellido1?: string | null;
  apellido2?: string | null;
}): string {
  return [person.nombre1, person.nombre2, person.apellido1, person.apellido2]
    .map((p) => (p ?? '').trim())
    .filter(Boolean)
    .join(' ');
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const normalized = dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function daysUntil(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T23:59:59`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - todayStart.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export type MembresiaVisualEstado =
  | 'activa'
  | 'por_vencer'
  | 'vencida'
  | 'inactiva'
  | 'pendiente_pago';

export function classifyMembership(
  estado: 'activo' | 'inactivo',
  fechaFin: string
): { key: MembresiaVisualEstado; label: string; daysRemaining: number | null } {
  const days = daysUntil(fechaFin);
  if (estado === 'inactivo') {
    return { key: 'inactiva', label: 'Inactiva', daysRemaining: days };
  }
  if (days !== null && days < 0) {
    return { key: 'vencida', label: 'Vencida', daysRemaining: days };
  }
  if (days !== null && days <= 7) {
    return { key: 'por_vencer', label: 'Por vencer', daysRemaining: days };
  }
  return { key: 'activa', label: 'Activa', daysRemaining: days };
}

export function classifyMembershipWithPayment(
  estado: 'activo' | 'inactivo',
  fechaFin: string,
  options?: {
    paymentKnown?: boolean;
    totalPagado?: number;
    valorTotal?: number | string;
  }
): { key: MembresiaVisualEstado; label: string; daysRemaining: number | null } {
  const days = daysUntil(fechaFin);
  if (estado === 'inactivo') {
    return { key: 'inactiva', label: 'Inactiva', daysRemaining: days };
  }
  if (options?.paymentKnown) {
    const totalPagado = options.totalPagado ?? 0;
    const expected = toNumber(options.valorTotal);
    const isPaid = expected <= 0 ? totalPagado > 0 : totalPagado + 0.01 >= expected;
    if (!isPaid) {
      return {
        key: 'pendiente_pago',
        label: totalPagado > 0 ? 'Pago parcial' : 'Pendiente de pago',
        daysRemaining: days,
      };
    }
  }
  return classifyMembership(estado, fechaFin);
}

export function todayISO(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toDateTimeLocalInput(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function getComputedMaintenanceStatus(
  fechaStr: string
): 'programado' | 'en_proceso' | 'finalizado' {
  const dateOnly = fechaStr.slice(0, 10);
  const today = todayISO();
  if (dateOnly > today) return 'programado';
  if (dateOnly === today) return 'en_proceso';
  return 'finalizado';
}

export function getEffectiveClassStatus(clase: {
  estado: 'programada' | 'en_curso' | 'finalizada';
  fecha_hora_inicio: string;
  fecha_hora_fin: string;
}): 'programada' | 'en_curso' | 'finalizada' {
  const startMs = new Date(clase.fecha_hora_inicio).getTime();
  const endMs = new Date(clase.fecha_hora_fin).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return clase.estado;
  }
  const nowMs = Date.now();
  if (nowMs >= endMs) return 'finalizada';
  if (nowMs >= startMs) return 'en_curso';
  return 'programada';
}

export function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}
