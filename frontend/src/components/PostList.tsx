import { useEffect, useRef, useState } from 'preact/hooks';
import type { Post } from '../types';
import { PostCard } from './PostCard';

const PAGE = 10;

interface Props {
  posts: Post[];
  selectedId: string | null;
  mine: string[];
  onSelect: (id: string) => void;
  onResolve: (id: string) => void;
  onDelete: (id: string) => void;
  onShare: (p: Post) => void;
}

/**
 * Scroll infinito: muestra de a 10 y carga más cuando el usuario llega al final.
 * Con la API real, el mismo patrón sirve pidiendo la página siguiente (cursor).
 */
export function PostList({ posts, selectedId, ...rest }: Props) {
  const [shown, setShown] = useState(PAGE);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => setShown(PAGE), [posts]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (e) => e[0].isIntersecting && setShown((n) => n + PAGE),
      { rootMargin: '400px' },
    );
    io.observe(sentinel.current!);
    return () => io.disconnect();
  }, []);

  // Si el usuario elige un aviso que aún no se cargó, mostrarlo hasta ahí.
  useEffect(() => {
    const i = posts.findIndex((p) => p.id === selectedId);
    if (i >= shown) setShown(i + 1);
  }, [selectedId]);

  return (
    <section aria-label="Avisos">
      {posts.length === 0 && <p class="empty">No hay avisos con estos filtros. Probá con otra búsqueda o tocá «Limpiar filtros».</p>}
      {posts.slice(0, shown).map((p) => (
        <PostCard
          key={p.id}
          post={p}
          selected={p.id === selectedId}
          mine={rest.mine.includes(p.id)}
          onSelect={rest.onSelect}
          onResolve={rest.onResolve}
          onDelete={rest.onDelete}
          onShare={rest.onShare}
        />
      ))}
      <div ref={sentinel} aria-hidden="true" style="height:1px" />
      {shown < posts.length && <p class="empty">Cargando más avisos…</p>}
    </section>
  );
}
