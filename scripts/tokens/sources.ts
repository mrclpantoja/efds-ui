/** Leitura dos JSON de tokens para os testes (a documentação importa os mesmos arquivos). */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MODES, THEMES, type TokenJson, type TokenSources } from './color.ts';

const root = join(import.meta.dirname, '..', '..', 'packages');
const read = (path: string): TokenJson =>
  JSON.parse(readFileSync(join(root, path), 'utf8')) as TokenJson;

export function readTokenSources(): TokenSources {
  return {
    primitives: read('core/tokens/primitives/colors.json'),
    semantic: read('core/tokens/semantic/colors.json'),
    themes: Object.fromEntries(
      THEMES.map((theme) => [theme, read(`themes/tokens/theme-${theme}.json`)]),
    ) as TokenSources['themes'],
    modes: Object.fromEntries(
      MODES.map((mode) => [mode, read(`themes/tokens/mode-${mode}.json`)]),
    ) as TokenSources['modes'],
  };
}
