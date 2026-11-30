'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { SAFE_POINTS } from '@/lib/safePoints';
import { baseLayer, pinIcon, textoPlano } from './mapLayers';

type SafeMapProps = {
  /** Id del punto seleccionado ('' si no hay ninguno). */
  value: string;
  /** Si no se pasa, el mapa es solo de lectura. */
  onPick?: (id: string) => void;
};

// Leaflet usa `window`: este componente SIEMPRE se carga con next/dynamic({ ssr: false }).
export default function SafeMap({ value, onPick }: SafeMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current).setView([3.42, -76.53], 12); // Cali
    baseLayer().addTo(m);
    markers.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      markers.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    const group = markers.current;
    if (!m || !group) return;
    group.clearLayers();

    for (const punto of SAFE_POINTS) {
      const elegido = punto.id === value;
      const marker = L.marker([punto.lat, punto.lng], { icon: pinIcon(elegido ? '#F77F00' : '#003049') })
        .bindTooltip(textoPlano(punto.name))
        .addTo(group);
      if (onPick) marker.on('click', () => onPick(punto.id));
      if (elegido) m.setView([punto.lat, punto.lng], 14);
    }
  }, [value, onPick]);

  return (
    <div
      ref={el}
      role="region"
      aria-label="Mapa de puntos seguros"
      style={{ height: 300, borderRadius: 16, overflow: 'hidden', border: '1.5px solid var(--ln)', margin: '12px 0' }}
    />
  );
}
