# Patitas en Red

Red de ayuda para mascotas en Resistencia, Fontana, Barranqueras, Corrientes capital y alrededores (Paso de la Patria, San Cosme, Santa Ana de los Guácaras, Riachuelo).
Cualquier persona puede publicar que **necesita ayuda**, que **puede ayudar** o que **vio un animal solo**,
sin crear cuenta. Pensada para usarse desde el celular.

## Estructura

```
patitas-en-red/
??? frontend/     Vite + Preact + TypeScript + Leaflet   (listo)
??? backend/      API en Rust                            (pendiente)
??? wrangler.toml Configuraci?n de Cloudflare Workers
```

## Frontend

```powershell
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # genera frontend/dist
```

- La app consume la API real en `https://api.patitasenred.com.ar` (configurable con `VITE_API_URL`, ver `frontend/.env.example`).
- En desarrollo también se puede usar un backend local: `VITE_API_URL=http://localhost:8080` (o ajustar el proxy en `vite.config.ts`).
- Mapa: Leaflet con un rectángulo fijo que cubre las cuatro ciudades (`src/map.ts`).
  Los tiles se configuran con `VITE_TILES_URL` (ver `frontend/.env.example`).
- Compartir en Instagram: la imagen de la historia se genera en el navegador (`src/share.ts`)
  sobre `public/story-bg.webp`. El puente y las huellas de la cabecera están en `src/assets/`.

## Deploy a Cloudflare Workers (Wrangler)

El frontend se despliega como un Worker con assets est?ticos (sin servidor propio).

```powershell
# 1) Instalar dependencias (incluye wrangler)
cd frontend
npm install

# 2) Autenticarse en Cloudflare (una vez)
npx wrangler login

# 3) Deploy (build + subida)
npm run deploy
```

Para probar localmente el build con Wrangler:

```powershell
npm run build
npx wrangler dev --config ../wrangler.toml
```

Notas:
- La configuraci?n est? en `wrangler.toml` (assets en `frontend/dist`).
- `npm run deploy` compila el frontend y publica el Worker + assets con Wrangler.
- Tambi?n pod?s correr desde la ra?z: `npm --prefix frontend run build && npx wrangler deploy`.
- Si necesit?s cambiar el nombre del Worker/dominio, edit? `name` en `wrangler.toml`.

## Contrato de API que espera el frontend

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/posts` | Avisos **vigentes**. Los dados de baja no se devuelven. |
| `POST` | `/api/posts` | Crea un aviso (`multipart/form-data`: campos del aviso + hasta 4 archivos `photos`). El backend asigna un `id` numérico. |
| `GET` | `/api/posts/:id/photos/:n` | Foto `n` (0 a 2) en JPEG, con caché larga. Solo se pide cuando la persona toca "Ver fotos". |
| `DELETE` | `/api/posts/:id` | **Baja oculta**: deja de listarse, el registro se conserva. Lo usan "Ya se resolvió" y "Borrar mi aviso". |

Un job del backend borra definitivamente las bajas cada 24 h.

Modelo de aviso (`Post`, ver `frontend/src/types.ts`):

```json
{
  "id": "18",
  "name": "Marta",
  "kind": "need",            // need | offer | stray
  "category": "rescate",     // rescate, movil, transito, galpon, alimentos, materiales, veterinaria, voluntarios, perdidos, otra
  "title": "3 perros necesitan un hogar temporal",
  "details": "…",
  "zone": "Barranqueras",    // Resistencia | Fontana | Barranqueras | Corrientes capital | Paso de la Patria | San Cosme | Santa Ana de los Guácaras | Riachuelo | Otra zona
  "lat": -27.4851,
  "lng": -58.9392,
  "contact": "3624123456",   // opcional
  "urgent": true,
  "photos": 2,               // cantidad de fotos (0 a 3); las imágenes NO viajan en este JSON
  "createdAt": 1766883720000 // ms desde epoch
}
```

### Fotos

- Máximo 3 por aviso. El frontend las achica a 1280 px y las comprime a JPEG (~100-200 KB) antes de subirlas;
  el backend igual debe validar tipo, tamaño (p. ej. ≤ 500 KB c/u) y cantidad.
- `GET /api/posts` devuelve solo `photos: <cantidad>`: la página no descarga ninguna imagen hasta que se toca "Ver fotos".
- La imagen para historias de Instagram se dibuja en un `<canvas>` con la primera foto: el endpoint de fotos tiene que
  ser del mismo origen o responder `Access-Control-Allow-Origin`, si no el navegador bloquea la imagen.
- Las fotos se borran junto con el aviso en el job de las 24 h.

### Pendiente de decidir en el backend

- Sin cuentas, hoy "mis avisos" se guarda en el navegador. El borrado debería exigir un token
  que el backend entrega al crear el aviso (y/o límite de pedidos por IP).
- Validar y limitar texto, coordenadas dentro de la zona y frecuencia de publicación (anti-spam).
- Paginación por cursor en `GET /api/posts` si crece la cantidad de avisos.
- Links directos: la página abre `/?a=<id>` mostrando ese aviso.
