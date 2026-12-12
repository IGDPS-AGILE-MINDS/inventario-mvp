import type { Product, StockLevel, Tone } from './types';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function stockLevel(product: Product): StockLevel {
  if (product.quantity <= 0 || product.stockCondition === 'agotado') return 'out';
  return product.stockCondition === 'stock_bajo' ? 'critical' : 'ok';
}

export function stockFill({ quantity, minStock }: Product): number {
  if (quantity <= 0) return 0;
  if (minStock === null || minStock <= 0) return 100;
  return Math.min(100, (quantity / Math.max(quantity, minStock)) * 100);
}

export function stockMark({ quantity, minStock }: Product): number | null {
  if (minStock === null || quantity <= minStock) return null;
  return (minStock / Math.max(quantity, minStock)) * 100;
}

export function expiryInfo(expiresOn: string | null, expirationStatus: Product['expirationStatus'], today = new Date()) {
  if (!expiresOn) return { title: 'Sin fecha', detail: 'No vence o falta', tone: 'neutral' as Tone };
  const [y, m, d] = expiresOn.slice(0, 10).split('-').map(Number);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((Date.UTC(y, m - 1, d) - now) / 86_400_000);
  const n = `${Math.abs(days)} ${Math.abs(days) === 1 ? 'd\u00eda' : 'd\u00edas'}`;
  const title = days < 0 ? `Venci\u00f3 hace ${n}` : days === 0 ? 'Vence hoy' : `Vence en ${n}`;
  const tone: Tone = expirationStatus === 'vencido' ? 'danger' : expirationStatus === 'proximo_a_vencer' ? 'warning' : 'neutral';
  return { title, detail: `${d} ${MONTHS[m - 1]} ${y}`, tone };
}
