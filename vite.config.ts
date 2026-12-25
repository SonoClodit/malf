import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// The palazzo loads apart, but its files are asked for with the page instead of after the app has started.
const preloadPalazzo: Plugin = {
  name: 'preload-palazzo',
  transformIndexHtml: {
    order: 'post',
    handler(_html, { bundle }) {
      const chunks = Object.values(bundle ?? {}).filter((file) => file.type === 'chunk');
      const scene = chunks.find((chunk) => chunk.facadeModuleId?.endsWith('/scene/Palazzo.tsx'));
      const entry = chunks.find((chunk) => chunk.isEntry);
      if (!scene) return [];
      return [scene.fileName, ...scene.imports].filter((file) => file !== entry?.fileName).map((file) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `/${file}` }, injectTo: 'head' as const }));
    },
  },
};

export default defineConfig({ plugins: [react(), preloadPalazzo], build: { outDir: 'dist', sourcemap: true } });
