import { useEffect, useRef } from 'preact/hooks';

interface Props {
  title: string;
  text: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Ventana flotante chica para confirmar acciones (reemplaza al confirm() del navegador). */
export function ConfirmDialog({ title, text, confirmLabel, danger, onConfirm, onCancel }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => dlg.current!.showModal(), []);

  return (
    <dialog
      ref={dlg}
      class="small"
      role="alertdialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      onClose={onCancel}
      onClick={(e) => e.target === dlg.current && dlg.current?.close()} // tocar afuera = cancelar
    >
      <div class="confirm">
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-text">{text}</p>
        <div class="confirm-actions">
          <button class="btn btn-ghost" onClick={() => dlg.current?.close()}>Cancelar</button>
          <button class={`btn ${danger ? 'btn-need' : 'btn-primary'}`} style="color:#fff" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
