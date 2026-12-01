'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Alert } from '@/components/Form';
import { Pagination } from '@/components/Pagination';
import { RetirarPublicacion } from '@/components/RetirarPublicacion';
import { nombreBarrio } from '@/lib/barrios';
import { ESTADO_PRODUCTO, precio } from '@/lib/format';
import { paginate } from '@/lib/paginate';
import { useProductStore } from '@/stores/productStore';
import { useSession } from '@/stores/sessionStore';

const POR_PAGINA = 6;
const TONO: Record<string, string> = { green: 'g', orange: 'o', gray: 'n' };

export function MisPublicacionesView() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const { token } = useSession();
  const { mine, loading, error } = useProductStore();

  // Espera a que SessionHydrator tenga el token (al recargar la página tarda un momento).
  useEffect(() => {
    if (!token) return;
    void useProductStore.getState().fetchMine();
  }, [token]);

  // paginate() corrige la página sola si al retirar queda vacía la última.
  const pagina = paginate(mine, Number(sp.get('page')) || 1, POR_PAGINA);

  const irA = (p: number) => router.push(p === 1 ? pathname : `${pathname}?page=${p}`);

  return (
    <main id="contenido" className="view on wrap">
      <div className="sechead">
        <h1>Mis publicaciones</h1>
        <Link className="btn" href="/publicar">
          Publicar producto
        </Link>
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {loading && mine.length === 0 && <div className="myit skelrow" aria-busy="true" />}

      {!loading && !error && mine.length === 0 && (
        <div className="empty">
          <p>Aún no tienes publicaciones.</p>
          <Link className="btn2" href="/publicar">
            Publica tu primer producto
          </Link>
        </div>
      )}

      <ul className="mylist" data-testid="mis-publicaciones">
        {pagina.items.map((p) => {
          const status = p.status ?? 'AVAILABLE';
          const estado = ESTADO_PRODUCTO[status] ?? { label: status, tone: 'gray' };
          return (
            <li key={p.id} className="myit" data-testid="mi-publicacion">
              {p.photoUrl ? <img src={p.photoUrl} alt="" /> : <span className="noimg" />}
              <div>
                <div className="t">
                  <Link href={`/producto/${p.id}`}>{p.title}</Link>
                  <span className={`chip ${TONO[estado.tone] ?? 'n'}`}>{estado.label}</span>
                </div>
                <div className="m">
                  {precio(p.price)} · {nombreBarrio(p.neighborhoodId)}
                </div>
              </div>
              <div className="ac">
                <Link className="btn2" href={`/editar/${p.id}`}>
                  Editar
                </Link>
                <RetirarPublicacion product={p} onRemoved={() => undefined} />
              </div>
            </li>
          );
        })}
      </ul>

      {pagina.total > 0 && <Pagination page={pagina.current} total={pagina.total} limit={POR_PAGINA} onChange={irA} />}
    </main>
  );
}
