type ExpirationStatus = 'vigente' | 'proximo_a_vencer' | 'vencido' | 'sin_fecha'

const labels: Record<ExpirationStatus, string> = {
  vigente: 'Vigente',
  proximo_a_vencer: 'Próximo a vencer',
  vencido: 'Vencido',
  sin_fecha: 'Sin fecha',
}

const colors: Record<ExpirationStatus, string> = {
  vigente: 'badge-pos',
  proximo_a_vencer: 'badge-warn',
  vencido: 'badge-crit',
  sin_fecha: 'badge-neut',
}

export default function ExpirationBadge({ status }: { status: ExpirationStatus }) {
  return <span className={`badge ${colors[status]}`}><span className="badge-dot" aria-hidden="true" />{labels[status]}</span>
}
