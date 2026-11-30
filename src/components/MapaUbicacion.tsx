'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { GeoPoint, Product } from '@/lib/api';
import { precio } from '@/lib/format';
import { baseLayer, pinIcon, textoPlano } from './mapLayers';

type MapaUbicacionProps = {
  center: GeoPoint;
  radiusKm: number;
  products: Product[];
};

// Leaflet usa `window`: este componente SIEMPRE se carga con next/dynamic({ ssr: false }).
export default function MapaUbicacion({ center, radiusKm, products }: MapaUbicacionProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current).setView([3.4516, -76.532], 13) // Cali; el encuadre real lo hace fitBounds abajo;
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

    L.marker([center.lat, center.lng], { icon: pinIcon('#003049') }).bindTooltip(textoPlano('Punto de referencia')).addTo(group);
    const circle = L.circle([center.lat, center.lng], {
      radius: radiusKm * 1000,
      color: '#F77F00',
      weight: 2,
      fillOpacity: 0.08,
    }).addTo(group);

    for (const p of products) {
      if (!p.location) continue;
      L.marker([p.location.lat, p.location.lng], { icon: pinIcon('#F77F00') })
        .bindTooltip(textoPlano(`${p.title} · ${precio(p.price)}`))
        .addTo(group);
    }
    m.fitBounds(circle.getBounds(), { padding: [20, 20] });
  }, [center, radiusKm, products]);

  return (
    <div
      ref={el}
      role="region"
      aria-label="Mapa de productos cercanos"
      style={{ height: 360, borderRadius: 16, overflow: 'hidden', border: '1.5px solid var(--ln)', marginBottom: 12 }}
    />
  );
}
