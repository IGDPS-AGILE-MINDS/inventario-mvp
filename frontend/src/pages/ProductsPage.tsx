import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { deactivateProduct, getProducts } from '../api/products'
import { getCategories } from '../api/categories'
import Badge from '../components/ui/Badge'
import ExpirationBadge from '../components/ui/ExpirationBadge'
import StockConditionBadge from '../components/ui/StockConditionBadge'
import Modal from '../components/ui/Modal'
import Pagination from '../components/ui/Pagination'
import CatalogTabs from '../components/layout/CatalogTabs'
import type { Category, Paginated, Product, ProductQuery, ProductStatus } from '../types'

const LIMIT = 10

export default function ProductsPage() {
  const location = useLocation()
  const [data, setData] = useState<Paginated<Product> | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<number | undefined>()
  const [status, setStatus] = useState<ProductStatus | undefined>()
  const [expiration, setExpiration] = useState<string | undefined>()
  const [isActive, setIsActive] = useState<boolean | undefined>()
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => { if (location.state?.notice) setNotice(location.state.notice) }, [location.state])

  const load = async (filters: ProductQuery = { search, category_id: categoryId, status, expiration, is_active: isActive, limit: LIMIT, offset }) => {
    setLoading(true)
    setError(null)
    try {
      const [products, cats] = await Promise.all([
        getProducts({ ...filters, search: filters.search || undefined, limit: LIMIT }),
        getCategories(),
      ])
      setData(products)
      setCategories(cats)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() /* eslint-disable-line react-hooks/exhaustive-deps */ }, [offset, categoryId, status, expiration, isActive])

  const confirmDelete = async () => {
    if (!toDelete) return
    setNotice(null)
    setError(null)
    setDeleting(true)
    try {
      await deactivateProduct(toDelete.id)
      setNotice('Producto desactivado; su ficha e historial se conservaron')
      setToDelete(null)
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al eliminar')
    } finally {
      setDeleting(false)
    }
  }

  const searchNow = () => offset === 0 ? load() : setOffset(0)
  const clearFilters = () => {
    setSearch(''); setCategoryId(undefined); setStatus(undefined); setExpiration(undefined); setIsActive(undefined); setOffset(0)
    load({ search: undefined, category_id: undefined, status: undefined, expiration: undefined, is_active: undefined, limit: LIMIT, offset: 0 })
  }
  const hasFilters = Boolean(search || categoryId !== undefined || status || expiration || isActive !== undefined)

  return <div className="view-enter">
    <div className="page-header"><div><h1>Catálogo</h1><p className="page-subtitle">Gestión de productos, categorías, proveedores y vencimientos.</p></div><Link to="/productos/nuevo" className="btn btn-primary">Nuevo producto</Link></div>
    <CatalogTabs />
    {notice && <div className="notice notice-indigo page-notice" role="status">{notice}</div>}
    {error && <div className="notice notice-crit page-notice" role="alert"><span>{error}</span><button className="btn btn-secondary btn-sm" onClick={() => load()}>Reintentar</button></div>}

    <section className="surface catalog-surface">
      <div className="product-toolbar">
        <input className="input search-input" aria-label="Buscar por nombre o SKU" placeholder="Buscar por nombre o SKU…" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); searchNow() } }} />
        <select className="select" aria-label="Filtrar por categoría" value={categoryId ?? ''} onChange={(e) => { setOffset(0); setCategoryId(e.target.value ? Number(e.target.value) : undefined) }}>
          <option value="">Todas las categorías</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="select" aria-label="Filtrar por estado" value={status ?? ''} onChange={(e) => { setOffset(0); setStatus((e.target.value || undefined) as ProductStatus | undefined) }}>
          <option value="">Todos los estados</option><option value="vigente">Vigente</option><option value="proximo_a_vencer">Próximo a vencer</option><option value="vencido">Vencido</option><option value="agotado">Agotado</option>
        </select>
        <select className="select" aria-label="Filtrar por vencimiento" value={expiration ?? ''} onChange={(e) => { setOffset(0); setExpiration(e.target.value || undefined) }}>
          <option value="">Cualquier vencimiento</option><option value="vigente">Vigente</option><option value="proximo_a_vencer">Próximo a vencer</option><option value="vencido">Vencido</option><option value="sin_fecha">Sin fecha</option>
        </select>
        <select className="select" aria-label="Filtrar por disponibilidad" value={isActive === undefined ? '' : String(isActive)} onChange={(e) => { setOffset(0); setIsActive(e.target.value === '' ? undefined : e.target.value === 'true') }}>
          <option value="">Activos e inactivos</option><option value="true">Activos</option><option value="false">Desactivados</option>
        </select>
        <div className="toolbar-actions"><button className="btn btn-primary" onClick={searchNow}>Buscar</button>{hasFilters && <button className="btn btn-ghost" onClick={clearFilters}>Limpiar filtros</button>}</div>
      </div>
      {loading ? <div className="table-loading"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div> : data?.items.length === 0 ?
        <div className="empty-state"><h2>No hay productos para mostrar</h2><p>No se encontraron productos con los filtros seleccionados.</p></div> : data && <div className="table-wrap">
          <table className="data-table products-table"><thead><tr><th>Producto y SKU</th><th>Cantidad</th><th>Estado</th><th>Disponibilidad</th><th>Vencimiento</th><th className="text-right">Acciones</th></tr></thead>
            <tbody>{data.items.map((p) => <tr key={p.id}>
              <td><div className="primary-cell">{p.name}</div><div className="secondary-cell tnum">{p.sku}</div></td>
              <td><div className="stock-cell"><strong className="tnum">{p.quantity} {p.unit}</strong><StockConditionBadge condition={p.stock_condition} /></div></td>
              <td><Badge status={p.status} /></td>
              <td><span className={`badge ${p.is_active ? 'badge-pos' : 'badge-neut'}`}><span className="badge-dot" aria-hidden="true" />{p.is_active ? 'Activo' : 'Desactivado'}</span></td>
              <td><div className="expiration-cell"><ExpirationBadge status={p.expiration_status} /><span className="tnum">{p.expiration_date ?? '—'}</span></div></td>
              <td className="text-right"><div className="row-actions"><Link className="btn btn-ghost btn-sm" to={`/productos/${p.id}`}>Ver</Link><Link className="btn btn-ghost btn-sm" to={`/productos/${p.id}/editar`}>Editar</Link><button className="btn btn-danger-outline btn-sm action-state-btn" disabled={!p.is_active} aria-label={p.is_active ? `Desactivar ${p.name}` : `Producto ${p.name} desactivado`} onClick={() => setToDelete(p)}>{p.is_active ? 'Desactivar' : 'Desactivado'}</button></div></td>
            </tr>)}</tbody>
          </table>
        </div>}
      {data && <div className="table-footer"><Pagination total={data.total} limit={LIMIT} offset={offset} onPage={setOffset} /></div>}
    </section>

    {toDelete && <Modal title="Confirmar desactivación segura" onClose={() => setToDelete(null)}>
      <p className="modal-copy">¿Deseas desactivar <strong>{toDelete.name}</strong>? Su ficha e historial se conservarán, pero no se podrán registrar nuevos movimientos.</p>
      {error && <div className="notice notice-crit modal-notice" role="alert">{error}</div>}
      <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setToDelete(null)}>Cancelar</button><button disabled={deleting} className="btn btn-danger-outline" onClick={confirmDelete}>{deleting ? 'Desactivando…' : 'Confirmar desactivación'}</button></div>
    </Modal>}
  </div>
}
