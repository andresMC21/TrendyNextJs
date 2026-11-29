import type { Metadata } from 'next';
import { AdminUsuariosView } from './AdminUsuariosView';

export const metadata: Metadata = { title: 'Administrar usuarios' };

/** HU-20 · Administración de usuarios y roles. Solo ADMIN: lo exige src/proxy.ts y la API. */
export default function Page() {
  return <AdminUsuariosView />;
}
