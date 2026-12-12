import { FormEvent, useEffect, useState } from 'react'
import { getMovements, registerMovement } from '../api/movements'
import { getProducts } from '../api/products'
import Modal from '../components/ui/Modal'
import Pagination from '../components/ui/Pagination'
import type { MovementList, MovementType, Product } from '../types'
import { formatMoney } from '../utils/formatMoney'

const LIMIT = 10

export default function MovementsPage() {
  const [data, setData] = useState<MovementList | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [typeFilter, setTypeFilter] = useState<MovementType | undefined>()
  const [productFilter, setProductFilter] = useState<number | undefined>()
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [productId, setProductId] = useState<number | ''>('')
  const [type, setType] = useState<MovementType>('IN')
  const [quantity, setQuantity] = useState('1')
  const [unitCost, setUnitCost] = useState('')
  const [reason, setReason] = useState<'consumo' | 'perdida' | 'ajuste'>('consumo')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true); setError(null)
    try {
      const [movements, prods] = await Promise.all([
        getMovements({ product_id: productFilter, movement_type: typeFilter, limit: LIMIT, offset }),
        getProducts({ limit: 100, offset: 0 }),
      ])
      setData(movements); setProducts(prods.items)
    } catch (e) { setError(e instanceof Error ? e.message : 'Error al cargar') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [offset, typeFilter, productFilter])

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(null)
    if (!productId) { setError('Selecciona un producto'); return }
    const parsedQuantity = Number(quantity)
    if (quantity === '' || !Number.isInteger(parsedQuantity) || parsedQuantity < 1) { setError('La cantidad debe ser un entero mayor a 0'); return }
    if (type === 'IN' && (unitCost === '' || !Number.isFinite(Number(unitCost)) || Number(unitCost) < 0)) { setError('Indica un costo unitario válido (mayor o igual a 0)'); return }
    setNotice(null); setSaving(true)
    try {
      await registerMovement(type, { product_id: Number(productId), quantity: parsedQuantity, note: note || undefined, ...(type === 'IN' ? { unit_cost: Number(unitCost) } : { reason }) })
      setNotice('Movimiento registrado'); setShowForm(false); setNote(''); setQuantity('1'); setUnitCost(''); load()
    } catch (err) { setError(err instanceof Error ? err.message : 'Error al registrar') }
    finally { setSaving(false) }
  }

  return <div className="view-enter">
    <div className="page-header"><div><h1>Movimientos</h1><p className="page-subtitle">Entradas, salidas no comerciales y auditoría histórica del inventario.</p></div><button className="btn btn-primary" onClick={() => setShowForm(true)}>Registrar movimiento</button></div>
    {notice && <div className="notice notice-indigo page-notice" role="status">{notice}</div>}
    {error && !showForm && <div className="notice notice-crit page-notice" role="alert"><span>{error}</span>{!loading && <button className="btn btn-secondary btn-sm" onClick={load}>Reintentar</button>}</div>}

    <section className="surface movement-surface">
      <div className="movement-toolbar">
        <div className="segmented" aria-label="Filtrar por tipo de movimiento">
          {[['', 'Todos'], ['IN', 'Entradas'], ['OUT', 'Salidas']].map(([value, label]) => <button key={value} className={`seg-btn${(typeFilter ?? '') === value ? ' active' : ''}`} aria-pressed={(typeFilter ?? '') === value} onClick={() => { setOffset(0); setTypeFilter((value || undefined) as MovementType | undefined) }}>{label}</button>)}
        </div>
        <select aria-label="Filtrar por producto" className="select movement-product-filter" value={productFilter ?? ''} onChange={(e) => { setOffset(0); setProductFilter(e.target.value ? Number(e.target.value) : undefined) }}>
          <option value="">Todos los productos</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
        </select>
      </div>

      {loading ? <div className="table-loading"><div className="skeleton" /><div className="skeleton" /></div> : data?.items.length === 0 ? <div className="empty-state"><h2>No hay movimientos</h2><p>Registra una entrada o salida para empezar el historial.</p></div> : data && <div className="table-wrap">
        <table className="data-table movement-list-table"><thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th className="text-right">Cantidad</th><th className="text-right">Stock anterior</th><th className="text-right">Stock nuevo</th><th className="text-right">Costo unitario</th><th className="text-right">Costo total</th><th>Nota</th></tr></thead>
          <tbody>{data.items.map((m) => <tr key={m.id}>
            <td className="tnum date-cell">{new Date(m.created_at).toLocaleString()}</td><td><div className="primary-cell">{m.product_name ?? m.product_id}</div></td>
            <td><span className={`badge ${m.movement_type === 'IN' ? 'badge-pos' : 'badge-crit'}`}><span className="badge-dot" aria-hidden="true" />{m.movement_type === 'IN' ? 'Entrada' : `Salida · ${m.reason}${m.sale_id === null ? '' : ` · Venta ${m.sale_id}`}`}</span></td>
            <td className={`text-right tnum quantity-cell ${m.movement_type === 'IN' ? 'positive' : 'negative'}`}>{m.movement_type === 'IN' ? '+' : '−'}{m.quantity}</td>
            <td className="text-right tnum">{m.previous_quantity}</td><td className="text-right tnum strong-cell">{m.new_quantity}</td>
            <td className="text-right cppm-val">{m.unit_cost === null ? '—' : formatMoney(m.unit_cost)}</td><td className="text-right tnum">{m.total_cost === null ? '—' : formatMoney(m.total_cost)}</td><td>{m.note ?? '—'}</td>
          </tr>)}</tbody>
        </table>
      </div>}
      {data && <div className="table-footer"><Pagination total={data.total} limit={LIMIT} offset={offset} onPage={setOffset} /></div>}
    </section>

    {showForm && <Modal title={type === 'IN' ? 'Registrar entrada de compra' : 'Registrar salida no comercial'} onClose={() => setShowForm(false)}>
      <form onSubmit={submit} className="movement-form">
        {error && <div className="notice notice-crit" role="alert">{error}</div>}
        <label className="field-label">Producto<select className="select" value={productId} onChange={(e) => setProductId(e.target.value ? Number(e.target.value) : '')}><option value="">Selecciona…</option>{products.filter((p) => p.is_active).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku}) · Stock: {p.quantity}</option>)}</select></label>
        <label className="field-label">Operación<select className="select" value={type} onChange={(e) => setType(e.target.value as MovementType)}><option value="IN">Entrada</option><option value="OUT">Salida no comercial</option></select></label>
        {type === 'IN' && <label className="field-label">Costo unitario de adquisición<input type="number" step="0.01" min={0} required className="input tnum" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} /></label>}
        {type === 'OUT' && <label className="field-label">Motivo<select className="select" value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}><option value="consumo">Consumo</option><option value="perdida">Pérdida</option><option value="ajuste">Ajuste autorizado</option></select></label>}
        <label className="field-label">Cantidad<input type="number" min={1} step={1} required className="input tnum" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
        <label className="field-label">Nota<input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancelar</button><button disabled={saving} type="submit" className="btn btn-primary">{saving ? 'Guardando…' : 'Registrar movimiento'}</button></div>
      </form>
    </Modal>}
  </div>
}
