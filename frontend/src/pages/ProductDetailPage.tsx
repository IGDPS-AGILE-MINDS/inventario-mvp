import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getProduct } from '../api/products'
import { getMovements } from '../api/movements'
import Badge from '../components/ui/Badge'
import ExpirationBadge from '../components/ui/ExpirationBadge'
import StockConditionBadge from '../components/ui/StockConditionBadge'
import Pagination from '../components/ui/Pagination'
import CatalogTabs from '../components/layout/CatalogTabs'
import type { MovementList, Product } from '../types'
import { formatMoney } from '../utils/formatMoney'

const MOVEMENT_LIMIT = 10

export default function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [movements, setMovements] = useState<MovementList | null>(null)
  const [movementOffset, setMovementOffset] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (id) Promise.all([
      getProduct(Number(id)),
      getMovements({ product_id: Number(id), limit: MOVEMENT_LIMIT, offset: movementOffset }),
    ]).then(([loadedProduct, loadedMovements]) => {
      setProduct(loadedProduct)
      setMovements(loadedMovements)
    }).catch((e) => setError(e.message))
  }, [id, movementOffset])

  if (error) return <div className="view-enter"><div className="notice notice-crit" role="alert">{error}<button className="btn btn-secondary btn-sm" onClick={() => navigate('/productos')}>Volver al listado</button></div></div>
  if (!product) return <div className="view-enter"><div className="page-header"><div><h1>Catálogo</h1><p className="page-subtitle">Ficha del producto</p></div></div><div className="skeleton detail-skeleton" role="status" aria-label="Cargando producto" /></div>

  const rows: [string, React.ReactNode][] = [
    ['SKU', product.sku], ['Descripción', product.description ?? '—'],
    ['Cantidad', `${product.quantity} ${product.unit}`], ['Stock mínimo', product.min_stock],
    ['Condición del stock', <StockConditionBadge condition={product.stock_condition} />],
    ['Costo unitario inicial', formatMoney(product.purchase_price)],
    ['Ingreso', product.entry_date], ['Vencimiento', <span className="expiration-cell"><ExpirationBadge status={product.expiration_status} />{product.expiration_date ?? '—'}</span>],
    ['Ubicación', product.location ?? '—'], ['Estado', <Badge status={product.status} />],
    ['Disponibilidad', <span className={`badge ${product.is_active ? 'badge-pos' : 'badge-neut'}`}><span className="badge-dot" aria-hidden="true" />{product.is_active ? 'Activo' : 'Desactivado'}</span>],
    ['Creado', product.created_at], ['Actualizado', product.updated_at],
  ]

  return <div className="view-enter">
    <div className="page-header"><div><h1>Catálogo</h1><p className="page-subtitle">Ficha de producto · <span className="tnum">{product.sku}</span></p></div><Link to={`/productos/${product.id}/editar`} className="btn btn-primary">Editar producto</Link></div>
    <CatalogTabs />
    <div className="detail-heading"><div><h2>{product.name}</h2><p className="page-subtitle">{product.location || 'Ubicación sin definir'}</p></div><div className="detail-badges"><Badge status={product.status} /><ExpirationBadge status={product.expiration_status} /></div></div>

    <div className="product-highlight-grid">
      <section className="cost-highlight"><div className="field-label">CPPM vigente</div><div className="cppm-val highlight-value">{product.weighted_average_cost === null ? 'Aún no establecido' : formatMoney(product.weighted_average_cost)}</div><p>Actualizable solo mediante movimientos de inventario.</p></section>
      <section className="price-highlight"><div className="field-label">Precio de venta</div><div className="highlight-value tnum">{formatMoney(product.sale_price)}</div><p>Valor comercial vigente.</p></section>
    </div>

    <section className="surface detail-surface"><h2>Información del producto</h2><dl className="detail-grid">
      {rows.map(([key, value]) => <div className="detail-row" key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
    </dl></section>

    <section className="surface detail-surface movement-history">
      <div className="section-heading"><div><h2>Historial de movimientos</h2><p className="page-subtitle">Entradas y salidas registradas para este producto.</p></div></div>
      {!movements ? <div className="skeleton table-skeleton" role="status" aria-label="Cargando historial" /> : movements.items.length === 0 ? <div className="empty-state"><h3>Sin movimientos registrados</h3><p>El historial aparecerá aquí cuando se registre una entrada o salida.</p></div> :
        <div className="table-wrap"><table className="data-table detail-history-table"><thead><tr><th>Fecha</th><th>Tipo</th><th className="text-right">Cantidad</th><th className="text-right">Stock anterior</th><th className="text-right">Stock nuevo</th><th className="text-right">Costo unitario</th><th>Nota</th></tr></thead>
          <tbody>{movements.items.map((movement) => <tr key={movement.id}>
            <td className="tnum date-cell">{new Date(movement.created_at).toLocaleString()}</td>
            <td><span className={`badge ${movement.movement_type === 'IN' ? 'badge-pos' : 'badge-crit'}`}><span className="badge-dot" aria-hidden="true" />{movement.movement_type === 'IN' ? 'Entrada' : `Salida · ${movement.reason}`}</span></td>
            <td className="text-right tnum">{movement.quantity}</td><td className="text-right tnum">{movement.previous_quantity}</td><td className="text-right tnum strong-cell">{movement.new_quantity}</td>
            <td className="text-right cppm-val">{movement.unit_cost === null ? '—' : formatMoney(movement.unit_cost)}</td><td>{movement.note ?? '—'}</td>
          </tr>)}</tbody>
        </table></div>}
      {movements && movements.items.length > 0 && <div className="table-footer"><Pagination total={movements.total} limit={MOVEMENT_LIMIT} offset={movementOffset} onPage={setMovementOffset} /></div>}
    </section>
  </div>
}
