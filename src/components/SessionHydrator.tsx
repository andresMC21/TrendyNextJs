'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { setUnauthorizedHandler } from '@/lib/api';
import { notify } from '@/lib/toast';
import { expireSession, useSessionStore } from '@/stores/sessionStore';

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
