import { describe, expect, it } from 'vitest';
import { paginate } from '@/lib/paginate';

const nums = Array.from({ length: 14 }, (_, i) => i + 1);

describe('paginate', () => {
  it('devuelve la página pedida', () => {
    const r = paginate(nums, 2, 6);
    expect(r.items).toEqual([7, 8, 9, 10, 11, 12]);
    expect(r).toMatchObject({ current: 2, totalPages: 3, total: 14 });
  });

  it('la última página puede traer menos elementos', () => {
    expect(paginate(nums, 3, 6).items).toEqual([13, 14]);
  });

  it('ajusta una página fuera de rango (p. ej. tras retirar el último de la página)', () => {
    expect(paginate(nums, 9, 6).current).toBe(3);
    expect(paginate(nums, 0, 6).current).toBe(1);
  });

  it('un arreglo vacío tiene una página y ningún elemento', () => {
    expect(paginate([], 1, 6)).toEqual({ items: [], current: 1, totalPages: 1, total: 0 });
  });
});
