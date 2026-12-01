import { expect, type Page } from '@playwright/test';

const API = process.env.E2E_API_URL ?? 'http://localhost:3001/api';
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3100';

// Usuarios del seed de la API.
export const USERS = {
  demo: ['demo@trendy.local', 'Trendy123'],
  admin: ['admin@trendy.local', 'Admin1234'],
  moderador: ['moderador@trendy.local', 'Mod12345'],
  maria: ['maria.compradora@trendy.local', 'Maria2026'],
  camilo: ['camilo.vendedor@trendy.local', 'Camilo2026'],
} as const;

export type Quien = keyof typeof USERS;

/** Inicia sesión sin pasar por la interfaz: pide el token a la API y deja las dos cookies de la app. */
export async function loginAs(page: Page, quien: Quien) {
  const [email, password] = USERS[quien];

  const login = await page.request.post(`${API}/user/login`, { data: { email, password } });
  expect(login.ok(), `login de ${quien}`).toBeTruthy();
  const { token } = (await login.json()) as { token: string };

  const me = await page.request.get(`${API}/user/me`, { headers: { Authorization: `Bearer ${token}` } });
  expect(me.ok(), 'GET /user/me').toBeTruthy();
  const { role } = (await me.json()) as { role: string[] };

  // Mismo formato que src/lib/cookies.ts: token tal cual y roles separados por coma.
  await page.context().addCookies([
    { name: 'trendy.token', value: encodeURIComponent(token), url: BASE },
    { name: 'trendy.roles', value: encodeURIComponent(role.join(',')), url: BASE },
  ]);
}

/**
 * Raíz visible de la app. El HTML prerenderizado deja una copia oculta de la
 * página dentro de <div hidden id="S:0"> (el bloque de streaming del Suspense
 * del layout no se completa y React vuelve a renderizar en el cliente). Buscar
 * desde aquí evita que los localizadores encuentren dos elementos.
 */
export const vista = (page: Page) => page.locator('body > :is(.pg-app, .pg-land)');

/**
 * Espera a que SessionHydrator termine: el token del store solo queda listo
 * cuando responde /user/me, y la API de Render puede tardar. Sin esto, un
 * formulario enviado muy rápido falla con «Debes iniciar sesión».
 */
export async function esperarSesion(page: Page) {
  await expect(vista(page).getByRole('button', { name: 'Tu cuenta' })).toBeVisible({ timeout: 30_000 });
}
