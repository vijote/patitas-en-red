import { useEffect, useRef } from 'preact/hooks';
import { Icon } from './icons';

interface Props {
  onlyMine: boolean;
  onToggleMine: () => void;
  onSharePage: () => void;
  onFeedback: () => void;
  onClose: () => void;
}

/** Menú del celular: las mismas acciones que la barra de arriba en la computadora. */
export function MenuDialog({ onlyMine, onToggleMine, onSharePage, onFeedback, onClose }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => dlg.current!.showModal(), []);
  const go = (fn: () => void) => () => {
    dlg.current?.close();
    fn();
  };

  return (
    <dialog
      ref={dlg}
      class="sheet"
      aria-labelledby="menu-title"
      onClose={onClose}
      onClick={(e) => e.target === dlg.current && dlg.current?.close()}
    >
      <div class="sheet-in">
        <div class="sheet-head">
          <h2 id="menu-title">Menú</h2>
          <button class="icon-btn" aria-label="Cerrar" onClick={() => dlg.current?.close()}>✕</button>
        </div>
        <div class="menu-list">
          <button class="menu-item" onClick={go(onToggleMine)}><Icon.user /> {onlyMine ? 'Ver todos los avisos' : 'Mis avisos (editar o borrar)'}</button>
          <button class="menu-item" onClick={go(onSharePage)}><Icon.share /> Compartir la página</button>
          <button class="menu-item" onClick={go(onFeedback)}><Icon.chat /> Enviar comentarios</button>
        </div>
      </div>
    </dialog>
  );
}
