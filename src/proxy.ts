import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';
import { ROLES_COOKIE, TOKEN_COOKIE, parseRoles } from '@/lib/cookies';
import { decideAccess } from '@/lib/routes';

/**
 * Next 16 renombró `middleware` a `proxy`; es la misma idea. Aquí solo se decide a dónde
 * redirigir: el JWT no se verifica (no hay secreto en el front) porque la API lo valida
 * en cada petición y responde 401/403. Por eso una cookie falsificada solo permitiría ver
 * una pantalla vacía.
 */

/** true si el JWT se puede leer y no ha expirado. */
function hasValidSession(token: string | undefined): boolean {
  if (!token) return false;
  try {
    const { exp } = decodeJwt(token);
    return typeof exp !== 'number' || exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

function clearCookies(response: NextResponse) {
  response.cookies.delete(TOKEN_COOKIE);
  response.cookies.delete(ROLES_COOKIE);
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const hasSession = hasValidSession(token);
  const roles = parseRoles(request.cookies.get(ROLES_COOKIE)?.value);
  const decision = decideAccess(pathname, search, hasSession, roles);

  // Cookie vencida o ilegible: se borra para no arrastrar una sesión muerta.
  const stale = Boolean(token) && !hasSession;
  const finish = (response: NextResponse) => (stale ? clearCookies(response) : response);

  switch (decision.action) {
    case 'login': {
      const url = new URL('/ingresar', request.url);
      url.searchParams.set('next', decision.next);
      return finish(NextResponse.redirect(url));
    }
    case 'home':
      return NextResponse.redirect(new URL('/inicio', request.url));
    case 'denied': {
      const url = new URL('/inicio', request.url);
      url.searchParams.set('denegado', '1');
      return NextResponse.redirect(url);
    }
    default:
      return finish(NextResponse.next());
  }
}

export const config = {
  // Todo excepto internos de Next, imágenes, el favicon y archivos con extensión.
  matcher: ['/((?!_next|images|favicon\\.svg|favicon\\.ico|.*\\..*).*)'],
};
