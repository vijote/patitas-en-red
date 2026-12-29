import { useEffect, useRef, useState } from 'preact/hooks';
import { sendFeedback } from '../api';

interface Props {
  onClose: () => void;
  onSent: () => void;
}

/** Modal simple para enviar comentarios o sugerencias a /feedback. */
export function FeedbackDialog({ onClose, onSent }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => dlg.current!.showModal(), []);

  const submit = async (e: Event) => {
    e.preventDefault();
    const text = description.trim();
    if (!text) return setErr('Escribí un comentario antes de enviar.');
    setBusy(true);
    setErr('');
    try {
      await sendFeedback(text);
      onSent();
    } catch {
      setErr('No pudimos enviar tu comentario ahora. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dlg}
      class="small"
      aria-labelledby="feedback-title"
      onClose={onClose}
      onClick={(e) => e.target === dlg.current && dlg.current?.close()}
    >
      <form onSubmit={submit}>
        <h2 id="feedback-title">Enviar comentarios</h2>
        <label>
          Descripción
          <textarea
            name="description"
            rows={4}
            maxLength={2000}
            required
            placeholder="Contanos qué podemos mejorar o si encontraste algún problema…"
            value={description}
            onInput={(e) => setDescription((e.currentTarget as HTMLTextAreaElement).value)}
          />
        </label>
        {err && <p class="error" role="alert">{err}</p>}
        <div class="form-actions">
          <button type="button" class="btn btn-ghost" onClick={() => dlg.current?.close()} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" class="btn btn-primary" disabled={busy || !description.trim()}>
            {busy ? 'Enviando…' : 'Enviar'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
