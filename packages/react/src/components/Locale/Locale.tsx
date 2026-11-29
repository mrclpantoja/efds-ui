import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { FilesTexts } from '@efds-ui/behavior/files';
import type { KanbanTexts } from '../Kanban/texts';
import type { SortableTexts } from '../Sortable/core';

/** Locale padrão de todos os componentes. */
export const DEFAULT_LOCALE = 'pt-BR';

/**
 * Textos por componente que o `LocaleProvider` entrega a toda a subárvore (a prop `texts` do
 * próprio componente tem prioridade). Cobre só os componentes listados; os demais seguem em
 * `texts` de cada um.
 */
export interface LocaleTexts {
  sortable?: Partial<SortableTexts>;
  kanban?: Partial<KanbanTexts>;
  /** Gerenciador de arquivos (`FileManager`). */
  files?: Partial<FilesTexts>;
}

interface LocaleContextValue {
  locale: string;
  texts: LocaleTexts;
}

const NO_TEXTS: LocaleTexts = {};

const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  texts: NO_TEXTS,
});

export interface LocaleProviderProps {
  /** Tag BCP 47 (ex.: `pt-BR`, `en-US`, `pt-PT`). Padrão: `pt-BR`. */
  locale?: string;
  /**
   * Textos de componentes para este locale, ex.: `textsPtPT` (português europeu, experimental).
   * Sem isso valem os textos padrão em pt-BR.
   */
  texts?: LocaleTexts;
  children?: ReactNode;
}

/**
 * Locale da subárvore: nomes de mês e dia do DatePicker e do DateRangePicker, ordem de texto da
 * ordenação da Table (`sortTableData`) e datas e números da exportação (`TableExport`).
 * Os textos continuam em `texts` de cada componente; o locale só cuida do `Intl`, e `texts`
 * (opcional) entrega um conjunto de textos aos componentes que o leem (`LocaleTexts`). Um
 * `locale` passado direto ao componente tem prioridade.
 */
export function LocaleProvider({
  locale = DEFAULT_LOCALE,
  texts = NO_TEXTS,
  children,
}: LocaleProviderProps) {
  const value = useMemo(() => ({ locale, texts }), [locale, texts]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
LocaleProvider.displayName = 'LocaleProvider';

/** Locale em vigor (o do `LocaleProvider` mais próximo, ou `pt-BR`). */
export function useLocale(): string {
  return useContext(LocaleContext).locale;
}

/** Textos entregues pelo `LocaleProvider` mais próximo (vazio fora dele). */
export function useLocaleTexts(): LocaleTexts {
  return useContext(LocaleContext).texts;
}
