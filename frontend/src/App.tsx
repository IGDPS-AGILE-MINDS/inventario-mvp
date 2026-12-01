import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Sidebar from './components/layout/Sidebar'
import ProductsPage from './pages/ProductsPage'
import ProductFormPage from './pages/ProductFormPage'
import ProductDetailPage from './pages/ProductDetailPage'
import CategoriesPage from './pages/CategoriesPage'
import SuppliersPage from './pages/SuppliersPage'
import DashboardPage from './pages/DashboardPage'
import MovementsPage from './pages/MovementsPage'
import SettingsPage from './pages/SettingsPage'
import VentasPage from './pages/VentasPage'
import ReportesPage from './pages/ReportesPage'
import ReposicionPage from './pages/ReposicionPage'

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Sidebar />
        <main className="main-wrap">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/productos" element={<ProductsPage />} />
            <Route path="/productos/nuevo" element={<ProductFormPage />} />
            <Route path="/productos/:id" element={<ProductDetailPage />} />
            <Route path="/productos/:id/editar" element={<ProductFormPage />} />
            <Route path="/movimientos" element={<MovementsPage />} />
            <Route path="/categorias" element={<CategoriesPage />} />
            <Route path="/proveedores" element={<SuppliersPage />} />
            <Route path="/configuracion" element={<SettingsPage />} />
            <Route path="/ventas" element={<VentasPage />} />
            <Route path="/reportes" element={<ReportesPage />} />
            <Route path="/reposicion" element={<ReposicionPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
