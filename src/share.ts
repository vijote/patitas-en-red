import huellasUrl from './assets/huellas.webp';
import puenteUrl from './assets/puente.webp';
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

const loadImage = (src: string, cors = false) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    if (cors) img.crossOrigin = 'anonymous'; // hace falta si la foto viene de otro origen
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('No se pudo cargar la imagen'));
    img.src = src;
  });

interface TextLayout {
  top: number; // y donde empiezan las etiquetas
  titleW: number; // ancho máximo del título
  maxLines: number;
  sizeMax: number;
  sizeMin: number;
  descLimit: number; // y máxima de la descripción
  descSize: number;
  descLine: number;
  gap: number; // espacio entre etiquetas y título
}

// Etiquetas, título, zona y descripción. Devuelve nada: dibuja directo.
function drawText(ctx: CanvasRenderingContext2D, p: Post, L: TextLayout) {
  const descW = W - MARGIN * 2;
  let y = L.top;
  const x = pill(ctx, MARGIN, y, KIND_LABEL[p.kind].toUpperCase(), KIND_COLOR[p.kind], '#fff');
  if (p.urgent) pill(ctx, x, y, 'URGENTE', '#fff', '#b3261e');
  y += 64 + L.gap;

  // Título: el tamaño más grande que entre en el máximo de renglones
  ctx.fillStyle = '#fff';
  let size = L.sizeMax;
  let title: string[] = [];
  for (; size >= L.sizeMin; size -= 8) {
    ctx.font = `800 ${size}px ${FONT}`;
    title = wrap(ctx, p.title, L.titleW);
    if (title.length <= L.maxLines) break;
  }
  ctx.font = `800 ${size}px ${FONT}`;
  for (const l of clamp(ctx, title, L.maxLines, L.titleW)) {
    y += size;
    ctx.fillText(l, MARGIN, y);
    y += size * 0.12;
  }

  y += 44;
  ctx.font = `700 42px ${FONT}`;
  ctx.fillStyle = '#ffb4ac';
  ctx.fillText(`${p.zone} · ${categoryLabel(p.category)}`, MARGIN, y);

  y += 34;
  ctx.font = `400 ${L.descSize}px ${FONT}`;
  ctx.fillStyle = '#e9f1ec';
  // La descripción se corta a ~25 palabras y a lo que entre en el espacio que queda.
  const room = Math.max(1, Math.floor((L.descLimit - y) / L.descLine));
  if (p.details) {
    for (const l of clamp(ctx, wrap(ctx, firstWords(p.details, MAX_DESC_WORDS), descW), room, descW)) {
      y += L.descLine;
      ctx.fillText(l, MARGIN, y);
    }
  }
}

const MAX_DESC_WORDS = 25;
function firstWords(text: string, n: number) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  return words.length > n ? `${words.slice(0, n).join(' ')}…` : words.join(' ');
}

function drawFooter(ctx: CanvasRenderingContext2D, p: Post, y = 1560) {
  ctx.fillStyle = '#fff';
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText('Link a la página para responder ↓', MARGIN, y);
  ctx.fillStyle = '#9fb1a7';
  ctx.font = `400 34px ${FONT}`;
  const when = new Date(p.createdAt).toLocaleString('es-AR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  ctx.fillText(`Patitas en Red · Aviso ${p.id} · publicado el ${when}`, MARGIN, y + 70);
}

// Sin foto: fondo negro con el puente y las huellas (imagen que armó el equipo)
async function drawPlain(ctx: CanvasRenderingContext2D, p: Post) {
  try {
    ctx.drawImage(await loadBackground(), 0, 0, W, H); // el fondo ya es 9:16
  } catch { /* sin fondo igual sirve */ }
  // Zona segura: Instagram tapa ~250 px arriba y ~340 abajo con su interfaz.
  drawText(ctx, p, { top: 520, titleW: W - MARGIN * 2, maxLines: 5, sizeMax: 104, sizeMin: 64, descLimit: 1470, descSize: 40, descLine: 58, gap: 60 });
}

// Con foto: mitad de arriba = la foto de la persona; mitad de abajo = fondo negro con el
// título a la izquierda y el logo (puente + huellas) medio transparente a la derecha.
async function drawWithPhoto(ctx: CanvasRenderingContext2D, p: Post, photo: HTMLImageElement) {
  const PH = H / 2;
  // la foto, recortada para llenar el rectángulo sin deformarse
  const s = Math.max(W / photo.width, PH / photo.height);
  const dw = photo.width * s;
  const dh = photo.height * s;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, PH);
  ctx.clip();
  ctx.drawImage(photo, (W - dw) / 2, (PH - dh) / 2, dw, dh);
  ctx.restore();

  // logo del lado derecho
  try {
    const [bridge, paws] = await Promise.all([loadImage(puenteUrl), loadImage(huellasUrl)]);
    ctx.save();
    ctx.globalAlpha = 0.4;
    const bw = 500;
    const bh = (bridge.height * bw) / bridge.width;
    ctx.drawImage(bridge, W - bw - 40, PH + 50, bw, bh);
    const pw = 150;
    const ph = (paws.height * pw) / paws.width;
    ctx.translate(W - 130, PH + 50 + bh + ph / 2 - 10);
    ctx.rotate((40 * Math.PI) / 180);
    ctx.drawImage(paws, -pw / 2, -ph / 2, pw, ph);
    ctx.restore();
  } catch { /* el logo es decorativo */ }

  drawText(ctx, p, { top: PH + 40, titleW: 640, maxLines: 3, sizeMax: 72, sizeMin: 48, descLimit: 1575, descSize: 34, descLine: 46, gap: 40 });
}

/** Imagen 1080×1920 para historias. Si el aviso tiene foto, `photoUrl` es la primera. */
export async function renderStory(p: Post, photoUrl?: string): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  let photo: HTMLImageElement | null = null;
  if (photoUrl) {
    try { photo = await loadImage(photoUrl, true); } catch { /* sin foto se arma la versión simple */ }
  }
  if (photo) await drawWithPhoto(ctx, p, photo);
  else await drawPlain(ctx, p);
  drawFooter(ctx, p, photo ? 1620 : 1560);

  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('toBlob'))), 'image/png'));
}
