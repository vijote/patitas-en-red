import { useEffect, useMemo, useState } from 'preact/hooks';
import { createPost, removePost, getMine, listPosts } from './api';
import { ChooseDialog } from './components/ChooseDialog';
import { ConfirmDialog } from './components/ConfirmDialog';
import { FeedbackDialog } from './components/FeedbackDialog';
import { ALL_KINDS, Filters } from './components/Filters';
import { Icon } from './components/icons';
import { InfoFooter } from './components/InfoFooter';
import { MapView } from './components/MapView';
import { MenuDialog } from './components/MenuDialog';
import { PostForm } from './components/PostForm';
import { PostList } from './components/PostList';
import { ShareDialog } from './components/ShareDialog';
import { makeMatcher } from './search';
import puente from './assets/puente.webp';
import huellas from './assets/huellas.webp';
import type { Kind, NewPost, Post } from './types';

type View = 'list' | 'map';

async function copyOrShare(text: string, url?: string): Promise<boolean> {
  try {
    if (navigator.share) {
      await navigator.share({ text, url });
      return false;
    }
  } catch { /* cancelado: se intenta copiar */ }
  await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
  return true;
}

// En pantallas chicas se ve Lista o Mapa (uno por vez); en grandes, los dos juntos.
const isNarrow = () => matchMedia('(max-width: 959px)').matches;

