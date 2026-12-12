import type { Product } from './types';
import { MIN_MARK, stockFill, stockLevel } from './logic';
import s from './ProductTable.module.css';

const LABEL = { out: 'agotado', critical: 'stock crítico', ok: 'surtido' } as const;

export function StockMeter({ product }: { product: Product }) {
  const level = stockLevel(product);
  const tone = level === 'ok' && !product.active ? 'muted' : level;
  return (
    <div>
      <b>{product.quantity}</b> <b className={`${s.stockLabel} ${s[`label_${level}`]}`}>{LABEL[level]}</b>
      <div className={s.track} aria-hidden="true">
        <div className={`${s.fill} ${s[`fill_${tone}`]}`} style={{ width: `${stockFill(product)}%` }} />
        {!!product.minStock && <div className={s.mark} style={{ left: `${MIN_MARK}%` }} />}
      </div>
    </div>
  );
}
