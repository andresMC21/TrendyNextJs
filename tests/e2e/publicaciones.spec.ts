import path from 'node:path';
import { expect, test } from '@playwright/test';
import { esperarSesion, loginAs, vista } from './fixtures';

const FOTO = path.join(__dirname, 'assets', 'foto.jpg');

test('CRUD de publicaciones: publicar → aparece → editar precio → retirar → desaparece', async ({ page }) => {
  const titulo = `Silla E2E ${Date.now()}`;
  await loginAs(page, 'camilo');
  const ui = vista(page);

  // 1) Publicar
  await page.goto('/publicar');
  await esperarSesion(page);
  await ui.locator('input[type=file]').setInputFiles(FOTO);
  await ui.getByLabel('Título').fill(titulo);
  await ui.getByLabel('Descripción').fill('Silla de prueba creada por el E2E.');
  await ui.getByLabel('Categoría').selectOption('hogar');
  await ui.getByLabel('Condición').selectOption('USADO');
  await ui.getByLabel('Barrio de entrega').selectOption('granada');
  await ui.getByLabel('Precio (COP)').fill('50000');
  await ui.getByTestId('guardar-producto').click();

  await expect(page).toHaveURL(/\/producto\/[\w-]+$/);
  await expect(ui.getByTestId('producto-titulo')).toHaveText(titulo);

  // 2) Aparece en "Mis publicaciones"
  await page.goto('/mis-publicaciones');
  await esperarSesion(page);
  const fila = ui.getByTestId('mi-publicacion').filter({ hasText: titulo });
  await expect(fila).toBeVisible();

  // 3) Editar el precio
  await fila.getByRole('link', { name: 'Editar' }).click();
  await expect(page).toHaveURL(/\/editar\//);
  await ui.getByLabel('Precio (COP)').fill('65000');
  await ui.getByTestId('guardar-producto').click();
  await expect(page).toHaveURL(/\/producto\//);
  await expect(ui.getByTestId('producto-precio')).toContainText(/65[.,\s]?000/);

  // 4) Retirar (con confirmación)
  await page.goto('/mis-publicaciones');
  await esperarSesion(page);
  await ui.getByTestId('mi-publicacion').filter({ hasText: titulo }).getByTestId('retirar').click();
  await ui.getByRole('button', { name: 'Sí, retirar' }).click();

  // 5) Ya no aparece
  await expect(ui.getByTestId('mi-publicacion').filter({ hasText: titulo })).toHaveCount(0);
});
