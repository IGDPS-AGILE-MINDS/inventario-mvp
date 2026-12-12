import type { Product, StockLevel, Tone } from './types';

export const EXPIRY_WARNING_DAYS = 7;
/** Posición de la marca de stock mínimo dentro de la barra (%). */
export const MIN_MARK = 35;
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function stockLevel({ quantity, minStock }: Product): StockLevel {
  if (quantity <= 0) return 'out';
  return minStock !== null && quantity <= minStock ? 'critical' : 'ok';
}

export function stockFill({ quantity, minStock }: Product): number {
  if (quantity <= 0) return 0;
  if (!minStock) return 100;
  return Math.min(100, (quantity / minStock) * MIN_MARK);
}

export function expiryInfo(expiresOn: string | null, today = new Date()) {
  if (!expiresOn) return { title: 'Sin fecha', detail: 'No vence o falta', tone: 'neutral' as Tone };
  const [y, m, d] = expiresOn.slice(0, 10).split('-').map(Number);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((Date.UTC(y, m - 1, d) - now) / 86_400_000);
  const n = `${Math.abs(days)} ${Math.abs(days) === 1 ? 'día' : 'días'}`;
  const title = days < 0 ? `Venció hace ${n}` : days === 0 ? 'Vence hoy' : `Vence en ${n}`;
  const tone: Tone = days < 0 ? 'danger' : days <= EXPIRY_WARNING_DAYS ? 'warning' : 'neutral';
  return { title, detail: `${d} ${MONTHS[m - 1]} ${y}`, tone };
}
