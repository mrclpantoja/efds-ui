/**
 * Dados de autocomplete para a IDE gerados do registro de atributos (função pura, sem DOM).
 * Quem grava os arquivos é `scripts/ide-data.ts` (`pnpm ide:data`); o teste confere que o que
 * está versionado em `packages/behavior/ide/` é o que o registro gera hoje.
 */
import type { AttributeSpec } from './registry';

export interface HtmlCustomData {
  version: 1.1;
  globalAttributes: {
    name: string;
    description: string;
    values?: { name: string }[];
  }[];
}

const COMPONENT_LABEL = 'efDS.ui';

/** `html.customData` do VS Code: todos os `data-eds-*` que o autor escreve, com valores e descrição. */
export function buildHtmlCustomData(attributes: readonly AttributeSpec[]): HtmlCustomData {
  return {
    version: 1.1,
    globalAttributes: attributes
      .filter((a) => !a.internal)
      .map((a) => {
        const notes = [`${COMPONENT_LABEL} (${a.component})`];
        if (a.boolean) notes.push('Booleano: presente liga; ="false" desliga.');
        if (a.list) notes.push('Aceita uma lista separada por vírgula.');
        if (a.ref === 'id') notes.push('O valor é o id de outro elemento.');
        if (a.ref === 'selector') notes.push('O valor é um seletor CSS.');
        const values = a.values?.filter((v) => v !== '').map((name) => ({ name }));
        return {
          name: a.name,
          description: `${a.description}\n\n${notes.join(' · ')}`,
          ...(values && values.length > 0 ? { values } : {}),
        };
      })
      .sort((x, y) => (x.name < y.name ? -1 : x.name > y.name ? 1 : 0)),
  };
}
