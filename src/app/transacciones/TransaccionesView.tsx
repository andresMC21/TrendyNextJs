'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Avatar } from '@/components/Avatar';
import { Alert } from '@/components/Form';
import { Pagination } from '@/components/Pagination';
import type { Transaction, TransactionStatus } from '@/lib/api';
import { ESTADO_TRANSACCION } from '@/lib/format';
import { txNext } from '@/lib/txNext';
import { useSession } from '@/stores/sessionStore';
import { TX_POR_PAGINA, useTransactionStore } from '@/stores/transactionStore';

const FILTROS: { value: TransactionStatus | ''; label: string }[] = [
  { value: '', label: 'Todas' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'AGREED_POINT', label: 'Acordadas' },
  { value: 'COMPLETED', label: 'Completadas' },
  { value: 'CANCELLED', label: 'Canceladas' },
];
const TONO: Record<string, string> = { orange: 'o', blue: 'bl', green: 'ok2', gray: 'n' };

function leerEstado(valor: string | null): TransactionStatus | '' {
  return FILTROS.some((f) => f.value === valor) ? (valor as TransactionStatus) : '';
}

/** Mis transacciones: compras y ventas en las que participa el usuario. */
export function TransaccionesView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { token } = useSession();
  const { items, total, page, loading, error } = useTransactionStore();

  const estado = leerEstado(searchParams.get('estado'));
  const pagina = Number(searchParams.get('page')) || 1;

  // Espera a que SessionHydrator tenga el token (al recargar la página tarda un momento).
  useEffect(() => {
    if (!token) return;
    void useTransactionStore.getState().fetchList(pagina, estado);
  }, [token, pagina, estado]);

  function irA(nuevoEstado: TransactionStatus | '', nuevaPagina: number) {
    const params = new URLSearchParams();
    if (nuevoEstado) params.set('estado', nuevoEstado);
    if (nuevaPagina > 1) params.set('page', String(nuevaPagina));
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <main id="contenido" className="view on wrap">
      <div className="sechead">
        <h1>Mis transacciones</h1>
      </div>

      <div className="txtabs" role="group" aria-label="Filtrar por estado">
        {FILTROS.map((f) => (
          <button key={f.value} type="button" aria-pressed={f.value === estado} onClick={() => irA(f.value, 1)}>
            {f.label}
          </button>
        ))}
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {loading && items.length === 0 && <div className="page-loading" role="status" aria-label="Cargando" />}

      {!loading && !error && items.length === 0 && (
        <div className="empty">
          <p>{estado ? 'No tienes transacciones en este estado.' : 'Todavía no tienes transacciones.'}</p>
          <Link className="btn" href="/explorar">
            Explorar productos
          </Link>
        </div>
      )}

      <ul className="txl" data-testid="transacciones-lista">
        {items.map((tx) => (
          <FilaTransaccion key={tx.id} tx={tx} />
        ))}
      </ul>

      {total > 0 && <Pagination page={page} total={total} limit={TX_POR_PAGINA} onChange={(p) => irA(estado, p)} />}
    </main>
  );
}

function FilaTransaccion({ tx }: { tx: Transaction }) {
  const { user } = useSession();
  const soyComprador = tx.buyerId === user?.id;
  const contraparte = soyComprador ? tx.seller : tx.buyer;
  const nombre = contraparte?.fullName ?? 'Otro usuario';
  const chip = ESTADO_TRANSACCION[tx.status];
  const siguiente = txNext(tx, user?.id);

  return (
    <li data-testid="transaccion">
      <Link className={`txi${siguiente?.urgent ? ' todo' : ''}`} href={`/transacciones/${tx.id}`}>
        {tx.product?.photoUrl ? <img src={tx.product.photoUrl} alt="" /> : <span className="noimg" />}
        <div>
          <div className="t">
            <strong>{tx.product?.title ?? 'Producto'}</strong>
            <span className={`chip ${TONO[chip.tone] ?? 'n'}`}>{chip.label}</span>
          </div>
          <div className="who">
            <Avatar name={nombre} photoUrl={contraparte?.photoUrl} avatar={contraparte?.avatar} />
            <span data-testid="rol-transaccion">
              {soyComprador ? 'Compras a' : 'Vendes a'} {nombre}
            </span>
          </div>
          <div className={`nx${siguiente?.urgent ? ' me' : ''}`}>{siguiente ? siguiente.label : 'Sin pasos pendientes'}</div>
        </div>
      </Link>
    </li>
  );
}
