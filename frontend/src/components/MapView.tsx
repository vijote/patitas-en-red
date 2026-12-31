import { useEffect, useRef } from 'preact/hooks';
import { MarkerClusterGroup } from 'leaflet.markercluster';
import { clusterIcon, createMap, pinIcon, L } from '../map';
import { KIND_LABEL, type Post } from '../types';

interface Props {
  posts: Post[];
  selectedId: string | null;
  /** Pedido desde una tarjeta: acercar el mapa a este aviso y abrir su pin. */
  focus: { id: string; n: number } | null;
  /** En celular se alterna Lista/Mapa: al volver al mapa hay que recalcular su tamaño. */
  view: 'list' | 'map';
  /** Botón "Ver detalles" del pin: ir a la tarjeta. */
  onShowCard: (id: string) => void;
}

// Contenido del globito que se abre al tocar un pin
function popupContent(p: Post, onShowCard: (id: string) => void) {
  const box = document.createElement('div');
  box.className = 'pop';
  const tag = document.createElement('span');
  tag.className = `badge badge-${p.kind}`;
  tag.textContent = KIND_LABEL[p.kind];
  const title = document.createElement('strong');
  title.textContent = p.title; // textContent: nada del usuario se interpreta como HTML
  const where = document.createElement('span');
  where.textContent = p.zone;
  const btn = document.createElement('button');
  btn.className = 'btn btn-primary';
  btn.textContent = 'Ver detalles';
  btn.onclick = () => onShowCard(p.id);
  box.append(tag, title, where, btn);
  return box;
}

export function MapView({ posts, selectedId, focus, view, onShowCard }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>();
  const group = useRef<MarkerClusterGroup>();
  const markers = useRef(new Map<string, L.Marker>());
  const cb = useRef(onShowCard);
  cb.current = onShowCard;

  useEffect(() => {
    map.current = createMap(el.current!);
    group.current = new MarkerClusterGroup({
      maxClusterRadius: 45,
      showCoverageOnHover: false,
      iconCreateFunction: (c) => clusterIcon(c.getChildCount()),
    });
    map.current.addLayer(group.current as unknown as L.Layer); // los tipos de markercluster v2 no extienden L.Layer
    return () => map.current?.remove();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => map.current?.invalidateSize(), 80);
    return () => clearTimeout(t);
  }, [view]);

  // Pines: solo se reconstruyen cuando cambia la lista (así no se cierra el globito)
  useEffect(() => {
    group.current!.clearLayers();
    markers.current.clear();
    const list = posts.map((p) => {
      const m = L.marker([p.lat, p.lng], { icon: pinIcon(p.kind), title: p.title, keyboard: true });
      m.bindPopup(popupContent(p, (id) => cb.current(id)), { autoPanPadding: [30, 30] });
      markers.current.set(p.id, m);
      return m;
    });
    group.current!.addLayers(list);
  }, [posts]);

  // Resaltar el pin elegido
  useEffect(() => {
    for (const p of posts) markers.current.get(p.id)?.setIcon(pinIcon(p.kind, p.id === selectedId));
  }, [posts, selectedId]);

  // Acercar y abrir el pin pedido desde una tarjeta
  useEffect(() => {
    const m = focus && markers.current.get(focus.id);
    if (!m) return;
    group.current!.zoomToShowLayer(m, () => {
      map.current!.panTo(m.getLatLng());
      m.openPopup();
    });
  }, [focus]);

  return <div id="mapa" ref={el} role="application" aria-label="Mapa de avisos" />;
}
