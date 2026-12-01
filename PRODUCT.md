# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Tenderos y administradores de tiendas que gestionan catálogo e inventario. Inferido del brief y de las historias actuales.

## Product Purpose

SynStor ayuda a las tiendas a administrar productos, existencias, movimientos y vencimientos. El éxito es conservar los mismos flujos y reglas del frontend funcional durante el rediseño visual. Inferido del brief.

## Capabilities and Constraints

- El frontend existente en `frontend/` y su API son la autoridad funcional; backend, migraciones y contrato quedan fuera del rediseño.
- El HTML `synstor_prototipo_visual_interactivo_mvp.html` es referencia visual, no fuente de datos ni comportamiento persistente.
- No presentar Ventas, Reportes o Reposición como módulos disponibles: el frontend/API actual no los respalda.
- CPPM/costo promedio ponderado se muestra en la ficha de producto; la tabla de catálogo muestra vencimiento.
- El label del ajuste usa “Días de anticipación”; el nombre técnico `expiration_warning_days` no se muestra al usuario.
- No hay autenticación ni permisos dentro del alcance.

## Evidence on Hand

- Frontend y contratos existentes en `frontend/src/` y `backend/app/`.
- Mockup estático adjunto en la raíz. Contiene datos de demostración que no deben tratarse como datos reales.

## Product Principles

- Preservar lógica, validaciones, datos y estados funcionales existentes.
- Mostrar datos reales de la API; no convertir demostraciones en funciones reales.
- Mantener visibles los estados y resultados con texto además del color.
