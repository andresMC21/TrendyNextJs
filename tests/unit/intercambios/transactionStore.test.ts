import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSessionStore } from '@/stores/sessionStore';
import { useTransactionStore } from '@/stores/transactionStore';
import { jsonResponse, makeTransaction, mockFetch, sentBody, sentUrl } from '../../helpers';

const state = () => useTransactionStore.getState();

beforeEach(() => useSessionStore.setState({ token: 'jwt', loading: false }));
afterEach(() => {
  state().stopPolling();
  useTransactionStore.setState(useTransactionStore.getInitialState());
  vi.useRealTimers();
});

describe('transactionStore · listado', () => {
  it('fetchList filtra por estado y pagina en el cliente (8 por página)', async () => {
    const todas = [
      ...Array.from({ length: 10 }, (_, i) => makeTransaction({ id: `p${i}`, status: 'PENDING' })),
      makeTransaction({ id: 'c1', status: 'COMPLETED' }),
    ];
    mockFetch().mockResolvedValue(jsonResponse(200, todas));

    await state().fetchList(2, 'PENDING');

    expect(state().total).toBe(10);
    expect(state().page).toBe(2);
    expect(state().items.map((t) => t.id)).toEqual(['p8', 'p9']);
    expect(state().statusFilter).toBe('PENDING');
  });

  it('fetchList guarda el error si la API falla', async () => {
    mockFetch().mockResolvedValueOnce(jsonResponse(500, { message: 'Error interno' }));
    await state().fetchList();
    expect(state().error).toBeTruthy();
    expect(state().loading).toBe(false);
  });

  it('fetchById deja la transacción en current', async () => {
    const fetchMock = mockFetch().mockResolvedValueOnce(jsonResponse(200, makeTransaction({ id: 'abc' })));
    await state().fetchById('abc');
    expect(state().current?.id).toBe('abc');
    expect(sentUrl(fetchMock)).toMatch(/\/transactions\/abc$/);
  });
});

describe('transactionStore · acciones del detalle', () => {
  it('acceptMeeting envía el punto y la hora propuestos y actualiza current', async () => {
    const propuesta = { safePointId: 'cai-granada', scheduledTime: '2030-01-01T15:00:00.000Z' };
    useTransactionStore.setState({ current: makeTransaction(propuesta) });
    const fetchMock = mockFetch().mockResolvedValueOnce(jsonResponse(200, makeTransaction({ ...propuesta, status: 'AGREED_POINT' })));

    await state().acceptMeeting();

    expect(sentUrl(fetchMock)).toMatch(/meeting-proposal\/accept$/);
    expect(sentBody(fetchMock)).toEqual(propuesta);
    expect(state().current?.status).toBe('AGREED_POINT');
  });

  it('cancel cambia el estado a CANCELLED en el detalle y en el listado', async () => {
    const tx = makeTransaction();
    useTransactionStore.setState({ current: tx, items: [tx] });
    const fetchMock = mockFetch().mockResolvedValueOnce(jsonResponse(200, makeTransaction({ status: 'CANCELLED' })));

    await state().cancel();

    expect(sentBody(fetchMock)).toEqual({ status: 'CANCELLED' });
    expect(state().current?.status).toBe('CANCELLED');
    expect(state().items[0].status).toBe('CANCELLED');
  });

  it('confirmExchange no llama a la API si esa parte ya confirmó', async () => {
    useTransactionStore.setState({ current: makeTransaction({ status: 'AGREED_POINT', sellerConfirmedAt: '2030-01-01' }) });
    const fetchMock = mockFetch();

    await state().confirmExchange('seller');

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sendMessage agrega el mensaje al final de la conversación', async () => {
    useTransactionStore.setState({ current: makeTransaction(), messages: [] });
    const mensaje = { id: 'm1', transactionId: 't1', senderId: 'b1', body: 'Hola', createdAt: '2030-01-01' };
    mockFetch().mockResolvedValueOnce(jsonResponse(201, mensaje));

    await state().sendMessage('Hola');

    expect(state().messages).toEqual([mensaje]);
  });
});

describe('transactionStore · polling del chat', () => {
  it('pide mensajes cada 5 segundos y stopPolling limpia el intervalo', async () => {
    vi.useFakeTimers();
    useTransactionStore.setState({ current: makeTransaction() });
    const fetchMock = mockFetch().mockResolvedValue(jsonResponse(200, []));

    state().startPolling('t1');
    expect(fetchMock).toHaveBeenCalledTimes(1); // la primera vez es inmediata

    await vi.advanceTimersByTimeAsync(5000);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    state().stopPolling();
    await vi.advanceTimersByTimeAsync(15000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
