import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatMoney } from '../utils/formatMoney'

type Line = { id: string; sku: string; name: string; quantity: number; price: number; cppm: number | null }
const products: Line[] = [
  { id: 'p1', sku: 'ABA-CAF-500', name: 'Café Molido Origen 500g', quantity: 2, price: 29500, cppm: 18400 },
  { id: 'p4', sku: 'ILU-LED-12W', name: 'Bombillo LED 12W Luz Neutra', quantity: 3, price: 11900, cppm: 6200 },
  { id: 'p8', sku: 'ILU-REG-6T', name: 'Regleta Supresora 6 Tomas', quantity: 0, price: 34000, cppm: null },
]
type Sale = { id: string; date: string; total: number; cost: number; lines: { name: string; sku: string; qty: number; price: number; cost: number }[] }
const sales: Sale[] = [
  { id: 'VTA-2026-0147', date: '2026-11-30 15:42', total: 112300, cost: 67600, lines: [{ name: 'Café Molido Origen 500g', sku: 'ABA-CAF-500', qty: 3, price: 29500, cost: 18400 }, { name: 'Bombillo LED 12W Luz Neutra', sku: 'ILU-LED-12W', qty: 2, price: 11900, cost: 6200 }] },
  { id: 'VTA-2026-0146', date: '2026-11-29 14:18', total: 131800, cost: 82200, lines: [{ name: 'Sellador Silicona Neutra 300ml', sku: 'FER-SIL-300', qty: 4, price: 23500, cost: 14800 }, { name: 'Cinta Industrial 3M 48mm x 50m', sku: 'FER-CIN-3M', qty: 2, price: 18900, cost: 11500 }] },
  { id: 'VTA-2026-0145', date: '2026-11-28 16:05', total: 128800, cost: 83800, lines: [{ name: 'Aceite de Oliva Extra Virgen 750ml', sku: 'ABA-ACE-750', qty: 2, price: 48900, cost: 32500 }, { name: 'Leche de Almendras Sin Azúcar 1L', sku: 'ABA-LEC-1L', qty: 2, price: 15500, cost: 9400 }] },
]

