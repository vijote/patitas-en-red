import { useEffect, useRef, useState } from 'preact/hooks';
import { BOUNDS, createMap, pinIcon, L } from '../map';
import { CATEGORIES, KIND_LABEL, ZONES, type Kind, type NewPost } from '../types';

interface Props {
  kind: Kind;
  onCancel: () => void;
  onSubmit: (p: NewPost) => Promise<void>;
}

const HEADINGS: Record<Kind, string> = {
  need: 'Necesito ayuda',
  offer: 'Puedo ayudar',
  stray: 'Vi un animal solo o abandonado',
};

export function PostForm({ kind, onCancel, onSubmit }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const mapRef = useRef<L.Map>();
  const pin = useRef<L.Marker>();

  const place = (lat: number, lng: number) => {
    setPos({ lat, lng });
    setErr('');
    if (!pin.current) pin.current = L.marker([lat, lng], { icon: pinIcon(kind) }).addTo(mapRef.current!);
    else pin.current.setLatLng([lat, lng]);
  };

  useEffect(() => {
    dlg.current!.showModal();
    mapRef.current = createMap(mapEl.current!);
    mapRef.current.on('click', (e: L.LeafletMouseEvent) => place(e.latlng.lat, e.latlng.lng));
    // el diálogo recién se mostró: Leaflet necesita recalcular el tamaño
    setTimeout(() => mapRef.current?.invalidateSize(), 50);
    return () => mapRef.current?.remove();
  }, []);

  const locate = () => {
    navigator.geolocation?.getCurrentPosition(
      (g) => {
        const { latitude, longitude } = g.coords;
        if (BOUNDS.contains([latitude, longitude])) {
          place(latitude, longitude);
          mapRef.current!.setView([latitude, longitude], 16);
        } else setErr('Parece que estás fuera de la zona del mapa. Tocá el mapa para marcar el lugar.');
      },
      () => setErr('No pudimos obtener tu ubicación. Tocá el mapa para marcar el lugar.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const submit = async (e: Event) => {
    e.preventDefault();
    if (!pos) return setErr('Falta marcar el lugar en el mapa.');
    const f = new FormData(e.currentTarget as HTMLFormElement);
    setBusy(true);
    await onSubmit({
      kind,
      category: String(f.get('category')),
      name: String(f.get('name')).trim(),
      title: String(f.get('title')).trim(),
      details: String(f.get('details')).trim(),
      zone: String(f.get('zone')),
      contact: String(f.get('contact')).trim(),
      urgent: f.get('urgent') === 'on',
      ...pos,
    });
    setBusy(false);
  };

  return (
    <dialog ref={dlg} onClose={onCancel} onCancel={onCancel} aria-labelledby="form-title">
      <form onSubmit={submit}>
        <h2 id="form-title">{HEADINGS[kind]}</h2>

        <label>
          ¿De qué se trata?
          <select name="category" required>
            {CATEGORIES.map((c) => <option value={c.id}>{c.label}</option>)}
          </select>
        </label>

        <label>
          Título corto
          <input name="title" required maxLength={80} placeholder={kind === 'offer' ? 'Ej: Tengo camioneta para traslados' : 'Ej: 3 perros necesitan hogar temporal'} />
        </label>

        <label>
          Contanos más
          <textarea name="details" rows={4} maxLength={600} />
        </label>

        <label>
          Tu nombre (así te saludan por WhatsApp)
          <input name="name" required maxLength={40} autoComplete="given-name" />
        </label>

        <label>
          Ciudad
          <select name="zone">{ZONES.map((z) => <option>{z}</option>)}</select>
        </label>

        <label>
          Teléfono de contacto (con código de área, sin 0 ni 15)
          <input name="contact" type="tel" inputMode="tel" placeholder="3624123456" />
        </label>

        {kind !== 'offer' && (
          <label class="check">
            <input type="checkbox" name="urgent" /> Es urgente
          </label>
        )}

        <p class="field-title">Marcá el lugar en el mapa</p>
        <button type="button" class="btn btn-ghost" onClick={locate}>Usar mi ubicación actual</button>
        <div id="mapa-form" ref={mapEl} />
        <p class="hint">{pos ? 'Lugar marcado. Podés tocar otro punto para cambiarlo.' : 'Tocá el mapa donde está el animal o donde podés ayudar.'}</p>

        {err && <p class="error" role="alert">{err}</p>}

        <div class="form-actions">
          <button type="button" class="btn btn-ghost" onClick={() => dlg.current?.close()}>Cancelar</button>
          <button type="submit" class="btn btn-primary" disabled={busy}>
            {busy ? 'Publicando…' : `Publicar (${KIND_LABEL[kind]})`}
          </button>
        </div>
      </form>
    </dialog>
  );
}
