/**
 * Gera `dist/sprite.svg` a partir do build: um `<symbol>` por ícone, com id em kebab-case sem
 * "Icon" (`ChevronDownIcon` → `chevron-down`). Para quem usa só HTML, com `<use>`.
 */
import { writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as icons from '../dist/index.js';

const kebab = (name) =>
  name
    .replace(/Icon$/, '')
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase();

const symbols = Object.entries(icons)
  .filter(([name]) => name.endsWith('Icon'))
  .map(([name, Icon]) => {
    const d = /<path d="([^"]+)"/.exec(renderToStaticMarkup(createElement(Icon)))?.[1];
    if (!d) throw new Error(`sprite: ${name} sem desenho.`);
    return `<symbol id="${kebab(name)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></symbol>`;
  });

writeFileSync(
  new URL('../dist/sprite.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join('\n')}\n</svg>\n`,
);
console.log(`sprite.svg: ${symbols.length} ícones.`);
