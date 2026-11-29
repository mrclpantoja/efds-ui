import { defineConfig } from 'vite';

// ESM com duas entradas: `index` (núcleo vanilla) e `react/index` (wrapper). @efds-ui/behavior e React ficam externos; o IIFE para <script> leva o behavior/export junto (vite.iife.config.ts).
export default defineConfig({
  build: {
    lib: {
      entry: { index: 'src/index.ts', 'react/index': 'src/react/index.ts' },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
    },
    rolldownOptions: {
      external: [/^@efds-ui\//, 'react', 'react-dom', 'react/jsx-runtime'],
      output: {
        // Next.js (App Router): só a entrada React leva a diretiva; o núcleo vanilla não.
        banner: (chunk) => (chunk.fileName.startsWith('react/') ? '"use client";' : ''),
      },
    },
  },
});
