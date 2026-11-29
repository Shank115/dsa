import type { LatLon } from './types';

export function distanceKm(a: LatLon, b: LatLon): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

/** Popular Bangalore areas, used when the user doesn't share location. */
export const AREAS: (LatLon & { label: string })[] = [
  { label: 'MG Road / Church Street', lat: 12.9752, lon: 77.6046 },
  { label: 'Indiranagar', lat: 12.9719, lon: 77.6412 },
  { label: 'Koramangala', lat: 12.9352, lon: 77.6245 },
  { label: 'HSR Layout', lat: 12.9116, lon: 77.6474 },
  { label: 'Jayanagar', lat: 12.925, lon: 77.5938 },
  { label: 'JP Nagar', lat: 12.9063, lon: 77.5857 },
  { label: 'BTM Layout', lat: 12.9166, lon: 77.6101 },
  { label: 'Whitefield', lat: 12.9698, lon: 77.75 },
  { label: 'Malleshwaram', lat: 13.0031, lon: 77.5643 },
  { label: 'Basavanagudi', lat: 12.9417, lon: 77.5755 },
  { label: 'Bellandur', lat: 12.9257, lon: 77.6766 },
  { label: 'Marathahalli', lat: 12.9569, lon: 77.7011 },
  { label: 'Electronic City', lat: 12.8399, lon: 77.677 },
  { label: 'Hebbal', lat: 13.0358, lon: 77.597 },
  { label: 'Yelahanka', lat: 13.1007, lon: 77.5963 },
  { label: 'Kalyan Nagar', lat: 13.0221, lon: 77.6403 },
  { label: 'Rajajinagar', lat: 12.9915, lon: 77.5554 },
  { label: 'Banashankari', lat: 12.9255, lon: 77.5468 },
  { label: 'Sarjapur Road', lat: 12.9089, lon: 77.6869 },
];

export const DEFAULT_LOCATION = { ...AREAS[0], source: 'area' as const };

/** Rough check that a point is in/near Bangalore (bounding box of our data). */
export function isInBangalore(p: LatLon) {
  return p.lat > 12.75 && p.lat < 13.2 && p.lon > 77.35 && p.lon < 77.85;
}

export function directionsUrl(p: LatLon) {
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
}

/** Opens the place in Google Maps (search by name + area). Free link, no API / no Google data in our app (D21). */
export function googleMapsUrl(c: { name: string; area?: string }) {
  const q = [c.name, c.area, 'Bengaluru'].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Normalise an Instagram handle or URL to a profile URL ('' if none). */
export function instagramUrl(v: string): string {
  if (!v) return '';
  if (v.startsWith('http')) return v;
  const handle = v.replace(/^@/, '').trim();
  return handle ? `https://www.instagram.com/${handle}/` : '';
}
