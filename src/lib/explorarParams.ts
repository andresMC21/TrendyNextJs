import type { FeedFilters, ProductCondition, ProductSort } from '@/lib/api';

export const CONDICIONES: ProductCondition[] = ['NUEVO', 'COMO_NUEVO', 'USADO'];
export const ORDENES: { value: ProductSort; label: string }[] = [
  { value: 'recent', label: 'Más recientes' },
  { value: 'price_asc', label: 'Precio: menor a mayor' },
  { value: 'price_desc', label: 'Precio: mayor a menor' },
  { value: 'popular', label: 'Más populares' },
  { value: 'distance', label: 'Más cercanos' },
];

const num = (v: string | null): number | undefined => {
  if (v === null || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/** Convierte la URL (?q=&barrio=&condicion=&orden=&lat=&lng=&radio=&page=) en filtros de la API. */
export function parseFilters(sp: URLSearchParams): { filters: FeedFilters; page: number } {
  const q = sp.get('q')?.trim();
  const barrio = sp.get('barrio') || undefined;
  const condicion = sp.get('condicion') as ProductCondition | null;
  const orden = sp.get('orden') as ProductSort | null;
  const lat = num(sp.get('lat'));
  const lng = num(sp.get('lng'));
  const radio = num(sp.get('radio'));

  const conUbicacion = lat !== undefined && lng !== undefined;
  const sort = ORDENES.some((o) => o.value === orden) ? (orden as ProductSort) : undefined;

  const filters: FeedFilters = {
    ...(q ? { q } : {}),
    ...(barrio ? { neighborhoodId: barrio } : {}),
    ...(condicion && CONDICIONES.includes(condicion) ? { condition: condicion } : {}),
    // "distance" solo tiene sentido si tenemos la ubicación del usuario
    ...(sort && (sort !== 'distance' || conUbicacion) ? { sort } : {}),
    ...(conUbicacion ? { lat, lng, ...(radio ? { radius: radio } : {}) } : {}),
  };

  const page = Math.max(1, Math.floor(num(sp.get('page')) ?? 1));
  return { filters, page };
}
