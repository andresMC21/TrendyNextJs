import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PerfilPublicoView } from './PerfilPublicoView';

export const metadata: Metadata = { title: 'Perfil' };

async function Perfil({ params }: Pick<PageProps<'/usuario/[id]'>, 'params'>) {
  const { id } = await params;
  return <PerfilPublicoView key={id} id={id} />;
}

export default function Page({ params }: PageProps<'/usuario/[id]'>) {
  return (
    <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
      <Perfil params={params} />
    </Suspense>
  );
}
