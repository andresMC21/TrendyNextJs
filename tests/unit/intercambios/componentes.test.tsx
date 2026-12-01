import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormularioCalificacion } from '@/components/CalificarIntercambio';
import { TxChat } from '@/components/TxChat';
import { useSessionStore } from '@/stores/sessionStore';
import { useTransactionStore } from '@/stores/transactionStore';
import { jsonResponse, makeTransaction, makeUser, mockFetch, sentBody, sentUrl } from '../../helpers';

beforeEach(() => {
  useSessionStore.setState({ token: 'jwt', user: makeUser(['USER'], { id: 'b1' }), loading: false });
  useTransactionStore.setState({ current: makeTransaction({ status: 'COMPLETED' }) });
});
afterEach(() => {
  useTransactionStore.getState().stopPolling();
  useTransactionStore.setState(useTransactionStore.getInitialState());
});

describe('CalificarIntercambio', () => {
  it('no envía la calificación si no hay estrellas', async () => {
    const fetchMock = mockFetch();
    render(<FormularioCalificacion inicialRating={0} inicialComentario="" onGuardado={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Guardar calificación' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Elige de 1 a 5 estrellas.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('con estrellas crea la reseña de la transacción', async () => {
    const fetchMock = mockFetch().mockResolvedValueOnce(
      jsonResponse(201, { id: 'r1', rating: 4, comment: 'Todo bien', reviewer: { id: 'b1' } }),
    );
    const onGuardado = vi.fn();
    render(<FormularioCalificacion inicialRating={0} inicialComentario="" onGuardado={onGuardado} />);

    await userEvent.click(screen.getByRole('button', { name: '4 estrellas' }));
    await userEvent.type(screen.getByLabelText('Comentario (opcional)'), 'Todo bien');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar calificación' }));

    expect(sentUrl(fetchMock)).toMatch(/\/review$/);
    expect(sentBody(fetchMock)).toEqual({ transactionId: 't1', rating: 4, comment: 'Todo bien' });
    expect(onGuardado).toHaveBeenCalled();
  });
});

describe('TxChat', () => {
  it('no envía mensajes vacíos', async () => {
    const fetchMock = mockFetch().mockResolvedValue(jsonResponse(200, []));
    render(<TxChat tx={makeTransaction()} />);
    const llamadasIniciales = fetchMock.mock.calls.length; // el polling pide los mensajes al montar

    await userEvent.type(screen.getByLabelText('Escribe un mensaje'), '   ');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Escribe un mensaje.');
    expect(fetchMock.mock.calls.length).toBe(llamadasIniciales);
  });

  it('envía el mensaje y limpia el campo', async () => {
    const mensaje = { id: 'm1', transactionId: 't1', senderId: 'b1', body: '¿Te sirve el jueves?', createdAt: '2030-01-01T10:00:00Z' };
    const fetchMock = mockFetch().mockImplementation(async (_url, init) =>
      init?.method === 'POST' ? jsonResponse(201, mensaje) : jsonResponse(200, []),
    );
    useTransactionStore.setState({ current: makeTransaction() });
    render(<TxChat tx={makeTransaction()} />);

    await userEvent.type(screen.getByLabelText('Escribe un mensaje'), '¿Te sirve el jueves?');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ body: '¿Te sirve el jueves?' });
    expect(await screen.findByText('¿Te sirve el jueves?')).toBeInTheDocument();
    expect(screen.getByLabelText('Escribe un mensaje')).toHaveValue('');
  });
});
