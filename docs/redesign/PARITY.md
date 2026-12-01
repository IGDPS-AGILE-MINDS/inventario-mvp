# SynStor — reconocimiento y paridad

Estado: **Fases 0, 1 y 2 completadas; módulos sin respaldo omitidos.**

## Alcance y fuentes

- Frontend funcional disponible: `frontend/` en este repositorio. No se encontró una segunda copia/ruta del “FE viejo”; se toma este frontend como fuente funcional actual.
- Referencia visual: `synstor_prototipo_visual_interactivo_mvp.html` (HTML estático con JavaScript de demostración y datos ficticios).
- Rama observada: `main` (`origin/main`). No se creó rama ni commit.
- Backend, migraciones y contratos API quedan fuera del alcance del rediseño.

## Mapa del frontend funcional

| Ruta | Página/componente | Lógica reutilizada (API, estado y UI) | US / observaciones |
|---|---|---|---|
| `/` | `DashboardPage` | `getDashboardSummary`; tarjetas de totales y movimientos recientes; carga/error/reintento/vacío | ✅ Paridad visual aplicada; datos del `/dashboard/summary`. |
| `/productos` | `ProductsPage` | `getProducts`, `getCategories`, `deactivateProduct`; filtros, paginación y componentes UI existentes | ✅ CPPM fuera de la tabla; Vencimiento visible; filtros y acciones preservados. |
| `/productos/nuevo` | `ProductFormPage` | `createProduct`; `getCategories`, `getSuppliers`; validaciones actuales | ✅ Formularios/validaciones existentes preservados. |
| `/productos/:id/editar` | `ProductFormPage` | `getProduct`, `updateProduct`; campos comerciales editables | ✅ Preservado; existencias y costo promedio no editables. |
| `/productos/:id` | `ProductDetailPage` | `getProduct`, `getMovements`; costo promedio, vencimiento, stock e historial | ✅ CPPM/costo promedio queda en ficha; imagen aleatoria retirada. |
| `/movimientos` | `MovementsPage` | `getMovements`, `getProducts`, `registerMovement`; filtros, paginación, modal | ✅ Operaciones e historial existentes preservados. |
| `/categorias` | `CategoriesPage` | CRUD, formulario, modal de confirmación y estados | ✅ CRUD existente preservado. |
| `/proveedores` | `SuppliersPage` | CRUD, formulario, modal de confirmación y estados | ✅ CRUD existente preservado. |
| `/configuracion` | `SettingsPage` | `getSettings`, `updateSettings`; valida umbral entero 0–365 | ✅ Label visible “Días de anticipación”; key técnica solo en contrato. |

### Servicios y piezas transversales

- Cliente central: `frontend/src/api/client.ts` (Axios en `/api/v1`, normalización de errores).
- Módulos API: `products.ts`, `categories.ts`, `suppliers.ts`, `movements.ts`, `dashboard.ts`, `settings.ts`.
- Tipos: `frontend/src/types/index.ts`; resumen dashboard definido en `api/dashboard.ts`, configuración en `api/settings.ts`.
- UI: `components/layout/Sidebar.tsx`; `Badge`, `ExpirationBadge`, `StockConditionBadge`, `Modal`, `Pagination`.
- Formato monetario: `utils/formatMoney.ts`. Estilos: Tailwind CSS 4 importado desde `index.css`; React Router 7.
- No hay hooks dedicados; las páginas contienen estado/efectos React directamente. No existe una abstracción toast compartida.

## Inventario visual del mockup

### Pantallas y composición

- Shell superior con marca SynStor, navegación Inicio, Catálogo (submenú Productos/Categorías/Proveedores/Vencimientos), Movimientos, Ventas, Reportes y Reposición; menú móvil; indicador de módulo Vencimientos.
- Inicio/Dashboard: métricas, últimos movimientos, atención prioritaria y accesos rápidos.
- Catálogo con pestañas Productos, Categorías, Proveedores, Vencimientos.
- Productos: búsqueda/tabla, detalle, crear/editar y confirmación de desactivación.
- Categorías y Proveedores: tablas, formularios, detalle/modal y confirmación de retiro.
- Vencimientos: tabla de fechas/estados y ajuste de días de anticipación.
- Movimientos: historial/detalle, formularios de entrada y salida no comercial, visualización de CPPM.
- Ventas: registro de carrito, confirmación/comprobante interno e historial visual.
- Reportes: métricas, gráfico semanal, trazabilidad de ventas e inventario vigente.
- Reposición: lista agrupada por proveedor y grupo de productos sin proveedor.
- Componentes compartidos presentes en el HTML: botones/variantes, inputs/selects, tablas, badges/avisos, tarjetas, dropdowns, modal, drawer, toasts, navegación responsive y estados genéricos vacío/error/validación.

### Tokens, recursos e iconografía

- Superficies: canvas `#F4F6F8`, blanco `#FFFFFF`, sutil `#F8FAFC`; bordes `#E2E8F0`/`#CBD5E1`.
- Marca: petróleo `#0B1F24` (hover `#133139`), esmeralda `#00876C` (hover `#006F58`, tinte `#E6F5F0`), índigo CPPM `#3142C6` (tinte `#EEF2FF`).
- Texto: `#0F172A`, secundario `#475569`, muted `#64748B`.
- Semánticos: positivo `#0D7A5F`/`#E6F5F0`; advertencia `#B45309`/`#FEF3C7`; crítico `#BE123C`/`#FFE4E6`; neutro `#475569`/`#F1F5F9`.
- Fuentes externas Google Fonts: Archivo (display, pesos 600–800) e Inter (sans, 400–600); fallback sans del sistema.
- Radios: 6, 8 y 12 px; contenedor máximo 1320 px; navegación 64 px; transición `cubic-bezier(0.22, 1, 0.36, 1)`. Espaciados mayormente valores CSS/Tailwind y estilos inline; no se definió escala de espacios completa ni tokens de sombra con nombre.
- Iconos dibujados principalmente con SVG inline; no se detectó librería de iconos externa. El HTML incluye Google Fonts CDN y JavaScript inline; no declara framework o paquete externo de UI.

