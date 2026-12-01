'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ProductForm } from '@/components/ProductForm';
import { ApiError } from '@/lib/api';
import { productToFormValues } from '@/lib/productForm';
import { notify } from '@/lib/toast';
import { useProductStore } from '@/stores/productStore';
import { useSession } from '@/stores/sessionStore';

export function EditarView({ id }: { id: string }) {
  const router = useRouter();
  const { user, loading: sesionCargando } = useSession();
  const current = useProductStore((s) => (s.current?.id === id ? s.current : null));
  const [noExiste, setNoExiste] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmarSalida, setConfirmarSalida] = useState(false);

  useEffect(() => {
    useProductStore
      .getState()
      .fetchById(id)
      .catch(() => setNoExiste(true));
  }, [id]);

  const esDueno = Boolean(current && user && current.seller.id === user.id);

  // Si no es el dueño, se le avisa y se le saca de aquí.
  useEffect(() => {
    if (!current || sesionCargando || !user) return;
    if (current.seller.id !== user.id) {
      notify('No puedes editar esta publicación.');
      router.replace(`/producto/${id}`);
    }
  }, [current, user, sesionCargando, id, router]);

  // Aviso del navegador al cerrar o recargar la pestaña con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [dirty]);

  if (noExiste) {
    return (
      <main id="contenido" className="view on wrap">
        <div className="empty">
          <h1>Esta publicación no existe</h1>
          <Link className="btn" href="/mis-publicaciones">
            Ir a mis publicaciones
          </Link>
        </div>
      </main>
    );
  }
  if (!current || sesionCargando || !esDueno) return <div className="page-loading" role="status" aria-label="Cargando" />;

  const volver = () => (dirty ? setConfirmarSalida(true) : router.push(`/producto/${id}`));

  return (
    <main id="contenido" className="view on wrap">
      <button type="button" className="back linkbtn" onClick={volver}>
        ← Volver al producto
      </button>
      <h1>Editar publicación</h1>

      <ProductForm
        initial={productToFormValues(current)}
        submitLabel="Guardar cambios"
        onDirtyChange={setDirty}
        onSubmit={async (body) => {
          try {
            await useProductStore.getState().update(id, body);
          } catch (e) {
            if (e instanceof ApiError && e.status === 403) {
              notify('No puedes editar esta publicación.');
              router.replace(`/producto/${id}`);
              return;
            }
            throw e; // el formulario muestra los errores bajo cada campo
          }
          setDirty(false);
          notify('Cambios guardados');
          router.push(`/producto/${id}`);
        }}
      />

      <ConfirmDialog
        open={confirmarSalida}
        destructive
        title="¿Salir sin guardar?"
        message="Tienes cambios sin guardar. Si sales ahora, se perderán."
        confirmLabel="Salir sin guardar"
        cancelLabel="Seguir editando"
        onConfirm={() => router.push(`/producto/${id}`)}
        onCancel={() => setConfirmarSalida(false)}
      />
    </main>
  );
}
