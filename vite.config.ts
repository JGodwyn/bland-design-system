import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'index',
    },
    rollupOptions: {
      // Next.js runs files on the server unless they say otherwise: with this line a page can import Bland as it is.
      output: { banner: "'use client';" },
      // Peer and runtime dependencies stay imports, so apps share one copy (React Aria keeps global tooltip state).
      external: ['react', 'react-dom', 'react/jsx-runtime', /^react-aria(\/|$)/, /^react-stately(\/|$)/, /^@floating-ui\//, /^@internationalized\//],
    },
    cssCodeSplit: false,
  },
});
