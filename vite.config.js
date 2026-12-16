import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Saat build, website dipublikasikan di GitHub Pages pada sub-path /omi-cozy-kost/.
// Ubah BASE_PATH (atau env VITE_BASE) bila nama repository berbeda.
const BASE_PATH = process.env.VITE_BASE || '/omi-cozy-kost/';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? BASE_PATH : '/',
  plugins: [react()],
  // Saat pengembangan, /api diteruskan ke server API lokal (npm run dev:api).
  server: { port: 5173, open: false, proxy: { '/api': 'http://localhost:3001' } },
}));
