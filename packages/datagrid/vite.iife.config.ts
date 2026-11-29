import { defineConfig } from 'vite';

// Pacote único para <script src defer>: leva o behavior/export junto e mescla `window.EDS.datagrid`.
export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: {
      entry: 'src/iife.ts',
      formats: ['iife'],
      name: 'EDSDataGrid',
      fileName: () => 'eds-datagrid.js',
    },
  },
});
