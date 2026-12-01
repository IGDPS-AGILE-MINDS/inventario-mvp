import { useEffect, useMemo, useState } from 'react'
import { formatMoney } from '../utils/formatMoney'
import { getProducts } from '../api/products'
import { createSale, getSales } from '../api/sales'
import type { Product, Sale } from '../types'

type CartLine = { product_id: number; quantity: number }

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(`${value}Z`))
}

export default function VentasPage() {
  const [tab, setTab] = useState<'registrar' | 'historial'>('registrar')
  const [products, setProducts] = useState<Product[]>([])
  const [sales, setSales] = useState<Sale[]>([])
  const [salesTotal, setSalesTotal] = useState(0)
  const [salesOffset, setSalesOffset] = useState(0)
  const [cart, setCart] = useState<CartLine[]>([])
  const [selectedProduct, setSelectedProduct] = useState('')
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingSales, setLoadingSales] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getProducts({ limit: 100, offset: 0, is_active: true })
      .then((productList) => {
        setProducts(productList.items)
        if (productList.items.length) setSelectedProduct(String(productList.items[0].id))
      })
      .catch((cause: Error) => setError(cause.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    setLoadingSales(true)
    getSales({ limit: 20, offset: salesOffset })
      .then((result) => { setSales(result.items); setSalesTotal(result.total) })
      .catch((cause: Error) => setError(cause.message))
      .finally(() => setLoadingSales(false))
  }, [salesOffset])

  const cartProducts = useMemo(() => cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.product_id)
    return product ? [{ ...line, product }] : []
  }), [cart, products])
  const total = cartProducts.reduce((sum, line) => sum + line.quantity * line.product.sale_price, 0)

  const addLine = () => {
    const product = products.find((item) => item.id === Number(selectedProduct))
    if (!product) return
    setCart((current) => {
      const existing = current.find((line) => line.product_id === product.id)
      if (existing) return current.map((line) => line.product_id === product.id ? { ...line, quantity: line.quantity + 1 } : line)
      return [...current, { product_id: product.id, quantity: 1 }]
    })
    setError('')
  }

  const setQuantity = (productId: number, quantity: number) => {
    if (quantity < 1) {
      setCart((current) => current.filter((line) => line.product_id !== productId))
      return
    }
    setCart((current) => current.map((line) => line.product_id === productId ? { ...line, quantity } : line))
  }

  const confirmSale = async () => {
    if (!cart.length || saving) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const sale = await createSale(cart)
      if (salesOffset === 0) {
        setSales((current) => [sale, ...current.filter((item) => item.id !== sale.id)].slice(0, 20))
        setSalesTotal((current) => current + 1)
      } else {
        setSalesOffset(0)
      }
      setSelectedSale(sale)
      setCart([])
      setTab('historial')
      setNotice(`Venta ${sale.id} registrada. Comprobante interno disponible para consulta e impresión.`)
      try {
        const refreshed = await getProducts({ limit: 100, offset: 0, is_active: true })
        setProducts(refreshed.items)
      } catch {
        setNotice(`Venta ${sale.id} registrada; no se pudo actualizar la lista de productos.`)
      }
    } catch (cause) {
      setError((cause as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return <div className="view-enter">
    <div className="page-header"><div><h1>Ventas</h1><p className="page-subtitle">Registra ventas y consulta sus comprobantes internos.</p></div><div className="segmented"><button className={`seg-btn${tab === 'registrar' ? ' active' : ''}`} onClick={() => setTab('registrar')}>Registrar venta</button><button className={`seg-btn${tab === 'historial' ? ' active' : ''}`} onClick={() => setTab('historial')}>Historial de ventas</button></div></div>
    {notice && <div className="notice notice-indigo page-notice" role="status">{notice}</div>}
    {error && <div className="notice notice-crit page-notice" role="alert">{error}</div>}
    {loading && tab === 'registrar' ? <div className="surface empty-state">Cargando productos...</div> : tab === 'registrar' ? <div className="grid-58-42">
      <section className="surface demo-card">
        <h2>Productos de la venta</h2>
        {products.length ? <div className="demo-add-row"><select className="select" aria-label="Producto" value={selectedProduct} onChange={(event) => setSelectedProduct(event.target.value)}>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.sku} · {formatMoney(product.sale_price)}</option>)}</select><button className="btn btn-secondary" onClick={addLine}>Añadir producto</button></div> : <p className="page-subtitle">No hay productos activos para vender.</p>}
        {cartProducts.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Producto</th><th className="text-right">Cantidad</th><th className="text-right">Precio unitario</th><th className="text-right">Importe</th></tr></thead><tbody>{cartProducts.map((line) => <tr key={line.product_id}><td><div className="primary-cell">{line.product.name}</div><div className="secondary-cell">{line.product.sku} · Disponible: {line.product.quantity}</div></td><td className="text-right"><div className="demo-stepper"><button aria-label={`Restar ${line.product.name}`} onClick={() => setQuantity(line.product_id, line.quantity - 1)}>−</button><span>{line.quantity}</span><button aria-label={`Sumar ${line.product.name}`} onClick={() => setQuantity(line.product_id, line.quantity + 1)}>+</button></div></td><td className="text-right tnum">{formatMoney(line.product.sale_price)}</td><td className="text-right tnum">{formatMoney(line.quantity * line.product.sale_price)}</td></tr>)}</tbody></table></div> : <div className="empty-state"><p>Añade productos para iniciar la venta.</p></div>}
        <div className="demo-summary"><div className="demo-total"><span>Total estimado</span><span>{formatMoney(total)}</span></div></div>
        <div className="notice notice-indigo">El precio, el costo promedio y las existencias se validan y registran en el servidor al confirmar.</div>
        <button className="btn btn-primary" disabled={!cart.length || saving} onClick={confirmSale}>{saving ? 'Registrando venta...' : 'Confirmar venta'}</button>
      </section>
      <section className="surface demo-card"><div className="demo-receipt-head"><div><div className="brand-wordmark">SynStor</div><div className="secondary-cell">Comprobante interno</div></div><span className="badge badge-warn"><span className="badge-dot" />Vista previa</span></div><p className="page-subtitle">Al confirmar, se guardará la venta, sus líneas históricas, el movimiento de inventario y este comprobante en una sola transacción.</p><div className="demo-note">Comprobante interno. No es una factura electrónica. No procesa pagos.</div></section>
    </div> : <section className="surface movement-surface">
      {loadingSales ? <div className="empty-state">Cargando ventas...</div> : sales.length ? <><div className="table-wrap"><table className="data-table"><thead><tr><th>Venta</th><th>Fecha</th><th className="text-right">Productos</th><th className="text-right">Total</th><th className="text-right">Acción</th></tr></thead><tbody>{sales.map((sale) => { const isOpen = selectedSale?.id === sale.id; return <tr key={sale.id}><td className="tnum strong-cell">{sale.id}</td><td className="date-cell">{dateLabel(sale.created_at)}</td><td className="text-right">{sale.lines.length}</td><td className="text-right tnum">{formatMoney(sale.total)}</td><td className="text-right"><button className="btn btn-secondary btn-sm" onClick={() => setSelectedSale(isOpen ? null : sale)}>{isOpen ? 'Cerrar comprobante' : 'Ver comprobante'}</button></td></tr> })}</tbody></table></div><div className="table-footer pagination"><span>{salesTotal ? `Mostrando ${salesOffset + 1}–${salesOffset + sales.length} de ${salesTotal}` : 'Sin ventas'}</span><div className="pagination-controls"><button className="btn btn-secondary btn-sm" disabled={salesOffset === 0} onClick={() => setSalesOffset(Math.max(0, salesOffset - 20))}>Anterior</button><button className="btn btn-secondary btn-sm" disabled={salesOffset + sales.length >= salesTotal} onClick={() => setSalesOffset(salesOffset + 20)}>Siguiente</button></div></div></> : <div className="empty-state"><h2>Sin ventas registradas</h2><p>Las ventas confirmadas aparecerán aquí.</p></div>}
      {selectedSale && <div className="demo-card sale-receipt"><div className="demo-receipt-head"><div><div className="brand-wordmark">SynStor</div><div className="secondary-cell">Comprobante interno · Venta {selectedSale.id}</div><div className="secondary-cell">{dateLabel(selectedSale.created_at)}</div></div><button className="btn btn-secondary" onClick={() => window.print()}>Imprimir comprobante</button></div><div className="table-wrap"><table className="data-table"><thead><tr><th>Producto</th><th className="text-right">Cantidad</th><th className="text-right">Precio unitario</th><th className="text-right">Importe</th></tr></thead><tbody>{selectedSale.lines.map((line) => <tr key={line.id}><td><div className="primary-cell">{line.product_name}</div><div className="secondary-cell">{line.product_sku}</div></td><td className="text-right">{line.quantity}</td><td className="text-right tnum">{formatMoney(line.unit_price)}</td><td className="text-right tnum">{formatMoney(line.line_total)}</td></tr>)}</tbody></table></div><div className="demo-summary"><div className="demo-total"><span>Total de venta</span><span>{formatMoney(selectedSale.total)}</span></div></div><div className="demo-note">Comprobante interno. No constituye factura electrónica ni acredita un pago.</div></div>}
    </section>}
  </div>
}
