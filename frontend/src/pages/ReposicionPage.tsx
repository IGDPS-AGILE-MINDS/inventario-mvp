import { useState } from 'react'
import { Link } from 'react-router-dom'

type Item = { id: string; name: string; sku: string; stock: number; min: number; unit: string; quantity: number }
type Group = { supplier: string; contact: string; email: string; phone: string; items: Item[] }
const groups: Group[] = [
  { supplier: 'Distribuidora Andina Comercial', contact: 'Laura Restrepo', email: 'pedidos@andinacomercial.co', phone: '+57 312 450 8821', items: [{ id: 'p2', name: 'Aceite de Oliva Extra Virgen 750ml', sku: 'ABA-ACE-750', stock: 0, min: 8, unit: 'Botella', quantity: 16 }, { id: 'p6', name: 'Leche de Almendras Sin Azúcar 1L', sku: 'ABA-LEC-1L', stock: 6, min: 8, unit: 'Caja', quantity: 12 }] },
  { supplier: 'Suministros Industriales del Valle', contact: 'Javier Morales', email: 'ventas@suministrosvalle.co', phone: '+57 315 890 1140', items: [{ id: 'p3', name: 'Sellador Silicona Neutra 300ml', sku: 'FER-SIL-300', stock: 5, min: 12, unit: 'Cartucho', quantity: 15 }, { id: 'p5', name: 'Cinta Industrial 3M 48mm x 50m', sku: 'FER-CIN-3M', stock: 7, min: 10, unit: 'Rollo', quantity: 10 }] },
]
const unassigned: Item[] = [{ id: 'p7', name: 'Galletas Artesanales Avena 200g', sku: 'PAN-GAL-200', stock: 4, min: 6, unit: 'Paquete', quantity: 10 }]
export default function ReposicionPage() {
  const [quantities, setQuantities] = useState<Record<string, number>>({ p2: 16, p3: 15, p5: 10, p6: 12, p7: 10 })
  const [notice, setNotice] = useState('')
  const step = (id: string, amount: number) => setQuantities((current) => ({ ...current, [id]: Math.max(1, (current[id] ?? 10) + amount) }))
  const rows = (items: Item[]) => <div className="table-wrap"><table className="data-table"><thead><tr><th>Producto y SKU</th><th className="text-right">Existencia actual</th><th className="text-right">Stock mínimo</th><th className="text-right">Cantidad propuesta</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><div className="primary-cell">{item.name}</div><div className="secondary-cell">{item.sku}</div></td><td className={`text-right tnum ${item.stock === 0 ? 'negative' : ''}`}>{item.stock} {item.unit}</td><td className="text-right tnum">{item.min} {item.unit}</td><td className="text-right"><div className="demo-stepper"><button aria-label={`Restar ${item.name}`} onClick={() => step(item.id, -1)}>−</button><span>{quantities[item.id] ?? item.quantity}</span><button aria-label={`Sumar ${item.name}`} onClick={() => step(item.id, 1)}>+</button></div></td></tr>)}</tbody></table></div>
  return <div className="view-enter">
    <div className="page-header"><div><h1>Reposición</h1><p className="page-subtitle">Productos con existencia menor o igual al mínimo, agrupados por proveedor.</p></div><button className="btn btn-primary" onClick={() => setNotice('Revisión simulada. La lista no modifica inventario ni envía pedidos.')}>Finalizar revisión (simulación)</button></div>
    <div className="notice notice-warn demo-disclaimer" role="note">Preparación interna demostrativa: ajustar cantidades o finalizar la revisión no modifica el inventario ni envía órdenes a proveedores.</div>
    {notice && <div className="notice notice-indigo page-notice" role="status">{notice}</div>}
    <div className="demo-groups">{groups.map((group) => <section className="surface demo-group" key={group.supplier}><div className="demo-group-heading"><div><h2>{group.supplier}</h2><div className="secondary-cell">{group.contact} · {group.email} · {group.phone}</div></div><span className="badge badge-warn"><span className="badge-dot" />{group.items.length} por reponer</span></div>{rows(group.items)}</section>)}
      <section className="surface demo-group unassigned-group"><div className="demo-group-heading"><div><h2>Productos sin proveedor asignado</h2><div className="secondary-cell">Asigna un proveedor en la ficha del producto para organizar su reposición.</div></div><Link to="/productos" className="btn btn-secondary btn-sm">Ir a Productos</Link></div>{rows(unassigned)}</section></div>
  </div>
}
