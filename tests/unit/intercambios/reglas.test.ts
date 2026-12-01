import { describe, expect, it } from 'vitest';
import { validarEncuentro } from '@/lib/safePoints';
import { txNext } from '@/lib/txNext';
import { makeTransaction } from '../../helpers';

const AHORA = new Date('2030-01-01T12:00:00');

describe('validarEncuentro', () => {
  it('exige elegir un punto seguro de la lista', () => {
    expect(validarEncuentro('', '2030-01-02T10:00', AHORA).punto).toBe('Elige un punto seguro.');
    expect(validarEncuentro('no-existe', '2030-01-02T10:00', AHORA).punto).toBe('Elige un punto seguro.');
  });

  it('rechaza una fecha vacía o pasada', () => {
    expect(validarEncuentro('cai-granada', '', AHORA).fecha).toBe('Elige la fecha y la hora del encuentro.');
    expect(validarEncuentro('cai-granada', '2029-12-31T10:00', AHORA).fecha).toBe('La fecha debe ser futura.');
  });

  it('acepta un punto válido con fecha futura', () => {
    expect(validarEncuentro('cai-granada', '2030-01-02T10:00', AHORA)).toEqual({ punto: '', fecha: '' });
  });
});

describe('txNext · punto acordado', () => {
  it('el vendedor que no ha confirmado debe confirmar la entrega', () => {
    const paso = txNext(makeTransaction({ status: 'AGREED_POINT' }), 's1');
    expect(paso).toMatchObject({ label: 'Confirma que ya entregaste el producto', urgent: true });
  });

  it('quien ya confirmó espera a la otra persona', () => {
    const paso = txNext(makeTransaction({ status: 'AGREED_POINT', buyerConfirmedAt: '2030-01-01' }), 'b1');
    expect(paso).toMatchObject({ label: 'Esperando la confirmación de la otra persona', urgent: false });
  });
});
