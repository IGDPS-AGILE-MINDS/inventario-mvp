# Catálogo SynStor: instrucciones para el agente

Objetivo: reemplazar la tabla de `/productos` por `ProductTable`. No rediseñar ni cambiar colores.

1. Copiar esta carpeta a `src/components/catalogo/`.
2. Mapear la respuesta actual de la API al tipo `Product` (`types.ts`). No inventar campos: si falta `minStock`, pasar `null`.
3. Conectar `onView`, `onEdit` y `onToggleActive` con las acciones que ya existen. Si no existe la reactivación en el backend, avisar antes de crearla.
4. Conservar filtros, búsqueda, paginación y estados de carga, error y vacío actuales.
5. Revisar `EXPIRY_WARNING_DAYS` en `logic.ts` contra la regla actual de "Próximo a vencer" y la regla de stock bajo en `stockLevel`.

```tsx
<ProductTable products={products} onView={ver} onEdit={editar} onToggleActive={alternar} />
```

Requiere React y CSS Modules (incluidos en Vite). La fuente es Inter, heredada de la app.
