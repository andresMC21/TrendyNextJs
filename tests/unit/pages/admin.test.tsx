import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { AdminUsuariosView } from '@/app/admin/usuarios/AdminUsuariosView';
import type { UserProfile } from '@/lib/api';
import { useSessionStore } from '@/stores/sessionStore';
import { jsonResponse, makeUser, mockFetch } from '../../helpers';

const ADMIN = makeUser(['ADMIN', 'USER'], { id: '1', fullName: 'Admin', email: 'admin@trendy.local' });
const CARLOS = makeUser(['USER'], { id: '2', fullName: 'Carlos', email: 'carlos@trendy.local' });
const LAURA = makeUser(['USER'], { id: '3', fullName: 'Laura', email: 'laura@trendy.local', isActive: false });

type Call = { url: string; method: string; body?: Record<string, unknown> };
type Reply = { status: number; body: unknown };

let calls: Call[];
let toasts: string[];
let handler: (url: URL, method: string, body?: Record<string, unknown>) => Reply;

const page = (data: UserProfile[], total = data.length): Reply => ({ status: 200, body: { data, total, limit: 6, skip: 0 } });

beforeEach(() => {
  calls = [];
  toasts = [];
  window.addEventListener('trendy:toast', ((event: CustomEvent<{ message: string }>) => {
    toasts.push(event.detail.message);
  }) as EventListener);
  useSessionStore.setState({ token: 'jwt', user: ADMIN, loading: false });
  handler = (url, method) =>
    method === 'GET' ? page(url.searchParams.get('limit') === '1' ? [ADMIN] : [ADMIN, CARLOS, LAURA], 3) : { status: 200, body: {} };
  const fetchMock = mockFetch();
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input));
    const method = init?.method ?? 'GET';
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
    calls.push({ url: url.pathname + url.search, method, body });
    const reply = handler(url, method, body);
    return jsonResponse(reply.status, reply.body);
  });
});

const row = (name: string) =>
  screen.getAllByTestId('admin-usuario').find((item) => within(item).queryByText(name, { selector: 'b', exact: false }))!;
const patches = () => calls.filter((call) => call.method === 'PATCH');

