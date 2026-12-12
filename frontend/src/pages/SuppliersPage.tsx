import { FormEvent, useEffect, useState } from 'react'
import { createSupplier, deleteSupplier, getSuppliers, updateSupplier } from '../api/suppliers'
import CatalogTabs from '../components/layout/CatalogTabs'
import Modal from '../components/ui/Modal'
import type { Supplier } from '../types'

const blank = { name: '', contact_name: '', email: '', phone: '', address: '' }

export default function SuppliersPage() {
  const [items, setItems] = useState<Supplier[]>([])
  const [form, setForm] = useState({ ...blank })
  const [editing, setEditing] = useState<Supplier | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [toDelete, setToDelete] = useState<Supplier | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const load = async () => {
    setLoading(true); setError(null)
    try { setItems(await getSuppliers()) }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudieron cargar los proveedores') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  const openCreate = () => { setEditing(null); setForm({ ...blank }); setFormOpen(true) }
  const openEdit = (supplier: Supplier) => {
    setEditing(supplier); setForm({ name: supplier.name, contact_name: supplier.contact_name ?? '', email: supplier.email ?? '', phone: supplier.phone ?? '', address: supplier.address ?? '' }); setFormOpen(true)
  }
  const closeForm = () => { setEditing(null); setForm({ ...blank }); setFormOpen(false); setError(null) }
  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(null)
    if (!form.name.trim()) { setError('El nombre es obligatorio'); return }
    setNotice(null); setSaving(true)
    const payload = { name: form.name, contact_name: form.contact_name || undefined, email: form.email || undefined, phone: form.phone || undefined, address: form.address || undefined }
    try {
      if (editing) await updateSupplier(editing.id, payload)
      else await createSupplier(payload)
      setNotice(editing ? 'Proveedor actualizado' : 'Proveedor creado'); closeForm(); load()
    } catch (err) { setError(err instanceof Error ? err.message : 'Error') }
    finally { setSaving(false) }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setNotice(null); setDeleting(true); setError(null)
    try { await deleteSupplier(toDelete.id); setNotice('Proveedor eliminado'); setToDelete(null); await load() }
    catch (err) { setError(err instanceof Error ? err.message : 'No se pudo eliminar el proveedor') }
    finally { setDeleting(false) }
  }

  return <div className="view-enter">
    <div className="page-header"><div><h1>Catálogo</h1><p className="page-subtitle">Administra la información de tus proveedores.</p></div><button className="btn btn-primary" onClick={openCreate}>Nuevo proveedor</button></div>
    <CatalogTabs />
    {notice && <div className="notice notice-indigo page-notice" role="status">{notice}</div>}
    {error && !toDelete && !formOpen && <div className="notice notice-crit page-notice" role="alert"><span>{error}</span>{!loading && <button className="btn btn-secondary btn-sm" onClick={load}>Reintentar</button>}</div>}

    <section className="surface catalog-list">
      <div className="section-heading"><h2>Proveedores</h2><span className="record-count tnum">{items.length} registros</span></div>
      {loading ? <div className="table-loading"><div className="skeleton" /><div className="skeleton" /></div> : items.length === 0 ? <div className="empty-state"><h3>No hay proveedores</h3><p>Agrega un proveedor para asociarlo a los productos.</p></div> :
        <div className="table-wrap"><table className="data-table suppliers-table"><thead><tr><th>Proveedor</th><th>Contacto</th><th>Correo y teléfono</th><th>Dirección</th><th className="text-right">Acciones</th></tr></thead><tbody>
          {items.map((supplier) => <tr key={supplier.id}>
            <td><div className="primary-cell">{supplier.name}</div>{supplier.address && <div className="secondary-cell">{supplier.address}</div>}</td><td>{supplier.contact_name ?? '—'}</td>
            <td className="secondary-cell">{supplier.email ?? '—'}<br />{supplier.phone ?? ''}</td><td className="secondary-cell">{supplier.address ?? '—'}</td>
            <td><div className="row-actions"><button className="btn btn-ghost btn-sm" onClick={() => openEdit(supplier)}>Editar</button><button className="btn btn-danger-outline btn-sm" onClick={() => setToDelete(supplier)}>Retirar</button></div></td>
          </tr>)}
        </tbody></table></div>}
    </section>

    {formOpen && <Modal title={editing ? 'Editar proveedor' : 'Nuevo proveedor'} onClose={closeForm}>
      <form onSubmit={submit} className="supplier-form">
        <div className="grid-2 supplier-form-grid">
          <label className="field-label field-span-2">Nombre *<input required maxLength={120} className="input" placeholder="Razón social o nombre comercial" value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
          <label className="field-label">Persona de contacto<input maxLength={120} className="input" placeholder="Nombre completo" value={form.contact_name} onChange={(e) => set('contact_name', e.target.value)} /></label>
          <label className="field-label">Teléfono<input maxLength={40} className="input" placeholder="Teléfono" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></label>
          <label className="field-label">Correo electrónico<input type="email" maxLength={120} className="input" placeholder="Correo electrónico" value={form.email} onChange={(e) => set('email', e.target.value)} /></label>
          <label className="field-label">Dirección<input maxLength={255} className="input" placeholder="Dirección física" value={form.address} onChange={(e) => set('address', e.target.value)} /></label>
        </div>
        {error && <div className="notice notice-crit form-notice" role="alert">{error}</div>}
        <div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={closeForm}>Cancelar</button><button disabled={saving} className="btn btn-primary">{saving ? 'Guardando…' : 'Guardar proveedor'}</button></div>
      </form>
    </Modal>}
    {toDelete && <Modal title="Retiro protegido de proveedor" onClose={() => setToDelete(null)}>
      <p className="modal-copy">¿Retirar a <strong>{toDelete.name}</strong>? Si tiene productos asociados, el servidor bloqueará la operación y conservará la relación.</p>
      {error && <div className="notice notice-crit modal-notice" role="alert">{error}</div>}
      <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setToDelete(null)}>Cancelar</button><button disabled={deleting} className="btn btn-danger-outline" onClick={confirmDelete}>{deleting ? 'Retirando…' : 'Confirmar retiro'}</button></div>
    </Modal>}
  </div>
}
