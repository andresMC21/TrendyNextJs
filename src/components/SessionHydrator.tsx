'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { setUnauthorizedHandler } from '@/lib/api';
import { notify } from '@/lib/toast';
import { expireSession, useSessionStore } from '@/stores/sessionStore';

/**
 * Se monta una sola vez en el layout. Recupera la sesión guardada en las cookies y,
 * si la API responde 401 con una sesión activa, la cierra y lleva a /ingresar.
 */
export function SessionHydrator() {
  const router = useRouter();

  useEffect(() => {
    void useSessionStore.getState().hydrate();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((failedToken) => {
      if (!expireSession(failedToken)) return;
      notify('Tu sesión venció. Ingresa de nuevo.');
      if (window.location.pathname !== '/ingresar') router.replace('/ingresar');
    });
    return () => setUnauthorizedHandler(null);
  }, [router]);

  return null;
}
