import type { GeoPoint } from '@/lib/api';
import { BARRIOS, type Barrio } from '@/lib/barrios';

export function distanciaKm(a: GeoPoint, b: GeoPoint): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function barrioMasCercano(punto: GeoPoint): Barrio {
  return BARRIOS.reduce((mejor, b) => (distanciaKm(punto, b) < distanciaKm(punto, mejor) ? b : mejor), BARRIOS[0]);
}

/** Pide la ubicación al navegador. Rechaza con un mensaje en español listo para mostrar. */
export function pedirUbicacion(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Tu navegador no permite usar la ubicación. Elige un barrio.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? 'No diste permiso para usar tu ubicación. Puedes elegir un barrio.'
              : 'No pudimos obtener tu ubicación. Elige un barrio.',
          ),
        ),
      { enableHighAccuracy: false, timeout: 10_000 },
    );
  });
}
