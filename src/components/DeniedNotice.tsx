'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { notify } from '@/lib/toast';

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
