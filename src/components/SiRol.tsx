'use client';

import type { ReactNode } from 'react';
import type { UserProfile, UserRole } from '@/lib/api';
import { useSessionStore } from '@/stores/sessionStore';

type SiRolProps = {
  /**
   * Roles que ven el contenido (basta con tener uno). Sin `roles`, lo ve cualquier persona
   * con sesión: sirve para separar "usuario" de "invitado".
   */
  roles?: readonly UserRole[];
  /** Qué mostrar a quien no cumple (por defecto nada). */
  fallback?: ReactNode;
  /** Contenido, o una función que recibe el usuario ya garantizado (sin `null`). */
  children: ReactNode | ((user: UserProfile) => ReactNode);
};

/**
 * Muestra u oculta interfaz según el rol de la sesión actual:
 *
 *   <SiRol roles={['ADMIN']}>…solo administradores…</SiRol>
 *   <SiRol roles={['ADMIN', 'MODERATOR']} fallback={<p>Sin acceso</p>}>…</SiRol>
 *   <SiRol fallback={<Link href="/ingresar">Ingresar</Link>}>{(user) => <b>{user.fullName}</b>}</SiRol>
 *
 * OJO: esto solo ordena la pantalla. No protege nada: la ruta la protege `src/proxy.ts` y,
 * de verdad, la API con 401/403. Mientras la sesión se recupera (`loading`) cuenta como
 * invitado, así que se ve el `fallback`.
 */
export function SiRol({ roles, fallback = null, children }: SiRolProps) {
  const user = useSessionStore((s) => s.user);
  const hasRole = useSessionStore((s) => s.hasRole);
  const allowed = user !== null && (roles === undefined || hasRole(...roles));
  if (!allowed) return <>{fallback}</>;
  return <>{typeof children === 'function' ? children(user) : children}</>;
}
