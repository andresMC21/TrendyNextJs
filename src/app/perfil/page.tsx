import type { Metadata } from 'next';
import { PerfilView } from './PerfilView';

export const metadata: Metadata = { title: 'Mi perfil' };

/** HU-03 a HU-06 · Mi perfil. La ruta la protege src/proxy.ts. */
export default function Page() {
  return <PerfilView />;
}
