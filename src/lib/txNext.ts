import type { Transaction } from '@/lib/api';
import { etapaAcuerdo } from '@/lib/format';

export type NextStep = { label: string; href: string; urgent: boolean } | null;

/** Siguiente paso pendiente de una transacción para el usuario dado (null si ya terminó). */
export function txNext(tx: Transaction, userId: string | undefined): NextStep {
  const href = `/transacciones/${tx.id}`;
  if (tx.status === 'COMPLETED' || tx.status === 'CANCELLED') return null;

  if (tx.status === 'PENDING') {
    const etapa = etapaAcuerdo(tx, userId);
    if (etapa === 'por-responder') return { label: 'Responde la propuesta de punto seguro', href, urgent: true };
    if (etapa === 'esperando') return { label: 'Esperando que respondan tu propuesta', href, urgent: false };
    return { label: 'Propón un punto seguro y una hora', href, urgent: true };
  }

  // AGREED_POINT: falta que cada parte confirme el intercambio
  const soyVendedor = tx.sellerId === userId;
  const yaConfirme = soyVendedor ? Boolean(tx.sellerConfirmedAt) : Boolean(tx.buyerConfirmedAt);
  if (!yaConfirme) {
    return { label: soyVendedor ? 'Confirma que ya entregaste el producto' : 'Confirma que ya recibiste el producto', href, urgent: true };
  }
  return { label: 'Esperando la confirmación de la otra persona', href, urgent: false };
}

/** Primera transacción que requiere atención del usuario (las urgentes primero). */
export function firstPending(txs: Transaction[], userId: string | undefined) {
  const withStep = txs.map((tx) => ({ tx, step: txNext(tx, userId) })).filter((x) => x.step !== null);
  return withStep.find((x) => x.step?.urgent) ?? withStep[0] ?? null;
}
