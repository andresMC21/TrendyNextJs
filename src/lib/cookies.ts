import type { UserRole } from '@/lib/api';

export const TOKEN_COOKIE = 'trendy.token';
export const ROLES_COOKIE = 'trendy.roles';
/** El JWT de la API dura 1 hora, así que las cookies duran lo mismo. */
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

/** Solo en el navegador. Guarda el JWT y los roles al iniciar sesión. */
export function writeSessionCookies(token: string, roles: readonly UserRole[]) {
  setCookie(TOKEN_COOKIE, token);
  writeRolesCookie(roles);
}

/**
 * Solo en el navegador. Actualiza únicamente los roles (p. ej. tras volver a leer el perfil).
 * Sirve solo para decidir a dónde redirigir: la seguridad real la aplica la API con 403.
 */
export function writeRolesCookie(roles: readonly UserRole[]) {
  setCookie(ROLES_COOKIE, roles.join(','));
}

/** Solo en el navegador. Borra ambas cookies. */
export function clearSessionCookies() {
  for (const name of [TOKEN_COOKIE, ROLES_COOKIE]) {
    document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
  }
}

/** Solo en el navegador. JWT guardado, o null si no hay sesión. */
export function readToken(): string | null {
  return readCookie(TOKEN_COOKIE);
}

/**
 * Convierte el valor de la cookie de roles en una lista. Funciona con el valor tal cual
 * llega o ya decodificado, y descarta lo que no sea un rol conocido. También sirve en
 * el servidor, p. ej. en el middleware: `parseRoles(request.cookies.get(ROLES_COOKIE)?.value)`.
 */
export function parseRoles(value: string | null | undefined): UserRole[] {
  if (!value) return [];
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    /* se usa el valor tal cual */
  }
  return decoded.split(',').filter((r): r is UserRole => (ALL_ROLES as readonly string[]).includes(r));
}
