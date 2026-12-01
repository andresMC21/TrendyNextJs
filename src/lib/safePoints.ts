/**
 * HU-16 · Puntos seguros para las entregas presenciales.
 *
 * La API guarda `safePointId` como texto y no expone un recurso de puntos
 * seguros, así que la web ofrece esta lista cerrada. Los ids siguen el formato
 * del seed del backend (por ejemplo, `cai-granada`). Las coordenadas son
 * aproximadas y solo sirven para ubicar el punto en el mapa.
 */
export type SafePoint = {
  id: string;
  name: string;
  address: string;
  neighborhoodId: string;
  lat: number;
  lng: number;
};

export const SAFE_POINTS: SafePoint[] = [
  { id: 'cai-granada', name: 'CAI Granada', address: 'Av. 9N con Calle 15N', neighborhoodId: 'granada', lat: 3.4594, lng: -76.5327 },
  { id: 'cai-san-fernando', name: 'CAI San Fernando', address: 'Calle 5 con Carrera 34', neighborhoodId: 'san-fernando', lat: 3.4338, lng: -76.5455 },
  { id: 'cai-ciudad-jardin', name: 'CAI Ciudad Jardín', address: 'Carrera 105 con Calle 16', neighborhoodId: 'ciudad-jardin', lat: 3.3606, lng: -76.5316 },
  {
    id: 'estacion-mio-universidades',
    name: 'Estación MIO Universidades',
    address: 'Av. Cañasgordas, frente a la Universidad Icesi',
    neighborhoodId: 'pance',
    lat: 3.3417,
    lng: -76.5303,
  },
  {
    id: 'cc-chipichape',
    name: 'Centro Comercial Chipichape (entrada principal)',
    address: 'Calle 38N # 6N-35',
    neighborhoodId: 'chipichape',
    lat: 3.4766,
    lng: -76.5281,
  },
];

/** Nombre legible de un punto; si no está en la lista, se muestra el id. */
export const nombrePunto = (id: string) => SAFE_POINTS.find((p) => p.id === id)?.name ?? id;

/**
 * Valida la propuesta de encuentro: un punto de la lista y una fecha futura.
 * Devuelve el mensaje de error de cada campo (vacío si está bien).
 */
export function validarEncuentro(safePointId: string, fechaHora: string, ahora = new Date()) {
  const errores = { punto: '', fecha: '' };
  if (!SAFE_POINTS.some((p) => p.id === safePointId)) errores.punto = 'Elige un punto seguro.';
  const fecha = new Date(fechaHora);
  if (!fechaHora || Number.isNaN(fecha.getTime())) errores.fecha = 'Elige la fecha y la hora del encuentro.';
  else if (fecha <= ahora) errores.fecha = 'La fecha debe ser futura.';
  return errores;
}
