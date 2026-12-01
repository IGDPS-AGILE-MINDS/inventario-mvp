import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/productos', label: 'Productos' },
  { to: '/categorias', label: 'Categorías' },
  { to: '/proveedores', label: 'Proveedores' },
  { to: '/movimientos', label: 'Movimientos' },
  { to: '/configuracion', label: 'Vencimientos' },
]

export default function Sidebar() {
  return (
    <header className="app-header">
      <NavLink to="/" className="brand" aria-label="SynStor, inicio">
        <span className="brand-mark" aria-hidden="true">S</span>
        <span>SynStor</span>
      </NavLink>
      <nav aria-label="Navegación principal" className="app-nav">
        {links.map(({ to, label, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}
