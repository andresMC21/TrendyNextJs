import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { PerfilView } from '@/app/perfil/PerfilView';
import type { UserProfile } from '@/lib/api';
import { useSessionStore } from '@/stores/sessionStore';
import { jsonResponse, makeUser, mockFetch, sentBody, sentUrl } from '../../helpers';

let fetchMock: ReturnType<typeof mockFetch>;
let toasts: string[];

function setUser(extra: Partial<UserProfile> = {}) {
  useSessionStore.setState({
    token: 'jwt',
    user: makeUser(['USER'], { email: 'demo@trendy.local', fullName: 'Demo User', info: 'Hola', ...extra }),
    loading: false,
  });
}

beforeEach(() => {
  toasts = [];
  window.addEventListener('trendy:toast', ((event: CustomEvent<{ message: string }>) => {
    toasts.push(event.detail.message);
  }) as EventListener);
  fetchMock = mockFetch();
  setUser();
});

describe('Perfil', () => {
  it('muestra los datos de la cuenta', () => {
    render(<PerfilView />);
    expect(screen.getByTestId('perfil-nombre')).toHaveTextContent('Demo User');
    expect(screen.getByTestId('perfil-email')).toHaveTextContent('demo@trendy.local');
    expect(screen.getByText('Sin verificar')).toBeInTheDocument();
  });

  it('editar datos: envía solo lo que cambió, actualiza el store y muestra un Toast', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, makeUser(['USER'], { info: 'Nueva bio', fullName: 'Demo User' })));
    render(<PerfilView />);
    const bio = screen.getByLabelText('Sobre mí');
    await userEvent.clear(bio);
    await userEvent.type(bio, 'Nueva bio');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(toasts).toContain('Perfil guardado.'));
    expect(sentUrl(fetchMock)).toMatch(/\/user\/me$/);
    expect(sentBody(fetchMock)).toEqual({ info: 'Nueva bio' });
    expect(useSessionStore.getState().user?.info).toBe('Nueva bio');
  });

  it('nombre inválido: error bajo el campo y sin llamar a la API', async () => {
    render(<PerfilView />);
    const name = screen.getByLabelText('Nombre completo');
    await userEvent.clear(name);
    await userEvent.type(name, 'A');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(screen.getByText('Escribe tu nombre (mínimo 2 caracteres).')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('con la verificación en revisión el nombre queda bloqueado', () => {
    setUser({ verificationStatus: 'PENDING' });
    render(<PerfilView />);
    expect(screen.getByLabelText('Nombre completo')).toBeDisabled();
    expect(screen.queryByTestId('solicitar-verificacion')).not.toBeInTheDocument();
  });

  it('cambiar el correo: 403 contraseña mala, 409 correo repetido y éxito', async () => {
    render(<PerfilView />);
    await userEvent.click(screen.getByRole('tab', { name: 'Correo' }));
    const submit = async (email: string, password: string) => {
      const mail = screen.getByLabelText('Correo nuevo');
      const pass = screen.getByLabelText('Contraseña actual');
      await userEvent.clear(mail);
      await userEvent.clear(pass);
      await userEvent.type(mail, email);
      await userEvent.type(pass, password);
      await userEvent.click(screen.getByRole('button', { name: 'Cambiar correo' }));
    };
    fetchMock.mockResolvedValueOnce(jsonResponse(403, { message: 'Forbidden' }));
    await submit('Nuevo@Trendy.local', 'mala');
    expect(await screen.findByText('La contraseña actual no es correcta.')).toBeInTheDocument();
    expect(sentBody(fetchMock)).toEqual({ currentPassword: 'mala', newEmail: 'nuevo@trendy.local' });

    fetchMock.mockResolvedValueOnce(jsonResponse(409, { message: 'Conflict' }));
    await submit('otro@trendy.local', 'buena123');
    expect(await screen.findByText('Ese correo ya está registrado en otra cuenta.')).toBeInTheDocument();

    fetchMock.mockResolvedValueOnce(jsonResponse(200, makeUser(['USER'], { email: 'nuevo@trendy.local' })));
    await submit('nuevo@trendy.local', 'buena123');
    await waitFor(() => expect(useSessionStore.getState().user?.email).toBe('nuevo@trendy.local'));
    expect(toasts).toContain('Perfil guardado.');
  });

  it('cambiar la contraseña: validación local, 403 y éxito', async () => {
    render(<PerfilView />);
    await userEvent.click(screen.getByRole('tab', { name: 'Contraseña' }));
    const submit = async (current: string, next: string) => {
      const cur = screen.getByLabelText('Contraseña actual');
      const nue = screen.getByLabelText('Contraseña nueva');
      await userEvent.clear(cur);
      await userEvent.clear(nue);
      await userEvent.type(cur, current);
      await userEvent.type(nue, next);
      await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    };
    await submit('igual1234', 'igual1234');
    expect(screen.getByText('La contraseña nueva debe ser distinta a la actual.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce(jsonResponse(403, { message: 'Forbidden' }));
    await submit('mala1234', 'nueva1234');
    expect(await screen.findByText('La contraseña actual no es correcta.')).toBeInTheDocument();

    fetchMock.mockResolvedValueOnce(jsonResponse(200, { message: 'ok' }));
    await submit('buena1234', 'nueva1234');
    expect(await screen.findByText(/Tu contraseña se actualizó/)).toBeInTheDocument();
    expect(sentBody(fetchMock, 1)).toEqual({ currentPassword: 'buena1234', newPassword: 'nueva1234' });
  });

  it('solicitar verificación: envía, recarga el perfil y muestra En revisión', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { verificationStatus: 'PENDING' }))
      .mockResolvedValueOnce(
        jsonResponse(200, makeUser(['USER'], { verificationStatus: 'PENDING', verificationRequestedAt: '2026-11-29T10:00:00Z' })),
      );
    render(<PerfilView />);
    await userEvent.click(screen.getByTestId('solicitar-verificacion'));
    await waitFor(() => expect(screen.getByText('Verificación en revisión')).toBeInTheDocument());
    expect(sentUrl(fetchMock, 0)).toMatch(/\/user\/me\/verification$/);
    expect(sentUrl(fetchMock, 1)).toMatch(/\/user\/me$/);
    expect(toasts).toContain('Solicitud de verificación enviada');
    expect(screen.queryByTestId('solicitar-verificacion')).not.toBeInTheDocument();
  });

  it('verificación que responde 409: avisa y recarga el estado real', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(409, { message: 'x' }))
      .mockResolvedValueOnce(jsonResponse(200, makeUser(['USER'], { verificationStatus: 'VERIFIED' })));
    render(<PerfilView />);
    await userEvent.click(screen.getByTestId('solicitar-verificacion'));
    await waitFor(() => expect(screen.getByText('Identidad verificada')).toBeInTheDocument());
    expect(toasts).toContain('Tu identidad ya está verificada o en revisión.');
  });

  it('avatar: abre el diálogo, elige objeto y color y guarda', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, makeUser(['USER'], { avatar: 'libros:#1A3272' })));
    render(<PerfilView />);
    await userEvent.click(screen.getAllByRole('button', { name: 'Cambiar avatar' })[0]);
    const dialog = document.querySelector('dialog');
    expect(dialog).toHaveAttribute('open');
    await userEvent.click(screen.getByRole('button', { name: 'Libros' }));
    await userEvent.click(screen.getAllByRole('button', { name: /^Fondo/ })[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar avatar' }));
    await waitFor(() => expect(toasts).toContain('Avatar actualizado'));
    expect(String(sentBody(fetchMock).avatar)).toMatch(/^libros:/);
    expect(sentBody(fetchMock).photoUrl).toBeNull();
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(useSessionStore.getState().user?.avatar).toBe('libros:#1A3272');
  });

  it('avatar: un error del servidor se muestra dentro del diálogo', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(400, { message: ['x'] }));
    render(<PerfilView />);
    await userEvent.click(screen.getAllByRole('button', { name: 'Cambiar avatar' })[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar avatar' }));
    expect(await screen.findByText(/Esa foto no se pudo guardar/)).toBeInTheDocument();
  });

  it('los atajos de rol aparecen solo para ADMIN y MODERATOR', () => {
    const view = render(<PerfilView />);
    expect(screen.queryByText('Atajos para tu rol.')).not.toBeInTheDocument();
    view.unmount();

    useSessionStore.setState({ user: makeUser(['MODERATOR']) });
    const moderator = render(<PerfilView />);
    expect(screen.getByText('Verificaciones pendientes')).toBeInTheDocument();
    expect(screen.queryByText('Administrar usuarios')).not.toBeInTheDocument();
    moderator.unmount();

    useSessionStore.setState({ user: makeUser(['ADMIN']) });
    render(<PerfilView />);
    expect(screen.getByText('Administrar usuarios')).toBeInTheDocument();
  });
});
