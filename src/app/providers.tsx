'use client';

import type { ReactNode } from 'react';
import { useSelectedLayoutSegment } from 'next/navigation';
import { Header } from '@/components/Brand';
import { DeniedNotice } from '@/components/DeniedNotice';
import { SessionHydrator } from '@/components/SessionHydrator';
import { Toast } from '@/components/Toast';

export function Providers({ children }: { children: ReactNode }) {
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
