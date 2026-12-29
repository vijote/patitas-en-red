import { CATEGORIES, ZONES } from '../types';

export type Tab = 'all' | 'need' | 'offer';

interface Props {
  tab: Tab;
  setTab: (t: Tab) => void;
  category: string;
  setCategory: (c: string) => void;
  zone: string;
  setZone: (z: string) => void;
  query: string;
  setQuery: (q: string) => void;
  tabCounts: Record<Tab, number>;
  catCounts: Record<string, number>;
  total: number;
  onSummary: () => void;
}

export function Filters(p: Props) {
  const tabs: [Tab, string][] = [
    ['all', 'Todo'],
    ['need', 'Piden ayuda'],
    ['offer', 'Ofrecen ayuda'],
  ];
  return (
    <section class="filters" aria-label="Filtros">
      <div class="tabs" role="group" aria-label="Tipo de aviso">
        {tabs.map(([id, label]) => (
          <button class="tab" aria-pressed={p.tab === id} onClick={() => p.setTab(id)}>
            {label} ({p.tabCounts[id]})
          </button>
        ))}
      </div>

      <div class="chips" role="group" aria-label="Categoría">
        <button class="chip" aria-pressed={p.category === ''} onClick={() => p.setCategory('')}>Todo</button>
        {CATEGORIES.filter((c) => p.catCounts[c.id]).map((c) => (
          <button class="chip" aria-pressed={p.category === c.id} onClick={() => p.setCategory(c.id)}>
            {c.label} {p.catCounts[c.id]}
          </button>
        ))}
      </div>

      <div class="row">
        <select aria-label="Ciudad" value={p.zone} onChange={(e) => p.setZone(e.currentTarget.value)}>
          <option value="">Todas las ciudades</option>
          {ZONES.map((z) => <option>{z}</option>)}
        </select>
        <input
          type="search"
          aria-label="Buscar por texto, nombre o número de aviso"
          placeholder="Buscar: texto, nombre o n.º de aviso"
          value={p.query}
          onInput={(e) => p.setQuery(e.currentTarget.value)}
        />
      </div>

      <div class="row row-between">
        <span>{p.total} avisos</span>
        <button class="btn btn-ghost" onClick={p.onSummary}>Resumen para compartir</button>
      </div>
    </section>
  );
}
