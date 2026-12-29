import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// En desarrollo, /api se redirige al backend en Rust (ajustar el puerto).
export default defineConfig({
  plugins: [preact()],
  server: {
    proxy: { '/api': 'http://localhost:8080' },
  },
});
