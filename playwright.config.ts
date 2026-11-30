import { defineConfig, devices } from '@playwright/test';

// API en el puerto 3001 (el de back/.env.example) y el frontend de pruebas en el 3100,
// para que no choquen entre sí ni con `npm run dev` (3000). Igual en el CI.
const base = process.env.E2E_BASE_URL ?? 'http://localhost:3100';
const api = process.env.E2E_API_URL ?? 'http://localhost:3001/api';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: base, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm run start -- -p 3100',
    url: base,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    // NEXT_PUBLIC_* se lee al compilar: el front debe apuntar a la API de pruebas.
    env: { NEXT_PUBLIC_API_URL: api },
  },
});
