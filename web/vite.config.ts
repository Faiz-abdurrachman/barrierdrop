import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const STATIC_ROUTE_SHELLS = ['brief', 'self-scout', 'audit'];

function emitStaticRouteShells() {
  return {
    name: 'barrierdrop-static-route-shells',
    closeBundle() {
      const distDir = resolve(__dirname, 'dist');
      const indexHtml = resolve(distDir, 'index.html');
      if (!existsSync(indexHtml)) return;
      for (const route of STATIC_ROUTE_SHELLS) {
        copyFileSync(indexHtml, resolve(distDir, `${route}.html`));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), emitStaticRouteShells()],
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        manualChunks: {
          gsap: ['gsap'],
        },
      },
    },
  },
});
