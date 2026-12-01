'use client';

import { create } from 'zustand';
import {
  ApiError,
  productApi,
  type CreateProductBody,
  type FeedFilters,
  type Product,
  type ProductDetail,
  type UpdateProductBody,
} from '@/lib/api';
import { notify } from '@/lib/toast';
import { useSessionStore } from '@/stores/sessionStore';

export type ProductState = {
  // listado (Explorar)
  items: Product[];
  total: number;
  page: number;
  limit: number;
  filters: FeedFilters;
  // detalle
  current: ProductDetail | null;
  // mis publicaciones
  mine: Product[];
  mineTotal: number;
  // favoritos
  favoriteIds: Set<string>;
  favorites: Product[];
  favoritesLoaded: boolean;
  // carga
  loading: boolean;
  error: string | null;

  fetchList: (filters: FeedFilters, page?: number) => Promise<void>;
  fetchById: (id: string) => Promise<void>;
  fetchMine: () => Promise<void>;
  fetchFavorites: () => Promise<void>;
  ensureFavorites: () => Promise<void>;
  resetFavorites: () => void;
  create: (body: CreateProductBody) => Promise<Product>;
  update: (id: string, body: UpdateProductBody) => Promise<Product>;
  remove: (id: string) => Promise<void>;
  toggleFavorite: (id: string, product?: Product) => Promise<void>;
};

const token = () => useSessionStore.getState().token;

export const errorMessage = (e: unknown): string =>
  e instanceof ApiError ? e.messages[0] : 'Algo salió mal. Inténtalo de nuevo.';

function requireToken(): string {
  const t = token();
  if (!t) throw new ApiError(401, ['Debes iniciar sesión.']);
  return t;
}

let listRequest = 0; // descarta respuestas viejas si los filtros cambian rápido
let favoritesPromise: Promise<void> | null = null;

export const useProductStore = create<ProductState>()((set, get) => ({
  items: [],
  total: 0,
  page: 1,
  limit: 12,
  filters: {},
  current: null,
  mine: [],
  mineTotal: 0,
  favoriteIds: new Set<string>(),
  favorites: [],
  favoritesLoaded: false,
  loading: false,
  error: null,

  fetchList: async (filters, page = 1) => {
    const id = ++listRequest;
    set({ loading: true, error: null, filters, page });
    try {
      const { items, total } = await productApi.feed({ ...filters, page, limit: get().limit });
      if (id === listRequest) set({ items, total, loading: false });
    } catch (e) {
      if (id === listRequest) set({ error: errorMessage(e), loading: false });
    }
  },

  fetchById: async (id) => {
    set({ loading: true, error: null, current: null });
    try {
      const current = await productApi.get(id);
      set({ current, loading: false });
    } catch (e) {
      set({ error: errorMessage(e), loading: false });
      throw e;
    }
  },

  fetchMine: async () => {
    set({ loading: true, error: null });
    try {
      const all = await productApi.mine(requireToken());
      const mine = all.filter((p) => p.status !== 'REMOVED');
      set({ mine, mineTotal: mine.length, loading: false });
    } catch (e) {
      set({ error: errorMessage(e), loading: false });
    }
  },

  fetchFavorites: async () => {
    try {
      const favorites = await productApi.favorites(requireToken());
      set({ favorites, favoriteIds: new Set(favorites.map((p) => p.id)), favoritesLoaded: true });
    } catch (e) {
      set({ error: errorMessage(e) });
    }
  },

  // Carga los favoritos una sola vez (las tarjetas pueden pedirlo muchas veces).
  ensureFavorites: () => {
    if (get().favoritesLoaded) return Promise.resolve();
    favoritesPromise ??= get()
      .fetchFavorites()
      .finally(() => {
        favoritesPromise = null;
      });
    return favoritesPromise;
  },

  resetFavorites: () => set({ favoriteIds: new Set<string>(), favorites: [], favoritesLoaded: false }),

  create: async (body) => {
    const product = await productApi.create(requireToken(), body);
    set((s) => ({ mine: [product, ...s.mine], mineTotal: s.mineTotal + 1 }));
    return product;
  },

  update: async (id, body) => {
    const product = await productApi.update(requireToken(), id, body);
    const swap = (list: Product[]) => list.map((p) => (p.id === id ? { ...p, ...product } : p));
    set((s) => ({
      mine: swap(s.mine),
      items: swap(s.items),
      favorites: swap(s.favorites),
      current: s.current?.id === id ? { ...s.current, ...product } : s.current,
    }));
    return product;
  },

  remove: async (id) => {
    await productApi.remove(requireToken(), id);
    set((s) => {
      const mine = s.mine.filter((p) => p.id !== id);
      const ids = new Set(s.favoriteIds);
      ids.delete(id);
      return {
        mine,
        mineTotal: mine.length,
        items: s.items.filter((p) => p.id !== id),
        total: s.items.some((p) => p.id === id) ? Math.max(0, s.total - 1) : s.total,
        favorites: s.favorites.filter((p) => p.id !== id),
        favoriteIds: ids,
      };
    });
  },

  toggleFavorite: async (id, product) => {
    const t = token();
    if (!t) return;
    const before = { ids: get().favoriteIds, list: get().favorites };
    const was = before.ids.has(id);

    // 1) actualización optimista
    const ids = new Set(before.ids);
    let list = before.list;
    if (was) {
      ids.delete(id);
      list = list.filter((p) => p.id !== id);
    } else {
      ids.add(id);
      const known = product ?? get().items.find((p) => p.id === id);
      if (known && !list.some((p) => p.id === id)) list = [known, ...list];
    }
    set({ favoriteIds: ids, favorites: list });

    // 2) llamada a la API; si falla, rollback + aviso
    try {
      await (was ? productApi.removeFavorite(t, id) : productApi.addFavorite(t, id));
    } catch {
      set({ favoriteIds: before.ids, favorites: before.list });
      notify('No pudimos actualizar tu favorito. Inténtalo de nuevo.');
    }
  },
}));
