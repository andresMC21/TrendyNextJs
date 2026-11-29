'use client';

import type { ReactNode } from 'react';
import { useSelectedLayoutSegment } from 'next/navigation';
import { Header } from '@/components/Brand';
import { DeniedNotice } from '@/components/DeniedNotice';
import { SessionHydrator } from '@/components/SessionHydrator';
import { Toast } from '@/components/Toast';

/**
 * Lo que comparten todas las páginas: recuperar la sesión, la cabecera con el menú y
 * el contenedor de avisos (Toast). La portada (/) usa los estilos de .pg-land; el
 * resto de la aplicación, los de .pg-app.
 */
export function Providers({ children }: { children: ReactNode }) {
  // Sin segmento = la portada (/). Ver el comentario de NavLink sobre por qué no se usa usePathname().
  const landing = useSelectedLayoutSegment() === null;
  return (
    <div className={landing ? 'pg-land' : 'pg-app'}>
      <SessionHydrator />
      <Header land={landing} />
      {children}
      <Toast />
      <DeniedNotice />
    </div>
  );
}
