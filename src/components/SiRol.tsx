'use client';

import type { ReactNode } from 'react';
import type { UserProfile, UserRole } from '@/lib/api';
import { useSessionStore } from '@/stores/sessionStore';

type SiRolProps = {
  roles?: readonly UserRole[];
  fallback?: ReactNode;
  children: ReactNode | ((user: UserProfile) => ReactNode);
};

export function SiRol({ roles, fallback = null, children }: SiRolProps) {
  const user = useSessionStore((s) => s.user);
  const hasRole = useSessionStore((s) => s.hasRole);
  const allowed = user !== null && (roles === undefined || hasRole(...roles));
  if (!allowed) return <>{fallback}</>;
  return <>{typeof children === 'function' ? children(user) : children}</>;
}
