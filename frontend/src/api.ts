import type { NewPost, Post } from './types';

/**
 * Capa de datos. Hoy usa localStorage como "backend de mentira".
 * Cuando exista la API en Rust, solo hay que reemplazar el cuerpo de estas
 * funciones por fetch('/api/...') manteniendo las mismas firmas:
 *   GET    /api/posts        -> solo avisos vigentes (los dados de baja NO viajan)
 *   POST   /api/posts        -> crea; el id es numérico y lo asigna el backend
 *   DELETE /api/posts/:id    -> BAJA OCULTA (soft delete): deja de listarse, pero el
 *                               registro queda; un job del backend lo borra cada 24 h
 * "Ya se resolvió" y "Borrar mi aviso" usan el mismo DELETE.
 */

const POSTS_KEY = 'rm.posts.v2';
const MINE_KEY = 'rm.mine.v2';
const SEQ_KEY = 'rm.seq.v2';
const H = 3600_000;
const PURGE_AFTER = 24 * H;

type Stored = Post & { removedAt?: number };

const NAMES = ['Marta', 'Lucas', 'Sofía', 'Carlos', 'Julieta', 'Nico', 'Rosa', 'Diego', 'Ana', 'Pablo', 'Lorena', 'Mati'];

const seed = (): Stored[] => {
  const now = Date.now();
  const p = (
    n: number,
    kind: Post['kind'],
    category: string,
    title: string,
    details: string,
    zone: string,
    lat: number,
    lng: number,
    contact: string,
    urgent: boolean,
    hoursAgo: number,
  ): Stored => ({
    id: String(n), name: NAMES[(n - 1) % NAMES.length], kind, category, title, details, zone, lat, lng, contact,
    urgent, createdAt: now - hoursAgo * H,
  });
  return [
    p(1, 'need', 'rescate', '3 perros necesitan un hogar temporal', 'Están en una casa inundada. Hace falta sacarlos y un lugar seco.', 'Barranqueras', -27.4851, -58.9392, '', true, 23),
    p(2, 'offer', 'transito', 'Ofrezco tránsito para 2 gatos', 'Tengo patio cerrado y experiencia con gatos.', 'Resistencia', -27.4513, -58.9866, '3624123456', false, 5),
    p(3, 'offer', 'movil', 'Tengo camioneta para traslados', 'Puedo llevar animales o alimento por la zona de Resistencia y Fontana.', 'Fontana', -27.4208, -59.0414, '3624987654', false, 8),
    p(4, 'need', 'alimentos', 'Falta alimento balanceado en el refugio', 'Somos un grupo con 40 perros. Aceptamos donaciones de alimento.', 'Resistencia', -27.4702, -58.9801, '3625111222', true, 2),
    p(5, 'stray', 'perdidos', 'Perro color marrón, con collar rojo', 'Lo vimos cerca de la plaza, parece asustado.', 'Corrientes capital', -27.4692, -58.8306, '', false, 12),
    p(6, 'need', 'veterinaria', 'Gato herido necesita veterinario', 'Se lastimó una pata. No podemos pagar la consulta.', 'Corrientes capital', -27.4803, -58.8197, '3794333444', true, 1),
    p(7, 'offer', 'veterinaria', 'Veterinaria atiende urgencias sin cargo', 'Sábado y domingo de 9 a 13 hs.', 'Resistencia', -27.4604, -58.9955, '3624555666', false, 30),
    p(8, 'offer', 'galpon', 'Galpón disponible para refugio temporal', 'Techado, 60 m², con agua y luz.', 'Fontana', -27.4300, -59.0300, '3624777888', false, 18),
    p(9, 'need', 'materiales', 'Necesitamos jaulas transportadoras', 'Para trasladar gatos rescatados.', 'Barranqueras', -27.4920, -58.9500, '3624999000', false, 40),
    p(10, 'stray', 'perdidos', 'Gatita atigrada en la vereda', 'Está en la esquina hace dos días, tiene hambre.', 'Resistencia', -27.4410, -58.9700, '', false, 6),
    p(11, 'offer', 'voluntarios', 'Somos 4 voluntarios con tiempo el fin de semana', 'Podemos ayudar a limpiar, cargar y repartir.', 'Resistencia', -27.4550, -58.9600, '3624000111', false, 20),
    p(12, 'need', 'transito', 'Busco tránsito para cachorros', 'Son 5 cachorros de 2 meses.', 'Corrientes capital', -27.4600, -58.8400, '3794222333', false, 15),
  ];
};

const delay = <T,>(v: T, ms = 120) => new Promise<T>((r) => setTimeout(() => r(v), ms));

const write = (posts: Stored[]) => localStorage.setItem(POSTS_KEY, JSON.stringify(posts));

// Lee todo (incluye bajas ocultas) y simula el job de 24 h del backend.
const read = (): Stored[] => {
  let all: Stored[];
  try {
    all = JSON.parse(localStorage.getItem(POSTS_KEY) ?? '') as Stored[];
  } catch {
    all = seed();
    localStorage.setItem(SEQ_KEY, String(all.length));
    write(all);
    return all;
  }
  const kept = all.filter((p) => !p.removedAt || Date.now() - p.removedAt < PURGE_AFTER);
  if (kept.length !== all.length) write(kept);
  return kept;
};

const nextId = () => {
  const n = Number(localStorage.getItem(SEQ_KEY) ?? 0) + 1;
  localStorage.setItem(SEQ_KEY, String(n));
  return String(n);
};

export const getMine = (): string[] => {
  try { return JSON.parse(localStorage.getItem(MINE_KEY) ?? '[]'); } catch { return []; }
};

export async function listPosts(): Promise<Post[]> {
  const live = read().filter((p) => !p.removedAt);
  return delay(live.sort((a, b) => Number(b.urgent) - Number(a.urgent) || b.createdAt - a.createdAt));
}

export async function createPost(input: NewPost): Promise<Post> {
  const all = read(); // asegura que el contador exista antes de pedir un id
  const post: Post = { ...input, id: nextId(), createdAt: Date.now() };
  write([post, ...all]);
  localStorage.setItem(MINE_KEY, JSON.stringify([post.id, ...getMine()]));
  return delay(post);
}

/** Baja oculta: deja de aparecer en la página y el mapa; el backend lo borra luego. */
export async function removePost(id: string): Promise<void> {
  write(read().map((p) => (p.id === id ? { ...p, removedAt: Date.now() } : p)));
  localStorage.setItem(MINE_KEY, JSON.stringify(getMine().filter((x) => x !== id)));
  return delay(undefined);
}
