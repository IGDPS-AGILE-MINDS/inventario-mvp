import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getReplenishmentItems } from '../api/products'
import type { ReplenishmentItem } from '../types'
import { formatMoney } from '../utils/formatMoney'

type SupplierGroup = { name: string; contact: string[]; items: ReplenishmentItem[] }

function estimateCost(item: ReplenishmentItem, quantity: number): number | null {
  if (item.weighted_average_cost === null) return null
  return Math.round((item.weighted_average_cost * quantity + Number.EPSILON) * 100) / 100
}

export default function ReposicionPage() {
  const [items, setItems] = useState<ReplenishmentItem[]>([])
  const [quantities, setQuantities] = useState<Record<number, number>>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getReplenishmentItems()
      .then((data) => {
        setItems(data)
        setQuantities(Object.fromEntries(data.map((item) => [item.id, 0])))
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const groups = useMemo(() => {
    const assigned = new Map<number, SupplierGroup>()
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

  const selectedGroups = useMemo(() => ({
    assigned: groups.assigned.map((group) => ({ ...group, items: group.items.filter((item) => (quantities[item.id] ?? 0) > 0) })).filter((group) => group.items.length > 0),
    unassigned: groups.unassigned.filter((item) => (quantities[item.id] ?? 0) > 0),
  }), [groups, quantities])
  const selectedItems = [...selectedGroups.assigned.flatMap((group) => group.items), ...selectedGroups.unassigned]
  const hasUnknownCost = selectedItems.some((item) => item.weighted_average_cost === null)
  const estimatedTotal = selectedItems.reduce((total, item) => total + (estimateCost(item, quantities[item.id] ?? 0) ?? 0), 0)

  const setQuantity = (id: number, rawValue: string) => {
    const parsed = rawValue === '' ? 0 : Number.parseInt(rawValue, 10)
    setQuantities((current) => ({ ...current, [id]: Number.isFinite(parsed) ? Math.max(0, parsed) : 0 }))
  }

  const printRows = (rows: ReplenishmentItem[], supplierName: string) => rows.map((item) => {
    const quantity = quantities[item.id] ?? 0
    const cost = estimateCost(item, quantity)
    return <tr key={item.id}>
      <td>{item.name}<div className="secondary-cell">{item.sku}</div></td>
      <td>{supplierName}</td>
      <td className="text-right tnum">{item.quantity} {item.unit}</td>
      <td className="text-right tnum">{quantity} {item.unit}</td>
      <td className="text-right tnum">{item.weighted_average_cost === null ? 'Sin CPPM' : `${formatMoney(item.weighted_average_cost)} / ${item.unit}`}</td>
      <td className="text-right tnum">{cost === null ? 'Sin costo' : formatMoney(cost)}</td>
    </tr>
  })

  const productRows = (rowsToShow: ReplenishmentItem[]) => <div className="table-wrap"><table className="data-table replenishment-table"><thead><tr><th>Producto y SKU</th><th>Proveedor</th><th className="text-right">Existencia actual</th><th className="text-right">Stock mínimo</th><th className="text-right">Reposición deseada</th><th className="text-right">Costo</th></tr></thead><tbody>{rowsToShow.map((item) => {
    const quantity = quantities[item.id] ?? 0
    const cost = estimateCost(item, quantity)
    return <tr key={item.id}>
      <td><div className="primary-cell">{item.name}</div><div className="secondary-cell">{item.sku}</div></td>
      <td>{item.supplier_name ?? 'Sin proveedor asignado'}</td>
      <td className={`text-right tnum ${item.quantity === 0 ? 'negative' : ''}`}>{item.quantity} {item.unit}</td>
      <td className="text-right tnum">{item.min_stock} {item.unit}</td>
      <td className="text-right"><input className="input tnum replenishment-quantity" type="number" min={0} step={1} aria-label={`Reposición deseada de ${item.name}`} value={quantity} onChange={(event) => setQuantity(item.id, event.target.value)} /></td>
      <td className="text-right tnum"><div className="replenishment-cost-cell"><strong>{cost === null ? 'Sin costo registrado' : formatMoney(cost)}</strong>{item.weighted_average_cost !== null && <small>CPPM {formatMoney(item.weighted_average_cost)} / {item.unit}</small>}</div></td>
    </tr>
  })}</tbody></table></div>

  return <div className="view-enter replenishment-page">
    <div className="page-header"><div><h1>Reposición</h1><p className="page-subtitle">Prepara una lista parcial de compra por proveedor. Ajusta cuánto deseas pedir de cada producto.</p></div><button className="btn btn-primary" disabled={loading || selectedItems.length === 0} onClick={() => window.print()}>Finalizar revisión</button></div>
    {error && <div className="notice notice-warn page-notice" role="alert">No se pudo cargar la lista: {error}</div>}
    {selectedItems.length > 0 && <div className="replenishment-total surface"><span>Costo estimado de la lista</span><strong>{formatMoney(estimatedTotal)}</strong>{hasUnknownCost && <small>Parcial: hay productos seleccionados sin CPPM registrado.</small>}</div>}
    {loading ? <div className="surface demo-group empty-state">Cargando productos por reponer…</div> : !items.length ? <div className="surface demo-group empty-state">No hay productos con existencia menor o igual al stock mínimo.</div> : <div className="demo-groups">
      {groups.assigned.map((group) => <section className="surface demo-group" key={group.name}><div className="demo-group-heading"><div><h2>{group.name}</h2>{group.contact.length > 0 && <div className="secondary-cell">{group.contact.join(' · ')}</div>}</div><span className="badge badge-warn"><span className="badge-dot" />{group.items.length} por reponer</span></div>{productRows(group.items)}</section>)}
      {groups.unassigned.length > 0 && <section className="surface demo-group unassigned-group"><div className="demo-group-heading"><div><h2>Productos sin proveedor asignado</h2><div className="secondary-cell">Asigna un proveedor en la ficha del producto para organizar la compra.</div></div><Link to="/productos" className="btn btn-secondary btn-sm">Ir a Productos</Link></div>{productRows(groups.unassigned)}</section>}
    </div>}

    <section className="replenishment-printout" aria-hidden="true">
      <header className="replenishment-print-header"><div className="brand-wordmark">SynStor</div><h1>Lista de reposición</h1><p>Preparada el {new Date().toLocaleDateString('es-CO')}</p><p>Las cantidades representan reposición deseada; no son una recepción de mercancía.</p></header>
      {selectedGroups.assigned.map((group) => <section className="replenishment-print-group" key={group.name}><h2>{group.name}</h2><table className="data-table replenishment-print-table"><thead><tr><th>Producto y SKU</th><th>Proveedor</th><th className="text-right">Existencia</th><th className="text-right">Reposición deseada</th><th className="text-right">Costo unitario</th><th className="text-right">Costo estimado</th></tr></thead><tbody>{printRows(group.items, group.name)}</tbody></table></section>)}
      {selectedGroups.unassigned.length > 0 && <section className="replenishment-print-group"><h2>Sin proveedor asignado</h2><table className="data-table replenishment-print-table"><thead><tr><th>Producto y SKU</th><th>Proveedor</th><th className="text-right">Existencia</th><th className="text-right">Reposición deseada</th><th className="text-right">Costo unitario</th><th className="text-right">Costo estimado</th></tr></thead><tbody>{printRows(selectedGroups.unassigned, 'Sin proveedor asignado')}</tbody></table></section>}
      <footer className="replenishment-print-total"><strong>Costo estimado conocido</strong><strong>{formatMoney(estimatedTotal)}</strong>{hasUnknownCost && <p>El total no incluye los productos que no tienen CPPM registrado.</p>}</footer>
    </section>
  </div>
}
