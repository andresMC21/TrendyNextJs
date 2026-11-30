import type { Metadata } from 'next';
import { InicioView } from './InicioView';

export const metadata: Metadata = { title: 'Inicio' };

export default function Page() {
  return <InicioView />;
}
