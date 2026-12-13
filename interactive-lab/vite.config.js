import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';

// Multi-page React build. Logic/data modules stay framework-free in src/lib/,
// styles in src/styles/, static assets (audio, GLB models) in public/.
// dist/ is pure build output and gitignored.
const pages = ['index', 'starter', 'learn', 'lab', 'practice', 'parents', 'admin'];

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'react-assets',
    rollupOptions: {
      input: Object.fromEntries(pages.map(name => [name, resolve(__dirname, `${name}.html`)])),
    },
  },
});