export function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [mine, setMine] = useState<string[]>(getMine());
  const [onlyMine, setOnlyMine] = useState(false);
  const [kinds, setKinds] = useState<Kind[]>(ALL_KINDS);
  const [category, setCategory] = useState('');
  const [zone, setZone] = useState('');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null);
  const [toast, setToast] = useState('');

  const [chooser, setChooser] = useState(false);
  const [menu, setMenu] = useState(false);
  const [formKind, setFormKind] = useState<Kind | null>(null);
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [ask, setAsk] = useState<{ title: string; text: string; label: string; danger?: boolean; run: () => Promise<void> } | null>(null);

  const say = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3500);
  };

  const reload = async () => {
    setPosts(await listPosts());
    setMine(getMine());
  };
  useEffect(() => {
    reload()
      .catch(() => say('No pudimos cargar los avisos. Revisá tu conexión e intentá de nuevo.'))
      .then(() => setLoading(false));
  }, []);

  // Link directo a un aviso (?a=18): se muestra en la lista y en el mapa
  useEffect(() => {
    if (loading) return;
    const id = new URLSearchParams(location.search).get('a');
    if (!id) return;
    if (!posts.some((p) => p.id === id)) {
      say('Ese aviso ya no está: se resolvió o fue dado de baja.');
      return;
    }
    setTimeout(() => {
      setSelectedId(id);
      setFocus({ id, n: Date.now() });
      setTimeout(() => document.getElementById(`aviso-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
    }, 100);
  }, [loading]);

  // Filtros: texto, ciudad y categoría primero (para contar por tipo), después el tipo.
  const base = useMemo(() => {
    const matches = makeMatcher(query);
    return posts.filter(
      (p) =>
        (!onlyMine || mine.includes(p.id)) &&
        (!zone || p.zone === zone) &&
        (!category || p.category === category) &&
        matches(p),
    );
  }, [posts, zone, category, query, onlyMine, mine]);

  const kindCounts = useMemo(() => {
    const c: Record<Kind, number> = { need: 0, offer: 0, stray: 0 };
    base.forEach((p) => c[p.kind]++);
    return c;
  }, [base]);
  const visible = useMemo(() => base.filter((p) => kinds.includes(p.kind)), [base, kinds]);

  const isFiltered = !!(query || zone || category || kinds.length < ALL_KINDS.length);
  const clearFilters = () => {
    setQuery(''); setZone(''); setCategory(''); setKinds(ALL_KINDS);
  };
  const toggleKind = (k: Kind) => {
    const next = kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k];
    setKinds(next.length ? next : ALL_KINDS); // si se apagan todos, vuelven todos
  };

  // Desde el pin del mapa ("Ver detalles") -> ir a la tarjeta del aviso
  const showCard = (id: string) => {
    setSelectedId(id);
    setView('list');
    setTimeout(() => document.getElementById(`aviso-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };
  // Desde la tarjeta ("Mapa") -> ir al mapa y abrir el pin
  const showOnMap = (id: string) => {
    setSelectedId(id);
    setFocus({ id, n: Date.now() });
    setView('map');
    if (isNarrow()) window.scrollTo({ top: 0 });
  };

  const submit = async (np: NewPost, photos: Blob[]) => {
    const { post, failedPhotos } = await createPost(np, photos);
    setFormKind(null);
    clearFilters(); // para que el aviso nuevo seguro se vea
    setOnlyMine(false);
    await reload();
    showOnMap(post.id);
    say(
      failedPhotos > 0
        ? 'Tu aviso se publicó, pero algunas fotos no se pudieron subir.'
        : '¡Listo! Tu aviso ya está publicado.',
    );
  };
  const resolve = (id: string) =>
    setAsk({
      title: '¿Ya se resolvió?',
      text: 'El aviso va a salir de la página y del mapa.',
      label: 'Sí, ya se resolvió',
      run: async () => {
        await removePost(id);
        await reload();
        say('¡Qué bueno! El aviso salió del mapa. Gracias.');
      },
    });
  const remove = (id: string) =>
    setAsk({
      title: '¿Borrar este aviso?',
      text: 'Va a salir de la página y del mapa. No se puede deshacer.',
      label: 'Borrar aviso',
      danger: true,
      run: async () => {
        await removePost(id);
        await reload();
        say('Aviso borrado.');
      },
    });
  const summary = async () => {
    const lines = visible.slice(0, 10).map((p) => `• ${p.urgent ? 'URGENTE: ' : ''}${p.title} (${p.zone})`);
    const text = `Patitas en Red — ${visible.length} avisos:\n${lines.join('\n')}`;
    const copied = await copyOrShare(text, location.origin + location.pathname);
    if (copied) say('Resumen copiado. Ya podés pegarlo en WhatsApp.');
  };
  const sharePage = () => copyOrShare('Patitas en Red', location.href).then((c) => c && say('Link copiado.'));
  const toggleMine = () => setOnlyMine((v) => !v);

  return (
    <>
      <header class="appbar">
        <a class="brand" href={location.pathname} aria-label="Patitas en Red, inicio">
          <img class="brand-mark" src="/paw.png" alt="" width="40" height="40" />
          <span class="brand-text">
            <span class="brand-name">Patitas en Red</span>
            <span class="brand-tag">Red de ayuda para mascotas</span>
          </span>
        </a>

        <div class="bar-deco" aria-hidden="true">
          <img class="bar-bridge" src={puente} alt="" width="900" height="270" />
          <img class="bar-paws" src={huellas} alt="" width="520" height="918" />
        </div>

        <nav class="bar-actions" aria-label="Acciones">
          <button class="bar-link wide" onClick={toggleMine}>{onlyMine ? 'Ver todos' : 'Mis avisos'}</button>
          <button class="bar-link wide" onClick={sharePage}>Compartir</button>
          <button class="bar-link wide" onClick={() => setShowFeedback(true)}>Comentarios</button>
          <button class="btn btn-primary wide" onClick={() => setChooser(true)}><Icon.plus /> Publicar aviso</button>
          <button class="icon-btn narrow" aria-label="Menú" onClick={() => setMenu(true)}><Icon.menu /></button>
        </nav>
      </header>

      <div class="viewtabs" role="tablist" aria-label="Ver como">
        <button role="tab" aria-selected={view === 'list'} onClick={() => setView('list')}>
          <Icon.list /> Lista <span class="pill">{visible.length}</span>
        </button>
        <button role="tab" aria-selected={view === 'map'} onClick={() => setView('map')}>
          <Icon.map /> Mapa
        </button>
      </div>

      <main class={`shell view-${view}`}>
        <section class="panel" aria-label="Avisos">
          <p class="intro">
            Vecinos que se ayudan a cuidar animales en Resistencia, Fontana, Barranqueras, Corrientes capital y alrededores (Paso de la Patria, San Cosme, Santa Ana de los Guácaras y Riachuelo).
          </p>
          <aside class="safety" aria-label="Recomendaciones de seguridad">
            <strong>Cuidate al ayudar</strong>
            <p>
              No vayas solo a cualquier lugar: avisá siempre a alguien con quién vas y adónde. Esta página es solo un medio
              para que la gente se comunique; no verifica los avisos ni se hace responsable de lo que pase después.
            </p>
            <p>
              Quienes publican no pertenecen a ninguna entidad ni organización: son vecinos voluntarios con buenas intenciones.
              Por eso, mantené siempre el cuidado con las personas que no conocés.
            </p>
          </aside>
          <Filters
            kinds={kinds} onToggleKind={toggleKind} kindCounts={kindCounts}
            category={category} setCategory={setCategory}
            zone={zone} setZone={setZone}
            query={query} setQuery={setQuery}
            total={visible.length}
            isFiltered={isFiltered} onClear={clearFilters}
            onSummary={summary}
          />
          {onlyMine && (
            <p class="notice">
              Estás viendo solo los avisos que publicaste desde este celular o navegador.{' '}
              <button class="textbtn" onClick={toggleMine}>Ver todos</button>
            </p>
          )}
          {loading
            ? <p class="empty">Cargando avisos…</p>
            : posts.length === 0
            ? <p class="empty">Todavía no hay avisos. Tocá «Publicar aviso» para crear el primero.</p>
            : <PostList posts={visible} selectedId={selectedId} mine={mine}
                onSelect={showOnMap} onResolve={resolve} onDelete={remove} onShare={setSharePost} />}
          <InfoFooter />
        </section>

        <section class="mapcol" aria-label="Mapa">
          <MapView posts={visible} selectedId={selectedId} focus={focus} view={view} onShowCard={showCard} />
        </section>
      </main>

      <button class="fab" onClick={() => setChooser(true)}><Icon.plus /> Publicar aviso</button>

      {chooser && (
        <ChooseDialog
          onClose={() => setChooser(false)}
          onPick={(k) => { setChooser(false); setFormKind(k); }}
        />
      )}
      {menu && (
        <MenuDialog
          onlyMine={onlyMine}
          onToggleMine={toggleMine}
          onSharePage={sharePage}
          onFeedback={() => setShowFeedback(true)}
          onClose={() => setMenu(false)}
        />
      )}
      {ask && (
        <ConfirmDialog
          title={ask.title}
          text={ask.text}
          confirmLabel={ask.label}
          danger={ask.danger}
          onCancel={() => setAsk(null)}
          onConfirm={() => { const run = ask.run; setAsk(null); run(); }}
        />
      )}
      {sharePost && <ShareDialog post={sharePost} onClose={() => setSharePost(null)} say={say} />}
      {showFeedback && (
        <FeedbackDialog
          onClose={() => setShowFeedback(false)}
          onSent={() => {
            setShowFeedback(false);
            say('¡Gracias por tus comentarios!');
          }}
        />
      )}
      {formKind && <PostForm kind={formKind} onCancel={() => setFormKind(null)} onSubmit={submit} />}
      {toast && <div class="toast" role="status">{toast}</div>}
    </>
  );
}
