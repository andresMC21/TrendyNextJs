'use client';

import { useEffect } from 'react';
import { Scatter } from '@/components/Scatter';
import { useProductStore } from '@/stores/productStore';

export function LandingProductos() {
  const items = useProductStore((s) => s.items);
  useEffect(() => {
    void useProductStore.getState().fetchList({}, 1);
  }, []);
  return <Scatter products={items} />;
}
