'use client';

import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/Avatar';
import type { Transaction } from '@/lib/api';
import { errorMessage } from '@/stores/productStore';
import { useSession } from '@/stores/sessionStore';
import { useTransactionStore } from '@/stores/transactionStore';

/** Límite de la API (MaxLength en el DTO del mensaje). */
export const MAX_CHAT = 500;

const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });

/** Chat entre comprador y vendedor. Pide mensajes nuevos cada 5 segundos. */
export function TxChat({ tx }: { tx: Transaction }) {
  const { user } = useSession();
  const messages = useTransactionStore((s) => s.messages);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const lista = useRef<HTMLDivElement>(null);

  const cerrada = tx.status === 'CANCELLED';
  const soyComprador = tx.buyerId === user?.id;
  const otro = soyComprador ? tx.seller : tx.buyer;

  // Polling del chat: se detiene al salir de la página.
  useEffect(() => {
    const store = useTransactionStore.getState();
    store.startPolling(tx.id);
    return () => store.stopPolling();
  }, [tx.id]);

  // Scroll automático al último mensaje.
  useEffect(() => {
    if (lista.current) lista.current.scrollTop = lista.current.scrollHeight;
  }, [messages.length]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const body = texto.trim();
    if (!body) {
      setError('Escribe un mensaje.');
      return;
    }
    if (body.length > MAX_CHAT) {
      setError(`El mensaje no puede tener más de ${MAX_CHAT} caracteres.`);
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await useTransactionStore.getState().sendMessage(body);
      setTexto('');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="chat" aria-label="Conversación">
      <header className="chead">
        <Avatar name={otro?.fullName ?? 'Otro usuario'} photoUrl={otro?.photoUrl} avatar={otro?.avatar} />
        <b>{otro?.fullName ?? 'Otro usuario'}</b>
      </header>

      <div className="cbody" ref={lista} role="log" aria-live="polite" data-testid="chat-mensajes">
        {messages.length === 0 && <p className="sys">Aún no hay mensajes. ¡Saluda!</p>}
        {messages.map((m) => {
          const mio = m.senderId === user?.id;
          return (
            <div key={m.id} className={`mrow last${mio ? ' me' : ''}`}>
              <div className="bub">
                {m.body}
                <span className="tm">{hora(m.createdAt)}</span>
              </div>
            </div>
          );
        })}
      </div>

      {cerrada ? (
        <p className="sys">Esta transacción ya no recibe mensajes.</p>
      ) : (
        <form className="compose" onSubmit={handleSubmit} noValidate>
          <textarea
            rows={1}
            placeholder="Escribe un mensaje…"
            aria-label="Escribe un mensaje"
            maxLength={MAX_CHAT}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setError('');
            }}
          />
          <button type="submit" aria-label="Enviar" disabled={enviando} data-testid="enviar-mensaje">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </form>
      )}
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
