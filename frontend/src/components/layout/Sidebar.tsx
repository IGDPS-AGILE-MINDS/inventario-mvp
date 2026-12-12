import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

const catalogLinks = [
  { to: '/productos', label: 'Productos' },
  { to: '/categorias', label: 'Categorías' },
  { to: '/proveedores', label: 'Proveedores' },
  { to: '/configuracion', label: 'Vencimientos' },
]

function Brand() {
  return <NavLink to="/" className="brand-btn" aria-label="Ir a Inicio">
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="14" height="14" rx="3" fill="#0B1F24" />
      <rect x="12" y="12" width="14" height="14" rx="3" fill="#00876C" />
      <rect x="12" y="12" width="4" height="4" rx="1" fill="#FFFFFF" />
    </svg>
    <span className="brand-wordmark">SynStor</span>
  </NavLink>
}

export default function Sidebar() {
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [indicator, setIndicator] = useState({ left: 0, width: 0, opacity: 0 })
  const { pathname } = useLocation()
  const inCatalog = catalogLinks.some(({ to }) => pathname === to || pathname.startsWith(`${to}/`))
  const secondaryLinks = [['/ventas', 'Ventas'], ['/reportes', 'Reportes'], ['/reposicion', 'Reposición']] as const

  useEffect(() => {
    const updateIndicator = () => {
      const nav = document.querySelector<HTMLElement>('.nav-center')
      const active = nav?.querySelector<HTMLElement>('.nav-link.active')
      if (!nav || !active || nav.offsetParent === null) { setIndicator((value) => ({ ...value, opacity: 0 })); return }
      const navRect = nav.getBoundingClientRect(), activeRect = active.getBoundingClientRect()
      setIndicator({ left: activeRect.left - navRect.left, width: activeRect.width, opacity: 1 })
    }
    updateIndicator()
    window.addEventListener('resize', updateIndicator)
    return () => window.removeEventListener('resize', updateIndicator)
  }, [pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [mobileOpen])

  const closeMobile = () => setMobileOpen(false)
  const linkClass = ({ isActive }: { isActive: boolean }) => `nav-link${isActive ? ' active' : ''}`

  return <header className="topbar">
    <div className="topbar-inner">
      <div className="brand-group">
        <button className="mobile-menu-btn" aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'} aria-controls="mobile-navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
        <Brand />
      </div>

      <nav className="nav-center" aria-label="Navegación principal">
        <div className="nav-item-wrap"><NavLink to="/" end className={linkClass}>Inicio</NavLink></div>
        <div className="nav-item-wrap cat-nav-wrap" onMouseLeave={() => setCatalogOpen(false)}>
          <NavLink to="/productos" className={`nav-link${inCatalog ? ' active' : ''}`}>Catálogo</NavLink>
          <button className="nav-caret-btn" aria-label="Submenú de Catálogo" aria-expanded={catalogOpen} onClick={() => setCatalogOpen((open) => !open)}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 6.5L8 10l3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <div className={`popover-menu cat-dropdown${catalogOpen ? ' open' : ''}`}>
            {catalogLinks.map(({ to, label }) => <NavLink key={to} to={to} onClick={() => setCatalogOpen(false)} className={({ isActive }) => `dropdown-item${isActive ? ' active' : ''}`}>{label}</NavLink>)}
          </div>
        </div>
        <div className="nav-item-wrap"><NavLink to="/movimientos" className={linkClass}>Movimientos</NavLink></div>
        {secondaryLinks.map(([to, label]) => <div className="nav-item-wrap" key={to}><NavLink to={to} className={linkClass}>{label}</NavLink></div>)}
        <div className="nav-indicator" aria-hidden="true" style={indicator} />
      </nav>
      <div className="topbar-spacer" aria-hidden="true" />
    </div>

    <div className={`overlay-backdrop${mobileOpen ? ' open' : ''}`} onClick={(event) => { if (event.target === event.currentTarget) closeMobile() }}>
      <nav id="mobile-navigation" className="mobile-nav-panel" aria-label="Navegación móvil" aria-hidden={!mobileOpen}>
        <div className="mobile-nav-brand"><Brand /><button className="btn btn-ghost btn-sm" onClick={closeMobile}>Cerrar</button></div>
        <NavLink to="/" end className={({ isActive }) => `dropdown-item${isActive ? ' active' : ''}`} onClick={closeMobile}>Inicio</NavLink>
        <div className="mobile-nav-heading">Catálogo</div>
        {catalogLinks.map(({ to, label }) => <NavLink key={to} to={to} className={({ isActive }) => `dropdown-item${isActive ? ' active' : ''}`} onClick={closeMobile}>{label}</NavLink>)}
        <NavLink to="/movimientos" className={({ isActive }) => `dropdown-item${isActive ? ' active' : ''}`} onClick={closeMobile}>Movimientos</NavLink>
        {secondaryLinks.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => `dropdown-item${isActive ? ' active' : ''}`} onClick={closeMobile}>{label}</NavLink>)}
      </nav>
    </div>
  </header>
}
