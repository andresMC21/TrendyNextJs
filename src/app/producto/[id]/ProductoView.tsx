'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Avatar } from '@/components/Avatar';
import { Alert } from '@/components/Form';
import { Heart, PriceTag } from '@/components/PriceTag';
import { RetirarPublicacion } from '@/components/RetirarPublicacion';
import { ApiError, productApi, transactionApi, type ProductDetail } from '@/lib/api';
import { barrio, CATEGORIA, CONDICION, ESTADO_PRODUCTO, fecha, precio } from '@/lib/format';
import { notify } from '@/lib/toast';
import { useFavoritos } from '@/lib/useFavoritos';
import { useProductStore } from '@/stores/productStore';
import { useSession } from '@/stores/sessionStore';

const MAX_MENSAJE = 500;
const TONO: Record<string, string> = { green: 'g', orange: 'o', gray: 'n' };

type Estado = 'cargando' | 'ok' | 'no-existe' | 'error';

/** HU-11 · Detalle de producto. */
export function ProductoView({ id }: { id: string }) {
  const producto = useProductStore((s) => s.current);
  const [estado, setEstado] = useState<Estado>('cargando');

  useEffect(() => {
    useProductStore
      .getState()
      .fetchById(id)
      .then(() => setEstado('ok'))
      .catch((error: unknown) => {
        const status = error instanceof ApiError ? error.status : 0;
        setEstado(status === 404 || status === 400 ? 'no-existe' : 'error');
      });
  }, [id]);

  return (
    <main id="contenido" className="view on wrap">
      <p className="crumbs">
        <Link href="/explorar">← Volver a las publicaciones</Link>
      </p>

      {estado === 'cargando' && <div className="page-loading" role="status" aria-label="Cargando" />}

      {estado === 'no-existe' && (
        <div className="empty">
          <h1>Este producto no existe o ya no está publicado</h1>
          <Link className="btn" href="/explorar">
            Ver otras publicaciones
          </Link>
        </div>
      )}

      {estado === 'error' && <Alert tone="error">No pudimos cargar el producto. Inténtalo de nuevo en un momento.</Alert>}

      {estado === 'ok' && producto?.id === id && <Detalle producto={producto} />}
    </main>
  );
}

function Detalle({ producto }: { producto: ProductDetail }) {
  const { user, loading } = useSession();
  const soyDueno = user?.id === producto.seller.id;
  const chip = ESTADO_PRODUCTO[producto.status] ?? { label: producto.status, tone: 'gray' };

  return (
    <>
      <div className="pd">
        <div className="gal">
          <PriceTag price={producto.price} className="bigtag" big />
          <div className="zoomwrap">
            {producto.photoUrl ? <img src={producto.photoUrl} alt={producto.title} /> : <span className="noph">Sin fotografía</span>}
          </div>
        </div>

        <div className="pinfo">
          <span className="mu">{CATEGORIA[producto.category] ?? producto.category}</span>
          <h1 data-testid="producto-titulo">{producto.title}</h1>
          <p className="price" data-testid="producto-precio">
            {precio(Number(producto.price))}
          </p>

          <div className="chips">
            <span className={`chip ${TONO[chip.tone] ?? 'n'}`}>{chip.label}</span>
            {producto.acceptsBarter && <span className="chip o">Acepta trueque</span>}
            <span className="chip n">{CONDICION[producto.condition] ?? producto.condition}</span>
            <span className="chip n">{barrio(producto.neighborhoodId)}</span>
          </div>

          <p className="stats">
            {producto.favoritesCount} lo guardaron · Publicado el {fecha(producto.createdAt)}
          </p>

          <div className="seller" data-testid="producto-vendedor">
            <Avatar name={producto.seller.fullName} />
            <div>
              <Link href={soyDueno ? '/perfil' : `/usuario/${producto.seller.id}`}>{producto.seller.fullName}</Link>
              <div className="mu">
                {producto.seller.reviewsCount > 0
                  ? `${Number(producto.seller.ratingAverage).toFixed(1)} de 5 · ${producto.seller.reviewsCount} reseñas`
                  : 'Sin calificaciones todavía'}
              </div>
            </div>
          </div>

          {!loading && soyDueno && <AccionesDueno producto={producto} />}
          {!loading && !soyDueno && user && <IniciarIntercambio producto={producto} />}
          {!loading && !user && (
            <p className="noswap">
              <Link href={`/ingresar?next=/producto/${producto.id}`}>Ingresa a tu cuenta</Link> para iniciar un intercambio o
              guardarlo en favoritos.
            </p>
          )}
        </div>
      </div>

      <div className="desc">
        <h2>Descripción</h2>
        <p className="mu">{producto.description}</p>
      </div>
    </>
  );
}

