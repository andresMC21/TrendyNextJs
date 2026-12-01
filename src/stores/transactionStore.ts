'use client';

import { create } from 'zustand';
import { reviewApi, transactionApi, type Review, type Transaction, type TransactionMessage, type TransactionStatus } from '@/lib/api';
import { paginate } from '@/lib/paginate';
import { errorMessage } from '@/stores/productStore';
import { useSessionStore } from '@/stores/sessionStore';

export const TX_POR_PAGINA = 8;
const POLLING_MS = 5000;

export type TransactionState = {
  // Listado (la API devuelve todas; se pagina en el cliente)
  items: Transaction[];
  total: number;
  page: number;
  statusFilter: TransactionStatus | '';
  // Detalle
  current: Transaction | null;
  messages: TransactionMessage[];
  review: Review | null;
  // Carga
  loading: boolean;
  error: string | null;

  fetchList: (page?: number, status?: TransactionStatus | '') => Promise<void>;
  fetchById: (id: string) => Promise<void>;
  proposeMeeting: (safePointId: string, scheduledTime: string) => Promise<void>;
  acceptMeeting: () => Promise<void>;
  rejectMeeting: () => Promise<void>;
  confirmExchange: (as: 'seller' | 'buyer') => Promise<void>;
  cancel: () => Promise<void>;
  fetchMessages: () => Promise<void>;
  sendMessage: (body: string) => Promise<void>;
  startPolling: (id: string) => void;
  stopPolling: () => void;
  fetchReview: () => Promise<void>;
  saveReview: (rating: number, comment: string) => Promise<void>;
  deleteReview: () => Promise<void>;
};

let timer: ReturnType<typeof setInterval> | undefined;

function getToken(): string {
  const token = useSessionStore.getState().token;
  if (!token) throw new Error('Debes iniciar sesión.');
  return token;
}

export const useTransactionStore = create<TransactionState>()((set, get) => {
  /** Id de la transacción abierta; las acciones del detalle trabajan sobre ella. */
  function currentId(): string {
    const tx = get().current;
    if (!tx) throw new Error('No hay una transacción abierta.');
    return tx.id;
  }

  /** Guarda la transacción actualizada en el detalle y en el listado. */
  function guardar(tx: Transaction) {
    set((s) => ({
      current: s.current?.id === tx.id ? { ...s.current, ...tx } : s.current,
      items: s.items.map((t) => (t.id === tx.id ? { ...t, ...tx } : t)),
    }));
  }

  return {
    items: [],
    total: 0,
    page: 1,
    statusFilter: '',
    current: null,
    messages: [],
    review: null,
    loading: false,
    error: null,

    fetchList: async (page = 1, status = '') => {
      set({ loading: true, error: null, statusFilter: status });
      try {
        const todas = await transactionApi.list(getToken());
        const filtradas = status ? todas.filter((t) => t.status === status) : todas;
        const pagina = paginate(filtradas, page, TX_POR_PAGINA);
        set({ items: pagina.items, total: pagina.total, page: pagina.current, loading: false });
      } catch (e) {
        set({ error: errorMessage(e), loading: false });
      }
    },

    fetchById: async (id) => {
      set({ loading: true, error: null, current: null, messages: [], review: null });
      try {
        const current = await transactionApi.get(getToken(), id);
        set({ current, loading: false });
      } catch (e) {
        set({ error: errorMessage(e), loading: false });
        throw e;
      }
    },

    proposeMeeting: async (safePointId, scheduledTime) => {
      guardar(await transactionApi.proposeMeeting(getToken(), currentId(), safePointId, scheduledTime));
    },

    // Aceptar repite el punto y la hora propuestos para confirmar que no cambiaron.
    acceptMeeting: async () => {
      const tx = get().current;
      if (!tx?.safePointId || !tx.scheduledTime) throw new Error('No hay una propuesta para aceptar.');
      guardar(await transactionApi.acceptMeeting(getToken(), tx.id, tx.safePointId, tx.scheduledTime));
    },

    rejectMeeting: async () => {
      guardar(await transactionApi.rejectMeeting(getToken(), currentId()));
    },

    // La API sabe por el token si quien confirma es el vendedor o el comprador;
    // `as` solo evita confirmar dos veces desde la interfaz.
    confirmExchange: async (as) => {
      const tx = get().current;
      const yaConfirmo = as === 'seller' ? tx?.sellerConfirmedAt : tx?.buyerConfirmedAt;
      if (yaConfirmo) return;
      guardar(await transactionApi.confirmExchange(getToken(), currentId()));
    },

    cancel: async () => {
      guardar(await transactionApi.updateStatus(getToken(), currentId(), 'CANCELLED'));
    },

    fetchMessages: async () => {
      const tx = get().current;
      if (!tx) return;
      const messages = await transactionApi.messages(getToken(), tx.id);
      set({ messages });
    },

    sendMessage: async (body) => {
      const message = await transactionApi.sendMessage(getToken(), currentId(), body);
      set((s) => ({ messages: [...s.messages, message] }));
    },

    // Chat: pide los mensajes cada 5 segundos. Quien lo inicia debe llamar a
    // stopPolling al desmontar.
    startPolling: (id) => {
      get().stopPolling();
      const pedir = () => {
        if (get().current?.id === id) void get().fetchMessages().catch(() => undefined);
      };
      pedir();
      timer = setInterval(pedir, POLLING_MS);
    },

    stopPolling: () => {
      clearInterval(timer);
      timer = undefined;
    },

    // Reseña que el usuario actual dejó en la transacción abierta (o null).
    fetchReview: async () => {
      const tx = get().current;
      const userId = useSessionStore.getState().user?.id;
      if (!tx) return;
      const reviews = await reviewApi.forTransaction(getToken(), tx.id);
      set({ review: reviews.find((r) => r.reviewer.id === userId) ?? null });
    },

    saveReview: async (rating, comment) => {
      const actual = get().review;
      const texto = comment.trim() || null;
      const review = actual
        ? await reviewApi.update(getToken(), actual.id, rating, texto)
        : await reviewApi.create(getToken(), currentId(), rating, texto);
      set({ review });
    },

    deleteReview: async () => {
      const actual = get().review;
      if (!actual) return;
      await reviewApi.remove(getToken(), actual.id);
      set({ review: null });
    },
  };
});
