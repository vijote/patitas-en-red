import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { createPost, removePost, getMine, listPosts } from './api';
import { Filters, type Tab } from './components/Filters';
import { MapView } from './components/MapView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { PostForm } from './components/PostForm';
import { PostList } from './components/PostList';
import { makeMatcher } from './search';
import { ShareDialog } from './components/ShareDialog';
import { FeedbackDialog } from './components/FeedbackDialog';
import puente from './assets/puente.webp';
import huellas from './assets/huellas.webp';
import { categoryLabel, type Kind, type NewPost, type Post } from './types';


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

export function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [mine, setMine] = useState<string[]>(getMine());
  const [onlyMine, setOnlyMine] = useState(false);
  const [tab, setTab] = useState<Tab>('all');
  const [category, setCategory] = useState('');
  const [zone, setZone] = useState('');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formKind, setFormKind] = useState<Kind | null>(null);
  const [toast, setToast] = useState('');
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [ask, setAsk] = useState<{ title: string; text: string; label: string; danger?: boolean; run: () => Promise<void> } | null>(null);
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null);
  const [showDock, setShowDock] = useState(false);
  const hero = useRef<HTMLElement>(null);

  // Barra de acciones fija abajo: aparece cuando la cabecera ya no se ve
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setShowDock(!e.isIntersecting));
    io.observe(hero.current!);
    return () => io.disconnect();
  }, []);

  const say = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3500);
  };

  const reload = async () => {
    setPosts(await listPosts());
    setMine(getMine());
  };
  useEffect(() => { reload().then(() => setLoading(false)); }, []);

  // Link directo a un aviso (?a=18): se muestra en el mapa y en la lista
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

  const byTab = (p: Post) =>
    tab === 'all' || (tab === 'need' ? p.kind !== 'offer' : p.kind === 'offer');

  // base sin categoría: sirve para los contadores de los chips
  const base = useMemo(() => {
    const matches = makeMatcher(query);
    return posts.filter(
      (p) => (!onlyMine || mine.includes(p.id)) && (!zone || p.zone === zone) && matches(p),
    );
  }, [posts, zone, query, onlyMine, mine]);

  const tabCounts: Record<Tab, number> = {
    all: base.length,
    need: base.filter((p) => p.kind !== 'offer').length,
    offer: base.filter((p) => p.kind === 'offer').length,
  };
  const inTab = useMemo(() => base.filter(byTab), [base, tab]);
  const catCounts = useMemo(() => {
    const c: Record<string, number> = {};
    inTab.forEach((p) => (c[p.category] = (c[p.category] ?? 0) + 1));
    return c;
  }, [inTab]);
  const visible = useMemo(
    () => inTab.filter((p) => !category || p.category === category),
    [inTab, category],
  );

  // Desde el pin del mapa -> ir a la tarjeta del aviso
  const showCard = (id: string) => {
    setSelectedId(id);
    document.getElementById(`aviso-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // Desde la tarjeta -> ir al mapa y abrir el pin
  const showOnMap = (id: string) => {
    setSelectedId(id);
    setFocus({ id, n: Date.now() });
    document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const submit = async (np: NewPost, photos: Blob[]) => {
    const { post, failedPhotos } = await createPost(np, photos);
    setFormKind(null);
    // se limpian los filtros para que el aviso nuevo seguro se vea
    setTab('all'); setCategory(''); setZone(''); setQuery(''); setOnlyMine(false);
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

  return (
    <>
      <header class="hero" ref={hero}>
        <div class="deco" aria-hidden="true">
          <img class="deco-bridge" src={puente} alt="" width="900" height="270" />
          <img class="deco-paws" src={huellas} alt="" width="520" height="918" />
        </div>
        <h1>Patitas en Red</h1>
        <p class="sub">Red de ayuda para mascotas: vecinos que ayudan a los animales en Resistencia, Fontana, Barranqueras y Corrientes.</p>
        <div class="actions">
          <button class="btn btn-big btn-need" onClick={() => setFormKind('need')}>
            Necesito ayuda<small>Publicar un pedido</small>
          </button>
          <button class="btn btn-big btn-offer" onClick={() => setFormKind('offer')}>
            Puedo ayudar<small>Ofrecer, donar o llevar</small>
          </button>
          <button class="btn btn-big btn-stray" onClick={() => setFormKind('stray')}>
            Vi un animal solo o abandonado<small>Marcar dónde está</small>
          </button>
        </div>
        <p class="links">
          <button class="link" onClick={() => setOnlyMine(!onlyMine)}>
            {onlyMine ? 'Ver todos los avisos' : 'Editar o borrar mi aviso'}
          </button>
          <button class="link" onClick={() => copyOrShare('Patitas en Red', location.href).then((c) => c && say('Link copiado.'))}>
            Compartir la página
          </button>
          <button class="link" onClick={() => setShowFeedback(true)}>
            Enviar comentarios
          </button>
        </p>
      </header>

      <main class="layout">
        <div class="col-map">
          <MapView posts={visible} selectedId={selectedId} focus={focus} onShowCard={showCard} />
          <p class="legend" aria-hidden="true">
            <span class="pin pin-need">!</span> Piden ayuda
            <span class="pin pin-offer">+</span> Ofrecen
            <span class="pin pin-stray">?</span> Animal solo
          </p>
        </div>

        <div class="col-list">
          <Filters
            tab={tab} setTab={setTab}
            category={category} setCategory={setCategory}
            zone={zone} setZone={setZone}
            query={query} setQuery={setQuery}
            tabCounts={tabCounts} catCounts={catCounts}
            total={visible.length}
            onSummary={summary}
          />
          {onlyMine && <p class="notice">Mostrando solo los avisos que publicaste desde este celular o navegador.</p>}
          {loading
            ? <p class="empty">Cargando avisos…</p>
            : posts.length === 0
            ? <p class="empty">Todavía no hay avisos. Usá los botones de arriba para publicar el primero.</p>
            : <PostList posts={visible} selectedId={selectedId} mine={mine}
                onSelect={showOnMap} onResolve={resolve} onDelete={remove} onShare={setSharePost} />}
        </div>
      </main>

      <nav class={`dock${showDock && !formKind ? ' dock-on' : ''}`} aria-label="Publicar un aviso" inert={!showDock}>
        <button class="btn btn-need" onClick={() => setFormKind('need')}>Necesito ayuda</button>
        <button class="btn btn-offer" onClick={() => setFormKind('offer')}>Puedo ayudar</button>
        <button class="btn btn-stray" onClick={() => setFormKind('stray')}>Vi un animal</button>
      </nav>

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
