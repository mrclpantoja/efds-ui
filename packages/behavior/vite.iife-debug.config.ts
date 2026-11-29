import { defineConfig } from 'vite';

// Diagnóstico para <script src defer> (só desenvolvimento): window.EDSDebug + EDS.debug (src/debug-iife.ts).
export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: {
      entry: 'src/debug-iife.ts',
      formats: ['iife'],
      name: 'EDSDebug',
      fileName: () => 'eds-behavior-debug.js',
    },
  },
});
