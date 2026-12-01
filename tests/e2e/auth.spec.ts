import { expect, test, type Locator, type Page } from '@playwright/test';
import { esperarSesion, loginAs, USERS, vista } from './fixtures';

async function abrirMenu(page: Page) {
  await esperarSesion(page);
  await vista(page).getByRole('button', { name: 'Tu cuenta' }).click();
}

test.describe('autenticación', () => {
  test('login por la interfaz con credenciales válidas', async ({ page }) => {
    const [email, password] = USERS.demo;
    await page.goto('/ingresar');
    await vista(page).getByLabel('Correo electrónico').fill(email);
    await vista(page).getByLabel('Contraseña', { exact: true }).fill(password);
    await vista(page).getByRole('button', { name: /Entrar a mi cuenta/ }).click();
    await expect(page).toHaveURL(/\/inicio/);
  });

  test('login con credenciales inválidas muestra el error en pantalla', async ({ page }) => {
    await page.goto('/ingresar');
    await vista(page).getByLabel('Correo electrónico').fill('demo@trendy.local');
    await vista(page).getByLabel('Contraseña', { exact: true }).fill('ClaveIncorrecta1');
    await vista(page).getByRole('button', { name: /Entrar a mi cuenta/ }).click();
    await expect(vista(page).getByText('El correo o la contraseña no coinciden')).toBeVisible();
    await expect(page).toHaveURL(/\/ingresar/);
  });

  test('logout borra la sesión y vuelve al inicio público', async ({ page }) => {
    await loginAs(page, 'demo');
    await page.goto('/inicio');
    await abrirMenu(page);
    await vista(page).getByRole('menuitem', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/perfil');
    await expect(page).toHaveURL(/\/ingresar/);
  });
});

test.describe('autorización', () => {
  test('/perfil sin sesión redirige a /ingresar?next=/perfil', async ({ page }) => {
    await page.goto('/perfil');
    await expect(page).toHaveURL(/\/ingresar\?next=%2Fperfil$/);
  });

  test('un USER en /admin/usuarios termina en /inicio con un aviso', async ({ page }) => {
    await loginAs(page, 'demo');
    await page.goto('/admin/usuarios');
    // DeniedNotice muestra el aviso y quita ?denegado=1 de la URL.
    await expect(page).toHaveURL(/\/inicio$/);
    await expect(vista(page).getByText('No tienes permiso para entrar a esa página.')).toBeVisible();
  });

  test('un MODERATOR entra a /moderacion/verificaciones', async ({ page }) => {
    await loginAs(page, 'moderador');
    await page.goto('/moderacion/verificaciones');
    await expect(vista(page).getByRole('heading', { name: 'Verificaciones' })).toBeVisible();
  });

  test('el menú muestra u oculta los enlaces según el rol', async ({ page }) => {
    await loginAs(page, 'demo');
    await page.goto('/inicio');
    await abrirMenu(page);
    await expect(vista(page).getByRole('menuitem', { name: 'Administrar usuarios' })).toHaveCount(0);
    await expect(vista(page).getByRole('menuitem', { name: 'Verificaciones' })).toHaveCount(0);

    await page.context().clearCookies();
    await loginAs(page, 'moderador');
    await page.goto('/inicio');
    await abrirMenu(page);
    await expect(vista(page).getByRole('menuitem', { name: 'Administrar usuarios' })).toHaveCount(0);
    await expect(vista(page).getByRole('menuitem', { name: 'Verificaciones' })).toBeVisible();

    await page.context().clearCookies();
    await loginAs(page, 'admin');
    await page.goto('/inicio');
    await abrirMenu(page);
    await expect(vista(page).getByRole('menuitem', { name: 'Administrar usuarios' })).toBeVisible();
    await expect(vista(page).getByRole('menuitem', { name: 'Verificaciones' })).toBeVisible();
  });

  test('el admin cambia el rol de Carlos y el cambio se refleja', async ({ page }) => {
    await loginAs(page, 'admin');

    // En el seed Carlos solo es USER.
    async function filaDeCarlos() {
      await page.goto('/admin/usuarios');
      await esperarSesion(page);
      // La búsqueda tiene debounce: se espera su respuesta para que la fila no se
      // vuelva a renderizar justo después del clic.
      const busqueda = page.waitForResponse((r) => r.url().includes('search=carlos'));
      await vista(page).getByLabel('Buscar usuarios').fill('carlos@trendy.local');
      await busqueda;
      await page.waitForLoadState('networkidle'); // que no llegue después la lista sin filtro
      const fila = vista(page).getByTestId('admin-usuario').filter({ hasText: 'carlos@trendy.local' });
      await expect(fila).toHaveCount(1);
      return fila;
    }
    async function alternarModerador(fila: Locator) {
      await fila.getByRole('button', { name: 'Moderador' }).click();
      const guardado = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.url().endsWith('/role'));
      await fila.getByRole('button', { name: 'Guardar' }).click();
      expect((await guardado).ok()).toBeTruthy();
    }

    const fila = await filaDeCarlos();
    await expect(fila.getByRole('button', { name: 'Moderador' })).toHaveAttribute('aria-pressed', 'false');
    await alternarModerador(fila);

    // Al recargar, el cambio sigue ahí: lo guardó la API.
    const recargada = await filaDeCarlos();
    await expect(recargada.getByRole('button', { name: 'Moderador' })).toHaveAttribute('aria-pressed', 'true');

    // Se deja como estaba para no afectar otras pruebas.
    await alternarModerador(recargada);
    await expect(recargada.getByRole('button', { name: 'Moderador' })).toHaveAttribute('aria-pressed', 'false');
  });
});
