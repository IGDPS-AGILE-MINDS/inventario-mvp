# SynStor redesign parity

Status: visual migration implemented on `feat/redesign`; compile verification pending.

## Sources and constraints

- Functional source: current frontend in `frontend/` (no separate legacy FE checkout was present in this workspace).
- Visual source: `synstor_prototipo_visual_interactivo_mvp.html`, static HTML with demo content. Demo records and unsupported screens are excluded.
- API client, types, utils, backend, migrations, endpoints and payloads were not changed.

## Route parity

| Mockup screen | React route and page | Existing behavior retained / visual status |
|---|---|---|
| Home / operational summary | `/` `DashboardPage` | Dashboard summary API, six metrics, latest movements, load/error/retry/empty states; redesigned layout. |
| Catalog / products | `/productos` `ProductsPage` | Search, category/status/expiration/availability filters, clear, paging, view/edit/deactivate; redesigned table. Expiration replaces CPPM in listing. |
| Product detail | `/productos/:id` `ProductDetailPage` | Product data, CPPM, sale price, inventory badges and paged movement history; redesigned detail. |
| Create/edit product | `/productos/nuevo`, `/productos/:id/editar` `ProductFormPage` | Existing validation, API payloads and locked inventory/weighted cost on edit; redesigned form. |
| Categories | `/categorias` `CategoriesPage` | Existing CRUD, server integrity errors and delete confirmation; redesigned table/modal. |
| Suppliers | `/proveedores` `SuppliersPage` | Existing CRUD, server integrity errors and delete confirmation; redesigned table/modal. |
| Movement history and registration | `/movimientos` `MovementsPage` | Existing filters, paging, entry/exit validation and API; redesigned table/modal. |
| Expiration and warning threshold | `/configuracion` `SettingsPage` | Real product query and settings API, expiration filters, paging, 0-365 validation; catalog tab. Visible label is `Días de anticipación`; technical key is not displayed. |

## Shared visual system

- CSS tokens and component styles are based on the mockup CSS, retaining the existing Tailwind import/tooling.
- Archivo and Inter fonts; translucent 64px top bar; two-square SynStor mark; active navigation indicator; catalog dropdown and mobile drawer.
- Shared button, field, table, badge, surface, segmented control, subtabs, modal, notice and pagination styles.
- No external icon library. Google Fonts CDN is retained from the mockup.

## Unsupported mockup content intentionally omitted

- Sales, legal or internal receipts, reports, replenishment orders, prototype selector, user/auth/profile controls and demo product/metric records: no matching real API/functional implementation was found in the current FE.
- Mockup-only notifications and simulated charts are not represented as live functionality.

## Differences and notes

- The mockup presents expiration as its own catalog screen. The existing app exposes settings at `/configuracion`; the route remains intact and now combines the real expiration product list and settings APIs. Navigation labels that tab `Vencimientos`.
- The user-requested CPPM placement is preserved: absent from the product catalog table, visible in the product detail only.
- No hooks, services, types, API behavior, or validation logic were intentionally moved or altered; page components consume existing API modules directly as before.

## Verification

- Automated tests were not run per user instruction.
- `npm run build` is pending for this corrective delivery.
