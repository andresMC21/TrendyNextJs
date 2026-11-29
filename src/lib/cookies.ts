import type { UserRole } from '@/lib/api';

export const TOKEN_COOKIE = 'trendy.token';
export const ROLES_COOKIE = 'trendy.roles';
export const SESSION_MAX_AGE = 3600;

const ALL_ROLES: readonly UserRole[] = ['USER', 'ADMIN', 'MODERATOR'];

function setCookie(name: string, value: string) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${SESSION_MAX_AGE}; SameSite=Lax${secure}`;
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  for (const part of document.cookie.split('; ')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq) === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function writeSessionCookies(token: string, roles: readonly UserRole[]) {
  setCookie(TOKEN_COOKIE, token);
  writeRolesCookie(roles);
}

export function writeRolesCookie(roles: readonly UserRole[]) {
  setCookie(ROLES_COOKIE, roles.join(','));
}

export function clearSessionCookies() {
  for (const name of [TOKEN_COOKIE, ROLES_COOKIE]) {
    document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
  }
}

export function readToken(): string | null {
  return readCookie(TOKEN_COOKIE);
}

export function parseRoles(value: string | null | undefined): UserRole[] {
  if (!value) return [];
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
  }
  return decoded.split(',').filter((r): r is UserRole => (ALL_ROLES as readonly string[]).includes(r));
}
