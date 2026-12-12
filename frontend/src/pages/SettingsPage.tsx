import { FormEvent, useEffect, useState } from 'react'
import { getProducts } from '../api/products'
import { getSettings, updateSettings } from '../api/settings'
import CatalogTabs from '../components/layout/CatalogTabs'
import ExpirationBadge from '../components/ui/ExpirationBadge'
import Pagination from '../components/ui/Pagination'
import type { Paginated, Product } from '../types'

const LIMIT = 10

export default function SettingsPage() {
  const [days, setDays] = useState('30')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [products, setProducts] = useState<Paginated<Product> | null>(null)
  const [productsLoading, setProductsLoading] = useState(true)
  const [productsError, setProductsError] = useState<string | null>(null)
  const [expiration, setExpiration] = useState('')
  const [offset, setOffset] = useState(0)
  const [productRefresh, setProductRefresh] = useState(0)

  const load = async () => {
    setLoading(true); setError(null)
    try { const settings = await getSettings(); setDays(String(settings.expiration_warning_days)) }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo cargar la configuración') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  useEffect(() => {
    setProductsLoading(true); setProductsError(null)
    getProducts({ limit: LIMIT, offset, expiration: expiration || undefined, is_active: true })
      .then(setProducts)
      .catch((e) => setProductsError(e instanceof Error ? e.message : 'No se pudieron cargar los productos'))
      .finally(() => setProductsLoading(false))
  }, [offset, expiration, productRefresh])

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(null); setNotice(null)
    const parsed = days.trim() === '' ? NaN : Number(days)
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 365) { setError('El valor debe estar entre 0 y 365 días'); return }
    setSaving(true)
    try {
      const settings = await updateSettings(parsed)
      setDays(String(settings.expiration_warning_days))
      setNotice('Configuración guardada')
      setProductRefresh((current) => current + 1)
    } catch (err) { setError(err instanceof Error ? err.message : 'Error al guardar') }
    finally { setSaving(false) }
  }

  return <div className="view-enter">
    <div className="page-header"><div><h1>Catálogo</h1><p className="page-subtitle">Seguimiento de fechas de vencimiento y umbral de aviso.</p></div></div>
    <CatalogTabs />
    <div className="notice page-notice">Los productos activos se muestran con la fecha y el estado calculados por el servidor.</div>
    <div className="grid-65-35 expiration-grid">
      <section className="surface expiration-surface">
        <div className="expiration-toolbar">
          <div className="segmented" aria-label="Filtrar estado de vencimiento">
            {[
              ['', 'Todos'], ['vencido', 'Vencido'], ['proximo_a_vencer', 'Próximo a vencer'], ['vigente', 'Vigente'], ['sin_fecha', 'Sin fecha'],
            ].map(([value, label]) => <button key={value} className={`seg-btn${expiration === value ? ' active' : ''}`} aria-pressed={expiration === value} onClick={() => { setOffset(0); setExpiration(value) }}>{label}</button>)}
          </div>
          {expiration && <button className="btn btn-ghost btn-sm" onClick={() => { setOffset(0); setExpiration('') }}>Limpiar filtro</button>}
        </div>
        {productsError && <div className="notice notice-crit page-notice" role="alert"><span>{productsError}</span><button className="btn btn-secondary btn-sm" onClick={() => setProductRefresh((current) => current + 1)}>Reintentar</button></div>}
        {productsLoading ? <div className="table-loading"><div className="skeleton" /><div className="skeleton" /></div> : products && products.items.length === 0 ? <div className="empty-state"><h2>Sin productos para este filtro</h2><p>Prueba con otro estado de vencimiento.</p></div> : products && <div className="table-wrap"><table className="data-table expiration-products-table">
          <thead><tr><th>Producto</th><th className="text-right">Stock</th><th>Fecha de vencimiento</th><th>Estado</th></tr></thead>
          <tbody>{products.items.map((product) => <tr key={product.id}>
            <td><div className="primary-cell">{product.name}</div><div className="secondary-cell tnum">{product.sku}</div></td>
            <td className="text-right tnum">{product.quantity} {product.unit}</td>
            <td className="tnum">{product.expiration_date ?? '—'}</td>
            <td><ExpirationBadge status={product.expiration_status} /></td>
          </tr>)}</tbody>
        </table></div>}
        {products && <div className="table-footer"><Pagination total={products.total} limit={LIMIT} offset={offset} onPage={setOffset} /></div>}
      </section>

      <section className="surface threshold-panel">
        <h2>Umbral de aviso</h2>
        <p className="page-subtitle">Anticipación en días para señalar productos próximos a vencer (rango 0 a 365).</p>
        {notice && <div className="notice notice-indigo threshold-notice" role="status">{notice}</div>}
        {error && <div className="notice notice-crit threshold-notice" role="alert"><span>{error}</span>{!loading && <button className="btn btn-ghost btn-sm" onClick={load}>Reintentar</button>}</div>}
        {loading ? <div className="skeleton threshold-skeleton" role="status" aria-label="Cargando configuración" /> : <form onSubmit={submit}>
          <label className="field-label" htmlFor="expiration-days">Días de anticipación</label>
          <input id="expiration-days" type="number" min={0} max={365} step={1} required className="input tnum" value={days} onChange={(e) => setDays(e.target.value)} />
          <span className="field-hint">Entre 0 y 365 días. Valor inicial: 30.</span>
          <button disabled={saving} type="submit" className="btn btn-primary threshold-save">{saving ? 'Guardando…' : 'Guardar umbral'}</button>
        </form>}
      </section>
    </div>
  </div>
}
