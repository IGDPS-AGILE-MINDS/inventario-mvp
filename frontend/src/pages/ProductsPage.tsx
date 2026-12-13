import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { deactivateProduct, getProducts, reactivateProduct } from '../api/products'
import { getCategories } from '../api/categories'
import { ProductTable, StockMeter } from '../components/catalogo'
import { ExpiryCell } from '../components/catalogo/ExpiryCell'
import Modal from '../components/ui/Modal'
import Pagination from '../components/ui/Pagination'
import CatalogTabs from '../components/layout/CatalogTabs'
import type { Category, Paginated, Product, ProductQuery } from '../types'
import type { Product as CatalogProduct } from '../components/catalogo/types'

const LIMIT = 10

function toCatalogProduct(product: Product): CatalogProduct {
  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    quantity: product.quantity,
    unit: product.unit,
    minStock: product.min_stock,
    active: product.is_active,
    stockCondition: product.stock_condition,
    expiresOn: product.expiration_date,
    expirationStatus: product.expiration_status,
  }
}

export default function ProductsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [data, setData] = useState<Paginated<Product> | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<number | undefined>()
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>()
  const [expiration, setExpiration] = useState<string | undefined>()
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [reactivatingId, setReactivatingId] = useState<number | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => { if (location.state?.notice) setNotice(location.state.notice) }, [location.state])

  const load = async (filters: ProductQuery = { search, category_id: categoryId, expiration, is_active: activeFilter, limit: LIMIT, offset }) => {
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

  useEffect(() => { load() /* eslint-disable-line react-hooks/exhaustive-deps */ }, [offset, categoryId, activeFilter, expiration])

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

  const toggleProductActive = async (catalogProduct: CatalogProduct) => {
    const product = data?.items.find((item) => item.id === catalogProduct.id)
    if (!product) return
    if (product.is_active) {
      setToDelete(product)
      return
    }

    setNotice(null)
    setError(null)
    setReactivatingId(product.id)
    try {
      await reactivateProduct(product.id)
      const nextActiveFilter = activeFilter === false ? true : activeFilter
      const nextOffset = activeFilter === false ? 0 : offset
      if (nextActiveFilter !== activeFilter) setActiveFilter(nextActiveFilter)
      if (nextOffset !== offset) setOffset(nextOffset)
      await load({ search, category_id: categoryId, expiration, is_active: nextActiveFilter, limit: LIMIT, offset: nextOffset })
      setNotice(`${product.name} reactivado; se conservaron existencias e historial`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al reactivar el producto')
    } finally {
      setReactivatingId(null)
    }
  }

  const searchNow = () => offset === 0 ? load() : setOffset(0)
  const clearFilters = () => {
    setSearch(''); setCategoryId(undefined); setActiveFilter(undefined); setExpiration(undefined); setOffset(0)
    load({ search: undefined, category_id: undefined, expiration: undefined, is_active: undefined, limit: LIMIT, offset: 0 })
  }
  const hasFilters = Boolean(search || categoryId !== undefined || activeFilter !== undefined || expiration)

  return <div className="view-enter catalog-page">
    <div className="page-header"><div><h1>Catálogo</h1><p className="page-subtitle">Gestión de productos, categorías, proveedores y vencimientos.</p></div><Link to="/productos/nuevo" className="btn btn-primary">Nuevo producto</Link></div>
    <CatalogTabs />
    {notice && <div className="notice notice-indigo page-notice" role="status">{notice}</div>}
    {error && <div className="notice notice-crit page-notice" role="alert"><span>{error}</span><button className="btn btn-secondary btn-sm" onClick={() => load()}>Reintentar</button></div>}

    <section className="surface catalog-surface">
      <div className="product-toolbar">
        <input className="input search-input" aria-label="Buscar por nombre o SKU" placeholder="Buscar por nombre o SKU…" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); searchNow() } }} />
        <label className="catalog-filter"><span>Categoría</span><select className="select" aria-label="Filtrar por categoría" value={categoryId ?? ''} onChange={(e) => { setOffset(0); setCategoryId(e.target.value ? Number(e.target.value) : undefined) }}>
          <option value="">Todas las categorías</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select></label>
        <label className="catalog-filter"><span>Estado</span><select className="select" aria-label="Filtrar por estado" value={activeFilter === undefined ? '' : String(activeFilter)} onChange={(e) => { setOffset(0); setActiveFilter(e.target.value === '' ? undefined : e.target.value === 'true') }}>
          <option value="">Activos e inactivos</option><option value="true">Activo</option><option value="false">Desactivado</option>
        </select></label>
        <label className="catalog-filter"><span>Vencimiento</span><select className="select" aria-label="Filtrar por vencimiento" value={expiration ?? ''} onChange={(e) => { setOffset(0); setExpiration(e.target.value || undefined) }}>
          <option value="">Cualquier vencimiento</option><option value="vigente">Vigente</option><option value="proximo_a_vencer">Próximo a vencer</option><option value="vencido">Vencido</option><option value="sin_fecha">Sin fecha</option>
        </select></label>
        <div className="toolbar-actions"><button className="btn btn-primary" onClick={searchNow}>Buscar</button>{hasFilters && <button className="btn btn-ghost" onClick={clearFilters}>Limpiar filtros</button>}</div>
      </div>
        {loading ? <div className="table-loading"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div> : data?.items.length === 0 ?
        <div className="empty-state"><h2>No hay productos para mostrar</h2><p>No se encontraron productos con los filtros seleccionados.</p></div> : data && <div className="table-wrap">
          <div className="catalog-product-table"><ProductTable
            products={data.items.map(toCatalogProduct)}
            busyProductId={reactivatingId}
            onView={(p) => navigate(`/productos/${p.id}`)}
            onEdit={(p) => navigate(`/productos/${p.id}/editar`)}
            onToggleActive={toggleProductActive}
          /></div>
          <div className="product-cards">{data.items.map((p) => <article className="product-card" key={p.id}>
            <div className="product-card-heading"><div><div className="primary-cell">{p.name}</div><div className="secondary-cell tnum">{p.sku}</div></div><span className={`badge ${p.is_active ? 'badge-pos' : 'badge-neut'}`}><span className="badge-dot" aria-hidden="true" />{p.is_active ? 'Activo' : 'Desactivado'}</span></div>
            <div className="product-card-details"><div><span>Existencias</span><StockMeter product={toCatalogProduct(p)} /></div><div className="product-card-expiration"><span>Vencimiento</span><ExpiryCell expiresOn={p.expiration_date} expirationStatus={p.expiration_status} /></div></div>
            <div className="product-card-actions"><Link className="btn btn-ghost btn-sm" to={`/productos/${p.id}`}>Ver</Link><Link className="btn btn-secondary btn-sm" to={`/productos/${p.id}/editar`}>Editar</Link><button className={p.is_active ? 'btn btn-danger-outline btn-sm action-state-btn' : 'btn btn-secondary btn-sm action-state-btn'} aria-label={p.is_active ? `Desactivar ${p.name}` : `Reactivar ${p.name}`} disabled={reactivatingId === p.id} onClick={() => toggleProductActive(toCatalogProduct(p))}>{reactivatingId === p.id ? 'Reactivando…' : p.is_active ? 'Desactivar' : 'Reactivar'}</button></div>
          </article>)}</div>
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
