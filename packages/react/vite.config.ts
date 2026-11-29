import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index' },
    rolldownOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', /^@efds-ui\//],
      // Um arquivo por módulo (espelha src/): o bundler do consumidor descarta o que não usa.
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
        // Next.js (App Router): sem a diretiva, importar um componente num Server Component quebra.
        // Cada módulo sai com ela na primeira linha; o `pack:check` confere.
        banner: '"use client";',
      },
    },
  },
});
