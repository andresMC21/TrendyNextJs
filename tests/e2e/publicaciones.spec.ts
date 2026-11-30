import path from 'node:path';
import { expect, test } from '@playwright/test';
import { loginAs } from './fixtures';

const FOTO = path.join(__dirname, 'assets', 'foto.jpg');

test('CRUD de publicaciones: publicar → aparece → editar precio → retirar → desaparece', async ({ page }) => {
  const titulo = `Silla E2E ${Date.now()}`;
  await loginAs(page, 'camilo');

  // 1) Publicar
  await page.goto('/publicar');
  await page.setInputFiles('input[type=file]', FOTO);
  await page.getByLabel('Título').fill(titulo);
  await page.getByLabel('Descripción').fill('Silla de prueba creada por el E2E.');
  await page.getByLabel('Categoría').selectOption('hogar');
  await page.getByLabel('Condición').selectOption('USADO');
  await page.getByLabel('Barrio de entrega').selectOption('granada');
  await page.getByLabel('Precio (COP)').fill('50000');
  await page.getByTestId('guardar-producto').click();

  await expect(page).toHaveURL(/\/producto\/[\w-]+$/);
  await expect(page.getByTestId('producto-titulo')).toHaveText(titulo);

  // 2) Aparece en "Mis publicaciones"
  await page.goto('/mis-publicaciones');
  const fila = page.getByTestId('mi-publicacion').filter({ hasText: titulo });
  await expect(fila).toBeVisible();

  // 3) Editar el precio
  await fila.getByRole('link', { name: 'Editar' }).click();
  await expect(page).toHaveURL(/\/editar\//);
  await page.getByLabel('Precio (COP)').fill('65000');
  await page.getByTestId('guardar-producto').click();
  await expect(page).toHaveURL(/\/producto\//);
  await expect(page.getByTestId('producto-precio')).toContainText(/65[.,\s]?000/);

  // 4) Retirar (con confirmación)
  await page.goto('/mis-publicaciones');
  await page.getByTestId('mi-publicacion').filter({ hasText: titulo }).getByTestId('retirar').click();
  await page.getByRole('button', { name: 'Sí, retirar' }).click();

  // 5) Ya no aparece
  await expect(page.getByTestId('mi-publicacion').filter({ hasText: titulo })).toHaveCount(0);
});
