import { defineConfig } from 'vite';

// Pacote único para <script src defer>: mescla `window.EDS.charts` (e `EDS.chart`) sem apagar o do behavior.
export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: {
      entry: 'src/iife.ts',
      formats: ['iife'],
      name: 'EDSCharts',
      fileName: () => 'eds-charts.js',
    },
  },
});
