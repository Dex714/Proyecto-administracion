import React, { useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  RefreshCw,
  ServerCrash,
  X,
} from 'lucide-react';
import { useApp } from '@/src/context/AppContext';

export function TitanLogo({
  subtitle,
  onClick,
}: {
  subtitle?: string;
  onClick?: () => void;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`inline-flex items-center gap-2.5 text-left ${
        onClick ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''
      }`}
    >
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#FACC15] text-[#0F1115] font-display text-xl font-extrabold leading-none">
        T
      </span>
      <span className="font-display text-2xl font-extrabold tracking-tight text-[#F8FAFC] leading-none">
        TITAN
      </span>
      {subtitle ? (
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#FACC15]">
          {subtitle}
        </span>
      ) : null}
    </Tag>
  );
}

export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent';

export function StatusBadge({
  tone,
  label,
}: {
  tone: BadgeTone;
  label: string;
}) {
  const styles: Record<BadgeTone, string> = {
    success: 'bg-[#14532D]/70 text-[#86EFAC] border-[#22C55E]/30',
    warning: 'bg-[#78350F]/60 text-[#FDE68A] border-[#F59E0B]/35',
    danger: 'bg-[#7F1D1D]/65 text-[#FECACA] border-[#EF4444]/35',
    neutral: 'bg-[#252A36] text-[#CBD5E1] border-[#3F4658]',
    accent: 'bg-[#423606] text-[#FACC15] border-[#FACC15]/40',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styles[tone]}`}
    >
      {label}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
      <div className="min-w-0">
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm text-[#A1A1AA] max-w-2xl">{description}</p>
        ) : null}
      </div>
      {action ? <div className="flex items-center gap-2 shrink-0">{action}</div> : null}
    </div>
  );
}

export function DataStateWrapper({
  loading,
  error,
  isEmpty,
  emptyTitle,
  emptyDescription,
  emptyAction,
  onRetry,
  skeletonRows = 4,
  children,
}: {
  loading: boolean;
  error: string | null;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  onRetry?: () => void;
  skeletonRows?: number;
  children: React.ReactNode;
}) {
  if (loading) {
    return (
      <div className="rounded-xl border border-[#2E3340] bg-[#161920] p-5 space-y-3">
        {Array.from({ length: skeletonRows }).map((_, i) => (
          <div
            key={i}
            className="h-11 w-full animate-pulse rounded-lg bg-[#1C2029]"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-[#EF4444]/40 bg-[#161920] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ServerCrash className="h-5 w-5 text-[#EF4444] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-[#F8FAFC]">
              Error al consultar la API
            </h3>
            <p className="mt-1 text-sm text-[#A1A1AA]">{error}</p>
          </div>
        </div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2E3340] bg-[#1C2029] px-4 py-2 text-sm text-[#F8FAFC] hover:bg-[#252A36] transition-colors shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            Reintentar
          </button>
        ) : null}
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="rounded-xl border border-dashed border-[#2E3340] bg-[#161920] px-6 py-12 text-center">
        <p className="text-base font-medium text-[#F8FAFC]">
          {emptyTitle || 'Sin registros disponibles'}
        </p>
        {emptyDescription ? (
          <p className="mt-1 text-sm text-[#A1A1AA] max-w-md mx-auto">
            {emptyDescription}
          </p>
        ) : null}
        {emptyAction ? <div className="mt-5">{emptyAction}</div> : null}
      </div>
    );
  }

  return <>{children}</>;
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} rounded-xl border border-[#2E3340] bg-[#161920] shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#2E3340] px-6 py-4">
          <div>
            <h3 className="font-display text-xl font-bold uppercase tracking-tight text-[#F8FAFC]">
              {title}
            </h3>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-[#A1A1AA]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-[#252A36] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-[#22C55E] shrink-0" />
          ) : t.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-[#EF4444] shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-[#FACC15] shrink-0" />
          );
        const border =
          t.type === 'success'
            ? 'border-[#22C55E]/40'
            : t.type === 'error'
              ? 'border-[#EF4444]/50'
              : 'border-[#FACC15]/40';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${border} bg-[#161920] px-4 py-3 text-sm text-[#F8FAFC] shadow-xl`}
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 text-xs sm:text-sm leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-[#A1A1AA] hover:text-[#F8FAFC] cursor-pointer"
              aria-label="Descartar notificación"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function DocTypeSelect({
  value,
  onChange,
  id = 'id_tipo_documento',
}: {
  value: number;
  onChange: (id: number) => void;
  id?: string;
}) {
  const { tiposDocumento, catalogosStatus } = useApp();

  useEffect(() => {
    if (
      tiposDocumento.length > 0 &&
      !tiposDocumento.some((td) => td.id_tipo_documento === value)
    ) {
      onChange(tiposDocumento[0].id_tipo_documento);
    }
  }, [tiposDocumento, value, onChange]);

  if (tiposDocumento.length > 0) {
    const effectiveValue = tiposDocumento.some((td) => td.id_tipo_documento === value)
      ? value
      : tiposDocumento[0].id_tipo_documento;

    return (
      <select
        id={id}
        value={effectiveValue}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
        required
      >
        {tiposDocumento.map((td) => (
          <option key={td.id_tipo_documento} value={td.id_tipo_documento}>
            {td.abreviatura} — {td.nombre_completo}
          </option>
        ))}
      </select>
    );
  }

  return (
    <div className="space-y-1">
      <input
        id={id}
        type="number"
        min={1}
        value={value}
        onChange={(e) => onChange(Math.max(1, Number(e.target.value)))}
        className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
        required
      />
      <p className="text-[11px] text-[#F59E0B]">
        {catalogosStatus === 'ok'
          ? 'La tabla de tipos de documento está vacía en la base de datos. Inserta al menos un registro (ej. CC) antes de guardar.'
          : 'Catálogo no disponible desde la API; ingresa un ID numérico válido existente.'}
      </p>
    </div>
  );
}

export function PaymentMethodSelect({
  value,
  onChange,
  id = 'id_metodo_pago',
}: {
  value: number;
  onChange: (id: number) => void;
  id?: string;
}) {
  const { metodosPago, catalogosStatus } = useApp();

  useEffect(() => {
    if (
      metodosPago.length > 0 &&
      !metodosPago.some((mp) => mp.id_metodo_pago === value)
    ) {
      onChange(metodosPago[0].id_metodo_pago);
    }
  }, [metodosPago, value, onChange]);

  if (metodosPago.length > 0) {
    const effectiveValue = metodosPago.some((mp) => mp.id_metodo_pago === value)
      ? value
      : metodosPago[0].id_metodo_pago;

    return (
      <select
        id={id}
        value={effectiveValue}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
        required
      >
        {metodosPago.map((mp) => (
          <option key={mp.id_metodo_pago} value={mp.id_metodo_pago}>
            {mp.metodo_pago}
          </option>
        ))}
      </select>
    );
  }

  return (
    <div className="space-y-1">
      <input
        id={id}
        type="number"
        min={1}
        value={value}
        onChange={(e) => onChange(Math.max(1, Number(e.target.value)))}
        className="w-full rounded-lg border border-[#2E3340] bg-[#0B0D10] px-3.5 py-2.5 text-sm font-mono text-[#F8FAFC] focus:border-[#FACC15] focus:outline-hidden"
        required
      />
      <p className="text-[11px] text-[#F59E0B]">
        {catalogosStatus === 'ok'
          ? 'La tabla de métodos de pago está vacía en la base de datos. Inserta al menos un método antes de guardar.'
          : 'Catálogo no disponible desde la API; ingresa un ID numérico válido existente.'}
      </p>
    </div>
  );
}
