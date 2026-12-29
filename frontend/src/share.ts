import { categoryLabel, KIND_LABEL, type Post } from './types';

/** Link directo a un aviso: abre la página y lo deja a la vista. */
export const postLink = (id: string) => `${location.origin}${location.pathname}?a=${id}`;

// Acepta 0, 15 o +54 9 y devuelve el número en formato internacional (549...).
export const normalizePhone = (raw: string) => {
  const d = raw.replace(/\D/g, '').replace(/^0+/, '');
  if (!d) return '';
  if (d.startsWith('549')) return d;
  if (d.startsWith('54')) return `549${d.slice(2)}`;
  return `549${d}`;
};

/** WhatsApp a quien publicó el aviso, con el mensaje ya escrito. */
export function contactWhatsappUrl(p: Post): string {
  const phone = normalizePhone(p.contact);
  if (!phone) return '';
  const hola = p.name ? `Hola ${p.name}.` : 'Hola.';
  const cierre = `¿Sigue vigente? Cuando se resuelva, avisemos acá así sale del mapa: ${postLink(p.id)}`;
  const text =
    p.kind === 'offer'
      ? `${hola} Vi tu aviso en Patitas en Red: "${p.title}". Necesito ayuda. ${cierre}`
      : `${hola} Vi el aviso en Patitas en Red: "${p.title}". Puedo ayudar. ${cierre}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/** WhatsApp para reenviar el aviso a otras personas (sin destinatario). */
export const shareWhatsappUrl = (p: Post) =>
  `https://wa.me/?text=${encodeURIComponent(`${p.title}\n${p.details}\n\nResponder acá: ${postLink(p.id)}`)}`;

/* ------------------------------------------------------------------ */
/* Imagen para historias (1080×1920, formato 9:16)                     */
/* ------------------------------------------------------------------ */

const W = 1080;
const H = 1920;
const MARGIN = 90;
const FONT = 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const KIND_COLOR = { need: '#c4342b', offer: '#1f7a4d', stray: '#a15c00' } as const;

let bg: Promise<HTMLImageElement> | undefined;
const loadBackground = () =>
  (bg ??= new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('No se pudo cargar el fondo'));
    img.src = `${import.meta.env.BASE_URL}story-bg.webp`;
  }));

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.replace(/\s+/g, ' ').trim().split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxW) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// Limita a `max` renglones; si sobra texto, termina el último con "…".
function clamp(ctx: CanvasRenderingContext2D, lines: string[], max: number, maxW: number) {
  if (lines.length <= max) return lines;
  const out = lines.slice(0, max);
  let last = out[max - 1];
  while (last && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
  out[max - 1] = `${last.trimEnd()}…`;
  return out;
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, bgColor: string, color: string) {
  ctx.font = `800 36px ${FONT}`;
  const w = ctx.measureText(text).width + 56;
  const h = 64;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.moveTo(x + 14, y);
  ctx.arcTo(x + w, y, x + w, y + h, 14);
  ctx.arcTo(x + w, y + h, x, y + h, 14);
  ctx.arcTo(x, y + h, x, y, 14);
  ctx.arcTo(x, y, x + w, y, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 28, y + h / 2 + 2);
  ctx.textBaseline = 'alphabetic';
  return x + w + 16;
}

export async function renderStory(p: Post): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const maxW = W - MARGIN * 2;

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  try {
    const img = await loadBackground();
    ctx.drawImage(img, 0, 0, W, H); // el fondo ya es 9:16
  } catch { /* sin fondo igual sirve */ }

  // Zona segura: Instagram tapa ~250 px arriba y ~340 abajo con su interfaz.
  let y = 520;
  let x = pill(ctx, MARGIN, y, KIND_LABEL[p.kind].toUpperCase(), KIND_COLOR[p.kind], '#fff');
  if (p.urgent) pill(ctx, x, y, 'URGENTE', '#fff', '#b3261e');
  y += 64 + 70;

  // Título: el tamaño más grande que entre en 5 renglones
  ctx.fillStyle = '#fff';
  let size = 104;
  let title: string[] = [];
  for (; size >= 64; size -= 8) {
    ctx.font = `800 ${size}px ${FONT}`;
    title = wrap(ctx, p.title, maxW);
    if (title.length <= 5) break;
  }
  ctx.font = `800 ${size}px ${FONT}`;
  title = clamp(ctx, title, 5, maxW);
  for (const l of title) {
    y += size;
    ctx.fillText(l, MARGIN, y);
    y += size * 0.12;
  }

  y += 50;
  ctx.font = `700 46px ${FONT}`;
  ctx.fillStyle = '#ffb4ac';
  ctx.fillText(`${p.zone} · ${categoryLabel(p.category)}`, MARGIN, y);

  y += 40;
  ctx.font = `400 44px ${FONT}`;
  ctx.fillStyle = '#e9f1ec';
  const room = Math.max(2, Math.floor((1470 - y) / 62)); // lo que entra antes del pie
  for (const l of clamp(ctx, wrap(ctx, p.details, maxW), room, maxW)) {
    y += 62;
    ctx.fillText(l, MARGIN, y);
  }

  // Pie
  ctx.fillStyle = '#fff';
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText('Link a la página para responder ↓', MARGIN, 1560);
  ctx.fillStyle = '#9fb1a7';
  ctx.font = `400 34px ${FONT}`;
  const when = new Date(p.createdAt).toLocaleString('es-AR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  ctx.fillText(`Patitas en Red · Aviso ${p.id} · publicado el ${when}`, MARGIN, 1630);

  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('toBlob'))), 'image/png'));
}
