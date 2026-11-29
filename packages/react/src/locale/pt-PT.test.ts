import { defaultFilesTexts } from '@efds-ui/behavior/files';
import { describe, expect, it } from 'vitest';
import { defaultSortableTexts } from '../components/Sortable/core';
import { defaultKanbanTexts } from '../components/Kanban/texts';
import { LOCALE_PT_PT, textsPtPT } from './pt-PT';

describe('textsPtPT (experimental)', () => {
  it('usa a tag pt-PT', () => {
    expect(LOCALE_PT_PT).toBe('pt-PT');
  });

  it('só traz chaves que existem nos textos padrão de cada componente', () => {
    for (const key of Object.keys(textsPtPT.sortable ?? {})) {
      expect(key in defaultSortableTexts, `sortable.${key}`).toBe(true);
    }
    for (const key of Object.keys(textsPtPT.kanban ?? {})) {
      expect(key in defaultKanbanTexts, `kanban.${key}`).toBe(true);
    }
    for (const key of Object.keys(textsPtPT.files ?? {})) {
      expect(key in defaultFilesTexts, `files.${key}`).toBe(true);
    }
  });

  it('escreve no registo europeu', () => {
    expect(textsPtPT.files?.filesLabel).toBe('Gestor de ficheiros');
    expect(textsPtPT.sortable?.dropped?.('A', 1, 2, 'Lista')).toBe(
      'A largado na posição 1 de 2 em Lista.',
    );
    expect(textsPtPT.kanban?.dropped?.('A', 1, 2, 'Feito')).toBe(
      'A largado em Feito, posição 1 de 2.',
    );
  });
});
