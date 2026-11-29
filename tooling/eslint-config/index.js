import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      'documentos do projeto/**',
      'templates/*/html/vendor/**',
      'examples/**/vendor/**',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['**/*.{js,mjs,cjs}', '**/*.config.{ts,mts}'],
    languageOptions: { globals: globals.node },
  },
  {
    // Vue: os composables `use*` rodam em `setup` (não em componentes React) e os validadores de
    // `emits` têm parâmetros só para a assinatura (`_valor`). As regras de hooks do React não se aplicam.
    files: ['packages/vue/**/*.ts'],
    rules: {
      'react-hooks/rules-of-hooks': 'off',
      'react-hooks/exhaustive-deps': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Páginas HTML dos templates: scripts clássicos no navegador (sem módulos).
    files: ['templates/*/html/**/*.js'],
    languageOptions: { globals: globals.browser, sourceType: 'script' },
  },
);
