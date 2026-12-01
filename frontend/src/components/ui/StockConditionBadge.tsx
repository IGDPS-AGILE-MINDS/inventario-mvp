import type { StockCondition } from '../../types'

const labels: Record<StockCondition, string> = {
  agotado: 'Agotado',
  stock_bajo: 'Stock bajo',
  normal: 'Stock suficiente',
}

const colors: Record<StockCondition, string> = {
  agotado: 'badge-crit',
  stock_bajo: 'badge-warn',
  normal: 'badge-pos',
}

export default function StockConditionBadge({ condition }: { condition: StockCondition }) {
  return <span className={`badge ${colors[condition]}`}><span className="badge-dot" aria-hidden="true" />{labels[condition]}</span>
}
