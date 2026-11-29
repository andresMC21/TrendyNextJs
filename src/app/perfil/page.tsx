import type { Metadata } from 'next';
import { PerfilView } from './PerfilView';

export const metadata: Metadata = { title: 'Mi perfil' };

export default function Page() {
  return <PerfilView />;
}
