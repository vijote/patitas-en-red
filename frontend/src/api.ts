import { MAX_PHOTOS } from './image';
import type { NewPost, Post, PostImage } from './types';

const API = (import.meta.env.VITE_API_URL ?? 'https://api.patitasenred.com.ar').replace(/\/$/, '');
const MINE_KEY = 'rm.mine.v2';
const TOKENS_KEY = 'rm.tokens.v1';

export const getMine = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(MINE_KEY) ?? '[]');
  } catch {
    return [];
  }
};

const getTokens = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(TOKENS_KEY) ?? '{}');
  } catch {
    return {};
  }
};

export const getOwnerToken = (id: string): string | undefined => getTokens()[id];

const saveOwnerToken = (id: string, token: string) => {
  const tokens = getTokens();
  tokens[id] = token;
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
};

const removeOwnerToken = (id: string) => {
  const tokens = getTokens();
  if (!(id in tokens)) return;
  delete tokens[id];
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
};

export const imageUrl = (url: string): string => {
  if (/^https?:\/\//i.test(url)) return url;
  return `${API}${url.startsWith('/') ? '' : '/'}${url}`;
};

const asPost = (p: Post): Post => ({
  ...p,
  id: String(p.id),
  images: Array.isArray(p.images) ? p.images : [],
});

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, init);
  const text = await res.text();
  if (!res.ok) {
    let msg = '';
    if (text) {
      try {
        msg = JSON.parse(text).error ?? '';
      } catch {
        /* respuesta no JSON */
      }
    }
    throw new Error(msg || `API ${res.status}: ${res.statusText}`);
  }
  if (res.status === 204) return undefined as T;
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function listPosts(): Promise<Post[]> {
  const posts = await request<Post[]>('/api/posts');
  return posts
    .map(asPost)
    .sort((a, b) => Number(b.urgent) - Number(a.urgent) || b.createdAt - a.createdAt);
}

export async function uploadPostImage(
  postId: string,
  file: Blob,
  ownerToken = getOwnerToken(postId),
  filename = 'photo.jpg',
): Promise<PostImage> {
  if (!ownerToken) throw new Error('Falta el token del aviso para subir la imagen.');
  const fd = new FormData();
  fd.append('image', file, filename);
  return request<PostImage>(`/api/posts/${encodeURIComponent(postId)}/images`, {
    method: 'POST',
    headers: { 'X-Owner-Token': ownerToken },
    body: fd,
  });
}

export async function deletePostImage(
  postId: string,
  imageId: string,
  ownerToken = getOwnerToken(postId),
): Promise<void> {
  if (!ownerToken) throw new Error('Falta el token del aviso para eliminar la imagen.');
  await request<{ message: string }>(
    `/api/posts/${encodeURIComponent(postId)}/images/${encodeURIComponent(imageId)}`,
    {
      method: 'DELETE',
      headers: { 'X-Owner-Token': ownerToken },
    },
  );
}

export interface CreatePostResult {
  post: Post;
  failedPhotos: number;
}

export async function createPost(input: NewPost, photos: Blob[] = []): Promise<CreatePostResult> {
  const created = await request<Post & { ownerToken?: string }>('/api/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  const post = asPost(created);
  const ownerToken = created.ownerToken;
  localStorage.setItem(MINE_KEY, JSON.stringify([post.id, ...getMine().filter((x) => x !== post.id)]));
  if (ownerToken) saveOwnerToken(post.id, ownerToken);

  let failedPhotos = 0;
  for (const [i, photo] of photos.slice(0, MAX_PHOTOS).entries()) {
    try {
      const uploaded = await uploadPostImage(post.id, photo, ownerToken, `photo-${i}.jpg`);
      post.images.push(uploaded);
    } catch {
      failedPhotos++;
    }
  }

  return { post, failedPhotos };
}

/** Baja oculta: deja de aparecer en la página y del mapa; el backend lo borra luego. */
export async function removePost(id: string): Promise<void> {
  const token = getOwnerToken(id);
  await request<void>(`/api/posts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: token ? { 'X-Owner-Token': token } : undefined,
  });
  localStorage.setItem(MINE_KEY, JSON.stringify(getMine().filter((x) => x !== id)));
  removeOwnerToken(id);
}

export async function sendFeedback(description: string): Promise<void> {
  await request<void>('/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description }),
  });
}