/** El dueño puede editar o retirar su publicación mientras esté disponible. */
function AccionesDueno({ producto }: { producto: ProductDetail }) {
  const router = useRouter();

  if (producto.status !== 'AVAILABLE') {
    return (
      <p className="noswap">
        {producto.status === 'RESERVED'
          ? 'Está reservada en una transacción. Para retirarla, primero cancela la transacción.'
          : 'Esta publicación ya no está disponible.'}
      </p>
    );
  }

  // Recarga sin vaciar `current` (fetchById lo pone en null y la página parpadearía).
  function handleConflict(mensaje: string) {
    notify(mensaje);
    productApi
      .get(producto.id)
      .then((actual) => useProductStore.setState({ current: actual }))
      .catch(() => undefined);
  }

  return (
    <div className="acts">
      <Link className="btn2" href={`/editar/${producto.id}`}>
        Editar publicación
      </Link>
      <RetirarPublicacion product={producto} onRemoved={() => router.push('/mis-publicaciones')} onConflict={handleConflict} />
    </div>
  );
}

/** HU-15 · Botón «Iniciar intercambio»: crea la transacción y lleva a su detalle. */
function IniciarIntercambio({ producto }: { producto: ProductDetail }) {
  const router = useRouter();
  const { token } = useSession();
  const { isFavorite, toggle } = useFavoritos();
  const [abierto, setAbierto] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const disponible = producto.status === 'AVAILABLE';
  const favorito = isFavorite(producto.id);

  async function handleEnviar() {
    if (!token) return;
    setEnviando(true);
    setError('');
    try {
      const transaccion = await transactionApi.create(token, producto.id, mensaje.trim() || undefined);
      notify('Solicitud enviada · ahora acuerden el encuentro');
      router.push(`/transacciones/${transaccion.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.messages[0] : 'No pudimos iniciar el intercambio. Inténtalo de nuevo.');
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="acts">
        <button className="btn" type="button" disabled={!disponible} onClick={() => setAbierto(true)} data-testid="iniciar-intercambio">
          Iniciar intercambio
        </button>
        <button
          className="fav big"
          type="button"
          aria-pressed={favorito}
          aria-label={favorito ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          onClick={() => void toggle(producto.id, producto)}
          data-testid="boton-favorito"
        >
          <Heart />
        </button>
      </div>

      {!disponible && <p className="noswap">Este producto ya no está disponible para iniciar un intercambio.</p>}

      {abierto && (
        <div className="panel on">
          <h2>Iniciar intercambio</h2>
          {error && <Alert tone="error">{error}</Alert>}
          <label className="plabel" htmlFor="mensaje">
            Mensaje para {producto.seller.fullName} <span className="mu">(opcional)</span>
          </label>
          <textarea
            id="mensaje"
            maxLength={MAX_MENSAJE}
            value={mensaje}
            onChange={(event) => setMensaje(event.target.value)}
            placeholder="Hola, me interesa. ¿Podemos vernos esta semana?"
          />
          <p className="mu">
            {mensaje.length}/{MAX_MENSAJE}
          </p>
          <div className="acts">
            <button className="btn" type="button" disabled={enviando} onClick={handleEnviar} data-testid="enviar-solicitud">
              {enviando ? 'Enviando…' : 'Enviar solicitud'}
            </button>
            <button className="ghost" type="button" onClick={() => setAbierto(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
