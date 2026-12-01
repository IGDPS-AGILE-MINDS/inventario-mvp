import type { ProductStatus } from '../../types'

const labels: Record<ProductStatus, string> = {
  vigente: 'Vigente',
  proximo_a_vencer: 'Próximo a vencer',
  vencido: 'Vencido',
  agotado: 'Agotado',
}

const colors: Record<ProductStatus, string> = {
  vigente: 'badge-pos',
  proximo_a_vencer: 'badge-warn',
  vencido: 'badge-crit',
  agotado: 'badge-neut',
}

export default function Badge({ status }: { status: ProductStatus }) {
  return <span className={`badge ${colors[status]}`}><span className="badge-dot" aria-hidden="true" />{labels[status]}</span>
}
