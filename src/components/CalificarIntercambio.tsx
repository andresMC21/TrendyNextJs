'use client';

import { useEffect, useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Alert, TextAreaField } from '@/components/Form';
import type { Transaction } from '@/lib/api';
import { notify } from '@/lib/toast';
import { errorMessage } from '@/stores/productStore';
import { useSession } from '@/stores/sessionStore';
import { useTransactionStore } from '@/stores/transactionStore';

/** Límite de la API (MaxLength en el DTO de la reseña). */
export const MAX_COMENTARIO = 1000;
const ETIQUETAS = ['', 'Muy mala', 'Mala', 'Regular', 'Buena', 'Excelente'];

/** HU-18 · Calificar a la otra persona cuando la transacción está completada. */
export function CalificarIntercambio({ tx }: { tx: Transaction }) {
  const { user } = useSession();
  const review = useTransactionStore((s) => s.review);
  const [editando, setEditando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState('');

  const soyComprador = tx.buyerId === user?.id;
  const otro = (soyComprador ? tx.seller?.fullName : tx.buyer?.fullName) ?? 'la otra persona';

  useEffect(() => {
    useTransactionStore
      .getState()
      .fetchReview()
      .catch(() => setError('No pudimos cargar tu calificación.'));
  }, [tx.id]);

  async function handleBorrar() {
    try {
      await useTransactionStore.getState().deleteReview();
      setBorrando(false);
      notify('Borraste tu calificación');
    } catch (e) {
      setBorrando(false);
      setError(errorMessage(e));
    }
  }

  if (tx.status !== 'COMPLETED') return null;

  return (
    <section aria-labelledby="calificar-titulo" data-testid="calificar">
      <h2 id="calificar-titulo">Califica a {otro}</h2>
      {error && <Alert tone="error">{error}</Alert>}

      {review && !editando ? (
        <div className="rev" data-testid="mi-calificacion">
          <p>
            <span className="stars" aria-label={`${review.rating} de 5 estrellas`}>{'★'.repeat(review.rating) + '☆'.repeat(5 - review.rating)}</span>{' '}
            {ETIQUETAS[review.rating]}
          </p>
          {review.comment && <p>“{review.comment}”</p>}
          <div className="acts">
            <button className="btn2" type="button" onClick={() => setEditando(true)}>
              Editar
            </button>
            <button className="ghost" type="button" onClick={() => setBorrando(true)}>
              Eliminar
            </button>
          </div>
        </div>
      ) : (
        <FormularioCalificacion
          key={review?.id ?? 'nueva'}
          inicialRating={review?.rating ?? 0}
          inicialComentario={review?.comment ?? ''}
          onGuardado={() => setEditando(false)}
          onCancelar={review ? () => setEditando(false) : undefined}
        />
      )}

      <ConfirmDialog
        open={borrando}
        title="¿Eliminar tu calificación?"
        message="La reputación de la otra persona se recalculará."
        confirmLabel="Sí, eliminar"
        destructive
        onConfirm={handleBorrar}
        onCancel={() => setBorrando(false)}
      />
    </section>
  );
}

type FormularioProps = {
  inicialRating: number;
  inicialComentario: string;
  onGuardado: () => void;
  onCancelar?: () => void;
};

export function FormularioCalificacion({ inicialRating, inicialComentario, onGuardado, onCancelar }: FormularioProps) {
  const [rating, setRating] = useState(inicialRating);
  const [comentario, setComentario] = useState(inicialComentario);
  const [errorRating, setErrorRating] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (rating < 1 || rating > 5) {
      setErrorRating('Elige de 1 a 5 estrellas.');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await useTransactionStore.getState().saveReview(rating, comentario);
      notify('¡Gracias por calificar!');
      onGuardado();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate data-testid="form-calificacion">
      {error && <Alert tone="error">{error}</Alert>}
      <fieldset className={`fld${errorRating ? ' err' : ''}`}>
        <legend>Calificación</legend>
        <div className="stars-input">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
              aria-pressed={rating === n}
              onClick={() => {
                setRating(n);
                setErrorRating('');
              }}
            >
              {n <= rating ? '★' : '☆'}
            </button>
          ))}
          {rating > 0 && <span className="mu">{ETIQUETAS[rating]}</span>}
        </div>
        {errorRating && (
          <span className="hint" role="alert">
            {errorRating}
          </span>
        )}
      </fieldset>

      <TextAreaField
        label="Comentario (opcional)"
        value={comentario}
        maxLength={MAX_COMENTARIO}
        count={`${comentario.length}/${MAX_COMENTARIO}`}
        onChange={(e) => setComentario(e.target.value)}
      />

      <div className="acts">
        <button className="btn" type="submit" disabled={enviando} data-testid="enviar-calificacion">
          {enviando ? 'Guardando…' : 'Guardar calificación'}
        </button>
        {onCancelar && (
          <button className="btn2" type="button" onClick={onCancelar}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
