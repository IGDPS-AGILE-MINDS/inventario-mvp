import type { Product, RowHandlers } from './types';
import s from './ProductTable.module.css';

export function RowActions({ product, onView, onEdit, onToggleActive, busy = false }: RowHandlers & { product: Product; busy?: boolean }) {
  return (
    <div className={s.actions}>
      <button type="button" className={s.btn} onClick={() => onView(product)}>Ver</button>
      <button type="button" className={s.btn} onClick={() => onEdit(product)}>Editar</button>
      <button type="button" disabled={busy} className={`${s.btn} ${s.toggle} ${product.active ? s.deactivate : s.reactivate}`} onClick={() => onToggleActive(product)}>
        {busy ? 'Reactivando…' : product.active ? 'Desactivar' : 'Reactivar'}
      </button>
    </div>
  );
}
