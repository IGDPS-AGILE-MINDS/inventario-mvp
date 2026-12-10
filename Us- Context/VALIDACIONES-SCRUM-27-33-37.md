# Validaciones SCRUM-27, SCRUM-33 y SCRUM-37 — SynStor

Evidencia de las tres subtareas de validación. Cada criterio se cubre con pruebas automatizadas, ejecutadas en el contenedor con `docker compose run --rm backend pytest -v`, y con una verificación manual en la interfaz donde el criterio depende de la pantalla.

**Archivo creado:** `backend/tests/test_validaciones.py` (14 pruebas). Complementa las pruebas existentes de `test_products.py`, `test_expiration.py`, `test_movements.py`, `test_dashboard.py` y `test_reglas_criticas.py`.

---

## SCRUM-27 — Validar edición segura y desactivación sin pérdida de trazabilidad

**Casos**

1. **Edición de la ficha:** se corrigen datos descriptivos y comerciales (nombre, descripción, unidad, ubicación, categoría, proveedor, precio de venta, stock mínimo y vencimiento) y no cambian la cantidad, el CPPM, el costo inicial, los campos omitidos ni el historial.
2. **Eliminar un producto con movimientos y ventas:** `DELETE /products/{id}` y `DELETE /admin/products/{id}` no borran nada. El producto queda desactivado y sus movimientos y líneas de venta conservan `product_id` y nombre/SKU históricos. Un movimiento que viene de una venta no se puede eliminar (409).
3. **Desactivación:** impide nuevas entradas, salidas y ventas (409). El producto sigue visible para consulta y para el filtro "desactivado", con su stock, su CPPM y su historial intactos.

| Criterio de éxito | Resultado | Evidencia |
|---|---|---|
| Los tres casos terminan con el resultado esperado | ✅ | `test_scrum27_caso1_…`, `test_scrum27_caso2_…`, `test_scrum27_caso3_…` |
| No se pierden campos omitidos ni registros históricos | ✅ | `test_scrum27_caso1_…`, `test_scrum27_caso2_…`, `test_scrum27_movimiento_de_una_venta_no_se_puede_eliminar`, `test_products.py::test_partial_update_preserves_omitted_fields`, `test_delete_with_movements_deactivates_and_preserves_history` |
| Cantidad y CPPM no cambian por una edición descriptiva o comercial | ✅ | `test_scrum27_caso1_…`, `test_products.py::test_product_edit_cannot_change_inventory_or_average_cost` (rechaza con 422 los intentos de editar `quantity`, `purchase_price` y `weighted_average_cost`) |
| La desactivación impide nuevas operaciones sin destruir trazabilidad | ✅ | `test_scrum27_caso3_…`, `test_reglas_criticas.py::test_venta_de_producto_desactivado_es_rechazada` |

**Hallazgo corregido durante la validación:** `PATCH /products/{id}/deactivate`, que usa el botón "Desactivar" de la pantalla de Productos, devolvía error 500 por un argumento faltante. Quedó corregido en `products.py` (PR #9, US034) y cubierto por pruebas.

**Observación para el equipo, sin cambio de código:** `DELETE /admin/movements/{id}` elimina de forma permanente un movimiento manual sin revertir el stock del producto. No afecta a los movimientos de ventas, que están protegidos, pero conviene decidir si ese endpoint debe existir o si debería registrar un ajuste en lugar de borrar.

---

## SCRUM-37 — Validar filtros de vencimiento y persistencia del umbral

| Criterio de éxito | Resultado | Evidencia |
|---|---|---|
| Los cuatro filtros devuelven resultados correctos y limpiar restablece el listado | ✅ | `test_scrum37_cuatro_filtros_y_limpiar_restablece_listado` (un producto por estado; cada filtro devuelve exactamente el suyo y sin filtro vuelven los cuatro) y `test_expiration.py::test_expiration_filter*` |
| El valor inicial y los límites inclusivos 0–365 se respetan | ✅ | `test_scrum37_valor_inicial_es_30`, `test_scrum37_limites_inclusivos_0_y_365` |
| Los valores inválidos se rechazan sin sobrescribir la última configuración válida | ✅ | `test_scrum37_valores_invalidos_no_sobrescriben_la_ultima_configuracion` (-1, 366, 1000, texto, vacío y decimal → 422; se conserva 45) |
| El umbral persiste y lo usa US019 | ✅ | `test_scrum37_umbral_persiste_en_base_de_datos` (se lee desde una sesión nueva), `test_scrum37_umbral_es_usado_por_us019_y_por_el_filtro`, `test_expiration.py::test_settings_value_used_in_expiration_calculation` |

---

## SCRUM-33 — Validar estados de disponibilidad y actualización después de movimientos

| Criterio de éxito | Resultado | Evidencia |
|---|---|---|
| Los tres límites se clasifican correctamente | ✅ | `test_scrum33_tres_estados_en_valores_limite`: 0 → agotado; 1 y = mínimo → stock_bajo; mínimo+1 → normal; con mínimo 0: 0 → agotado y 1 → normal |
| Las entradas y salidas recalculan la condición de disponibilidad | ✅ | `test_scrum33_entradas_salidas_y_ventas_recalculan_la_condicion` (normal → stock_bajo → agotado → stock_bajo → normal, con salida, venta y entradas) y `test_movements.py::test_stock_condition_recalculates_after_inventory_movements` |
| El indicador no modifica el stock ni el estado administrativo | ✅ | `test_scrum33_indicador_no_modifica_stock_ni_estado_administrativo`, `test_products.py::test_stock_condition_does_not_change_active_flag` |
| El conteo de stock bajo del dashboard coincide con los productos que cumplen la regla | ✅ | `test_scrum33_dashboard_coincide_con_los_productos_que_cumplen_la_regla` (incluye un producto desactivado, que no cuenta, y un recálculo después de un movimiento) y `test_dashboard.py::test_dashboard_counts_low_and_out_of_stock_separately_and_recalculates` |

---

## Verificación manual en la interfaz (`http://localhost`)

| Subtarea | Paso | Resultado esperado | ✔ |
|---|---|---|---|
| SCRUM-27 | Productos → Editar → cambiar nombre y precio de venta → Guardar | Se guardan los cambios; existencias y CPPM iguales en el detalle | ☐ |
| SCRUM-27 | Productos → Desactivar un producto con movimientos | Queda "Desactivado"; Movimientos sigue mostrando su historial; Ventas no lo ofrece | ☐ |
| SCRUM-37 | Productos → filtro de vencimiento: probar los cuatro valores → "Limpiar filtros" | Cada filtro muestra solo su estado; al limpiar vuelve el listado completo | ☐ |
| SCRUM-37 | Configuración → guardar 0 y luego 365 → recargar la página (F5) | Se aceptan ambos; después de recargar se muestra el último valor guardado | ☐ |
| SCRUM-37 | Configuración → intentar 366 o -1 → recargar | Mensaje "El valor debe estar entre 0 y 365 días"; se conserva el valor anterior | ☐ |
| SCRUM-33 | Registrar una salida que deje un producto en su stock mínimo | El indicador cambia a "Stock bajo" y el contador del Dashboard aumenta | ☐ |

## Resultado de la suite

`docker compose run --rm backend pytest -v` → **95 pruebas, 0 fallidas**.
