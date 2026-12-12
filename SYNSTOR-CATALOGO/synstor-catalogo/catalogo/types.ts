export interface Product {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  /** Stock mínimo real del producto. Sin él no se dibuja la marca. */
  minStock: number | null;
  active: boolean;
  /** Formato YYYY-MM-DD */
  expiresOn: string | null;
}
export type StockLevel = 'out' | 'critical' | 'ok';
export type Tone = 'danger' | 'warning' | 'neutral';
export interface RowHandlers {
  onView: (product: Product) => void;
  onEdit: (product: Product) => void;
  onToggleActive: (product: Product) => void;
}
