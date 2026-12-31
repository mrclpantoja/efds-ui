import { initWith } from './init-with';
// Componentes experimentais (só na compilação completa): Sortable, Tree e Lookup
import { initSortable, sortableBehavior } from './components/sortable';
import { initTree, treeBehavior } from './components/tree';
import { initKanban, kanbanBehavior } from './components/kanban';
import { initLookup, lookupBehavior, lookupController } from './components/lookup';
// Validação de formulários e validadores brasileiros (só na compilação completa)
import { errorSummaryBehavior } from './components/error-summary';
import { validateBehavior, validateFormBehavior } from './components/form-validation';
import { initValidate } from './components/validate-init';
import type { BehaviorOptions } from './setup';
// Table avançada (só na compilação completa): filtro por coluna, colunas, preferências e edição
import {
  columnFilterBehavior,
  initTableColumnFilter,
  tableChipsBehavior,
} from './components/table-column-filter';
import {
  columnsPanelBehavior,
  columnsResetBehavior,
  initTableColumns,
  tableColumnsBehavior,
} from './components/table-columns';
import { initTableMerge, tableMergeBehavior } from './components/table-merge';
import { tableViewsBehavior } from './components/table-views';
import { initTableEdit, tableEditBehavior } from './components/table-edit';
// Sortable, Tree e Lookup
export { initSortable, initTree, initLookup, initKanban };
export type { KanbanBeforeChangeDetail, KanbanChangeDetail } from './components/kanban';
export type { TreeChangeAction, TreeNodeData } from './components/tree';
// Lookup: controle programático (`EDS.lookup(el).setValue(...)`)
export { lookupController as lookup };
export type { LookupController } from './components/lookup';
// Exportação
import { initTableExport, tableExportBehavior } from './components/table-export';
// Máscara de entrada
import { initMask, maskBehavior } from './components/mask';
// CEP e formatadores (só na compilação completa)
import { cepBehavior, initCep } from './components/cep';
import { formatBehavior, initFormat } from './components/format';
import { themeColorBehavior } from './components/theme-color';
// Paleta de comandos e agenda (só na compilação completa)
import { agendaBehavior, agendaHandle, initAgenda } from './components/agenda';
import { commandBehavior, initCommand } from './components/command';
// Imagem: galeria e corte (só na compilação completa)
import { galleryBehavior, initGallery } from './components/gallery';
import { cropperBehavior, initCropper } from './components/cropper';
import { carouselBehavior, carouselHandle, initCarousel } from './components/carousel';
import { imageCompareBehavior, initImageCompare } from './components/image-compare';
import { imageZoomBehavior, initImageZoom } from './components/image-zoom';
// Visualizador de arquivos (só na compilação completa)
import { initViewer, viewer, viewerBehavior } from './components/viewer';
// Gerenciador de arquivos (só na compilação completa)
import { filesBehavior, filesHandle, initFiles } from './components/files';
// Modo menu do Dropdown (só na compilação completa)
import { dropdownMenuBehavior, initDropdownMenu } from './components/dropdown-menu';

export * from './setup';
// Tipos dos eventos eds:* (só tipos; mescla o mapa de eventos do DOM)
export type { EdsEventMap } from './events';

/**
 * Liga todos os componentes encontrados em `root` (e os que aparecerem depois nele) e o
 * PageLoader. Devolve `destroy()`. Nada fora de `root` é ligado.
 */
export function init(root: ParentNode = document, options?: BehaviorOptions): () => void {
  return initWith(root, options, [
    sortableBehavior,
    kanbanBehavior,
    treeBehavior,
    lookupBehavior,
    tableExportBehavior,
    columnFilterBehavior,
    tableChipsBehavior,
    // Antes das colunas: completa as linhas com as células cobertas.
    tableMergeBehavior,
    tableColumnsBehavior,
    columnsPanelBehavior,
    columnsResetBehavior,
    tableViewsBehavior,
    tableEditBehavior,
    validateBehavior,
    validateFormBehavior,
    errorSummaryBehavior,
    maskBehavior,
    cepBehavior,
    formatBehavior,
    themeColorBehavior,
    commandBehavior,
    agendaBehavior,
    galleryBehavior,
    cropperBehavior,
    carouselBehavior,
    imageCompareBehavior,
    imageZoomBehavior,
    viewerBehavior,
    filesBehavior,
    dropdownMenuBehavior,
  ]);
}

// Exportação
export { exportData, toCsv, toJson, toPdf, toXlsx } from './export';
export type {
  ExportColumn,
  ExportColumnType,
  ExportData,
  ExportFormat,
  ExportMerge,
  ExportOptions,
} from './export';
export type { ExportScope } from './components/table-export';
export { initTableExport, initTableColumnFilter, initTableColumns, initTableEdit, initTableMerge };
// Validação de formulários e validadores brasileiros
export { initValidate };
export {
  isCep,
  isCnpj,
  isCpf,
  isCpfCnpj,
  isDate,
  isEmail,
  isDateRange,
  isPis,
  isPlate,
  isPhone,
  isVoterId,
  validateBy,
} from './core/validate';
export type { ValidatorName } from './core/validate';
export type { InvalidField } from './core/form-errors';
// Máscara de entrada
export { createMask } from './core/mask';
export type { Mask, MaskName, MaskOptions } from './core/mask';
export { initMask };
// CEP, formatadores e campos
export { initCep, initFormat };
export { lookupCep } from './core/cep';
export type { CepAddress, CepResult } from './core/cep';
export {
  formatBy,
  formatCep,
  formatCnpj,
  formatCpf,
  formatCpfCnpj,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPhone,
  formatRelative,
  maskCpf,
  parseDate,
  parseNumber,
} from './core/format';
export type { FormatName } from './core/format';
export { checkPassword } from './core/fields';
export type { PasswordCheck, PasswordLevel, PasswordRuleId } from './core/fields';
// Tema por cor da organização
export { createTheme, applyTheme, contrastRatio, normalizeHex } from './theme/create-theme';
export type { ContrastCheck, ThemeOptions, ThemeResult, ThemeStep } from './theme/create-theme';
// Paleta de comandos e agenda
export { initAgenda, initCommand };
export type { AgendaEvent, AgendaHandle, AgendaTone } from './components/agenda';
// Agenda: `EDS.agenda(el)` (`setEvents`, `refresh`)
export { agendaHandle as agenda };
export type { CommandItem } from './components/command';
// Imagem: galeria (Lightbox) e corte de foto; as funções puras estão em `@efds-ui/behavior/image`
export { initGallery, initCropper };
// Carrossel (`EDS.carousel(el)`), comparação antes e depois e imagem ampliável
export { initCarousel, initImageCompare, initImageZoom, carouselHandle as carousel };
export type { CarouselHandle } from './components/carousel';
// Visualizador de arquivos: `EDS.viewer.open(items, index)`
export { initViewer, viewer };
export type { ViewerController, ViewerOpenDetail } from './components/viewer';
// Gerenciador de arquivos: `EDS.files(el)`; o cliente e os adaptadores estão em `@efds-ui/behavior/files`
export { initFiles, filesHandle as files, initDropdownMenu };
export type { FilesHandle } from './components/files';
export type { FilesConfig } from './files/config';
export type { UploadConfig } from './core/upload-config';
export type { TableConfig } from './core/table-config';
export type { TableArrayFormat } from './core/table-query';
export type { ViewerItem, ViewerTrack } from './core/viewer-logic';
export type { FileKind } from './core/file-kind';
