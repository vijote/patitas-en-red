import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Kind } from './types';

/**
 * Rectángulo que cubre Resistencia, Fontana, Barranqueras (Chaco)
 * y la ciudad de Corrientes (Corrientes). Leaflet no recorta por provincia.
 * Orden: [sur, oeste] -> [norte, este]
 */
export const BOUNDS = L.latLngBounds([-27.62, -59.1], [-27.25, -58.45]);

// El servidor público de OSM sirve para desarrollo, pero su política de uso no
// permite tráfico alto. Para producción: definir VITE_TILES_URL (y
// VITE_TILES_ATTRIBUTION) con un proveedor propio (MapTiler, Stadia, etc.).
const TILES = import.meta.env.VITE_TILES_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  import.meta.env.VITE_TILES_ATTRIBUTION ??
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function createMap(el: HTMLElement): L.Map {
  const map = L.map(el, {
    maxBounds: BOUNDS.pad(0.15),
    maxBoundsViscosity: 1,
    zoomSnap: 0.5,
  });
  L.tileLayer(TILES, { maxZoom: 18, attribution: ATTRIBUTION }).addTo(map);
  map.fitBounds(BOUNDS);
  map.setMinZoom(map.getZoom() - 1);
  return map;
}

const SYMBOL: Record<Kind, string> = { need: '!', offer: '+', stray: '?' };

export const pinIcon = (kind: Kind, selected = false) =>
  L.divIcon({
    className: '',
    html: `<span class="pin pin-${kind}${selected ? ' pin-sel' : ''}">${SYMBOL[kind]}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

// Burbuja que agrupa pines cercanos y muestra cuántos hay
export const clusterIcon = (count: number) =>
  L.divIcon({
    className: '',
    html: `<span class="cluster">${count}</span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });

export { L };
