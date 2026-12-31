import { categoryLabel, type Post } from './types';

const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * Buscador en el navegador, sobre los avisos ya cargados. Busca en título, descripción,
 * nombre de quien publicó, ciudad, categoría y número de aviso (sin importar mayúsculas ni tildes).
 *
 * - "3"  -> el aviso 3 y los que tengan un 3 en el texto (ej. "3 perros")
 * - "aviso 3" o "#3" -> solo el aviso 3
 * - varias palabras -> el aviso tiene que contener todas ("perro luana")
 */
export function makeMatcher(query: string): (p: Post) => boolean {
  const q = norm(query.trim());
  if (!q) return () => true;

  const byNumber = q.match(/^(aviso|n[°º]?|#)\s*#?(\d+)$/); // "aviso 3", "#3", "n° 3"
  if (byNumber) return (p) => p.id === byNumber[2];

  const words = q.split(/\s+/);
  const onlyDigits = /^\d+$/.test(q);

  return (p) => {
    if (onlyDigits && p.id === q) return true; // "3" encuentra el aviso 3
    const text = norm(`${p.title} ${p.details} ${p.name} ${p.zone} ${categoryLabel(p.category)}`);
    return words.every((w) => text.includes(w));
  };
}
