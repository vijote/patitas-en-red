import { CATEGORIES, ZONES, type Kind } from '../types';
import { Icon } from './icons';

export const ALL_KINDS: Kind[] = ['need', 'offer', 'stray'];
const LABEL: Record<Kind, string> = { need: 'Necesitan', offer: 'Ofrecen', stray: 'Animal solo' };

interface Props {
  kinds: Kind[];
  onToggleKind: (k: Kind) => void;
  kindCounts: Record<Kind, number>;
  category: string;
  setCategory: (c: string) => void;
  zone: string;
  setZone: (z: string) => void;
  query: string;
  setQuery: (q: string) => void;
  total: number;
  isFiltered: boolean;
  onClear: () => void;
  onSummary: () => void;
}

export function Filters(p: Props) {
  const extra = (p.category ? 1 : 0) + (p.zone ? 1 : 0);
  return (
    <section class="filters" aria-label="Buscar y filtrar">
      <label class="search">
        <Icon.search />
        <input
          type="search"
          aria-label="Buscar por texto, nombre o número de aviso"
          placeholder="Buscar por texto, nombre o n.º de aviso"
          value={p.query}
          onInput={(e) => p.setQuery(e.currentTarget.value)}
        />
      </label>

      {/* Hacen también de leyenda del mapa: el color es el mismo que el de los pines */}
      <div class="kinds" role="group" aria-label="Tipo de aviso">
        {ALL_KINDS.map((k) => (
          <button class={`kind-toggle kind-${k}`} aria-pressed={p.kinds.includes(k)} onClick={() => p.onToggleKind(k)}>
            <span class="dot" aria-hidden="true" />
            <span>{LABEL[k]}</span>
            <b>{p.kindCounts[k]}</b>
          </button>
        ))}
      </div>

      <details class="more">
        <summary>
          Más filtros {extra > 0 && <span class="count">{extra}</span>}
        </summary>
        <div class="more-body">
          <label>
            Categoría
            <select value={p.category} onChange={(e) => p.setCategory(e.currentTarget.value)}>
              <option value="">Todas</option>
              {CATEGORIES.map((c) => <option value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label>
            Ciudad
            <select value={p.zone} onChange={(e) => p.setZone(e.currentTarget.value)}>
              <option value="">Todas</option>
              {ZONES.map((z) => <option>{z}</option>)}
            </select>
          </label>
        </div>
      </details>

      <div class="resultline">
        <span><strong>{p.total}</strong> {p.total === 1 ? 'aviso' : 'avisos'}</span>
        <span class="resultline-actions">
          {p.isFiltered && <button class="textbtn" onClick={p.onClear}>Limpiar filtros</button>}
          <button class="textbtn" onClick={p.onSummary}>Resumen para compartir</button>
        </span>
      </div>
    </section>
  );
}
