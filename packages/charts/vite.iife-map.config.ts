import { defineConfig } from 'vite';

// Desenho do Brasil para <script src defer>, separado do eds-charts.js: só baixa quem usa o mapa.
export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: {
      entry: 'src/maps/br-iife.ts',
      formats: ['iife'],
      name: 'EDSChartsMapBr',
      fileName: () => 'eds-charts-map-br.js',
    },
  },
});
