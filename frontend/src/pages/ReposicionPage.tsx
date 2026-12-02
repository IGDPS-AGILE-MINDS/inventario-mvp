import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getReplenishmentItems } from '../api/products'
import type { ReplenishmentItem } from '../types'

export default function ReposicionPage() {
  const [items, setItems] = useState<ReplenishmentItem[]>([])
  const [quantities, setQuantities] = useState<Record<number, number>>({})
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getReplenishmentItems()
      .then((data) => {
        setItems(data)
        setQuantities(Object.fromEntries(data.map((item) => [item.id, Math.max(1, item.min_stock - item.quantity)])))
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const groups = useMemo(() => {
    const assigned = new Map<number, { name: string; contact: string[]; items: ReplenishmentItem[] }>()
    const unassigned: ReplenishmentItem[] = []
    for (const item of items) {
      if (item.supplier_id === null) {
        unassigned.push(item)
        continue
      }
      const group = assigned.get(item.supplier_id) ?? {
        name: item.supplier_name ?? 'Proveedor sin nombre',
        contact: [item.supplier_contact_name, item.supplier_email, item.supplier_phone].filter((value): value is string => Boolean(value)),
        items: [],
      }
      group.items.push(item)
      assigned.set(item.supplier_id, group)
    }
    return { assigned: [...assigned.values()], unassigned }
  }, [items])

  const step = (id: number, amount: number) => setQuantities((current) => ({ ...current, [id]: Math.max(1, (current[id] ?? 1) + amount) }))
  const rows = (rowsToShow: ReplenishmentItem[]) => <div className="table-wrap"><table className="data-table"><thead><tr><th>Producto y SKU</th><th>Proveedor</th><th className="text-right">Existencia actual</th><th className="text-right">Stock mínimo</th><th className="text-right">Cantidad propuesta</th></tr></thead><tbody>{rowsToShow.map((item) => <tr key={item.id}><td><div className="primary-cell">{item.name}</div><div className="secondary-cell">{item.sku}</div></td><td>{item.supplier_name ?? 'Sin proveedor asignado'}</td><td className={`text-right tnum ${item.quantity === 0 ? 'negative' : ''}`}>{item.quantity} {item.unit}</td><td className="text-right tnum">{item.min_stock} {item.unit}</td><td className="text-right"><div className="demo-stepper"><button aria-label={`Restar ${item.name}`} onClick={() => step(item.id, -1)}>−</button><span>{quantities[item.id] ?? Math.max(1, item.min_stock - item.quantity)}</span><button aria-label={`Sumar ${item.name}`} onClick={() => step(item.id, 1)}>+</button></div></td></tr>)}</tbody></table></div>

  return <div className="view-enter">
    <div className="page-header"><div><h1>Reposición</h1><p className="page-subtitle">Productos con existencia menor o igual al mínimo, agrupados por proveedor.</p></div><button className="btn btn-primary" onClick={() => setNotice('Lista finalizada para revisión. No se modificó el inventario ni se envió un pedido.')}>Finalizar revisión</button></div>
    <div className="notice notice-warn demo-disclaimer" role="note">Preparación interna: ajustar cantidades o finalizar la lista no modifica el inventario ni envía órdenes a proveedores.</div>
    {notice && <div className="notice notice-indigo page-notice" role="status">{notice}</div>}
    {error && <div className="notice notice-warn page-notice" role="alert">No se pudo cargar la lista: {error}</div>}
    {loading ? <div className="surface demo-group">Cargando productos por reponer…</div> : !items.length ? <div className="surface demo-group">No hay productos con existencia menor o igual al stock mínimo.</div> : <div className="demo-groups">
      {groups.assigned.map((group) => <section className="surface demo-group" key={group.name}><div className="demo-group-heading"><div><h2>{group.name}</h2>{group.contact.length > 0 && <div className="secondary-cell">{group.contact.join(' · ')}</div>}</div><span className="badge badge-warn"><span className="badge-dot" />{group.items.length} por reponer</span></div>{rows(group.items)}</section>)}
      {groups.unassigned.length > 0 && <section className="surface demo-group unassigned-group"><div className="demo-group-heading"><div><h2>Productos sin proveedor asignado</h2><div className="secondary-cell">Asigna un proveedor en la ficha del producto para organizar su reposición.</div></div><Link to="/productos" className="btn btn-secondary btn-sm">Ir a Productos</Link></div>{rows(groups.unassigned)}</section>}
    </div>}
  </div>
}
