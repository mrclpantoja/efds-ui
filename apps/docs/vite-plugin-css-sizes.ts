import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';
import { CSS_BASE_FILES, CSS_RECIPES, CSS_SHELL_FILES, filesFor } from '../../scripts/css-deps-map';

const ID = 'virtual:eds-css-sizes';
const dist = fileURLToPath(new URL('../../packages/core/dist/', import.meta.url));

/** Gzip do conjunto concatenado, ou `null` se o core ainda não foi compilado. */
function gzip(files: string[]): number | null {
  if (!files.every((file) => existsSync(dist + file))) return null;
  return gzipSync(Buffer.concat(files.map((file) => readFileSync(dist + file))), { level: 9 })
    .length;
}

/**
 * Módulo virtual com os tamanhos medidos do CSS publicado (dist do core), para o guia de
 * importação seletiva não carregar número digitado à mão.
 */
export function cssSizes(): Plugin {
  return {
    name: 'efds-docs-css-sizes',
    resolveId: (id) => (id === ID ? `\0${ID}` : null),
    load(id) {
      if (id !== `\0${ID}`) return null;
      const recipes = CSS_RECIPES.map((recipe) => {
        const shell = recipe.components.includes('sidebar') ? CSS_SHELL_FILES : [];
        const components = [...new Set(recipe.components.flatMap(filesFor))];
        const files = [
          ...CSS_BASE_FILES,
          ...shell,
          ...components.map((name) => `components/${name}.css`),
        ];
        return { name: recipe.name, files, bytes: gzip(files) };
      });
      return `export const recipes = ${JSON.stringify(recipes)};\nexport const full = ${JSON.stringify(gzip(['index.css']))};`;
    },
  };
}
