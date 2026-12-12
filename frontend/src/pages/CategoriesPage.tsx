import { FormEvent, useEffect, useState } from 'react'
import { createCategory, deleteCategory, getCategories, updateCategory } from '../api/categories'
import CatalogTabs from '../components/layout/CatalogTabs'
import Modal from '../components/ui/Modal'
import type { Category } from '../types'

export default function CategoriesPage() {
  const [items, setItems] = useState<Category[]>([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [editing, setEditing] = useState<Category | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [toDelete, setToDelete] = useState<Category | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const load = async () => {
    setLoading(true); setError(null)
    try { setItems(await getCategories()) }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudieron cargar las categorías') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  const openEdit = (category: Category) => { setError(null); setEditing(category); setName(category.name); setDescription(category.description ?? ''); setFormOpen(true) }

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(null)
    if (!name.trim()) { setError('El nombre es obligatorio'); return }
    setNotice(null); setSaving(true)
    try {
      if (editing) await updateCategory(editing.id, { name, description: description || undefined })
      else await createCategory({ name, description: description || undefined })
      setNotice(editing ? 'Categoría actualizada' : 'Categoría creada')
      setEditing(null); setName(''); setDescription(''); setFormOpen(false); load()
    } catch (err) { setError(err instanceof Error ? err.message : 'Error') }
    finally { setSaving(false) }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setNotice(null); setDeleting(true); setError(null)
    try {
      await deleteCategory(toDelete.id); setNotice('Categoría eliminada'); setToDelete(null); await load()
    } catch (err) { setError(err instanceof Error ? err.message : 'No se pudo eliminar la categoría') }
    finally { setDeleting(false) }
  }

  const openCreate = () => { setError(null); setEditing(null); setName(''); setDescription(''); setFormOpen(true) }
  const cancelEdit = () => { setError(null); setEditing(null); setName(''); setDescription(''); setFormOpen(false) }
  return <div className="view-enter">
    <div className="page-header"><div><h1>Catálogo</h1><p className="page-subtitle">Organiza los productos por categoría.</p></div><button className="btn btn-primary" onClick={openCreate}>Nueva categoría</button></div>
    <CatalogTabs />
    {notice && <div className="notice notice-indigo page-notice" role="status">{notice}</div>}
    {error && !toDelete && !formOpen && <div className="notice notice-crit page-notice" role="alert"><span>{error}</span>{!loading && <button className="btn btn-secondary btn-sm" onClick={load}>Reintentar</button>}</div>}

    <section className="surface catalog-list">
        <div className="section-heading"><h2>Categorías</h2><span className="record-count tnum">{items.length} registros</span></div>
        {loading ? <div className="table-loading"><div className="skeleton" /><div className="skeleton" /></div> : items.length === 0 ? <div className="empty-state"><h3>No hay categorías</h3><p>Crea una categoría para organizar el catálogo.</p></div> :
          <div className="table-wrap"><table className="data-table categories-table"><thead><tr><th>Nombre</th><th>Descripción</th><th className="text-right">Acciones</th></tr></thead><tbody>
            {items.map((category) => <tr key={category.id}><td><div className="primary-cell">{category.name}</div></td><td className="secondary-cell">{category.description ?? '—'}</td><td><div className="row-actions"><button className="btn btn-ghost btn-sm" onClick={() => openEdit(category)}>Editar</button><button className="btn btn-danger-outline btn-sm" onClick={() => setToDelete(category)}>Retirar</button></div></td></tr>)}
          </tbody></table></div>}
    </section>

    {formOpen && <Modal title={editing ? 'Editar categoría' : 'Nueva categoría'} onClose={cancelEdit}>
      <form onSubmit={submit} className="movement-form">
        <label className="field-label" htmlFor="category-name">Nombre *</label><input id="category-name" required maxLength={120} className="input" placeholder="Nombre de categoría" value={name} onChange={(e) => setName(e.target.value)} />
        <label className="field-label" htmlFor="category-description">Descripción</label><textarea id="category-description" maxLength={500} rows={3} className="textarea" placeholder="Descripción breve" value={description} onChange={(e) => setDescription(e.target.value)} />
        {error && <div className="notice notice-crit" role="alert">{error}</div>}
        <div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={cancelEdit}>Cancelar</button><button disabled={saving} className="btn btn-primary">{saving ? 'Guardando…' : 'Guardar categoría'}</button></div>
      </form>
    </Modal>}

    {toDelete && <Modal title="Confirmar retiro de categoría" onClose={() => setToDelete(null)}>
      <p className="modal-copy">¿Retirar la categoría <strong>{toDelete.name}</strong>? Si tiene productos asociados, el servidor bloqueará la operación y conservará los datos.</p>
      {error && <div className="notice notice-crit modal-notice" role="alert">{error}</div>}
      <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setToDelete(null)}>Cancelar</button><button disabled={deleting} className="btn btn-danger-outline" onClick={confirmDelete}>{deleting ? 'Retirando…' : 'Confirmar retiro'}</button></div>
    </Modal>}
  </div>
}
