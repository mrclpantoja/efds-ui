/**
 * Entrada do pacote completo para <script src defer>: expõe `window.EDS` e liga tudo sozinho.
 * A configuração pela tag está em `iife-boot.ts`.
 */
import { boot } from './iife-boot';
import { configure, init } from './index';

export * from './index';
// Adaptadores do Gerenciador de arquivos (no ESM: `@efds-ui/behavior/files`).
export { createHttpAdapter } from './files/http-adapter';
export { createMemoryAdapter, defaultMemorySeed } from './files/memory-adapter';

boot(init, configure);
