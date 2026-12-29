import { useEffect, useRef, useState } from 'preact/hooks';
import { loadPhotos } from '../api';
import { postLink, renderStory, shareWhatsappUrl } from '../share';
import type { Post } from '../types';

interface Props {
  post: Post;
  onClose: () => void;
  say: (msg: string) => void;
}

export function ShareDialog({ post, onClose, say }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState('');
  const link = postLink(post.id);

  useEffect(() => {
    dlg.current!.showModal();
    let objectUrl = '';
    let alive = true;
    // si el aviso tiene fotos, la primera va en la imagen de la historia
    (post.photos > 0 ? loadPhotos(post.id).catch(() => []) : Promise.resolve([] as string[]))
      .then((urls) => renderStory(post, urls[0]))
      .then((b) => {
      if (!alive) return;
      objectUrl = URL.createObjectURL(b);
      setBlob(b);
      setUrl(objectUrl);
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      say('Link copiado.');
    } catch {
      say('No se pudo copiar. Mantené apretado el link para copiarlo.');
    }
  };

  const story = async () => {
    if (!blob) return;
    const file = new File([blob], `aviso-${post.id}.png`, { type: 'image/png' });
    // Se copia el link antes de compartir, para pegarlo en el sticker «Enlace».
    navigator.clipboard?.writeText(link).catch(() => {});
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
      } catch { /* la persona canceló */ }
      return;
    }
    // Computadora: se descarga la imagen para subirla a mano
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    say('Imagen descargada. Subila a tu historia y pegá el link en el sticker «Enlace».');
  };

  return (
    <dialog ref={dlg} onClose={onClose} aria-labelledby="share-title">
      <div class="share">
        <div class="share-head">
          <h2 id="share-title">Compartir el aviso {post.id}</h2>
          <button class="btn btn-ghost share-x" onClick={() => dlg.current?.close()} aria-label="Cerrar">✕</button>
        </div>

        <div class="share-btns">
          <a class="btn btn-offer" href={shareWhatsappUrl(post)} target="_blank" rel="noopener">WhatsApp</a>
          <button class="btn btn-stray" onClick={story} disabled={!blob}>
            {blob ? 'Historia de Instagram' : 'Preparando imagen…'}
          </button>
        </div>
        <p class="hint">
          Elegí Instagram y después Historia. Para que puedan entrar, agregá el sticker «Enlace» y pegá el link
          (ya lo copiamos por vos).
        </p>

        {url
          ? <img class="story-preview" src={url} alt={`Vista previa de la historia: ${post.title}`} />
          : <div class="story-preview story-loading" aria-hidden="true" />}

        <button class="btn btn-ghost" onClick={copy}>Copiar el link</button>
      </div>
    </dialog>
  );
}
