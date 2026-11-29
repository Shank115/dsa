// Web map using Leaflet + OpenStreetMap tiles (free; attribution required).
import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useRef } from 'react';

import { useTheme } from '@/hooks/use-theme';
import type { Cafe, LatLon } from '@/lib/types';

export type CafeMapProps = {
  cafes: Cafe[];
  center: LatLon;
  selectedId: string | null;
  onSelect: (id: string) => void;
  forceGoogle?: boolean;
};

export const canTestGoogleOnIos = false;

export function CafeMap({ cafes, center, selectedId, onSelect }: CafeMapProps) {
  const t = useTheme();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current, { zoomControl: true }).setView([center.lat, center.lon], 14);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => {
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    map.current?.setView([center.lat, center.lon], map.current.getZoom());
  }, [center.lat, center.lon]);

  useEffect(() => {
    const group = layer.current;
    if (!group) return;
    group.clearLayers();
    for (const c of cafes) {
      const selected = c.id === selectedId;
      L.circleMarker([c.lat, c.lon], {
        radius: selected ? 10 : 6,
        color: '#fff',
        weight: 1.5,
        fillColor: selected ? t.accent : t.primary,
        fillOpacity: 0.9,
      })
        .bindTooltip(c.name)
        .on('click', () => onSelectRef.current(c.id))
        .addTo(group);
    }
    L.circleMarker([center.lat, center.lon], { radius: 7, color: '#fff', weight: 2, fillColor: '#2563EB', fillOpacity: 1 })
      .bindTooltip('You / selected area')
      .addTo(group);
  }, [cafes, selectedId, center.lat, center.lon, t.primary, t.accent]);

  return <div ref={el} style={{ width: '100%', height: '100%', minHeight: 300 }} />;
}
