import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En développement: `npm run dev:server` (port 5000) + `npm run dev:client` (port 5173).
// Le proxy renvoie l'API et les fichiers SEO vers Express.
const target = 'http://localhost:5000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': target,
      '/robots.txt': target,
      '/sitemap.xml': target,
      '/llms.txt': target,
    },
  },
});
