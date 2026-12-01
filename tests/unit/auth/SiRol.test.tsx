import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Header } from '@/components/Brand';
import { SiRol } from '@/components/SiRol';
import { useSessionStore } from '@/stores/sessionStore';
import type { UserRole } from '@/lib/api';
import { makeUser } from '../../helpers';

const setSession = (roles: UserRole[] | null) =>
  useSessionStore.setState({ token: roles ? 'jwt' : null, user: roles ? makeUser(roles) : null, loading: false });

function renderCases() {
  return render(
    <>
      <SiRol roles={['ADMIN']} fallback={<i>no-admin</i>}>
        <b>solo-admin</b>
      </SiRol>
      <SiRol roles={['ADMIN', 'MODERATOR']}>
        <b>admin-o-mod</b>
      </SiRol>
      <SiRol roles={[]}>
        <b>lista-vacia</b>
      </SiRol>
      <SiRol fallback={<i>invitado</i>}>{(user) => <b>hola {user.fullName}</b>}</SiRol>
    </>,
  );
}

describe('<SiRol>', () => {
  it('invitado: solo ve los fallback', () => {
    renderCases();
    expect(screen.getByText('no-admin')).toBeInTheDocument();
    expect(screen.getByText('invitado')).toBeInTheDocument();
    expect(screen.queryByText('solo-admin')).not.toBeInTheDocument();
    expect(screen.queryByText('lista-vacia')).not.toBeInTheDocument();
  });

  it('USER: ve lo de cualquier sesión, no lo de ADMIN ni MODERATOR', () => {
    setSession(['USER']);
    renderCases();
    expect(screen.getByText('hola Ana')).toBeInTheDocument();
    expect(screen.getByText('no-admin')).toBeInTheDocument();
    expect(screen.queryByText('admin-o-mod')).not.toBeInTheDocument();
  });

  it('MODERATOR: ve admin-o-mod pero no solo-admin', () => {
    setSession(['MODERATOR']);
    renderCases();
    expect(screen.getByText('admin-o-mod')).toBeInTheDocument();
    expect(screen.queryByText('solo-admin')).not.toBeInTheDocument();
  });

  it('ADMIN: ve solo-admin y admin-o-mod', () => {
    setSession(['ADMIN']);
    renderCases();
    expect(screen.getByText('solo-admin')).toBeInTheDocument();
    expect(screen.getByText('admin-o-mod')).toBeInTheDocument();
    expect(screen.queryByText('lista-vacia')).not.toBeInTheDocument();
  });

  it('una persona con varios roles ve lo de cualquiera de ellos', () => {
    setSession(['USER', 'MODERATOR']);
    renderCases();
    expect(screen.getByText('admin-o-mod')).toBeInTheDocument();
  });

  it('reacciona cuando cambia la sesión', () => {
    renderCases();
    expect(screen.queryByText('solo-admin')).not.toBeInTheDocument();
    act(() => setSession(['ADMIN']));
    expect(screen.getByText('solo-admin')).toBeInTheDocument();
    act(() => setSession(null));
    expect(screen.queryByText('solo-admin')).not.toBeInTheDocument();
  });
});

async function openMenu() {
  await userEvent.click(screen.getByRole('button', { name: 'Tu cuenta' }));
  return screen.getAllByRole('menuitem').map((item) => item.textContent);
}

describe('menú del Header por rol', () => {
  it('invitado: Ingresar y Crear cuenta, sin menú de cuenta', () => {
    render(<Header />);
    expect(screen.getByRole('link', { name: 'Ingresar' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Crear cuenta' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tu cuenta' })).not.toBeInTheDocument();
  });

  it('USER: menú base, sin administración ni moderación', async () => {
    setSession(['USER']);
    render(<Header />);
    expect(screen.queryByRole('link', { name: 'Ingresar' })).not.toBeInTheDocument();
    expect(await openMenu()).toEqual([
      'Inicio',
      'Mi perfil',
      'Mis publicaciones',
      'Favoritos',
      'Publicar',
      'Transacciones',
      'Cerrar sesión',
    ]);
  });

  it('MODERATOR: suma Verificaciones', async () => {
    setSession(['USER', 'MODERATOR']);
    render(<Header />);
    const items = await openMenu();
    expect(items).toContain('Verificaciones');
    expect(items).not.toContain('Administrar usuarios');
  });

  it('ADMIN: suma Administrar usuarios y Verificaciones', async () => {
    setSession(['ADMIN']);
    render(<Header />);
    const items = await openMenu();
    expect(items).toContain('Administrar usuarios');
    expect(items).toContain('Verificaciones');
  });

  it('cerrar sesión desde el menú limpia la sesión y va a /', async () => {
    setSession(['USER']);
    render(<Header />);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Cerrar sesión' }));
    expect(useSessionStore.getState().user).toBeNull();
    const { router } = await import('../../mocks');
    expect(router.replace).toHaveBeenCalledWith('/');
  });
});
