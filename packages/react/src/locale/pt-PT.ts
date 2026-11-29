import { filesTextsPtPT } from '@efds-ui/behavior/files';
import type { LocaleTexts } from '../components/Locale/Locale';

/**
 * Português europeu (pt-PT). EXPERIMENTAL: REVISÃO POR FALANTE NATIVO PENDENTE.
 *
 * Uso: `<LocaleProvider locale={LOCALE_PT_PT} texts={textsPtPT}>`. O locale troca o `Intl` (nomes
 * de mês e dia, datas e números da exportação, euro como moeda padrão); `textsPtPT` entrega os
 * textos de Sortable, Kanban e Gestor de ficheiros. Os demais componentes continuam em pt-BR
 * (que já serve a boa parte do registo europeu) até terem o seu `texts` traduzido; troque-os pela
 * prop `texts` de cada um.
 */
export const LOCALE_PT_PT = 'pt-PT';

export const textsPtPT: LocaleTexts = {
  sortable: {
    help: 'A barra de espaço agarra o item; as setas movem-no; a barra de espaço larga-o; Esc cancela.',
    grabbed: (label, position, size, list) =>
      `${label} agarrado. Posição ${position} de ${size} em ${list}. Use as setas para mover, a barra de espaço para largar e Esc para cancelar.`,
    dropped: (label, position, size, list) =>
      `${label} largado na posição ${position} de ${size} em ${list}.`,
  },
  kanban: {
    dropped: (card, position, size, list) =>
      `${card} largado em ${list}, posição ${position} de ${size}.`,
  },
  files: filesTextsPtPT,
};
