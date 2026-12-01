import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { proxy } from '@/proxy';
import { makeJwt } from '../../helpers';

function request(path: string, cookies: Record<string, string> = {}) {
  const header = Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
  return new NextRequest(`http://localhost:3000${path}`, header ? { headers: { cookie: header } } : undefined);
}

const session = (roles: string, seconds = 3600) => ({ 'trendy.token': makeJwt(seconds), 'trendy.roles': roles });
const location = (res: Response) => {
  const value = res.headers.get('location');
  return value ? new URL(value).pathname + new URL(value).search : null;
};
const passes = (res: Response) => res.headers.get('x-middleware-next') === '1';

describe('proxy · sin sesión', () => {
  it('sin token en una ruta privada: va a /ingresar con next', () => {
    const res = proxy(request('/perfil'));
    expect(res.status).toBe(307);
    expect(location(res)).toBe('/ingresar?next=%2Fperfil');
  });

  it('conserva el query string en next', () => {
    expect(location(proxy(request('/editar/5?paso=2')))).toBe('/ingresar?next=%2Feditar%2F5%3Fpaso%3D2');
  });

  it.each(['/inicio', '/publicar', '/favoritos', '/mis-publicaciones', '/transacciones/9', '/usuario/3', '/admin/usuarios', '/moderacion/verificaciones'])(
    '%s exige sesión',
    (path) => {
      expect(location(proxy(request(path)))).toContain('/ingresar?next=');
    },
  );

  it.each(['/', '/explorar', '/producto/12', '/ingresar', '/registro'])('%s es accesible para invitados', (path) => {
    expect(passes(proxy(request(path)))).toBe(true);
  });
});

describe('proxy · token vencido o dañado', () => {
  it('token vencido: se trata como invitado y se borran las cookies', () => {
    const res = proxy(request('/perfil', session('USER', -60)));
    expect(location(res)).toBe('/ingresar?next=%2Fperfil');
    expect(res.cookies.get('trendy.token')?.value).toBe('');
    expect(res.cookies.get('trendy.roles')?.value).toBe('');
  });

  it('token vencido en /ingresar: deja pasar y limpia', () => {
    const res = proxy(request('/ingresar', session('USER', -60)));
    expect(passes(res)).toBe(true);
    expect(res.cookies.get('trendy.token')?.value).toBe('');
  });

  it('token ilegible: no cuenta como sesión', () => {
    const res = proxy(request('/perfil', { 'trendy.token': 'basura', 'trendy.roles': 'ADMIN' }));
    expect(location(res)).toBe('/ingresar?next=%2Fperfil');
  });
});

describe('proxy · invitado con sesión', () => {
  it.each(['/ingresar', '/registro'])('con sesión, %s lleva a /inicio', (path) => {
    expect(location(proxy(request(path, session('USER'))))).toBe('/inicio');
  });

  it('con sesión, una ruta privada pasa', () => {
    expect(passes(proxy(request('/perfil', session('USER'))))).toBe(true);
  });
});

describe('proxy · rol insuficiente', () => {
  it('USER no entra a /admin ni a /moderacion', () => {
    expect(location(proxy(request('/admin/usuarios', session('USER'))))).toBe('/inicio?denegado=1');
    expect(location(proxy(request('/moderacion/verificaciones', session('USER'))))).toBe('/inicio?denegado=1');
  });

  it('MODERATOR entra a /moderacion pero no a /admin', () => {
    expect(passes(proxy(request('/moderacion/verificaciones', session('MODERATOR'))))).toBe(true);
    expect(location(proxy(request('/admin/usuarios', session('MODERATOR'))))).toBe('/inicio?denegado=1');
  });

  it('ADMIN entra a las dos', () => {
    expect(passes(proxy(request('/admin/usuarios', session('ADMIN'))))).toBe(true);
    expect(passes(proxy(request('/moderacion/verificaciones', session('ADMIN'))))).toBe(true);
  });

  it('la cookie de roles puede traer varios roles codificados', () => {
    expect(passes(proxy(request('/admin/usuarios', session('USER%2CADMIN'))))).toBe(true);
  });

  it('con token pero sin cookie de roles, las rutas por rol se deniegan', () => {
    const res = proxy(request('/admin/usuarios', { 'trendy.token': makeJwt(3600) }));
    expect(location(res)).toBe('/inicio?denegado=1');
  });
});
