import type { Metadata } from 'next';
import { PublicarView } from './PublicarView';

export const metadata: Metadata = { title: 'Publicar' };

export default function Page() {
  return <PublicarView />;
}
