'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { notify } from '@/lib/toast';

/**
 * Avisa cuando el proxy mandó al usuario a `/inicio?denegado=1` por no tener el rol de
 * la ruta. Después quita el parámetro de la URL para que recargar no repita el aviso.
 */
export function DeniedNotice() {
  const denied = useSearchParams().get('denegado') === '1';
  useEffect(() => {
    if (!denied) return;
    notify('No tienes permiso para entrar a esa página.');
    const url = new URL(window.location.href);
    url.searchParams.delete('denegado');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }, [denied]);
  return null;
}
