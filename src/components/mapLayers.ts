import L from 'leaflet';

/** Capa base del mapa (OpenStreetMap). */
export const baseLayer = () =>
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap',
  });

/** Pin dibujado con CSS: evita el problema de los íconos por defecto de Leaflet con los bundlers. */
export const pinIcon = (color: string) =>
  L.divIcon({
    className: '',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<span style="display:block;width:22px;height:22px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45)"></span>`,
  });

/** Tooltip con texto plano (sin HTML) para no inyectar títulos de usuarios. */
export const textoPlano = (texto: string): HTMLElement => {
  const el = document.createElement('span');
  el.textContent = texto;
  return el;
};