## Correspondencia mockup ↔ frontend ↔ historias

| Pantalla/mockup | Ruta/componente actual | US relacionada | Paridad / hueco |
|---|---|---|---|
| Inicio / resumen operativo | `/` `DashboardPage` | Dashboard; US018–US019 | Parcial: resumen API funcional; la vista mockup agrega módulos/atajos que aún no existen en el FE. |
| Catálogo · Productos / lista | `/productos` `ProductsPage` | US005–US010, US018–US019, US021 | Funcional existente. Mockup tiene búsqueda simulada/datos falsos; se descartan. FE ya lista vencimiento y filtros avanzados. |
| Catálogo · ficha de producto | `/productos/:id` `ProductDetailPage` | US006, US016, US018–US019 | Funcional existente. CPPM/costo promedio se conserva en el detalle como solicitó el usuario. |
| Catálogo · nuevo/editar | `/productos/nuevo`, `/productos/:id/editar` `ProductFormPage` | US005–US006 | Funcional existente; usar validaciones y payload actuales. |
| Catálogo · Categorías | `/categorias` `CategoriesPage` | US012 | CRUD existente. |
| Catálogo · Proveedores | `/proveedores` `SuppliersPage` | US013 | CRUD existente. |
| Catálogo · Vencimientos | Sin ruta dedicada; datos/filtros en `/productos`, configuración en `/configuracion` | US019, US021 | Diferencia estructural: el FE calcula estado en productos y expone ajuste en Configuración, no una pantalla separada. Mantener contrato actual. |
| Movimientos · historial | `/movimientos` `MovementsPage` | US016, US018–US019 | Historial con filtros/paginación/costos existente. |
| Movimientos · entrada/salida | `/movimientos` `MovementsPage` (modal) | US014–US015 | Operaciones existentes. No trasladar simulador/cálculo visual del mockup como lógica duplicada. |
| Ventas · registro/carrito | Sin equivalente | US de ventas no identificada en frontend disponible | Sin respaldo funcional/API: ocultar/no implementar. El prototipo simula transacciones y usa datos de muestra. |
| Ventas · historial/comprobante | Sin equivalente | US de ventas no identificada | Sin respaldo funcional/API; no hay persistencia ni comprobante real. |
| Reportes de ventas | Sin equivalente | US de reportes no identificada | Sin respaldo de endpoints/datos de ventas; ocultar. No usar los valores ficticios ni recalcular. |
| Reposición | Sin equivalente | US de reposición no identificada | Sin servicio/API en el FE; no añadir envío de pedidos ni inventario. |
| Configuración de vencimientos | `/configuracion` `SettingsPage` | US021 | Funcional equivalente. La propiedad técnica `expiration_warning_days` pertenece al payload, no debe aparecer en el label visible. |
| Carga, vacío, error, confirmación | Páginas/componentes UI existentes | Transversal | Adaptar estilo manteniendo respuestas/validaciones existentes; no reemplazar error por éxito. |

### Huecos del mockup y del frontend

- Mockup sin equivalente respaldado: módulos Ventas, Reportes y Reposición, su navegación, registros, comprobantes y cifras. El prototipo contiene datos hard-coded y textos de simulación; no migrarlos ni presentar resultados como reales.
- Mockup sin equivalente exacto: pantalla separada de Vencimientos (el FE resuelve vencimiento en lista/filtros y ajustes en Configuración). Preservar esas rutas y capacidades actuales.
- FE sin lugar visual explícito en mockup: filtros de estado/disponibilidad/categoría, paginación completa, búsqueda real, reintentos/errores API, campos completos de formularios, historial real paginado, disponibilidad activo/desactivado y configuración de sistema. Deben mantenerse.
- Módulos exigidos en la lista general del prompt pero sin respaldo en FE/API actual: ventas, reportes y reabastecimiento. No crear enlaces que sugieran que existen.

## Requisitos puntuales del usuario para el rediseño

1. En catálogo de productos, reemplazar CPPM por **Vencimiento**. El frontend funcional disponible ya presenta Vencimiento en su tabla; mantenerlo. El costo promedio ponderado seguirá únicamente en la ficha/detalle del producto (el listado no lo muestra).
2. En el label del umbral de vencimiento, retirar el nombre técnico entre paréntesis. `SettingsPage` actual no lo muestra; el HTML de referencia sí lo tiene. El diseño visible usará “Días de anticipación” y mantendrá el nombre de campo solo en el contrato API.

## Implementación del rediseño

- La rama de trabajo es `feat/redesign`.
- Tokens y shell compartido implementados con CSS sobre la solución Tailwind existente; navegación solo enlaza rutas funcionales.
- Se retiraron las imágenes aleatorias `picsum.photos`; no existía imagen de producto en el contrato API.
- Se conservó la organización de páginas/servicios/tipos y el contrato API; no se editó backend.
- Ventas, Reportes y Reposición permanecen omitidos porque no tienen respaldo funcional/API.
- No se ejecutaron pruebas. La única verificación ejecutada fue la compilación de TypeScript/Vite.
