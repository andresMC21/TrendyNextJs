'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Avatar } from '@/components/Avatar';
import { Alert } from '@/components/Form';
import { ProductGrid } from '@/components/ProductGrid';
import { ApiError, productApi, userApi, type Product, type PublicProfile } from '@/lib/api';
import { fecha } from '@/lib/format';
import { useSession } from '@/stores/sessionStore';

type Estado =
  | { tipo: 'cargando' }
  | { tipo: 'error'; status: number; mensaje: string }
  | { tipo: 'ok'; perfil: PublicProfile; productos: Product[] };

export function PerfilPublicoView({ id }: { id: string }) {
  const router = useRouter();
  const { user, token } = useSession();
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' });

  useEffect(() => {
    if (!token) return;
    if (user?.id === id) {
      router.replace('/perfil'); // el propio usuario va a su perfil privado
      return;
    }
    let vivo = true;
    // El perfil público NO trae productos: se piden aparte con sellerId.
    Promise.all([userApi.publicProfile(token, id), productApi.feed({ sellerId: id, limit: 12 })])
      .then(([perfil, feed]) => vivo && setEstado({ tipo: 'ok', perfil, productos: feed.items }))
      .catch((e) => {
        if (!vivo) return;
        const status = e instanceof ApiError ? e.status : 0;
        setEstado({ tipo: 'error', status, mensaje: e instanceof ApiError ? e.messages[0] : 'No pudimos cargar el perfil.' });
      });
    return () => {
      vivo = false;
    };
  }, [id, token, user?.id, router]);

  if (estado.tipo === 'cargando') return <div className="page-loading" role="status" aria-label="Cargando" />;

  if (estado.tipo === 'error') {
    return (
      <main id="contenido" className="view on wrap">
        {estado.status === 404 ? (
          <div className="empty">
            <h1>Este usuario no existe</h1>
            <Link className="btn" href="/explorar">
              Volver a explorar
            </Link>
          </div>
        ) : (
          <Alert tone="error">{estado.mensaje}</Alert>
        )}
      </main>
    );
  }

  const { perfil, productos } = estado;
  return (
    <main id="contenido" className="view on wrap">
      <section className="pubhead">
        <Avatar name={perfil.fullName} photoUrl={perfil.photoUrl} avatar={perfil.avatar} large />
        <div>
          <h1 data-testid="perfil-publico-nombre">{perfil.fullName}</h1>
          {perfil.verificationStatus === 'VERIFIED' && (
            <span className="chip g" data-testid="insignia-verificado">
              ✓ Identidad verificada
            </span>
          )}
          <p className="facts">
            <span>
              <b>{perfil.reviewsCount > 0 ? perfil.ratingAverage.toFixed(1) : '—'}</b> ★ ({perfil.reviewsCount} reseñas)
            </span>
            <span>Miembro desde {fecha(perfil.memberSince)}</span>
          </p>
          {perfil.info && <p>{perfil.info}</p>}
        </div>
      </section>

      <div className="sechead">
        <h2>Publicaciones activas</h2>
      </div>
      <ProductGrid items={productos} empty={<p>Este usuario no tiene publicaciones activas.</p>} />

      <div className="sechead" style={{ marginTop: 32 }}>
        <h2>Reseñas</h2>
      </div>
      {perfil.recentReviews.length === 0 ? (
        <p>Todavía no tiene reseñas.</p>
      ) : (
        <div data-testid="resenas">
          {perfil.recentReviews.map((r, i) => (
            <div key={`${r.createdAt}-${i}`} className="rv">
              <div className="h">
                <Avatar name={r.reviewerName} />
                <b>{r.reviewerName}</b>
                <span className="stars" aria-label={`${r.rating} de 5`}>
                  {'★'.repeat(r.rating)}
                  {'☆'.repeat(5 - r.rating)}
                </span>
              </div>
              {r.comment && <p>{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
