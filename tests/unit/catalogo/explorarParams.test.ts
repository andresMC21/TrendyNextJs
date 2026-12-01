import { describe, expect, it } from 'vitest';
import { parseFilters } from '@/lib/explorarParams';

const parse = (qs: string) => parseFilters(new URLSearchParams(qs));

describe('parseFilters', () => {
  it('sin parámetros: sin filtros y página 1', () => {
    expect(parse('')).toEqual({ filters: {}, page: 1 });
  });

  it('traduce la URL a los filtros de la API', () => {
    const { filters, page } = parse('q=silla&barrio=granada&condicion=USADO&orden=price_asc&page=3');
    expect(filters).toEqual({ q: 'silla', neighborhoodId: 'granada', condition: 'USADO', sort: 'price_asc' });
    expect(page).toBe(3);
  });

  it('ignora condiciones y órdenes que no existen', () => {
    expect(parse('condicion=ROTO&orden=aleatorio').filters).toEqual({});
  });

  it('"distance" solo vale si hay ubicación; con ubicación incluye lat, lng y radio', () => {
    expect(parse('orden=distance').filters).toEqual({});
    expect(parse('orden=distance&lat=3.45&lng=-76.53&radio=5').filters).toEqual({ sort: 'distance', lat: 3.45, lng: -76.53, radius: 5 });
  });

  it('una página inválida vuelve a 1', () => {
    expect(parse('page=abc').page).toBe(1);
    expect(parse('page=-4').page).toBe(1);
  });
});
