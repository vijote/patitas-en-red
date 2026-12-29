import { useEffect, useRef, useState } from 'preact/hooks';

interface Props {
  urls: string[];
  start: number;
  onClose: () => void;
}

/** Foto grande en una ventana flotante, con flechas si hay más de una. */
export function PhotoViewer({ urls, start, onClose }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(start);
  useEffect(() => dlg.current!.showModal(), []);

  return (
    <dialog
      ref={dlg}
      class="viewer"
      aria-label={`Foto ${i + 1} de ${urls.length}`}
      onClose={onClose}
      onClick={(e) => e.target === dlg.current && dlg.current?.close()}
    >
      <div class="viewer-in">
        <img src={urls[i]} alt={`Foto ${i + 1} de ${urls.length}`} />
        <div class="viewer-nav">
          {urls.length > 1 && (
            <button class="btn btn-ghost" onClick={() => setI((i + urls.length - 1) % urls.length)} aria-label="Foto anterior">‹</button>
          )}
          <button class="btn btn-ghost viewer-close" onClick={() => dlg.current?.close()}>Cerrar</button>
          {urls.length > 1 && (
            <button class="btn btn-ghost" onClick={() => setI((i + 1) % urls.length)} aria-label="Foto siguiente">›</button>
          )}
        </div>
      </div>
    </dialog>
  );
}
