'use client';

import { useEffect } from 'react';
import { useProductStore } from '@/stores/productStore';
import { useSessionStore } from '@/stores/sessionStore';

/** Hook delgado sobre productStore: lee y cambia favoritos. */
export function useFavoritos() {
  const token = useSessionStore((s) => s.token);
  const ids = useProductStore((s) => s.favoriteIds);
  const toggle = useProductStore((s) => s.toggleFavorite);

  useEffect(() => {
    const store = useProductStore.getState();
    if (token) void store.ensureFavorites();
    else if (store.favoritesLoaded) store.resetFavorites();
  }, [token]);

  return { isFavorite: (id: string) => ids.has(id), toggle };
}
