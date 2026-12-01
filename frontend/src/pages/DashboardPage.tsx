import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DashboardSummary, getDashboardSummary } from '../api/dashboard'

const metrics = [
  ['total_products', 'Productos registrados'],
  ['total_units', 'Unidades disponibles'],
  ['low_stock', 'Productos con stock bajo'],
  ['out_of_stock', 'Agotados'],
  ['expiring_soon', 'Próximos a vencer'],
  ['expired', 'Vencidos'],
] as const

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    setError(null)
    getDashboardSummary()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Error al cargar'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  if (loading) return <div className="view-enter"><div className="page-header"><div><h1>Resumen operativo</h1><p className="page-subtitle">Estado actual del inventario y actividad reciente.</p></div></div><div className="petrol-band"><div className="skeleton" style={{ height: 84 }} /><div className="skeleton" style={{ height: 84 }} /><div className="skeleton" style={{ height: 84 }} /></div></div>
  if (error) return <div className="view-enter"><div className="page-header"><div><h1>Resumen operativo</h1><p className="page-subtitle">Estado actual del inventario y actividad reciente.</p></div></div><div className="notice notice-crit" role="alert"><span>{error}</span><button className="btn btn-secondary btn-sm" onClick={load}>Reintentar</button></div></div>
  if (!data) return null

  return <div className="view-enter">
    <div className="page-header">
      <div><h1>Resumen operativo</h1><p className="page-subtitle">Estado actual del inventario y actividad reciente de la tienda.</p></div>
      <div className="dashboard-actions">
        <Link className="btn btn-secondary" to="/movimientos">Registrar movimiento</Link>
        <Link className="btn btn-primary" to="/productos/nuevo">Nuevo producto</Link>
      </div>
    </div>

    <section className="petrol-band dashboard-metrics" aria-label="Indicadores principales de inventario">
      {metrics.map(([key, label]) => <Link key={key} className="petrol-metric clickable" to="/productos">
        <div className="petrol-label"><span>{label}</span><span aria-hidden="true">→</span></div>
        <div className="petrol-value">{data[key].toLocaleString('es-CO')}</div>
      </Link>)}
    </section>

    <div className="grid-65-35 dashboard-grid">
      <section className="surface dashboard-section">
        <div className="section-heading"><h2>Movimientos recientes</h2><Link className="btn btn-ghost btn-sm" to="/movimientos">Ver historial →</Link></div>
        {data.last_movements.length === 0 ? <div className="empty-state"><h3>Aún no hay movimientos</h3><p>Los movimientos registrados aparecerán aquí.</p></div> :
          <div className="table-wrap"><table className="data-table">
            <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th className="text-right">Cantidad</th></tr></thead>
            <tbody>{data.last_movements.map((m) => <tr key={m.id}>
              <td className="tnum date-cell">{new Date(m.created_at).toLocaleString()}</td>
              <td><div className="primary-cell">{m.product_name ?? `#${m.product_id}`}</div></td>
              <td><span className={`badge ${m.movement_type === 'IN' ? 'badge-pos' : 'badge-neut'}`}><span className="badge-dot" aria-hidden="true" />{m.movement_type === 'IN' ? 'Entrada' : 'Salida'}</span></td>
              <td className={`text-right tnum quantity-cell ${m.movement_type === 'IN' ? 'positive' : 'negative'}`}>{m.movement_type === 'IN' ? '+' : '−'}{m.quantity}</td>
            </tr>)}</tbody>
          </table></div>}
      </section>

      <div className="dashboard-side">
        <section className="surface attention-panel">
          <div className="section-heading"><h2>Atención prioritaria</h2><Link className="btn btn-ghost btn-sm" to="/productos">Productos →</Link></div>
          <Link className="attention-row" to="/productos"><span><strong>Productos con stock bajo</strong><small>Existencias por debajo del mínimo configurado</small></span><span className="badge badge-warn"><span className="badge-dot" aria-hidden="true" />{data.low_stock}</span></Link>
          <Link className="attention-row" to="/productos"><span><strong>Productos agotados</strong><small>Productos activos sin existencias</small></span><span className="badge badge-crit"><span className="badge-dot" aria-hidden="true" />{data.out_of_stock}</span></Link>
          <Link className="btn btn-emerald attention-action" to="/productos">Revisar catálogo</Link>
        </section>
        <section className="surface shortcut-panel">
          <h2>Accesos directos</h2>
          <div className="grid-2 shortcut-grid">
            <Link className="btn btn-secondary" to="/productos">Ver productos</Link>
            <Link className="btn btn-secondary" to="/movimientos">Registrar entrada o salida</Link>
            <Link className="btn btn-secondary" to="/categorias">Categorías</Link>
            <Link className="btn btn-secondary" to="/proveedores">Proveedores</Link>
          </div>
        </section>
      </div>
    </div>
  </div>
}
