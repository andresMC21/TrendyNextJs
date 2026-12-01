import path from 'node:path';
import { expect, test } from '@playwright/test';
import { esperarSesion, loginAs, vista } from './fixtures';

const FOTO = path.join(__dirname, 'assets', 'foto.jpg');

/** Mañana a las 3:00 p. m., en el formato de <input type="datetime-local">. */
function mananaALas3() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T15:00`;
}

test('flujo completo de intercambio entre Camilo (vende) y María (compra)', async ({ browser }) => {
  test.setTimeout(300_000); // la API de Render es lenta
  const titulo = `Lámpara E2E ${Date.now()}`;
  const comentario = `Muy buena entrega ${Date.now()}`;

  const ctxCamilo = await browser.newContext();
  const ctxMaria = await browser.newContext();
  const camilo = await ctxCamilo.newPage();
  const maria = await ctxMaria.newPage();
  await loginAs(camilo, 'camilo');
  await loginAs(maria, 'maria');
  const vCamilo = vista(camilo);
  const vMaria = vista(maria);

  // 1) Camilo publica
  await camilo.goto('/publicar');
  await esperarSesion(camilo);
  await vCamilo.locator('input[type=file]').setInputFiles(FOTO);
  await vCamilo.getByLabel('Título').fill(titulo);
  await vCamilo.getByLabel('Descripción').fill('Lámpara de prueba creada por el E2E de intercambio.');
  await vCamilo.getByLabel('Categoría').selectOption('hogar');
  await vCamilo.getByLabel('Condición').selectOption('USADO');
  await vCamilo.getByLabel('Barrio de entrega').selectOption('granada');
  await vCamilo.getByLabel('Precio (COP)').fill('40000');
  await vCamilo.getByTestId('guardar-producto').click();
  await expect(camilo).toHaveURL(/\/producto\/[\w-]+$/);
  const urlProducto = new URL(camilo.url()).pathname;

  // 2) María inicia el intercambio
  await maria.goto(urlProducto);
  await esperarSesion(maria);
  await vMaria.getByTestId('iniciar-intercambio').click();
  await vMaria.getByTestId('enviar-solicitud').click();
  await expect(maria).toHaveURL(/\/transacciones\/[\w-]+$/);
  const urlTransaccion = new URL(maria.url()).pathname;

  // 3) María propone el punto seguro
  await vMaria.getByLabel('Punto seguro').selectOption('cai-granada');
  await vMaria.getByLabel('Fecha y hora').fill(mananaALas3());
  await vMaria.getByRole('button', { name: 'Enviar propuesta' }).click();
  await expect(vMaria.getByTestId('propuesta-enviada')).toBeVisible();

  // 4) Camilo acepta
  await camilo.goto(urlTransaccion);
  await esperarSesion(camilo);
  await vCamilo.getByTestId('aceptar-propuesta').click();
  await expect(vCamilo.getByTestId('encuentro-acordado')).toBeVisible();

  // 5) Se envían mensajes: el de María le llega a Camilo por polling (< 10 s)
  await maria.reload();
  await esperarSesion(maria);
  await vMaria.getByLabel('Escribe un mensaje').fill('Ya voy en camino');
  await vMaria.getByTestId('enviar-mensaje').click();
  await expect(vCamilo.getByTestId('chat-mensajes')).toContainText('Ya voy en camino', { timeout: 10_000 });

  // 6) Ambos confirman
  await vCamilo.getByTestId('btn-confirmar').click();
  await vCamilo.getByRole('button', { name: 'Sí, lo vendí' }).click();
  await expect(vCamilo.getByTestId('mi-parte-confirmada')).toBeVisible();

  await maria.reload();

  await esperarSesion(maria);
  await vMaria.getByTestId('btn-confirmar').click();
  await vMaria.getByRole('button', { name: 'Sí, lo recibí' }).click();
  await expect(vMaria.getByTestId('transaccion-estado')).toHaveText('Completada');

  // 7) María califica a Camilo
  await vMaria.getByRole('button', { name: '5 estrellas' }).click();
  await vMaria.getByLabel('Comentario (opcional)').fill(comentario);
  await vMaria.getByTestId('enviar-calificacion').click();
  await expect(vMaria.getByTestId('mi-calificacion')).toContainText(comentario);

  // 8) La reseña aparece en el perfil público de Camilo
  await maria.goto(urlProducto);
  await esperarSesion(maria);
  await vMaria.getByTestId('producto-vendedor').getByRole('link').click();
  await expect(maria).toHaveURL(/\/usuario\/[\w-]+$/);
  await expect(vMaria.getByTestId('resenas')).toContainText(comentario);

  await ctxCamilo.close();
  await ctxMaria.close();
});
