'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { SelectField } from '@/components/Form';
import { ProductGrid } from '@/components/ProductGrid';
import { transactionApi, type Transaction } from '@/lib/api';
import { BARRIOS } from '@/lib/barrios';
import { firstPending } from '@/lib/txNext';
import { useProductStore } from '@/stores/productStore';
import { useSession } from '@/stores/sessionStore';

const BARRIO_KEY = 'trendy.barrio';
const BARRIO_EVENT = 'trendy:barrio';

// localStorage se lee como "store externo": en el servidor devuelve '' y en el navegador el valor guardado.
function subscribeBarrio(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(BARRIO_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(BARRIO_EVENT, onChange);
  };
}
function readBarrio(): string {
  try {
    return window.localStorage.getItem(BARRIO_KEY) ?? '';
  } catch {
    return '';
  }
}

export function InicioView() {
  const { user, token } = useSession();
  const { items, loading, error } = useProductStore();
  const barrioId = useSyncExternalStore(subscribeBarrio, readBarrio, () => '');
  const [txs, setTxs] = useState<Transaction[] | null>(null);

  useEffect(() => {
    void useProductStore.getState().fetchList({ neighborhoodId: barrioId || undefined }, 1);
  }, [barrioId]);

  useEffect(() => {
    if (!token) return;
    let vivo = true;
    transactionApi
      .list(token)
      .then((list) => vivo && setTxs(list))
      .catch(() => vivo && setTxs([]));
    return () => {
      vivo = false;
    };
  }, [token]);

  const cambiarBarrio = (id: string) => {
    try {
      window.localStorage.setItem(BARRIO_KEY, id);
    } catch {
      /* sin almacenamiento: no se recuerda el barrio */
    }
    window.dispatchEvent(new Event(BARRIO_EVENT));
  };

  if (!user) return null;
  const pending = txs ? firstPending(txs, user.id) : null;

  return (
    <main id="contenido" className="view on wrap">
      <h1>Hola, {user.fullName.split(' ')[0]}</h1>

      {pending && pending.step && (
        <Link className="pend" href={pending.step.href} data-testid="proximo-paso">
          {pending.tx.product?.photoUrl && <img src={pending.tx.product.photoUrl} alt="" />}
          <div>
            <b>{pending.tx.product?.title ?? 'Tu intercambio'}</b>
            <span>{pending.step.label}</span>
          </div>
          <span className="go">Continuar →</span>
        </Link>
      )}

      <div className="sechead" style={{ marginTop: 28 }}>
        <h2>{barrioId ? 'Productos en tu barrio' : 'Publicaciones recientes'}</h2>
        <SelectField label="Barrio" value={barrioId} onChange={(e) => cambiarBarrio(e.target.value)}>
          <option value="">Todos los barrios</option>
          {BARRIOS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.nombre}
            </option>
          ))}
        </SelectField>
      </div>

      <ProductGrid
        items={items}
        loading={loading}
        error={error}
        empty={
          <>
            <p>Aún no hay productos en este barrio.</p>
            <Link className="btn2" href="/publicar">
              Publica el primero
            </Link>
          </>
        }
      />
    </main>
  );
}
