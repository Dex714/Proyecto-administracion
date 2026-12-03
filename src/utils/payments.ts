import type { TitanApiClient } from '@/src/services/apiClient';
import type { Membresia, Pago } from '@/src/types/api';

export interface PagoConCliente extends Pago {
  clienteNombre: string;
  documentoCliente: string;
}

export async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    async () => {
      while (nextIndex < items.length) {
        const current = nextIndex++;
        results[current] = await mapper(items[current]);
      }
    }
  );

  await Promise.all(workers);
  return results;
}

export async function fetchAllPayments(
  api: TitanApiClient,
  membresias: Membresia[],
  limit = 60
): Promise<PagoConCliente[]> {
  const slice = membresias.slice(0, limit);
  const perMembership = await mapWithConcurrency(slice, 6, async (m) => {
    try {
      const list = await api.listarPagosMembresia(m.id_membresia);
      const clienteNombre = `${m.nombre_cliente} ${m.apellido_cliente}`.trim();
      return list.map((p) => ({
        ...p,
        clienteNombre,
        documentoCliente: m.documento_cliente,
      }));
    } catch {
      return [] as PagoConCliente[];
    }
  });

  return perMembership
    .flat()
    .sort(
      (a, b) =>
        (b.fecha || '').localeCompare(a.fecha || '') || b.id_pago - a.id_pago
    );
}

export interface MembershipPaymentSummary {
  paidTotals: Map<number, number>;
  known: boolean;
}

export function isMembershipPaid(
  membresia: Pick<Membresia, 'valor'>,
  totalPagado: number
): boolean {
  const expected =
    typeof membresia.valor === 'string'
      ? parseFloat(membresia.valor)
      : Number(membresia.valor ?? 0);
  if (!Number.isFinite(expected) || expected <= 0) {
    return totalPagado > 0;
  }
  return totalPagado + 0.01 >= expected;
}

export async function fetchMembershipPaymentSummary(
  api: TitanApiClient,
  membresias: Membresia[],
  limit = 200
): Promise<MembershipPaymentSummary> {
  if (membresias.length === 0) {
    return { paidTotals: new Map(), known: true };
  }

  const slice = membresias.slice(0, limit);
  let anySucceeded = false;
  const paidTotals = new Map<number, number>();

  await mapWithConcurrency(slice, 6, async (m) => {
    try {
      const list = await api.listarPagosMembresia(m.id_membresia);
      anySucceeded = true;
      const sum = list.reduce((acc, p) => {
        const val =
          typeof p.valor === 'string' ? parseFloat(p.valor) : Number(p.valor ?? 0);
        return acc + (Number.isFinite(val) ? val : 0);
      }, 0);
      paidTotals.set(m.id_membresia, sum);
    } catch {
      // Ignore individual errors or restricted access
    }
  });

  return { paidTotals, known: anySucceeded };
}
