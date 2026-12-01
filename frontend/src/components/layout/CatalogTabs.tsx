import { NavLink } from 'react-router-dom'

const tabs = [
  ['/productos', 'Productos'],
  ['/categorias', 'Categorías'],
  ['/proveedores', 'Proveedores'],
  ['/configuracion', 'Vencimientos'],
] as const

export default function CatalogTabs() {
  return <nav className="subtabs" aria-label="Secciones del catálogo">
    {tabs.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => `subtab-btn${isActive ? ' active' : ''}`}>{label}</NavLink>)}
  </nav>
}
