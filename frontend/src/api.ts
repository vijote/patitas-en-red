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

const POSTS_KEY = 'rm.posts.v3';
const MINE_KEY = 'rm.mine.v3';
const SEQ_KEY = 'rm.seq.v3';
const H = 3600_000;
const PURGE_AFTER = 24 * H;

type Stored = Post & { removedAt?: number };

const delay = <T,>(v: T, ms = 120) => new Promise<T>((r) => setTimeout(() => r(v), ms));

const write = (posts: Stored[]) => localStorage.setItem(POSTS_KEY, JSON.stringify(posts));

// Lee todo (incluye bajas ocultas) y simula el job de 24 h del backend.
const read = (): Stored[] => {
  let all: Stored[];
  try {
    all = JSON.parse(localStorage.getItem(POSTS_KEY) ?? '') as Stored[];
  } catch {
    return []; // todavía no hay avisos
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
