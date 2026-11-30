'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Avatar } from '@/components/Avatar';
import { Alert, Field, SelectField, TextAreaField } from '@/components/Form';
import { TxChat } from '@/components/TxChat';
import { ApiError, type Transaction } from '@/lib/api';
import { ESTADO_TRANSACCION, etapaAcuerdo, fechaHora, precio } from '@/lib/format';
import { nombrePunto, SAFE_POINTS, validarEncuentro } from '@/lib/safePoints';
import { notify } from '@/lib/toast';
import { errorMessage } from '@/stores/productStore';
import { useSession } from '@/stores/sessionStore';
import { useTransactionStore } from '@/stores/transactionStore';

// Leaflet usa `window`, así que el mapa solo se carga en el navegador.
const SafeMap = dynamic(() => import('@/components/SafeMap'), {
  ssr: false,
  loading: () => <div className="page-loading" role="status" aria-label="Cargando mapa" />,
});

const PASOS = ['Solicitud', 'Punto propuesto', 'Punto aceptado', 'Completada'];
const TONO: Record<string, string> = { orange: 'o', blue: 'bl', green: 'ok2', gray: 'n' };
const MAX_MOTIVO = 300;

type Estado = 'cargando' | 'ok' | 'ajena' | 'no-existe' | 'error';

/** HU-16 · Detalle de la transacción y acuerdo de entrega. */
export function TransaccionView({ id }: { id: string }) {
  const tx = useTransactionStore((s) => s.current);
  const [estado, setEstado] = useState<Estado>('cargando');

  useEffect(() => {
    useTransactionStore
      .getState()
      .fetchById(id)
      .then(() => setEstado('ok'))
      .catch((error: unknown) => {
        const status = error instanceof ApiError ? error.status : 0;
        if (status === 403) setEstado('ajena');
        else if (status === 404 || status === 400) setEstado('no-existe');
        else setEstado('error');
      });
  }, [id]);

  return (
    <main id="contenido" className="view on wrap">
      <p className="crumbs">
        <Link href="/transacciones">← Volver a mis transacciones</Link>
      </p>

      {estado === 'cargando' && <div className="page-loading" role="status" aria-label="Cargando" />}

      {estado === 'ajena' && (
        <div className="empty" data-testid="transaccion-ajena">
          <h1>Esta transacción no es tuya</h1>
          <p className="mu">Solo el comprador y el vendedor pueden verla.</p>
          <Link className="btn" href="/transacciones">
            Ver mis transacciones
          </Link>
        </div>
      )}

      {estado === 'no-existe' && <Alert tone="info">Esta transacción no existe.</Alert>}
      {estado === 'error' && <Alert tone="error">No pudimos cargar la transacción. Inténtalo de nuevo.</Alert>}

      {estado === 'ok' && tx?.id === id && <Detalle tx={tx} />}
    </main>
  );
}