describe('Administración de usuarios', () => {
  it('lista los usuarios y marca la cuenta propia', async () => {
    render(<AdminUsuariosView />);
    await screen.findByText('Carlos');
    expect(screen.getAllByTestId('admin-usuario')).toHaveLength(3);
    expect(within(row('Admin')).getByText('Tú')).toBeInTheDocument();
    expect(calls.some((call) => call.url.includes('limit=6') && call.url.includes('skip=0'))).toBe(true);
  });

  it('la búsqueda espera a que dejes de escribir y consulta una sola vez', async () => {
    render(<AdminUsuariosView />);
    await screen.findByText('Carlos');
    calls.length = 0;
    await userEvent.type(screen.getByLabelText('Buscar usuarios'), 'carl');
    await waitFor(() => expect(calls.some((call) => call.url.includes('search=carl'))).toBe(true), { timeout: 2000 });
    expect(calls.filter((call) => call.url.includes('search=') && call.url.includes('limit=6'))).toHaveLength(1);
  });

  it('los filtros de rol y estado viajan a la API', async () => {
    render(<AdminUsuariosView />);
    await screen.findByText('Carlos');
    calls.length = 0;
    await userEvent.click(screen.getAllByRole('button', { name: 'Moderador' })[0]);
    await waitFor(() => expect(calls.some((call) => call.url.includes('role=MODERATOR'))).toBe(true));
    await userEvent.click(screen.getByRole('button', { name: 'Desactivadas' }));
    await waitFor(() => expect(calls.some((call) => call.url.includes('role=MODERATOR') && call.url.includes('isActive=false'))).toBe(true));
  });

  it('cambiar el rol de Carlos a MODERATOR', async () => {
    handler = (_url, method, body) =>
      method === 'PATCH' ? { status: 200, body: { ...CARLOS, role: body?.roles } } : page([ADMIN, CARLOS]);
    render(<AdminUsuariosView />);
    await screen.findByText('Carlos');
    const carlos = row('Carlos');
    expect(within(carlos).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument();
    await userEvent.click(within(carlos).getByRole('button', { name: 'Moderador' }));
    await userEvent.click(within(carlos).getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(toasts).toContain('Roles de Carlos actualizados'));
    expect(patches()[0]).toMatchObject({ url: '/api/admin/users/2/role', body: { roles: ['USER', 'MODERATOR'] } });
  });

  it('no deja guardar a alguien sin ningún rol', async () => {
    render(<AdminUsuariosView />);
    await screen.findByText('Carlos');
    const carlos = row('Carlos');
    await userEvent.click(within(carlos).getByRole('button', { name: 'Usuario' }));
    expect(within(carlos).getByText('Elige al menos un rol.')).toBeInTheDocument();
    expect(within(carlos).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument();
  });

  it('el admin no puede quitarse ADMIN ni desactivarse', async () => {
    render(<AdminUsuariosView />);
    await screen.findByText('Carlos');
    const me = row('Admin');
    expect(within(me).getByRole('button', { name: 'Administrador' })).toBeDisabled();
    expect(within(me).queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument();
  });

  it('si la API rechaza quitarse ADMIN, muestra el mensaje', async () => {
    handler = (_url, method) =>
      method === 'PATCH' ? { status: 403, body: { message: 'You cannot remove your own admin role' } } : page([CARLOS]);
    render(<AdminUsuariosView />);
    await screen.findByText('Carlos');
    const carlos = row('Carlos');
    await userEvent.click(within(carlos).getByRole('button', { name: 'Administrador' }));
    await userEvent.click(within(carlos).getByRole('button', { name: 'Guardar' }));
    expect((await screen.findByRole('alert')).textContent).toContain('No puedes quitarte el rol de administrador.');
  });

  it('desactivar pide confirmación y cancelar no llama a la API', async () => {
    render(<AdminUsuariosView />);
    await screen.findByText('Carlos');
    const carlos = row('Carlos');
    await userEvent.click(within(carlos).getByRole('button', { name: 'Desactivar' }));
    const dialog = carlos.querySelector('dialog') as HTMLDialogElement;
    expect(dialog).toHaveAttribute('open');
    expect(within(dialog).getByText('¿Desactivar la cuenta de Carlos?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(dialog).not.toHaveAttribute('open');
    expect(patches()).toHaveLength(0);
  });

  it('confirmar desactiva, y reactivar también pide confirmación', async () => {
    let carlos = CARLOS;
    handler = (_url, method, body) => {
      if (method === 'PATCH') {
        carlos = { ...carlos, isActive: Boolean(body?.isActive) };
        return { status: 200, body: carlos };
      }
      return page([ADMIN, carlos]);
    };
    render(<AdminUsuariosView />);
    await screen.findByText('Carlos');
    await userEvent.click(within(row('Carlos')).getByRole('button', { name: 'Desactivar' }));
    await userEvent.click(within(row('Carlos')).getByRole('button', { name: 'Sí, desactivar' }));
    await waitFor(() => expect(toasts).toContain('Cuenta de Carlos desactivada'));
    expect(patches()[0]).toMatchObject({ url: '/api/admin/users/2/active', body: { isActive: false } });
    await waitFor(() => expect(within(row('Carlos')).getByText('Desactivada')).toBeInTheDocument());

    await userEvent.click(within(row('Carlos')).getByRole('button', { name: 'Reactivar' }));
    await userEvent.click(within(row('Carlos')).getByRole('button', { name: 'Sí, reactivar' }));
    await waitFor(() => expect(toasts).toContain('Cuenta de Carlos reactivada'));
    expect(patches()[1].body).toEqual({ isActive: true });
  });

  it('pagina de 6 en 6', async () => {
    handler = (url) => ({ status: 200, body: { data: [CARLOS], total: 14, limit: Number(url.searchParams.get('limit')), skip: 0 } });
    render(<AdminUsuariosView />);
    await screen.findByText('Carlos');
    calls.length = 0;
    await userEvent.click(screen.getByRole('button', { name: 'Página 3' }));
    await waitFor(() => expect(calls.some((call) => call.url.includes('skip=12') && call.url.includes('limit=6'))).toBe(true));
  });

  it('403 al listar muestra el error', async () => {
    handler = () => ({ status: 403, body: { message: 'Forbidden' } });
    render(<AdminUsuariosView />);
    expect((await screen.findByRole('alert')).textContent).toContain('Solo un administrador puede hacer este cambio.');
  });
});

