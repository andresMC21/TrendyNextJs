import type { Metadata } from 'next';
import { AdminUsuariosView } from './AdminUsuariosView';

export const metadata: Metadata = { title: 'Administrar usuarios' };

export default function Page() {
  return <AdminUsuariosView />;
}
