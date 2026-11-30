'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ApiError, type Product } from '@/lib/api';
import { notify } from '@/lib/toast';
import { useProductStore } from '@/stores/productStore';

/**
 * HU-13 · Botón «Retirar» con confirmación (ConfirmDialog, nunca window.confirm).
 * Lo usan el detalle del producto y «Mis publicaciones». Al retirar, el store
 * saca el producto de todas las listas en memoria.
 */
export function RetirarPublicacion({
  product,
  onRemoved,
  onConflict,
}: {
  product: Pick<Product, 'id' | 'title'>;
  onRemoved: () => void;
  /** El producto cambió de estado (p. ej. lo reservaron): el padre debe recargarlo. */
  onConflict?: (mensaje: string) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState('');

  async function retirar() {
    setError('');
    try {
      await useProductStore.getState().remove(product.id);
      setAbierto(false);
      notify(`Retiraste «${product.title}»`);
      onRemoved();
    } catch (err) {
      setAbierto(false);
      const status = err instanceof ApiError ? err.status : 0;
      if (status === 404 || status === 409) {
        const mensaje =
          status === 404
            ? 'Esta publicación ya no existe o ya fue retirada.'
            : 'No se puede retirar mientras esté reservada o vendida. Si hay una transacción activa, cancélala primero.';
        if (onConflict) onConflict(mensaje);
        else setError(mensaje);
      } else if (status === 403) {
        setError('Solo quien publicó el producto puede retirarlo.');
      } else {
        setError('No pudimos retirar la publicación. Inténtalo de nuevo.');
      }
    }
  }

  return (
    <>
      {error && (
        <span className="note" role="alert">
          {error}
        </span>
      )}
      <button type="button" className="sbtn r" onClick={() => setAbierto(true)} data-testid="btn-retirar">
        Retirar
      </button>
      <ConfirmDialog
        open={abierto}
        title={`¿Retirar «${product.title}»?`}
        message="Dejará de verse en Trendy y quedará en tu historial."
        confirmLabel="Sí, retirar"
        destructive
        onConfirm={retirar}
        onCancel={() => setAbierto(false)}
      />
    </>
  );
}
