export type Kind = 'need' | 'offer' | 'stray';

export const KIND_LABEL: Record<Kind, string> = {
  need: 'Pide ayuda',
  offer: 'Ofrece ayuda',
  stray: 'Animal solo',
};

export const CATEGORIES = [
  { id: 'rescate', label: 'Rescate' },
  { id: 'movil', label: 'Móvil o traslado' },
  { id: 'transito', label: 'Tránsito en casa' },
  { id: 'galpon', label: 'Galpón o lugar' },
  { id: 'alimentos', label: 'Alimentos' },
  { id: 'materiales', label: 'Materiales' },
  { id: 'veterinaria', label: 'Veterinaria' },
  { id: 'voluntarios', label: 'Voluntarios' },
  { id: 'perdidos', label: 'Perdidos y encontrados' },
  { id: 'otra', label: 'Otra cosa' },
] as const;

export const ZONES = [
  'Resistencia',
  'Fontana',
  'Barranqueras',
  'Corrientes capital',
  'Paso de la Patria',
  'San Cosme',
  'Santa Ana de los Guácaras',
  'Riachuelo',
  'Otra zona',
] as const;

export interface PostImage {
  id: string;
  url: string;
  contentType: string;
  sizeBytes: number;
  createdAt: number;
}

export interface Post {
  id: string; // numérico, lo asigna el backend
  name: string; // nombre de quien publica (para saludarlo por WhatsApp)
  kind: Kind;
  category: string;
  title: string;
  details: string;
  zone: string;
  lat: number;
  lng: number;
  contact: string; // teléfono, puede ser vacío
  urgent: boolean;
  images: PostImage[];
  createdAt: number; // ms
}

export type NewPost = Omit<Post, 'id' | 'createdAt' | 'images'>;

export const categoryLabel = (id: string) =>
  CATEGORIES.find((c) => c.id === id)?.label ?? id;
