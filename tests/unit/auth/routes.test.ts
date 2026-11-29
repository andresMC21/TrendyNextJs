import { describe, expect, it } from 'vitest';
import { decideAccess, routeAccess, safeNext } from '@/lib/routes';

describe('routeAccess', () => {
  it('clasifica las rutas del plan', () => {
    expect(routeAccess('/')).toEqual({ kind: 'public' });
    expect(routeAccess('/explorar')).toEqual({ kind: 'public' });
    expect(routeAccess('/producto/abc')).toEqual({ kind: 'public' });
    expect(routeAccess('/ingresar')).toEqual({ kind: 'guest' });
    expect(routeAccess('/registro')).toEqual({ kind: 'guest' });
    expect(routeAccess('/perfil')).toEqual({ kind: 'auth' });
    expect(routeAccess('/editar/3')).toEqual({ kind: 'auth' });
    expect(routeAccess('/transacciones')).toEqual({ kind: 'auth' });
    expect(routeAccess('/admin/usuarios')).toEqual({ kind: 'auth', roles: ['ADMIN'] });
    expect(routeAccess('/moderacion/verificaciones')).toEqual({ kind: 'auth', roles: ['MODERATOR', 'ADMIN'] });
  });

  it('ignora la barra final y no confunde prefijos parecidos', () => {
    expect(routeAccess('/perfil/')).toEqual({ kind: 'auth' });
    expect(routeAccess('/perfilx')).toEqual({ kind: 'public' });
    expect(routeAccess('/administracion')).toEqual({ kind: 'public' });
  });
});

describe('decideAccess', () => {
  it('invitado en ruta privada: login con next', () => {
    expect(decideAccess('/perfil', '?a=1', false, [])).toEqual({ action: 'login', next: '/perfil?a=1' });
  });

  it('con sesión en ruta de invitados: inicio', () => {
    expect(decideAccess('/registro', '', true, ['USER'])).toEqual({ action: 'home' });
  });

  it('rol insuficiente: denegado', () => {
    expect(decideAccess('/admin', '', true, ['MODERATOR'])).toEqual({ action: 'denied' });
  });

  it('rutas públicas y desconocidas pasan', () => {
    expect(decideAccess('/explorar', '', false, [])).toEqual({ action: 'next' });
    expect(decideAccess('/no-existe', '', false, [])).toEqual({ action: 'next' });
  });
});

describe('safeNext', () => {
  it('acepta rutas internas con query', () => {
    expect(safeNext('/perfil')).toBe('/perfil');
    expect(safeNext('/editar/3?x=1')).toBe('/editar/3?x=1');
  });

  it.each([null, undefined, '', 'perfil', '//evil.com', '/\\evil.com', 'https://evil.com', '/ingresar', '/registro?x=1', '/a\nb'])(
    'descarta %j y vuelve a /inicio',
    (value) => {
      expect(safeNext(value)).toBe('/inicio');
    },
  );
});
