import { useState } from 'preact/hooks';
import { imageUrl } from '../api';
import { contactWhatsappUrl, normalizePhone } from '../share';
import { PhotoViewer } from './PhotoViewer';
import { Icon } from './icons';
import { KIND_LABEL, categoryLabel, type Kind, type Post } from '../types';

interface Props {
  post: Post;
  selected: boolean;
  mine: boolean;
  onSelect: (id: string) => void;
  onResolve: (id: string) => void;
  onDelete: (id: string) => void;
  onShare: (p: Post) => void;
}

export const SYMBOL: Record<Kind, string> = { need: '!', offer: '+', stray: '?' };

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
  const [showPhotos, setShowPhotos] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const urls = showPhotos ? p.images.map((img) => imageUrl(img.url)) : null;

  return (
    <article id={`aviso-${p.id}`} class={`card card-${p.kind}${selected ? ' card-sel' : ''}`}>
      <header class="card-head">
        <span class={`kind-dot kind-${p.kind}`} aria-hidden="true">{SYMBOL[p.kind]}</span>
        <div class="card-heading">
          <div class="badges">
            <span class={`badge badge-${p.kind}`}>{KIND_LABEL[p.kind]}</span>
            {p.urgent && <span class="badge badge-urgent">Urgente</span>}
          </div>
          <h3>{p.title}</h3>
        </div>
      </header>

      <p class="where"><Icon.pin /> {p.zone} · {categoryLabel(p.category)}</p>
      {p.details && <p class="details">{p.details}</p>}

      {p.images.length > 0 && !urls && (
        <button class="photos-btn" onClick={() => setShowPhotos(true)}>
          <Icon.camera /> {p.images.length === 1 ? 'Ver la foto' : `Ver fotos (${p.images.length})`}
        </button>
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

      {phone && (
        <a class="btn btn-primary btn-block" href={contactWhatsappUrl(p)} target="_blank" rel="noopener">
          {p.kind === 'offer' ? 'Escribir por WhatsApp' : 'Quiero ayudar'}
        </a>
      )}
      <div class="tools">
        <button class="tool" onClick={() => onSelect(p.id)}><Icon.map /> Mapa</button>
        <button class="tool" onClick={() => onShare(p)}><Icon.share /> Compartir</button>
        <button class="tool" onClick={() => onResolve(p.id)}><Icon.check /> Ya se resolvió</button>
        {mine && <button class="tool tool-danger" onClick={() => onDelete(p.id)}><Icon.trash /> Borrar</button>}
      </div>
    </article>
  );
}
