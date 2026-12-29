import { useState } from 'preact/hooks';
import { loadPhotos } from '../api';
import { contactWhatsappUrl, normalizePhone } from '../share';
import { PhotoViewer } from './PhotoViewer';
import { KIND_LABEL, categoryLabel, type Post } from '../types';

interface Props {
  post: Post;
  selected: boolean;
  mine: boolean;
  onSelect: (id: string) => void;
  onResolve: (id: string) => void;
  onDelete: (id: string) => void;
  onShare: (p: Post) => void;
}

export const timeAgo = (ms: number) => {
  const m = Math.max(1, Math.round((Date.now() - ms) / 60000));
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 48) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} días`;
};

export function PostCard({ post: p, selected, mine, onSelect, onResolve, onDelete, onShare }: Props) {
  const phone = normalizePhone(p.contact);

  // Las fotos NO se piden al entrar a la página: recién cuando se toca "Ver fotos".
  const [urls, setUrls] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const showPhotos = async () => {
    setLoading(true);
    setFailed(false);
    try {
      setUrls(await loadPhotos(p.id));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };
  return (
    <article id={`aviso-${p.id}`} class={`card card-${p.kind}${selected ? ' card-sel' : ''}`}>
      <div class="tags">
        <span class={`tag tag-${p.kind}`}>{KIND_LABEL[p.kind]}</span>
        {p.urgent && <span class="tag tag-urgent">Urgente</span>}
      </div>
      <h3>{p.title}</h3>
      <p><strong>Dónde:</strong> {p.zone} · {categoryLabel(p.category)}</p>
      {p.details && <p>{p.details}</p>}
      {p.photos > 0 && !urls && (
        <p>
          <button class="btn btn-ghost" onClick={showPhotos} disabled={loading}>
            {loading ? 'Cargando…' : p.photos === 1 ? 'Ver la foto' : `Ver fotos (${p.photos})`}
          </button>
          {failed && <span class="error"> No pudimos cargar las fotos. Probá de nuevo.</span>}
        </p>
      )}
      {urls && (
        <div class="thumbs">
          {urls.map((u, i) => (
            <button class="thumb-btn" onClick={() => setViewing(i)} aria-label={`Ver la foto ${i + 1} en grande`}>
              <img class="thumb" src={u} alt={`Foto ${i + 1} del aviso`} loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      )}
      {urls && viewing !== null && <PhotoViewer urls={urls} start={viewing} onClose={() => setViewing(null)} />}
      <p class="meta">
        Aviso {p.id} · {timeAgo(p.createdAt)}{p.name && <> · {p.name}</>}
        {!p.contact && <> · <strong>Falta un teléfono de contacto</strong></>}
      </p>
      <div class="card-actions">
        {phone && (
          <a class="btn btn-primary" href={contactWhatsappUrl(p)} target="_blank" rel="noopener">
            {p.kind === 'offer' ? 'Escribir por WhatsApp' : 'Quiero ayudar'}
          </a>
        )}
        <button class="btn btn-ghost" onClick={() => onSelect(p.id)}>Ver en el mapa</button>
        <button class="btn btn-ghost" onClick={() => onResolve(p.id)}>Ya se resolvió</button>
        <button class="btn btn-ghost" onClick={() => onShare(p)}>Compartir</button>
        {mine && <button class="btn btn-danger" onClick={() => onDelete(p.id)}>Borrar mi aviso</button>}
      </div>
    </article>
  );
}
