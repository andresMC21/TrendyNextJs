'use client';

import { useRouter } from 'next/navigation';
import { ProductForm } from '@/components/ProductForm';
import { notify } from '@/lib/toast';
import { useProductStore } from '@/stores/productStore';

export function PublicarView() {
  const router = useRouter();
  return (
    <main id="contenido" className="view on wrap">
      <h1>Publica un producto</h1>
      <ProductForm
        submitLabel="Publicar"
        onSubmit={async (body) => {
          const product = await useProductStore.getState().create(body);
          notify('Publicación creada');
          router.push(`/producto/${product.id}`);
        }}
      />
    </main>
  );
}
