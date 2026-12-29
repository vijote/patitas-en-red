import { useEffect, useRef, useState } from 'preact/hooks';
import { BOUNDS, createMap, pinIcon, L } from '../map';
import { findAddress } from '../geocode';
import { compressImage, MAX_PHOTOS } from '../image';
import { CATEGORIES, KIND_LABEL, ZONES, type Kind, type NewPost } from '../types';

interface Props {
  kind: Kind;
  onCancel: () => void;
  onSubmit: (p: NewPost, photos: Blob[]) => Promise<void>;
}

const DETAILS_HINT: Record<Kind, string> = {
  need: 'Ej: Describí cómo llegar a donde estás, cómo son tus perros, qué necesitás, o qué tipo de ayuda necesitás o necesitan tus mascotas, como tránsitos temporales.',
  offer: 'Contá cómo podés ayudar, con qué contás, espacio en tu hogar, vehículo para transporte, medicamentos para mascotas, comida, si podés llevarla, etc.',
  stray: 'Ej: Describí cómo llegar al lugar, cómo es el animal (color, tamaño, si tiene collar) y si está herido o necesita ayuda.',
};

const HEADINGS: Record<Kind, string> = {
  need: 'Necesito ayuda',
  offer: 'Puedo ayudar',
  stray: 'Vi un animal solo o abandonado',
};

export function PostForm({ kind, onCancel, onSubmit }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const formEl = useRef<HTMLFormElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [finding, setFinding] = useState(false);
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<{ blob: Blob; url: string }[]>([]);
  const [photoMsg, setPhotoMsg] = useState('');
  const photosRef = useRef(photos);
  photosRef.current = photos;

  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const addPhotos = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = ''; // permite volver a elegir la misma foto
    const room = MAX_PHOTOS - photos.length;
    setPhotoMsg(files.length > room ? `Solo se pueden subir ${MAX_PHOTOS} fotos.` : '');
    const added: { blob: Blob; url: string }[] = [];
    for (const f of files.slice(0, room)) {
      try {
        const blob = await compressImage(f);
        added.push({ blob, url: URL.createObjectURL(blob) });
      } catch {
        setPhotoMsg('No pudimos leer una de las fotos. Probá con otra.');
      }
    }
    setPhotos((cur) => [...cur, ...added]);
  };
  const removePhoto = (i: number) => {
    URL.revokeObjectURL(photos[i].url);
    setPhotos(photos.filter((_, k) => k !== i));
    setPhotoMsg('');
  };
  const mapRef = useRef<L.Map>();
  const pin = useRef<L.Marker>();

  const place = (lat: number, lng: number) => {
    setPos({ lat, lng });
    setErr('');
    setNote('');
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

  // Busca la dirección escrita y deja el pin ahí; la persona puede corregirlo tocando el mapa.
  const search = async () => {
    const f = new FormData(formEl.current!);
    const address = String(f.get('address') ?? '').trim();
    if (!address) return setErr('Escribí la dirección (calle y número) para buscarla.');
    setFinding(true);
    setErr('');
    try {
      const hit = await findAddress(address, String(f.get('zone')));
      if (!hit) return setErr('No encontramos esa dirección. Probá con otra o tocá el mapa para marcar el lugar.');
      place(hit.lat, hit.lng);
      mapRef.current!.setView([hit.lat, hit.lng], 17);
      setNote('Encontramos esta ubicación. Si el pin no está bien, tocá el mapa para moverlo.');
    } catch {
      setErr('No pudimos buscar la dirección ahora. Tocá el mapa para marcar el lugar.');
    } finally {
      setFinding(false);
    }
  };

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
    setErr('');
    try {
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
      }, photos.map((p) => p.blob));
    } catch {
      setErr('No pudimos publicar el aviso ahora. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog ref={dlg} onClose={onCancel} onCancel={onCancel} aria-labelledby="form-title">
      <form ref={formEl} onSubmit={submit}>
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
          Contanos más (Descripción)
          <textarea name="details" rows={5} maxLength={600} placeholder={DETAILS_HINT[kind]} />
        </label>

        <div class="photos">
          <p class="field-title">Fotos (opcional, hasta {MAX_PHOTOS})</p>
          {photos.length > 0 && (
            <div class="thumbs">
              {photos.map((p, i) => (
                <div class="thumb-wrap">
                  <img class="thumb" src={p.url} alt={`Foto ${i + 1}`} />
                  <button type="button" class="thumb-x" aria-label={`Quitar la foto ${i + 1}`} onClick={() => removePhoto(i)}>✕</button>
                </div>
              ))}
            </div>
          )}
          {photos.length < MAX_PHOTOS && (
            <label class="btn btn-ghost file-btn">
              {photos.length ? 'Agregar otra foto' : 'Agregar fotos'}
              <input type="file" accept="image/*" multiple onChange={addPhotos} />
            </label>
          )}
          {photoMsg && <p class="hint">{photoMsg}</p>}
        </div>

        <label>
          Tu nombre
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
        <label>
          Escribí la dirección (calle y número)
          <div class="addr">
            <input
              name="address"
              autoComplete="street-address"
              placeholder="Ej: Av. 9 de Julio 1200"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } }}
            />
            <button type="button" class="btn btn-primary" onClick={search} disabled={finding}>
              {finding ? 'Buscando…' : 'Buscar'}
            </button>
          </div>
        </label>
        <button type="button" class="btn btn-ghost" onClick={locate}>Usar mi ubicación actual</button>
        <div id="mapa-form" ref={mapEl} />
        <p class="hint">{note || (pos ? 'Lugar marcado. Podés tocar otro punto para cambiarlo.' : 'O tocá el mapa donde está el animal o donde podés ayudar.')}</p>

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
