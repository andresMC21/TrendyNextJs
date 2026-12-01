import { barrio } from '@/lib/format';

export type Barrio = { id: string; nombre: string; lat: number; lng: number };

export const BARRIOS: Barrio[] = [
  { id: 'granada', nombre: 'Granada', lat: 3.4516, lng: -76.532 },
  { id: 'versalles', nombre: 'Versalles', lat: 3.4613, lng: -76.5298 },
  { id: 'san-antonio', nombre: 'San Antonio', lat: 3.4472, lng: -76.5393 },
  { id: 'el-penon', nombre: 'El Peñón', lat: 3.4497, lng: -76.5423 },
  { id: 'alameda', nombre: 'Alameda', lat: 3.4417, lng: -76.5357 },
  { id: 'san-fernando', nombre: 'San Fernando', lat: 3.4335, lng: -76.5441 },
  { id: 'el-ingenio', nombre: 'El Ingenio', lat: 3.3897, lng: -76.5318 },
  { id: 'ciudad-jardin', nombre: 'Ciudad Jardín', lat: 3.3612, lng: -76.5303 },
  { id: 'la-flora', nombre: 'La Flora', lat: 3.4873, lng: -76.5234 },
];

export const barrioPorId = (id: string): Barrio | undefined => BARRIOS.find((b) => b.id === id);

export const nombreBarrio = (id: string): string => barrioPorId(id)?.nombre ?? barrio(id);
