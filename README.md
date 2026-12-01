# Trendy · Next.js

Frontend de **Trendy**, un marketplace hiperlocal de segunda mano en Cali. Permite publicar objetos en desuso, encontrarlos por barrio o cercanía, guardarlos en favoritos y hacer el intercambio en un **punto seguro** (CAI, estación del MIO o centro comercial) acordado entre comprador y vendedor, con chat y calificación al final.

Está construido con **Next.js (App Router) + TypeScript** y consume la API NestJS de TrendyGerencia (copia en `back/`).

| | URL |
| --- | --- |
| API desplegada | <https://trendy-gerencia-api.onrender.com/api> (health: `/api/health`) |
| Frontend desplegado | _Pendiente: el servicio web de Render aún no está creado (ver [Pipeline y despliegue](#pipeline-y-despliegue))._ |

> La API de Render usa el plan gratuito: si estuvo inactiva, la primera petición tarda unos **50 segundos** en responder.

## Contenido

- [Requisitos](#requisitos)
- [Instalación y variables de entorno](#instalación-y-variables-de-entorno)
- [Cómo correr el proyecto](#cómo-correr-el-proyecto)
- [Scripts](#scripts)
- [Usuarios de prueba](#usuarios-de-prueba)
- [Cómo probar cada funcionalidad](#cómo-probar-cada-funcionalidad)
- [Autenticación, autorización y estado](#autenticación-autorización-y-estado)
- [Pruebas](#pruebas)
- [Pipeline y despliegue](#pipeline-y-despliegue)
- [Estructura de carpetas](#estructura-de-carpetas)
- [Pendientes conocidos](#pendientes-conocidos)

## Requisitos

- **Node.js 24** o superior y npm.
- Para la API local: **PostgreSQL 16 con PostGIS** (por ejemplo, la imagen `postgis/postgis:16-3.4` con Docker).

## Instalación y variables de entorno

```bash
npm install
cp .env.example .env.local   # en PowerShell: Copy-Item .env.example .env.local
```

| Variable | Para qué sirve | Ejemplo |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | URL base de la API, incluido `/api` | `http://localhost:3001/api` |

`NEXT_PUBLIC_*` se lee **al compilar**: si cambias la variable, vuelve a ejecutar `npm run build`.

## Cómo correr el proyecto

### Opción A · contra la API desplegada (lo más rápido)

```bash
# .env.local
NEXT_PUBLIC_API_URL=https://trendy-gerencia-api.onrender.com/api

npm run dev
```

Abre <http://localhost:3000>.

### Opción B · contra la API local (`back/`)

1. Levanta PostgreSQL con PostGIS en el puerto **5433** (el de `back/.env.example`):

   ```bash
   docker run -d --name trendy-db -p 5433:5432 \
     -e POSTGRES_USER=trendy -e POSTGRES_PASSWORD=trendy -e POSTGRES_DB=trendy \
     postgis/postgis:16-3.4
   ```

   También sirve el `docker compose up -d` del repositorio TrendyGerencia, que usa los mismos valores.

2. Prepara y arranca la API en el puerto 3001:

   ```bash
   cd back
   cp .env.example .env
   npm ci
   npm run migration:run
   npm run seed
   npm run start:dev
   ```

3. En otra terminal, en la raíz, con `NEXT_PUBLIC_API_URL=http://localhost:3001/api` en `.env.local`:

   ```bash
   npm run dev
   ```

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en el puerto 3000 |
| `npm run build` | Build de producción |
| `npm run start` | Sirve el build de producción |
| `npm run lint` | Lint con oxlint (ignora `back/`) |
| `npm run typecheck` | Genera los tipos de rutas de Next y ejecuta `tsc --noEmit` |
| `npm test` | Pruebas unitarias con Vitest |
| `npm run test:watch` | Vitest en modo observación |
| `npm run test:e2e` | Pruebas E2E con Playwright (compila y levanta la app en el puerto 3100) |

## Usuarios de prueba

Los crea el seed de la API (`back/src/seed`).

| Rol | Correo | Contraseña |
| --- | --- | --- |
| ADMIN | `admin@trendy.local` | `Admin1234` |
| MODERATOR | `moderador@trendy.local` | `Mod12345` |
| USER | `demo@trendy.local` | `Trendy123` |
| USER (compradora) | `maria.compradora@trendy.local` | `Maria2026` |
| USER (vendedor) | `camilo.vendedor@trendy.local` | `Camilo2026` |
| USER | `carlos@trendy.local` | `Carlos12` |

## Cómo probar cada funcionalidad

| HU | Funcionalidad | Ruta | Rol | Pasos |
| --- | --- | --- | --- | --- |
| HU-01, HU-02 | Registro e ingreso | `/registro`, `/ingresar` | Invitado | Crea una cuenta con un correo nuevo, o ingresa con `demo`. Con datos inválidos el error aparece bajo el campo; con credenciales erróneas, dentro del formulario. |
| HU-03 a HU-06 | Perfil | `/perfil` | USER | Edita tus datos, cambia el avatar o la foto, cambia el correo o la contraseña (pide la actual) y solicita la verificación de identidad. |
| HU-07 | Perfil público | `/usuario/[id]` | USER | Desde el detalle de un producto, haz clic en el vendedor: verás su reputación, sus reseñas y sus publicaciones. |
| HU-08 | Publicar | `/publicar` | USER | Envía el formulario vacío para ver los errores; luego complétalo con foto y publícalo. |
| HU-09 | Explorar con filtros | `/explorar` | Todos | Filtra por texto, barrio, condición u orden y cambia de página: los filtros quedan en la URL. |
| HU-10 | Cercanía | `/explorar` | Todos | Elige «Más cercanos», acepta la ubicación y ajusta el radio en el mapa. |
| HU-11 | Detalle de producto | `/producto/[id]` | Todos | Abre un producto desde Explorar. Si no existe, se muestra una página amable. |
| HU-12 | Editar publicación | `/editar/[id]` | Dueño | En tu producto, «Editar publicación», cambia el precio y guarda. Otro usuario no puede entrar. |
| HU-13 | Mis publicaciones | `/mis-publicaciones` | USER | Revisa el estado de cada publicación y retira una (pide confirmación). |
| HU-14 | Favoritos | `/favoritos` | USER | Marca el corazón en un producto y míralo aquí; al quitarlo puedes deshacer. |
| HU-15 | Iniciar intercambio | `/producto/[id]` | USER (no dueño) | Con `maria`, abre un producto de `camilo` → «Iniciar intercambio» → «Enviar solicitud». Te lleva a la transacción. |
| HU-16 | Acordar la entrega | `/transacciones/[id]` | Comprador o vendedor | Uno propone un punto seguro (lista o mapa) y una fecha futura; el otro, desde su sesión, acepta o rechaza con un motivo. El chat se actualiza cada 5 s. |
| HU-17 | Finalizar o cancelar | `/transacciones/[id]` | Comprador o vendedor | Con el punto acordado, el vendedor marca «Lo vendí» y el comprador «Lo recibí»: queda completada. «Cancelar transacción» libera el producto. |
| HU-18 | Calificar | `/transacciones/[id]` | Comprador o vendedor | En una transacción completada, elige de 1 a 5 estrellas y comenta. La reseña aparece en el perfil público del otro. Se puede editar o eliminar. |
| HU-19 | Moderar verificaciones | `/moderacion/verificaciones` | MODERATOR o ADMIN | Con `demo`, solicita la verificación en `/perfil`; con `moderador`, apruébala (o recházala con motivo obligatorio). `demo` verá la insignia de verificado. |
| HU-20 | Administrar usuarios y roles | `/admin/usuarios` | ADMIN | Busca a `carlos@trendy.local`, cámbiale el rol a Moderador y guarda; al volver a ingresar verá el menú de Moderación. También puedes activar o desactivar cuentas. |

`/transacciones` lista todas tus compras y ventas, con filtro por estado, paginación y el próximo paso de cada una.

## Autenticación, autorización y estado

- **Autenticación.** Al iniciar sesión se guardan dos cookies: `trendy.token` (el JWT) y `trendy.roles` (los roles que devuelve `GET /user/me`), ambas con `SameSite=Lax`, `Secure` en producción y una duración de 1 hora, igual que el JWT. Al cargar la app, `SessionHydrator` llama a `hydrate()`, que valida el token con `/user/me`. Si la API responde 401, la sesión se borra y se redirige a `/ingresar`.
- **Autorización.** `src/lib/routes.ts` define qué rutas son públicas, solo para invitados, con sesión, solo ADMIN o MODERATOR/ADMIN. `src/proxy.ts` (el middleware de Next 16) revisa las cookies y la expiración del JWT y redirige: sin sesión → `/ingresar?next=…`; con un rol insuficiente → `/inicio` con un aviso. En la interfaz, `<SiRol roles={[...]}>` muestra u oculta enlaces y botones. **La seguridad real la aplica la API**, que responde 403 si el rol no corresponde: la cookie de roles solo sirve para decidir qué se muestra.
- **Estado (Zustand).** Hay tres stores:
  - `sessionStore`: token, usuario, `login`, `register`, `logout` y `hydrate`.
  - `productStore`: catálogo, detalle, mis publicaciones y favoritos (con actualización optimista y *rollback*).
  - `transactionStore`: listado paginado, detalle, acuerdo del punto, confirmaciones, cancelación, chat con *polling* cada 5 s y la reseña.

## Pruebas

```bash
npm test          # 178 pruebas unitarias (Vitest + Testing Library)
npm run test:e2e  # 10 pruebas E2E (Playwright, Chromium)
```

- **Unitarias** (`tests/unit/`): autenticación y autorización, catálogo, páginas e intercambios (store de transacciones con temporizadores falsos, validación del encuentro, calificación y chat).
- **E2E** (`tests/e2e/`):
  - `publicaciones.spec.ts`: CRUD de una publicación.
  - `intercambio.spec.ts`: flujo completo con dos sesiones (Camilo y María), desde publicar hasta ver la reseña.
  - `auth.spec.ts`: login, logout, redirecciones, menú por rol y cambio de rol.

Los E2E necesitan una API con el seed cargado. Por defecto usan `http://localhost:3001/api`; para usar la desplegada:

```bash
E2E_API_URL=https://trendy-gerencia-api.onrender.com/api npm run test:e2e
```

La primera vez, instala el navegador con `npx playwright install chromium`. Los E2E crean datos de prueba (productos, una transacción y una reseña) y dejan el rol de Carlos como estaba.

## Pipeline y despliegue

`.github/workflows/ci.yml` corre con cada *push* y *pull request* hacia `main` y `develop`:

- **`web`**: `npm ci`, lint, typecheck, pruebas unitarias y build.
- **`e2e`**: levanta PostgreSQL con PostGIS, compila la API de `back/`, ejecuta las migraciones y el seed, inicia la API en el puerto 3001 y corre Playwright contra la app en el puerto 3100. Si falla, sube el reporte como artefacto.

**Despliegue:** el plan contempla un web service de Node en Render (`render.yaml`, con `NEXT_PUBLIC_API_URL` apuntando a la API desplegada) y un job `deploy` que llama al *deploy hook* cuando hay *push* a `main`. Ese servicio todavía no está creado: ver [Pendientes](#pendientes-conocidos).

## Estructura de carpetas

```text
src/
  app/                 rutas (App Router): una page.tsx delgada + una vista cliente por ruta
    admin/usuarios/    HU-20
    moderacion/        HU-19
    producto/[id]/     HU-11, HU-15
    transacciones/     listado y [id] (HU-16 a HU-18)
    …                  ingresar, registro, perfil, explorar, publicar, editar, favoritos, usuario
    layout.tsx, providers.tsx, loading.tsx, not-found.tsx
  components/          componentes reutilizables (Form, ConfirmDialog, Pagination, SafeMap, TxChat…)
  lib/                 api.ts, cookies.ts, routes.ts, format.ts, safePoints.ts, txNext.ts…
  stores/              sessionStore.ts, productStore.ts, transactionStore.ts
  styles/              CSS de TrendyGerencia + app-next.css
  proxy.ts             middleware de rutas protegidas y por rol
tests/
  unit/                Vitest (auth, catalogo, pages, intercambios)
  e2e/                 Playwright (fixtures.ts con loginAs, vista y esperarSesion)
back/                  copia de la API NestJS (solo para el CI y el desarrollo local)
```

## Pendientes conocidos

- **Despliegue del frontend:** falta `render.yaml`, el servicio en Render y el job `deploy` del CI (ítem A14 del plan).
- **HTML prerenderizado:** con `cacheComponents` + `partialPrefetching`, el bloque de streaming del `<Suspense>` del layout raíz no se completa (falta la instrucción `$RC`). React vuelve a renderizar la página en el cliente y deja una copia oculta en `<div hidden id="S:0">`. No se nota visualmente, pero duplica el DOM. Los E2E lo evitan con `vista(page)`.
- **Perfil público:** muestra hasta 12 publicaciones, sin paginación.
- **Motivo del rechazo de un punto:** la API no lo guarda, así que se envía como mensaje del chat.
