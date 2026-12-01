'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Avatar } from '@/components/Avatar';
import { Alert, TextAreaField } from '@/components/Form';
import { Pagination } from '@/components/Pagination';
import { moderationApi, type UserProfile } from '@/lib/api';
import { fecha } from '@/lib/format';
import { notify } from '@/lib/toast';
import { errorMessage } from '@/stores/productStore';
import { useSession } from '@/stores/sessionStore';

const POR_PAGINA = 10;
const MAX_MOTIVO = 300;

/** HU-19 · Solicitudes de verificación de identidad pendientes (MODERATOR y ADMIN). */
export function VerificacionesView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { token } = useSession();
  const pagina = Number(searchParams.get('page')) || 1;

  const [solicitudes, setSolicitudes] = useState<UserProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    if (!token) return;
    moderationApi
      .pending(token, { limit: POR_PAGINA, skip: (pagina - 1) * POR_PAGINA })
      .then((respuesta) => {
        setSolicitudes(respuesta.data);
        setTotal(respuesta.total);
        setError('');
      })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setCargando(false));
  }, [token, pagina, recarga]);

  function irA(nuevaPagina: number) {
    setCargando(true);
    router.push(nuevaPagina > 1 ? `${pathname}?page=${nuevaPagina}` : pathname);
  }

  function handleResuelta() {
    setCargando(true);
    setRecarga((n) => n + 1);
  }

  return (
    <main id="contenido" className="view on wrap">
      <div className="sechead">
        <h1>Verificaciones</h1>
        {!cargando && <span className="count">{total === 1 ? '1 pendiente' : `${total} pendientes`}</span>}
      </div>
      <p className="mu">Al aprobar, la cuenta queda verificada. Al rechazar, la persona ve el motivo y puede volver a solicitarla.</p>

      {error && <Alert tone="error">{error}</Alert>}
      {cargando && <div className="page-loading" role="status" aria-label="Cargando" />}

      {!cargando && !error && solicitudes.length === 0 && (
        <div className="empty">
          <h2>Todo al día</h2>
          <p className="mu">No hay solicitudes de verificación pendientes.</p>
        </div>
      )}

      <ul className="ul vlist" data-testid="verificaciones-pendientes">
        {solicitudes.map((u) => (
          <FilaSolicitud key={u.id} solicitante={u} onResuelta={handleResuelta} />
        ))}
      </ul>

      {total > 0 && <Pagination page={pagina} total={total} limit={POR_PAGINA} onChange={irA} />}
    </main>
  );
}

function FilaSolicitud({ solicitante, onResuelta }: { solicitante: UserProfile; onResuelta: () => void }) {
  const { token, user } = useSession();
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const esMia = solicitante.id === user?.id;
  const pedida = solicitante.verificationRequestedAt ?? solicitante.updatedAt;

  async function resolver(aprobar: boolean) {
    if (!token) return;
    if (!aprobar && !motivo.trim()) {
      setErrorMotivo('Escribe el motivo del rechazo.');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await moderationApi.resolve(token, solicitante.id, aprobar, aprobar ? undefined : motivo.trim());
      notify(aprobar ? `Verificación de ${solicitante.fullName} aprobada` : `Verificación de ${solicitante.fullName} rechazada`);
      onResuelta();
    } catch (e) {
      setError(errorMessage(e));
      setEnviando(false);
    }
  }

  return (
    <li className="vreq" data-testid={`verificacion-${solicitante.id}`}>
      <div className="who">
        <Avatar name={solicitante.fullName} photoUrl={solicitante.photoUrl} avatar={solicitante.avatar} />
        <div>
          <b>{solicitante.fullName}</b>
          <span>{solicitante.email}</span>
          {pedida && <span>Solicitada el {fecha(pedida)}</span>}
        </div>
        <span className="chip bl">En revisión</span>
      </div>
      {solicitante.info && <p className="bio">“{solicitante.info}”</p>}
      {solicitante.photoUrl && (
        <p>
          <a href={solicitante.photoUrl} target="_blank" rel="noreferrer">
            Ver foto de la persona
          </a>
        </p>
      )}

      <div className="ua">
        {esMia ? (
          <span className="mu">Esta es tu solicitud: otra persona de moderación debe resolverla.</span>
        ) : rechazando ? (
          <div className="rej">
            <TextAreaField
              label="Motivo del rechazo"
              value={motivo}
              maxLength={MAX_MOTIVO}
              rows={2}
              count={`${motivo.length}/${MAX_MOTIVO}`}
              error={errorMotivo || undefined}
              onChange={(e) => {
                setMotivo(e.target.value);
                setErrorMotivo('');
              }}
            />
            <div className="acts">
              <button type="button" className="sbtn rf" disabled={enviando} onClick={() => resolver(false)} data-testid={`confirmar-rechazo-${solicitante.id}`}>
                {enviando ? 'Rechazando…' : 'Confirmar rechazo'}
              </button>
              <button type="button" className="sbtn" disabled={enviando} onClick={() => setRechazando(false)}>
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" className="btn" disabled={enviando} onClick={() => resolver(true)} data-testid={`aprobar-${solicitante.id}`}>
              {enviando ? 'Aprobando…' : 'Aprobar'}
            </button>
            <button type="button" className="sbtn r" disabled={enviando} onClick={() => setRechazando(true)} data-testid={`rechazar-${solicitante.id}`}>
              Rechazar
            </button>
          </>
        )}
      </div>
      {error && <Alert tone="error">{error}</Alert>}
    </li>
  );
}
