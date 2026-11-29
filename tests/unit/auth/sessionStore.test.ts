import { describe, expect, it, vi } from 'vitest';
import { ApiError, authApi, setUnauthorizedHandler } from '@/lib/api';
import { expireSession, useSessionStore } from '@/stores/sessionStore';
import { getCookie, jsonResponse, makeUser, mockFetch, sentUrl } from '../../helpers';

const state = () => useSessionStore.getState();

describe('sessionStore · login', () => {
  it('login correcto: guarda el usuario y las dos cookies', async () => {
    const fetchMock = mockFetch();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { id: '1', email: 'demo@trendy.local', token: 'jwt-demo' }))
      .mockResolvedValueOnce(jsonResponse(200, makeUser(['USER', 'ADMIN'])));

    await state().login('demo@trendy.local', 'secreta12');

    expect(state().token).toBe('jwt-demo');
    expect(state().user?.role).toEqual(['USER', 'ADMIN']);
    expect(state().isNewAccount).toBe(false);
    expect(state().loading).toBe(false);
    expect(getCookie('trendy.token')).toBe('jwt-demo');
    expect(getCookie('trendy.roles')).toBe('USER,ADMIN');
    expect(sentUrl(fetchMock, 1)).toMatch(/\/user\/me$/);
    expect(fetchMock.mock.calls[1][1]?.headers).toMatchObject({ Authorization: 'Bearer jwt-demo' });
  });

  it('credenciales erróneas (401): rechaza con ApiError y no deja sesión ni cookies', async () => {
    mockFetch().mockResolvedValueOnce(jsonResponse(401, { message: 'Unauthorized' }));

    await expect(state().login('demo@trendy.local', 'mala')).rejects.toMatchObject({ status: 401 });

    expect(state().token).toBeNull();
    expect(state().user).toBeNull();
    expect(getCookie('trendy.token')).toBeNull();
    expect(getCookie('trendy.roles')).toBeNull();
  });

  it('registro: inicia sesión y marca la cuenta como nueva', async () => {
    mockFetch().mockResolvedValueOnce(jsonResponse(201, { ...makeUser(), token: 'jwt-nuevo' }));

    await state().register({ fullName: 'Ana', email: 'ana@trendy.local', password: 'secreta12' });

    expect(state().isNewAccount).toBe(true);
    expect(state().token).toBe('jwt-nuevo');
    expect(getCookie('trendy.token')).toBe('jwt-nuevo');
    state().dismissWelcome();
    expect(state().isNewAccount).toBe(false);
  });
});

describe('sessionStore · hydrate', () => {
  it('sin cookie: termina de cargar sin llamar a la API', async () => {
    const fetchMock = mockFetch();
    await state().hydrate();
    expect(state().loading).toBe(false);
    expect(state().user).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('con cookie válida: recupera el usuario y refresca la cookie de roles', async () => {
    document.cookie = 'trendy.token=jwt-demo; path=/';
    document.cookie = 'trendy.roles=USER; path=/';
    mockFetch().mockResolvedValueOnce(jsonResponse(200, makeUser(['USER', 'MODERATOR'])));

    await state().hydrate();

    expect(state().token).toBe('jwt-demo');
    expect(state().user?.fullName).toBe('Ana');
    expect(getCookie('trendy.roles')).toBe('USER,MODERATOR');
  });

  it('401: limpia las cookies y deja la sesión vacía', async () => {
    document.cookie = 'trendy.token=vencido; path=/';
    document.cookie = 'trendy.roles=ADMIN; path=/';
    mockFetch().mockResolvedValueOnce(jsonResponse(401, { message: 'Unauthorized' }));

    await state().hydrate();

    expect(state().user).toBeNull();
    expect(state().token).toBeNull();
    expect(state().loading).toBe(false);
    expect(getCookie('trendy.token')).toBeNull();
    expect(getCookie('trendy.roles')).toBeNull();
  });

  it('un corte de red no cierra la sesión: conserva las cookies', async () => {
    document.cookie = 'trendy.token=jwt-demo; path=/';
    mockFetch().mockRejectedValueOnce(new TypeError('network'));

    await state().hydrate();

    expect(state().loading).toBe(false);
    expect(getCookie('trendy.token')).toBe('jwt-demo');
  });

  it('dos llamadas seguidas comparten una sola petición', async () => {
    document.cookie = 'trendy.token=jwt-demo; path=/';
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(jsonResponse(200, makeUser()));

    await Promise.all([state().hydrate(), state().hydrate()]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('sessionStore · logout', () => {
  it('limpia estado y cookies de inmediato y avisa a la API con el token', async () => {
    document.cookie = 'trendy.token=jwt-demo; path=/';
    document.cookie = 'trendy.roles=USER; path=/';
    useSessionStore.setState({ token: 'jwt-demo', user: makeUser(), loading: false });
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { message: 'ok' }));

    const pending = state().logout();
    expect(state().user).toBeNull();
    expect(state().token).toBeNull();
    expect(getCookie('trendy.token')).toBeNull();
    expect(getCookie('trendy.roles')).toBeNull();
    await pending;

    expect(sentUrl(fetchMock)).toMatch(/\/user\/logout$/);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST', headers: { Authorization: 'Bearer jwt-demo' } });
  });

  it('aunque la API falle, la sesión local queda cerrada y no lanza', async () => {
    useSessionStore.setState({ token: 'jwt-demo', user: makeUser(), loading: false });
    mockFetch().mockRejectedValueOnce(new TypeError('network'));

    await expect(state().logout()).resolves.toBeUndefined();
    expect(state().user).toBeNull();
  });

  it('sin sesión no llama a la API', async () => {
    const fetchMock = mockFetch();
    await state().logout();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('sessionStore · roles y perfil', () => {
  it('hasRole acepta cualquiera de los roles pedidos', () => {
    useSessionStore.setState({ token: 't', user: makeUser(['USER', 'MODERATOR']) });
    expect(state().hasRole('MODERATOR')).toBe(true);
    expect(state().hasRole('ADMIN', 'MODERATOR')).toBe(true);
    expect(state().hasRole('ADMIN')).toBe(false);
  });

  it('hasRole es falso sin sesión', () => {
    expect(state().hasRole('USER')).toBe(false);
  });

  it('setProfile actualiza el usuario y la cookie de roles solo si hay token', () => {
    state().setProfile(makeUser(['ADMIN']));
    expect(state().user?.role).toEqual(['ADMIN']);
    expect(getCookie('trendy.roles')).toBeNull();

    useSessionStore.setState({ token: 'jwt-demo' });
    state().setProfile(makeUser(['USER', 'MODERATOR']));
    expect(getCookie('trendy.roles')).toBe('USER,MODERATOR');
  });
});

describe('sesión vencida (401 con sesión activa)', () => {
  it('la API avisa con el token que falló; sin token no avisa', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(jsonResponse(401, { message: 'Unauthorized' }));

    await expect(authApi.me('jwt-viejo')).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledWith('jwt-viejo');

    handler.mockClear();
    await expect(authApi.login('a@b.co', 'mala')).rejects.toBeInstanceOf(ApiError);
    expect(handler).not.toHaveBeenCalled();
    setUnauthorizedHandler(null);
  });

  it('expireSession cierra solo si el token es el de la sesión activa', () => {
    useSessionStore.setState({ token: 'activo', user: makeUser(), loading: false });
    mockFetch().mockResolvedValue(jsonResponse(200, { message: 'ok' }));

    expect(expireSession('otro')).toBe(false);
    expect(state().user).not.toBeNull();

    expect(expireSession('activo')).toBe(true);
    expect(state().user).toBeNull();
  });
});
