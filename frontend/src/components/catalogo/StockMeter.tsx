import type { Product } from './types';
import { stockFill, stockLevel, stockMark } from './logic';
import s from './ProductTable.module.css';

const LABEL = { out: 'Agotado', critical: 'Stock cr\u00edtico', ok: 'Surtido' } as const;

export function StockMeter({ product }: { product: Product }) {
  const level = stockLevel(product);
  const tone = level === 'ok' ? 'muted' : level;
  const mark = stockMark(product);
  return (
    <div>
      <div><b>{product.quantity} {product.unit}</b></div>
      <div className={`${s.stockLabel} ${s[`label_${level}`]}`}>{LABEL[level]}</div>
      <div className={s.track} aria-hidden="true">
        <div className={`${s.fill} ${s[`fill_${tone}`]}`} style={{ width: `${stockFill(product)}%` }} />
        {mark !== null && <div className={s.mark} style={{ left: `${mark}%` }} />}
      </div>
    </div>
  );
}
