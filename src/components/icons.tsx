import type { JSX } from 'preact';

// Íconos simples (trazo), sin dependencias. Decorativos: siempre van con texto al lado.
const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round' as const,
  'stroke-linejoin': 'round' as const,
  'aria-hidden': true,
  focusable: 'false' as const,
};
const svg = (children: JSX.Element) => <svg {...base}>{children}</svg>;

export const Icon = {
  plus: () => svg(<path d="M12 5v14M5 12h14" />),
  menu: () => svg(<path d="M4 7h16M4 12h16M4 17h16" />),
  search: () => svg(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>),
  pin: () => svg(<><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></>),
  share: () => svg(<><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></>),
  check: () => svg(<path d="m5 12.5 4.5 4.5L19 7.5" />),
  trash: () => svg(<><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13M9 7V4h6v3" /></>),
  camera: () => svg(<><path d="M4 8h3l2-3h6l2 3h3v11H4Z" /><circle cx="12" cy="13" r="3.5" /></>),
  map: () => svg(<><path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2Z" /><path d="M9 4v14M15 6v14" /></>),
  list: () => svg(<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />),
  chat: () => svg(<path d="M4 5h16v11H9l-5 4Z" />),
  user: () => svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>),
  close: () => svg(<path d="m6 6 12 12M18 6 6 18" />),
};
