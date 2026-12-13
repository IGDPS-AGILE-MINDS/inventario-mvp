import type { Product, RowHandlers } from './types';
import { StockMeter } from './StockMeter';
import { StatusLabel } from './StatusLabel';
import { ExpiryCell } from './ExpiryCell';
import { RowActions } from './RowActions';
import './tokens.css';
import s from './ProductTable.module.css';

export function ProductTable({ products, busyProductId, ...handlers }: RowHandlers & { products: Product[]; busyProductId?: number | null }) {
  return (
    <div className={s.wrapper}>
      <table className={s.table}>
        <thead>
          <tr>
            <th>Producto y SKU</th><th>Existencias</th><th>Estado</th><th>Vencimiento</th>
            <th className={s.right}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className={p.active ? undefined : s.inactive}>
              <td><div className={s.strong}>{p.name}</div><div className={s.sub}>{p.sku}</div></td>
              <td><StockMeter product={p} /></td>
              <td><StatusLabel active={p.active} /></td>
              <td><ExpiryCell expiresOn={p.expiresOn} expirationStatus={p.expirationStatus} /></td>
              <td><RowActions product={p} busy={busyProductId === p.id} {...handlers} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