function Detalle({ tx }: { tx: Transaction }) {
  const { user } = useSession();
  const soyComprador = tx.buyerId === user?.id;
  const chip = ESTADO_TRANSACCION[tx.status];

  return (
    <div className="tx">
      <div className="receipt">
        <div className="rh">
          <span>{soyComprador ? 'TU COMPRA' : 'TU VENTA'}</span>
          <span className={`chip ${TONO[chip.tone] ?? 'n'}`} data-testid="transaccion-estado">
            {chip.label}
          </span>
        </div>

        <div className="deal">
          <span className="thumb">{tx.product?.photoUrl && <img src={tx.product.photoUrl} alt="" />}</span>
          <div>
            <Link href={`/producto/${tx.productId}`}>{tx.product?.title ?? 'Producto'}</Link>
            <div className="parties">
              <Avatar name={tx.buyer?.fullName ?? 'Comprador'} photoUrl={tx.buyer?.photoUrl} avatar={tx.buyer?.avatar} />
              <span>{soyComprador ? 'Tú compras' : `${tx.buyer?.fullName ?? 'Comprador'} compra`}</span>
              <span aria-hidden="true">⇄</span>
              <Avatar name={tx.seller?.fullName ?? 'Vendedor'} photoUrl={tx.seller?.photoUrl} avatar={tx.seller?.avatar} />
              <span>{soyComprador ? `${tx.seller?.fullName ?? 'Vendedor'} vende` : 'Tú vendes'}</span>
            </div>
          </div>
          {tx.product && <span className="chip">{precio(Number(tx.product.price))}</span>}
        </div>

        <LineaDeTiempo tx={tx} />

        {tx.message && (
          <p className="mu">
            <b>Mensaje inicial:</b> {tx.message}
          </p>
        )}

        {tx.status === 'PENDING' && <AcordarEncuentro tx={tx} />}
        {tx.status === 'AGREED_POINT' && <PuntoAcordado tx={tx} />}
      </div>

      <aside className="side">
        <TxChat tx={tx} />
        <div className="box">
          <h3>Consejos para el encuentro</h3>
          <ul>
            <li>Elijan un lugar concurrido y de día.</li>
            <li>Revisa el objeto antes de pagar o intercambiar.</li>
            <li>Confirma en Trendy solo cuando todo esté bien.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

/** Línea de tiempo: Solicitud → Punto propuesto → Punto aceptado → Completada. */
function LineaDeTiempo({ tx }: { tx: Transaction }) {
  const { user } = useSession();
  if (tx.status === 'CANCELLED') return <p className="noswap">Esta transacción fue cancelada.</p>;

  let paso = 1;
  if (tx.status === 'PENDING' && etapaAcuerdo(tx, user?.id) !== 'sin-propuesta') paso = 2;
  if (tx.status === 'AGREED_POINT') paso = 3;
  if (tx.status === 'COMPLETED') paso = 4;

  return (
    <ol className="track t4" aria-label="Estado de la transacción">
      {PASOS.map((nombre, i) => (
        <li key={nombre} className={i < paso ? 'done' : i === paso ? 'now' : ''} aria-current={i === paso ? 'step' : undefined}>
          {nombre}
        </li>
      ))}
    </ol>
  );
}

/** PENDING: proponer un punto y hora, o responder la propuesta de la otra persona. */
function AcordarEncuentro({ tx }: { tx: Transaction }) {
  const { user } = useSession();
  const etapa = etapaAcuerdo(tx, user?.id);

  if (etapa === 'esperando') {
    return (
      <div className="prop" data-testid="propuesta-enviada">
        <Alert tone="info">
          Propusiste <b>{nombrePunto(tx.safePointId ?? '')}</b> el {fechaHora(tx.scheduledTime ?? '')}. Falta que la otra persona
          responda.
        </Alert>
        <SafeMap value={tx.safePointId ?? ''} />
      </div>
    );
  }

  if (etapa === 'por-responder') return <ResponderPropuesta tx={tx} />;

  return <ProponerEncuentro />;
}

function ProponerEncuentro() {
  const [punto, setPunto] = useState('');
  const [fecha, setFecha] = useState('');
  const [errores, setErrores] = useState({ punto: '', fecha: '' });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const nuevos = validarEncuentro(punto, fecha);
    setErrores(nuevos);
    if (nuevos.punto || nuevos.fecha) return;

    setEnviando(true);
    setError('');
    try {
      await useTransactionStore.getState().proposeMeeting(punto, new Date(fecha).toISOString());
      notify('Propuesta enviada');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="prop" onSubmit={handleSubmit} noValidate data-testid="proponer-encuentro">
      <h2>Propón un punto seguro</h2>
      {error && <Alert tone="error">{error}</Alert>}
      <SelectField label="Punto seguro" value={punto} error={errores.punto || undefined} onChange={(e) => setPunto(e.target.value)}>
        <option value="">Elige un punto</option>
        {SAFE_POINTS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {p.address}
          </option>
        ))}
      </SelectField>
      <SafeMap value={punto} onPick={setPunto} />
      <Field
        label="Fecha y hora"
        type="datetime-local"
        value={fecha}
        error={errores.fecha || undefined}
        onChange={(e) => setFecha(e.target.value)}
      />
      <button className="btn" type="submit" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Enviar propuesta'}
      </button>
    </form>
  );
}

function ResponderPropuesta({ tx }: { tx: Transaction }) {
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  async function handleAceptar() {
    setEnviando(true);
    setError('');
    try {
      await useTransactionStore.getState().acceptMeeting();
      notify('¡Encuentro acordado!');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setEnviando(false);
    }
  }

  // La API no guarda el motivo del rechazo: se envía como mensaje del chat
  // para que la otra persona sepa por qué.
  async function handleRechazar(event: React.FormEvent) {
    event.preventDefault();
    if (!motivo.trim()) {
      setErrorMotivo('Cuéntale a la otra persona por qué rechazas la propuesta.');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      const store = useTransactionStore.getState();
      await store.sendMessage(`Rechacé la propuesta: ${motivo.trim()}`);
      await store.rejectMeeting();
      notify('Propuesta rechazada');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="prop" data-testid="responder-propuesta">
      <h2>Tienes una propuesta</h2>
      <p>
        <b>{nombrePunto(tx.safePointId ?? '')}</b> · {fechaHora(tx.scheduledTime ?? '')}
      </p>
      <SafeMap value={tx.safePointId ?? ''} />
      {error && <Alert tone="error">{error}</Alert>}

      {rechazando ? (
        <form onSubmit={handleRechazar} noValidate>
          <TextAreaField
            label="Motivo del rechazo"
            value={motivo}
            maxLength={MAX_MOTIVO}
            count={`${motivo.length}/${MAX_MOTIVO}`}
            error={errorMotivo || undefined}
            onChange={(e) => {
              setMotivo(e.target.value);
              setErrorMotivo('');
            }}
          />
          <div className="acts">
            <button className="btn danger" type="submit" disabled={enviando}>
              {enviando ? 'Enviando…' : 'Rechazar propuesta'}
            </button>
            <button className="btn2" type="button" onClick={() => setRechazando(false)}>
              Volver
            </button>
          </div>
        </form>
      ) : (
        <div className="acts">
          <button className="btn" type="button" disabled={enviando} onClick={handleAceptar} data-testid="aceptar-propuesta">
            Aceptar
          </button>
          <button className="btn2" type="button" onClick={() => setRechazando(true)}>
            Rechazar
          </button>
        </div>
      )}
    </div>
  );
}

/** AGREED_POINT: muestra el punto y la hora que acordaron los dos. */
function PuntoAcordado({ tx }: { tx: Transaction }) {
  return (
    <div className="prop" data-testid="encuentro-acordado">
      <div className="agreed on">
        <b>{nombrePunto(tx.safePointId ?? '')}</b> · {fechaHora(tx.scheduledTime ?? '')}
        <div className="mu">Acordado por los dos.</div>
      </div>
      <SafeMap value={tx.safePointId ?? ''} />
    </div>
  );
}
