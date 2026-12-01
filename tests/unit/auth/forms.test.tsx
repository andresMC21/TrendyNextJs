import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { IngresarForm } from '@/app/ingresar/IngresarForm';
import { RegistroForm } from '@/app/registro/RegistroForm';
import { useSessionStore } from '@/stores/sessionStore';
import { getCookie, jsonResponse, makeUser, mockFetch, sentBody } from '../../helpers';
import { router } from '../../mocks';

let fetchMock: ReturnType<typeof mockFetch>;
beforeEach(() => {
  fetchMock = mockFetch();
});

const setNext = (value: string | null) =>
  window.history.replaceState({}, '', value ? `/ingresar?next=${encodeURIComponent(value)}` : '/ingresar');

async function fillLogin(email = 'ana@trendy.local', password = 'secreta12') {
  await userEvent.type(screen.getByLabelText('Correo electrónico'), email);
  await userEvent.type(screen.getByLabelText('Contraseña'), password);
  await userEvent.click(screen.getByRole('button', { name: /Entrar/ }));
}

describe('Ingresar', () => {
  it('envío vacío: un error bajo cada campo y ninguna llamada a la API', async () => {
    render(<IngresarForm />);
    await userEvent.click(screen.getByRole('button', { name: /Entrar/ }));
    expect(screen.getByText('Escribe tu correo.')).toBeInTheDocument();
    expect(screen.getByText('Escribe tu contraseña.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('valida al salir del campo y limpia el error al corregir', async () => {
    render(<IngresarForm />);
    const email = screen.getByLabelText('Correo electrónico');
    await userEvent.type(email, 'malo');
    await userEvent.tab();
    expect(screen.getByText('Ese correo no parece válido.')).toBeInTheDocument();
    await userEvent.type(email, '@x.co');
    expect(screen.queryByText('Ese correo no parece válido.')).not.toBeInTheDocument();
  });

  it('401: muestra la alerta dentro del formulario y no redirige', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(401, { message: 'Unauthorized' }));
    render(<IngresarForm />);
    await fillLogin('ana@trendy.local', 'mala');
    expect((await screen.findByRole('alert')).textContent).toMatch(/no coinciden/);
    expect(screen.getByRole('button', { name: /Entrar/ })).toBeEnabled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('deshabilita el botón mientras envía y no envía dos veces', async () => {
    let release: (response: Response) => void = () => undefined;
    fetchMock.mockReturnValueOnce(new Promise<Response>((resolve) => (release = resolve)));
    render(<IngresarForm />);
    await fillLogin();
    expect(screen.getByRole('button', { name: /Ingresando/ })).toBeDisabled();
    release(jsonResponse(401, { message: 'x' }));
    await screen.findByRole('alert');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('éxito: guarda la sesión y va a next', async () => {
    setNext('/perfil?tab=1');
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { token: 'jwt' }))
      .mockResolvedValueOnce(jsonResponse(200, makeUser()));
    render(<IngresarForm />);
    await fillLogin('  ANA@Trendy.local ');
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/perfil?tab=1'));
    expect(sentBody(fetchMock)).toEqual({ email: 'ana@trendy.local', password: 'secreta12' });
    expect(getCookie('trendy.token')).toBe('jwt');
    expect(useSessionStore.getState().user?.fullName).toBe('Ana');
  });

  it.each([null, '//evil.com', 'https://evil.com', '/ingresar'])('next=%j cae en /inicio', async (value) => {
    setNext(value);
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { token: 'jwt' }))
      .mockResolvedValueOnce(jsonResponse(200, makeUser()));
    render(<IngresarForm />);
    await fillLogin();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/inicio'));
  });
});

async function fillRegister(name = 'Ana Pérez', email = 'ana@trendy.local', password = 'secreta12') {
  await userEvent.type(screen.getByLabelText('Nombre completo'), name);
  await userEvent.type(screen.getByLabelText('Correo electrónico'), email);
  await userEvent.type(screen.getByLabelText('Contraseña'), password);
}

describe('Registro', () => {
  it('valida al salir de cada campo y al enviar', async () => {
    render(<RegistroForm />);
    await userEvent.type(screen.getByLabelText('Nombre completo'), 'A');
    await userEvent.tab();
    expect(screen.getByText('Escribe tu nombre (mínimo 2 caracteres).')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Contraseña'), 'corta');
    await userEvent.tab();
    expect(screen.getByText('La contraseña debe tener entre 8 y 12 caracteres.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(screen.getByText('Escribe tu correo.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('409: el error queda bajo el correo, con enlace a ingresar', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(409, { message: 'Conflict' }));
    render(<RegistroForm />);
    await fillRegister();
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(await screen.findByText('Este correo ya tiene una cuenta en Trendy.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Inicia sesión aquí/ })).toHaveAttribute('href', '/ingresar');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('400 del servidor: se muestra por campo', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(400, { message: ['email must be an email'] }));
    render(<RegistroForm />);
    await fillRegister();
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(await screen.findByText('Ese correo no parece válido.')).toBeInTheDocument();
  });

  it('éxito: crea la cuenta, inicia sesión, marca isNewAccount y va a /inicio', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(201, { ...makeUser(), token: 'jwt' }));
    render(<RegistroForm />);
    await fillRegister('  Ana Pérez ', 'ANA@trendy.local');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/inicio'));
    expect(sentBody(fetchMock)).toEqual({ fullName: 'Ana Pérez', email: 'ana@trendy.local', password: 'secreta12' });
    expect(useSessionStore.getState().isNewAccount).toBe(true);
    expect(getCookie('trendy.token')).toBe('jwt');
  });

  it('sin conexión: mensaje dentro del formulario', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fail'));
    render(<RegistroForm />);
    await fillRegister();
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/No pudimos conectar/);
  });
});
