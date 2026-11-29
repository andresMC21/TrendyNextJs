# Trendy · Next.js

Frontend de Trendy (marketplace hiperlocal de segunda mano) construido con Next.js (App Router) y TypeScript. Consume la API NestJS que está en `back/`.

## Requisitos

- Node.js 24 o superior
- npm

## Cómo correr el proyecto

```bash
npm install
cp .env.example .env.local   # en PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Abre <http://localhost:3000>. La API debe estar corriendo en la URL de `NEXT_PUBLIC_API_URL` (por defecto `http://localhost:3001/api`; ver `back/`).

## Scripts

| Script              | Qué hace                              |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Servidor de desarrollo                |
| `npm run build`     | Build de producción                   |
| `npm run start`     | Sirve el build de producción          |
| `npm run lint`      | Lint con oxlint                       |
| `npm run typecheck` | Verificación de tipos (`tsc --noEmit`) |
