export interface Product {
  id: number;
  name: string;
  sku: string;
  quantity: number;
  unit: string;
  /** Stock mínimo configurado en el producto. */
  minStock: number | null;
  active: boolean;
  stockCondition: 'agotado' | 'stock_bajo' | 'normal';
  /** Formato YYYY-MM-DD */
  expiresOn: string | null;
  expirationStatus: 'vigente' | 'proximo_a_vencer' | 'vencido' | 'sin_fecha';
}
export type StockLevel = 'out' | 'critical' | 'ok';
export type Tone = 'danger' | 'warning' | 'neutral';
export interface RowHandlers {
  onView: (product: Product) => void;
  onEdit: (product: Product) => void;
  onToggleActive: (product: Product) => void;
}