export default function VentasPage() {
  const [tab, setTab] = useState<'registrar' | 'historial'>('registrar')
  const [selected, setSelected] = useState(products[0].id)
  const [cart, setCart] = useState<Line[]>(products.slice(0, 2))
  const [notice, setNotice] = useState('')
  const total = cart.reduce((sum, line) => sum + line.quantity * line.price, 0)
  const cost = cart.reduce((sum, line) => sum + line.quantity * (line.cppm ?? 0), 0)
  const add = () => {
    const item = products.find((product) => product.id === selected)
    if (!item) return
    if (item.cppm === null || item.quantity === 0) { setNotice(`${item.name} no tiene costo definido o está agotado. Demo: no se registró ningún cambio.`); return }
    setCart((lines) => lines.some((line) => line.id === item.id) ? lines.map((line) => line.id === item.id ? { ...line, quantity: line.quantity + 1 } : line) : [...lines, { ...item, quantity: 1 }])
    setNotice('Línea añadida a la vista de demostración.')
  }
  const setQuantity = (id: string, quantity: number) => setCart((lines) => lines.map((line) => line.id === id ? { ...line, quantity: Math.max(1, quantity) } : line))
  return <div className="view-enter">
    <div className="page-header"><div><h1>Ventas</h1><p className="page-subtitle">Registro transaccional con conservación de CPPM histórico y comprobante interno.</p></div><div className="segmented"><button className={`seg-btn${tab === 'registrar' ? ' active' : ''}`} onClick={() => setTab('registrar')}>Registrar venta</button><button className={`seg-btn${tab === 'historial' ? ' active' : ''}`} onClick={() => setTab('historial')}>Historial de ventas</button></div></div>
    <div className="notice notice-warn demo-disclaimer" role="note">Vista de demostración. Los datos y acciones son visuales y no se guardan ni modifican inventario.</div>
    {notice && <div className="notice notice-indigo page-notice" role="status">{notice}</div>}
    {tab === 'registrar' ? <div className="grid-58-42">
      <section className="surface demo-card">
        <div className="demo-add-row"><select className="select" value={selected} onChange={(event) => setSelected(event.target.value)}>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {formatMoney(product.price)}</option>)}</select><button className="btn btn-secondary" onClick={add}>Añadir línea</button></div>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>Producto</th><th className="text-right">Cant.</th><th className="text-right">Precio</th><th className="text-right">CPPM hist.</th><th className="text-right">Importe</th></tr></thead><tbody>{cart.map((line) => <tr key={line.id}><td><div className="primary-cell">{line.name}</div><div className="secondary-cell">{line.sku}</div></td><td className="text-right"><div className="demo-stepper"><button aria-label={`Restar ${line.name}`} onClick={() => setQuantity(line.id, line.quantity - 1)}>−</button><span>{line.quantity}</span><button aria-label={`Sumar ${line.name}`} onClick={() => setQuantity(line.id, line.quantity + 1)}>+</button></div></td><td className="text-right tnum">{formatMoney(line.price)}</td><td className="text-right cppm-val">{line.cppm === null ? 'Sin definir' : formatMoney(line.cppm)}</td><td className="text-right tnum">{formatMoney(line.quantity * line.price)}</td></tr>)}</tbody></table></div>
        <div className="notice notice-indigo">Cada línea conserva precio de venta y CPPM al confirmar. Esta pantalla no registra transacciones.</div>
      </section>
      <section className="surface demo-card">
        <div className="demo-receipt-head"><div><div className="brand-wordmark">SynStor</div><div className="secondary-cell">Folio VTA-DEMO-0148 · 2026-11-30</div></div><span className="badge badge-warn"><span className="badge-dot" />Comprobante interno demo</span></div>
        <div className="demo-summary">{cart.map((line) => <div key={line.id}><span>{line.quantity} × {line.name}</span><span className="tnum">{formatMoney(line.quantity * line.price)}</span></div>)}</div>
        <div className="demo-summary"><div><span>CMV histórico estimado</span><strong className="cppm-val">{formatMoney(cost)}</strong></div><div className="demo-total"><span>Total venta</span><span>{formatMoney(total)}</span></div></div>
        <div className="demo-note">Comprobante interno sin validez de factura electrónica ni cobro integrado.</div>
        <div className="demo-actions"><button className="btn btn-primary" onClick={() => setNotice('Confirmación simulada: no se guardó la venta ni se descontó stock.')}>Confirmar venta (simulación)</button><button className="btn btn-secondary" onClick={() => setNotice('Vista de impresión simulada; no se generó un comprobante real.')}>Vista de impresión (simulación)</button></div>
      </section>
    </div> : <section className="surface movement-surface"><div className="table-wrap"><table className="data-table"><thead><tr><th>Folio interno</th><th>Fecha</th><th className="text-right">Líneas</th><th className="text-right">Total venta</th><th className="text-right">CMV histórico</th><th className="text-right">Acción</th></tr></thead><tbody>{sales.map((sale) => <tr key={sale.id}><td className="tnum strong-cell">{sale.id}</td><td className="date-cell">{sale.date}</td><td className="text-right">{sale.lines.length}</td><td className="text-right tnum">{formatMoney(sale.total)}</td><td className="text-right cppm-val">{formatMoney(sale.cost)}</td><td className="text-right"><button className="btn btn-secondary btn-sm" onClick={() => setNotice(`${sale.id}: detalle demostrativo, no persistido.`)}>Ver detalle</button></td></tr>)}</tbody></table></div></section>}
    <p className="page-subtitle demo-footer"><Link to="/reportes">Ver reportes →</Link></p>
  </div>
}
