import { FormEvent, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createProduct, getProduct, updateProduct } from '../api/products'
import { getCategories } from '../api/categories'
import { getSuppliers } from '../api/suppliers'
import CatalogTabs from '../components/layout/CatalogTabs'
import type { Category, Product, Supplier } from '../types'

const empty = {
  sku: '', name: '', description: '', category_id: '' as string | number, supplier_id: '' as string | number,
  quantity: 0 as string | number, unit: 'unidad', min_stock: 0 as string | number,
  purchase_price: '' as string | number, sale_price: 0 as string | number,
  entry_date: new Date().toISOString().slice(0, 10), expiration_date: '', location: '', status: 'vigente',
}

export default function ProductFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({ ...empty })
  const [categories, setCategories] = useState<Category[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true); setLoadError(false); setError(null)
      try {
        const [cats, sups, product] = await Promise.all([getCategories(), getSuppliers(), id ? getProduct(Number(id)) : Promise.resolve(null)])
        setCategories(cats); setSuppliers(sups)
        if (product) setForm({ ...empty, ...product, category_id: product.category_id ?? '', supplier_id: product.supplier_id ?? '', description: product.description ?? '', expiration_date: product.expiration_date ?? '', location: product.location ?? '' })
      } catch (e) {
        setLoadError(true); setError(e instanceof Error ? e.message : 'No se pudo cargar el formulario')
      } finally { setLoading(false) }
    }
    load()
  }, [id])

  const set = (key: string, value: string | number) => setForm((f) => ({ ...f, [key]: value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(null)
    if (!form.sku.trim() || !form.name.trim()) { setError('SKU y nombre son obligatorios'); return }
    const quantity = Number(form.quantity), minStock = Number(form.min_stock), salePrice = Number(form.sale_price)
    const initialCost = form.purchase_price === '' ? null : Number(form.purchase_price)
    if (![minStock, salePrice, ...(!id && initialCost !== null ? [initialCost] : [])].every((value) => Number.isFinite(value) && value >= 0)) { setError('Cantidad, stock mínimo y precios deben ser números iguales o mayores que cero'); return }
    if ((!id && !Number.isInteger(quantity)) || !Number.isInteger(minStock)) { setError('La cantidad y el stock mínimo deben ser números enteros'); return }
    if (!id && quantity > 0 && initialCost === null) { setError('El costo unitario inicial es obligatorio si registras existencias'); return }
    const payload = {
      sku: form.sku.trim(), name: form.name.trim(),
      category_id: form.category_id === '' ? null : Number(form.category_id), supplier_id: form.supplier_id === '' ? null : Number(form.supplier_id),
      description: form.description || null, expiration_date: form.expiration_date || null, location: form.location || null,
      unit: form.unit.trim(), min_stock: minStock, sale_price: salePrice, entry_date: form.entry_date,
    }
    setSaving(true)
    try {
      if (id) await updateProduct(Number(id), payload)
      else await createProduct({ ...payload, quantity, purchase_price: initialCost, status: form.status as Product['status'] })
      navigate('/productos', { state: { notice: id ? 'Producto actualizado' : 'Producto creado' } })
    } catch (err) { setError(err instanceof Error ? err.message : 'Error al guardar el producto') }
    finally { setSaving(false) }
  }

  if (loading) return <div className="view-enter"><div className="page-header"><div><h1>Catálogo</h1><p className="page-subtitle">{id ? 'Editar producto' : 'Nuevo producto'}</p></div></div><CatalogTabs /><div className="skeleton form-skeleton" role="status" aria-label="Cargando formulario" /></div>
  if (loadError) return <div className="view-enter"><div className="notice notice-crit" role="alert">{error}<button className="btn btn-secondary btn-sm" onClick={() => navigate('/productos')}>Volver al listado</button></div></div>

  const field = 'field-label'
  return <div className="view-enter">
    <div className="page-header"><div><h1>Catálogo</h1><p className="page-subtitle">{id ? 'Editar producto' : 'Nuevo producto'}</p></div><button className="btn btn-secondary" onClick={() => navigate('/productos')}>Volver a productos</button></div>
    <CatalogTabs />
    <form onSubmit={submit} className="surface product-form-surface">
      <div className="form-section-heading"><h2>{id ? 'Información del producto' : 'Datos del producto'}</h2><p className="page-subtitle">Los campos marcados con * son obligatorios.</p></div>
      {error && <div className="notice notice-crit form-notice" role="alert">{error}</div>}
      <div className="grid-2 product-form-grid">
        <label className={field}>SKU *<input required maxLength={60} className="input tnum" value={form.sku} onChange={(e) => set('sku', e.target.value)} /></label>
        <label className={field}>Nombre *<input required maxLength={160} className="input" value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
        <label className={`${field} field-span-2`}>Descripción<textarea maxLength={1000} className="textarea" rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} /></label>
        <label className={field}>Categoría<select className="select" value={form.category_id} onChange={(e) => set('category_id', e.target.value)}><option value="">Sin categoría</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className={field}>Proveedor<select className="select" value={form.supplier_id} onChange={(e) => set('supplier_id', e.target.value)}><option value="">Sin proveedor</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        {!id && <label className={field}>Cantidad inicial *<input type="number" min={0} step={1} required className="input tnum" value={form.quantity} onChange={(e) => set('quantity', e.target.value)} /></label>}
        <label className={field}>Unidad<input required maxLength={30} className="input" value={form.unit} onChange={(e) => set('unit', e.target.value)} /></label>
        <label className={field}>Stock mínimo *<input type="number" min={0} step={1} required className="input tnum" value={form.min_stock} onChange={(e) => set('min_stock', e.target.value)} /></label>
        {!id && <label className={field}>Costo unitario inicial{Number(form.quantity) > 0 ? ' *' : ''}<input type="number" step="0.01" min={0} required={Number(form.quantity) > 0} className="input tnum" value={form.purchase_price} onChange={(e) => set('purchase_price', e.target.value)} /><span className="field-hint">Obligatorio cuando la cantidad inicial es mayor que cero.</span></label>}
        {id && <div className="notice notice-indigo field-span-2"><strong>Existencias y CPPM bloqueados.</strong> Solo se actualizan mediante movimientos de inventario.</div>}
        <label className={field}>Precio de venta<input type="number" step="0.01" min={0} required className="input tnum" value={form.sale_price} onChange={(e) => set('sale_price', e.target.value)} /></label>
        <label className={field}>Fecha de ingreso<input type="date" required className="input" value={form.entry_date} onChange={(e) => set('entry_date', e.target.value)} /></label>
        <label className={field}>Fecha de vencimiento<input type="date" className="input" value={form.expiration_date} onChange={(e) => set('expiration_date', e.target.value)} /></label>
        <label className={field}>Ubicación<input maxLength={120} className="input" value={form.location} onChange={(e) => set('location', e.target.value)} /></label>
        {!id && <label className={field}>Estado<select className="select" value={form.status} onChange={(e) => set('status', e.target.value)}><option value="vigente">Vigente</option><option value="proximo_a_vencer">Próximo a vencer</option><option value="vencido">Vencido</option><option value="agotado">Agotado</option></select></label>}
      </div>
      <div className="form-actions"><button type="button" className="btn btn-secondary" onClick={() => navigate('/productos')}>Cancelar</button><button disabled={saving} className="btn btn-primary">{saving ? 'Guardando…' : 'Guardar producto'}</button></div>
    </form>
  </div>
}
