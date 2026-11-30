import { describe, expect, it } from 'vitest';
import type { Transaction } from '@/lib/api';
import { txNext } from '@/lib/txNext';

const tx = (extra: Partial<Transaction>) => ({ id: 't1', status: 'PENDING', sellerId: 'vendedor', buyerId: 'comprador', ...extra }) as Transaction;

describe('txNext', () => {
  it('pendiente sin propuesta: hay que proponer un punto seguro', () => {
    expect(txNext(tx({}), 'comprador')?.label).toMatch(/Propón/);
  });

  it('la propuesta es mía: espero la respuesta (no es urgente)', () => {
    const r = txNext(tx({ safePointId: 's', scheduledTime: '2026-12-01T10:00:00Z', proposedById: 'comprador' }), 'comprador');
    expect(r?.urgent).toBe(false);
  });

  it('la propuesta es de la otra persona: debo responder', () => {
    const r = txNext(tx({ safePointId: 's', scheduledTime: '2026-12-01T10:00:00Z', proposedById: 'vendedor' }), 'comprador');
    expect(r).toMatchObject({ urgent: true, href: '/transacciones/t1' });
  });

  it('completada o cancelada: no hay siguiente paso', () => {
    expect(txNext(tx({ status: 'COMPLETED' }), 'comprador')).toBeNull();
    expect(txNext(tx({ status: 'CANCELLED' }), 'comprador')).toBeNull();
  });
});
