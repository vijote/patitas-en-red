import { BOUNDS } from './map';

const CITY: Record<string, string> = {
  Resistencia: 'Resistencia, Chaco',
  Fontana: 'Fontana, Chaco',
  Barranqueras: 'Barranqueras, Chaco',
  'Corrientes capital': 'Corrientes, Corrientes',
  'Paso de la Patria': 'Paso de la Patria, Corrientes',
  'San Cosme': 'San Cosme, Corrientes',
  'Santa Ana de los Guácaras': 'Santa Ana de los Guácaras, Corrientes',
  Riachuelo: 'Riachuelo, Corrientes',
};

/**
 * Busca una dirección dentro de la zona del mapa con Nominatim (OpenStreetMap).
 * Se usa solo al apretar "Buscar" (nunca mientras se escribe), como pide su política.
 * Para mucho tráfico conviene hacerlo desde el backend (con caché) o con un proveedor propio.
 * Devuelve null si no encuentra nada.
 */
export async function findAddress(address: string, zone: string): Promise<{ lat: number; lng: number } | null> {
  const q = [address, CITY[zone]].filter(Boolean).join(', ');
  const params = new URLSearchParams({
    format: 'jsonv2',
    q,
    limit: '1',
    countrycodes: 'ar',
    viewbox: `${BOUNDS.getWest()},${BOUNDS.getNorth()},${BOUNDS.getEast()},${BOUNDS.getSouth()}`,
    bounded: '1',
    'accept-language': 'es',
  });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`geocoder ${res.status}`);
    const found = (await res.json()) as { lat: string; lon: string }[];
    return found.length ? { lat: Number(found[0].lat), lng: Number(found[0].lon) } : null;
  } finally {
    clearTimeout(timer);
  }
}
