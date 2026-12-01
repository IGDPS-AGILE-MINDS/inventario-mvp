# SynStor redesign parity

Status: visual migration plus explicitly authorized visual demos are implemented on `feat/redesign`.

## Functional source and constraints

- Functional source: current frontend in `frontend/` (no separate legacy FE checkout exists in this workspace).
- Visual source: `synstor_prototipo_visual_interactivo_mvp.html`.
- No backend, migration, API module, type, utility, endpoint, or payload was changed.

## Real modules

| Screen | Route/component | Parity and preserved behavior |
|---|---|---|
| Inicio | `/` `DashboardPage` | Summary API, six real indicators, latest five movements fetched from existing movement API for full history columns, loading/error/retry/empty states. |
| Catalog products | `/productos` `ProductsPage` | Search, category/status/expiration/availability filters, clear filters, paging, view/edit/deactivate confirmation. Vencimiento column; CPPM absent. Table preserves aligned actions and scrolls horizontally. |
| Product detail | `/productos/:id` `ProductDetailPage` | Product fields, CPPM, price, status and paginated real movement history. |
| Product create/edit | `/productos/nuevo`, `/productos/:id/editar` `ProductFormPage` | Existing API, validations, payloads, and locked inventory/cost fields in edit mode. |
| Categories | `/categorias` `CategoriesPage` | Existing CRUD, confirmation and server integrity errors. |
| Suppliers | `/proveedores` `SuppliersPage` | Existing CRUD, confirmation and server integrity errors. |
| Movements | `/movimientos` `MovementsPage` | Existing history filters/paging and entry/exit validation/registration. |
| Expiration settings | `/configuracion` `SettingsPage` | Product expiration list/filter and settings API; 0-365 validation. Visible label `Días de anticipación` only. |

## Explicitly authorized visual demos (no persistence)

The user explicitly requested these visual-only views in the audit thread: [Auditoría del rediseño de SynStor](t3-thread://v2/bd1764ec-4168-4e6a-9c9e-551681d4b8fc/4fc37828-db99-43a3-8a87-7cd757a49d1b).

| Screen | Route/component | Demo behavior and disclosure |
|---|---|---|
| Sales | `/ventas` `VentasPage` | Hardcoded demo catalog/history, cart steppers, illustrative internal receipt and tabs. Actions only show notices; no sale, stock update, or printing is persisted. Persistent demo warning is visible. |
| Reports | `/reportes` `ReportesPage` | Hardcoded illustrative totals, SVG chart, period selector, expandable sale traces and illustrative inventory figures. Persistent demo warning says figures are not API data. |
| Replenishment | `/reposicion` `ReposicionPage` | Hardcoded provider groups, unassigned item and quantity steppers. Final review only shows a notice and never sends orders or changes stock. Persistent demo warning is visible. |

## Shared design

CSS tokens/components follow the mockup with Archivo and Inter, translucent top bar, SynStor SVG mark, active navigation indicator, catalog dropdown, mobile drawer, buttons, forms, badges, tables, modals, notices and responsive overflow. Google Fonts CDN is used as in the reference.

## Verification

- `npm run build` passed for this revision.
- Automated tests were not run per user instruction.
- No API/backend code was changed.
