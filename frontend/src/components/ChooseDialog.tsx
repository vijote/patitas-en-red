import { useEffect, useRef } from 'preact/hooks';
import type { Kind } from '../types';

interface Props {
  onPick: (k: Kind) => void;
  onClose: () => void;
}

const OPTIONS: { kind: Kind; symbol: string; title: string; text: string }[] = [
  { kind: 'need', symbol: '!', title: 'Necesito ayuda', text: 'Un pedido: rescate, tránsito, comida, veterinaria…' },
  { kind: 'offer', symbol: '+', title: 'Puedo ayudar', text: 'Ofrecer tiempo, un lugar, un traslado o donar.' },
  { kind: 'stray', symbol: '?', title: 'Vi un animal solo', text: 'Marcar dónde está un animal perdido o abandonado.' },
];

/** Hoja para elegir qué publicar: tres opciones grandes con una explicación corta. */
export function ChooseDialog({ onPick, onClose }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => dlg.current!.showModal(), []);

  return (
    <dialog
      ref={dlg}
      class="sheet"
      aria-labelledby="choose-title"
      onClose={onClose}
      onClick={(e) => e.target === dlg.current && dlg.current?.close()}
    >
      <div class="sheet-in">
        <div class="sheet-head">
          <h2 id="choose-title">¿Qué querés hacer?</h2>
          <button class="icon-btn" aria-label="Cerrar" onClick={() => dlg.current?.close()}>✕</button>
        </div>
        <div class="options">
          {OPTIONS.map((o) => (
            <button class={`option option-${o.kind}`} onClick={() => onPick(o.kind)}>
              <span class={`kind-dot kind-${o.kind}`} aria-hidden="true">{o.symbol}</span>
              <span class="option-text">
                <strong>{o.title}</strong>
                <small>{o.text}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
