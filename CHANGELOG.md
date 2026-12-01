# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Las versiones siguen [SemVer](https://semver.org/lang/es/).

## [1.0.0] - 2026-11-30

Primera versión del frontend de Trendy en Next.js (App Router). Consume la API NestJS de TrendyGerencia.

### Fase 3 · Persona C: intercambios, moderación y cierre

#### Agregado

- Detalle de producto con «Iniciar intercambio» y retiro con confirmación (HU-11, HU-15).
- Store de transacciones con Zustand: listado paginado, detalle, acuerdo del punto, confirmaciones, cancelación, chat con *polling* cada 5 s y reseña.
- Listado de transacciones con filtro por estado, paginación y próximo paso.
- Detalle de transacción con línea de tiempo, propuesta de punto seguro con mapa y fecha futura, y aceptación o rechazo con motivo (HU-16).
- Chat de la transacción.
- Confirmar «Lo vendí» / «Lo recibí» y cancelar el intercambio (HU-17).
- Calificar el intercambio: crear, editar y eliminar la reseña (HU-18).
- Moderación de verificaciones de identidad (HU-19).
- 17 pruebas unitarias de intercambios.
- 9 pruebas E2E nuevas: el flujo completo de intercambio con dos sesiones, y autenticación y autorización.
- README completo y `.env.example`.

#### Corregido

- `ci.yml` truncado: se restauraron la cabecera y el job `web`, y se agregaron `leaflet`, `@playwright/test` y el script `test:e2e`.
- Helper `makeProduct` sin integrar, que impedía compilar las pruebas del catálogo.
- Las vistas privadas (transacciones, mis publicaciones, favoritos) pedían datos antes de que la sesión tuviera el token.
- El E2E de publicaciones ahora pasa (localizadores sobre la app visible y espera de la sesión).
- Consistencia de la interfaz: botón del chat, estilo de las confirmaciones, vista móvil del listado y 0 resultados para `alert(`/`confirm(`.

### Fase 2 · Persona B: catálogo y publicaciones

#### Agregado

- Store de productos y favoritos con actualización optimista y *rollback*.
- Tarjeta de producto, landing pública e inicio del usuario.
- Explorar con filtros y paginación en la URL (HU-09) y búsqueda por cercanía con mapa (HU-10).
- Publicar (HU-08), editar (HU-12), mis publicaciones con retiro (HU-13), favoritos paginados (HU-14) y perfil público (HU-07).
- Pruebas unitarias del catálogo, Playwright con el E2E del CRUD de publicaciones y el job `e2e` del CI con la API real.

### Fase 1 · Persona A: base, autenticación y autorización

#### Agregado

- Scaffold de Next.js con TypeScript y oxlint, estilos globales, fuentes y tema claro/oscuro.
- Cliente de la API, utilidades de formato y componentes base (`Form`, `ConfirmDialog`, `Pagination`, `Toast`…).
- Store de sesión con Zustand y el JWT en cookies (`trendy.token`, `trendy.roles`).
- Layout raíz con navegación y middleware de rutas protegidas y por rol.
- Ingreso y registro (HU-01, HU-02), perfil (HU-03 a HU-06) y administración de usuarios y roles (HU-20).
- Componente `SiRol` para mostrar u ocultar la interfaz según el rol.
- Pruebas unitarias de autenticación y autorización, y el pipeline de lint, pruebas y build.

### Pendiente

- Despliegue del frontend en Render (`render.yaml`, servicio web y job `deploy`).
- HTML prerenderizado duplicado (bloque de streaming del `<Suspense>` del layout sin completar).
- Paginación de las publicaciones en el perfil público.

[1.0.0]: https://github.com/andresMC21/TrendyNextJs/releases/tag/v1.0.0
