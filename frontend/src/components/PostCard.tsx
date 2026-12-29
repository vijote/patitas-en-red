import { contactWhatsappUrl, normalizePhone } from '../share';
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
  return (
    <article id={`aviso-${p.id}`} class={`card card-${p.kind}${selected ? ' card-sel' : ''}`}>
      <div class="tags">
        <span class={`tag tag-${p.kind}`}>{KIND_LABEL[p.kind]}</span>
        {p.urgent && <span class="tag tag-urgent">Urgente</span>}
      </div>
      <h3>{p.title}</h3>
      <p><strong>Dónde:</strong> {p.zone} · {categoryLabel(p.category)}</p>
      {p.details && <p>{p.details}</p>}
      <p class="meta">
        Aviso {p.id} · {timeAgo(p.createdAt)}{p.name && <> · {p.name}</>}
        {!p.contact && <> · <strong>Falta un teléfono de contacto</strong></>}
      </p>
      <div class="card-actions">
        {phone && (
          <>
            <a class="btn btn-primary" href={contactWhatsappUrl(p)} target="_blank" rel="noopener">
              {p.kind === 'offer' ? 'Escribir por WhatsApp' : 'Quiero ayudar'}
            </a>
            <a class="btn btn-ghost" href={`tel:+${phone}`}>Llamar</a>
          </>
        )}
        <button class="btn btn-ghost" onClick={() => onSelect(p.id)}>Ver en el mapa</button>
        <button class="btn btn-ghost" onClick={() => onResolve(p.id)}>Ya se resolvió</button>
        <button class="btn btn-ghost" onClick={() => onShare(p)}>Compartir</button>
        {mine && <button class="btn btn-danger" onClick={() => onDelete(p.id)}>Borrar mi aviso</button>}
      </div>
    </article>
  );
}
