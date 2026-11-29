import type { UserRole } from '@/lib/api';

export type RouteAccess =
  | { kind: 'public' }
  | { kind: 'guest' }
  | { kind: 'auth'; roles?: readonly UserRole[] };

const GUEST_ONLY = ['/ingresar', '/registro'];
const PUBLIC = ['/', '/explorar', '/producto/*'];
const AUTH = [
  '/inicio',
  '/perfil',
  '/publicar',
  '/editar/*',
  '/mis-publicaciones',
  '/favoritos',
  '/transacciones/*',
  '/usuario/*',
];
const ADMIN_ONLY = ['/admin/*'];
const MODERATION = ['/moderacion/*'];

function matches(pathname: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => {
    if (pattern.endsWith('/*')) {
      const base = pattern.slice(0, -2);
      return pathname === base || pathname.startsWith(`${base}/`);
    }
    return pathname === pattern;
  });
}

function normalize(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

export function routeAccess(rawPathname: string): RouteAccess {
  const pathname = normalize(rawPathname);
  if (matches(pathname, GUEST_ONLY)) return { kind: 'guest' };
  if (matches(pathname, ADMIN_ONLY)) return { kind: 'auth', roles: ['ADMIN'] };
  if (matches(pathname, MODERATION)) return { kind: 'auth', roles: ['MODERATOR', 'ADMIN'] };
  if (matches(pathname, AUTH)) return { kind: 'auth' };
  if (matches(pathname, PUBLIC)) return { kind: 'public' };
  return { kind: 'public' };
}

export type AccessDecision =
  | { action: 'next' }
  | { action: 'login'; next: string }
  | { action: 'home' }
  | { action: 'denied' };

export function decideAccess(
  pathname: string,
  search: string,
  hasSession: boolean,
  roles: readonly UserRole[],
): AccessDecision {
  const access = routeAccess(pathname);
  if (access.kind === 'public') return { action: 'next' };
  if (access.kind === 'guest') return hasSession ? { action: 'home' } : { action: 'next' };
  if (!hasSession) return { action: 'login', next: `${pathname}${search}` };
  if (access.roles && !access.roles.some((role) => roles.includes(role))) return { action: 'denied' };
  return { action: 'next' };
}

export function safeNext(value: string | null | undefined): string {
  const fallback = '/inicio';
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
  for (let i = 0; i < value.length; i++) if (value.charCodeAt(i) < 32) return fallback;
  const pathname = value.split(/[?#]/)[0];
  return routeAccess(pathname).kind === 'guest' ? fallback : value;
}
