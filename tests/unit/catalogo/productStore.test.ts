import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useProductStore } from '@/stores/productStore';
import { useSessionStore } from '@/stores/sessionStore';
import { jsonResponse, makeProduct, mockFetch, sentUrl } from '../../helpers';

const state = () => useProductStore.getState();
const conSesion = () => useSessionStore.setState({ token: 'jwt', loading: false });

// notify() emite un evento de ventana: lo escuchamos en lugar de mockear el módulo.
const avisos = vi.fn();
beforeEach(() => {
  avisos.mockClear();
  window.addEventListener('trendy:toast', avisos);
});
afterEach(() => window.removeEventListener('trendy:toast', avisos));

describe('productStore · listado', () => {
  it('fetchList llena items y total, y envía filtros y página a la API', async () => {
    const fetchMock = mockFetch().mockResolvedValueOnce(
      jsonResponse(200, { items: [makeProduct({ id: 'a' }), makeProduct({ id: 'b' })], total: 30 }),
    );

    await state().fetchList({ q: 'silla' }, 2);

    expect(state().items.map((p) => p.id)).toEqual(['a', 'b']);
    expect(state().total).toBe(30);
    expect(state().page).toBe(2);
    expect(state().loading).toBe(false);
    expect(sentUrl(fetchMock)).toMatch(/q=silla/);
    expect(sentUrl(fetchMock)).toMatch(/page=2/);
  });

  it('fetchList descarta la respuesta vieja si llega después de una más reciente', async () => {
    let soltarPrimera: (r: Response) => void = () => undefined;
    mockFetch()
      .mockReturnValueOnce(new Promise<Response>((resolve) => (soltarPrimera = resolve)))
      .mockResolvedValueOnce(jsonResponse(200, { items: [makeProduct({ id: 'nueva' })], total: 1 }));

    const primera = state().fetchList({ q: 'a' }, 1);
    await state().fetchList({ q: 'ab' }, 1);
    soltarPrimera(jsonResponse(200, { items: [makeProduct({ id: 'vieja' })], total: 1 }));
    await primera;

    expect(state().items.map((p) => p.id)).toEqual(['nueva']);
  });

  it('fetchList guarda el mensaje de error si la API falla', async () => {
    mockFetch().mockResolvedValueOnce(jsonResponse(500, { message: 'Error interno' }));
    await state().fetchList({}, 1);
    expect(state().error).toBeTruthy();
    expect(state().loading).toBe(false);
  });
});

describe('productStore · mis publicaciones', () => {
  it('fetchMine descarta las retiradas y cuenta el resto', async () => {
    conSesion();
    mockFetch().mockResolvedValueOnce(
      jsonResponse(200, [makeProduct({ id: 'a' }), makeProduct({ id: 'b', status: 'REMOVED' }), makeProduct({ id: 'c', status: 'SOLD' })]),
    );
    await state().fetchMine();
    expect(state().mine.map((p) => p.id)).toEqual(['a', 'c']);
    expect(state().mineTotal).toBe(2);
  });

  it('remove quita el producto de mine, items y favoritos sin recargar', async () => {
    conSesion();
    const p = makeProduct({ id: 'x' });
    useProductStore.setState({ mine: [p], mineTotal: 1, items: [p], total: 1, favorites: [p], favoriteIds: new Set(['x']) });
    mockFetch().mockResolvedValueOnce(jsonResponse(200, {}));

    await state().remove('x');

    expect(state().mine).toEqual([]);
    expect(state().mineTotal).toBe(0);
    expect(state().items).toEqual([]);
    expect(state().favorites).toEqual([]);
    expect(state().favoriteIds.has('x')).toBe(false);
  });
});

describe('productStore · favoritos', () => {
  it('toggleFavorite marca el favorito de inmediato y lo confirma con la API', async () => {
    conSesion();
    const fetchMock = mockFetch().mockResolvedValueOnce(jsonResponse(200, { isFavorite: true }));
    useProductStore.setState({ items: [makeProduct({ id: 'p9' })] });

    const promesa = state().toggleFavorite('p9');
    expect(state().favoriteIds.has('p9')).toBe(true); // optimista: antes de que responda la API
    await promesa;

    expect(state().favoriteIds.has('p9')).toBe(true);
    expect(fetchMock.mock.calls[0][1]?.method).toBe('PUT');
  });

  it('toggleFavorite hace rollback y avisa con notify si la API falla', async () => {
    conSesion();
    mockFetch().mockResolvedValueOnce(jsonResponse(500, { message: 'boom' }));

    await state().toggleFavorite('p9');

    expect(state().favoriteIds.has('p9')).toBe(false);
    expect(avisos).toHaveBeenCalledTimes(1);
  });

  it('toggleFavorite sobre un favorito existente lo quita (DELETE)', async () => {
    conSesion();
    const p = makeProduct({ id: 'f1' });
    useProductStore.setState({ favorites: [p], favoriteIds: new Set(['f1']) });
    const fetchMock = mockFetch().mockResolvedValueOnce(jsonResponse(200, { isFavorite: false }));

    await state().toggleFavorite('f1', p);

    expect(state().favoriteIds.has('f1')).toBe(false);
    expect(state().favorites).toEqual([]);
    expect(fetchMock.mock.calls[0][1]?.method).toBe('DELETE');
  });

  it('toggleFavorite sin sesión no llama a la API', async () => {
    const fetchMock = mockFetch();
    await state().toggleFavorite('p9');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
