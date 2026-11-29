import { defineConfig } from 'vite';

// ESM com duas entradas: `index` (núcleo vanilla) e `react/index` (wrapper). Sem dependência de runtime;
// React fica externo. O IIFE para <script> está em vite.iife.config.ts.
export default defineConfig({
  build: {
    lib: {
      entry: { index: 'src/index.ts', 'react/index': 'src/react/index.ts' },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
    },
    rolldownOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
      output: {
        // Next.js (App Router): só a entrada React leva a diretiva; o núcleo vanilla não.
        banner: (chunk) => (chunk.fileName.startsWith('react/') ? '"use client";' : ''),
      },
    },
  },
});
