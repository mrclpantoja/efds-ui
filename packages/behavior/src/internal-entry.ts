/**
 * Entrada `@efds-ui/behavior/internal`: o que só o `@efds-ui/react` usa por dentro, para ligar o
 * mesmo código do HTML (Tooltip, Popover, menu sem anchor positioning, regras de erro de formulário,
 * lógica da galeria e do cortador). **Sem garantia de SemVer**: nomes e formas podem mudar em
 * qualquer versão, inclusive menor. Quem escreve HTML ou usa os componentes React não precisa
 * importar daqui.
 */
// Aba no `#` do endereço (Tabs)
export { readHash, writeHash } from './core/hash';
// Conteúdo salvo (`.eds-prose`)
export { bindProse } from './components/prose';
export type { ProseOptions } from './components/prose';
// Tooltip, Popover e posicionamento
export { tooltipBehavior, TOOLTIP_SHOW_DELAY } from './components/tooltip';
export { popoverBehavior } from './components/popover';
export {
  followScrollTop,
  placeMenuFallback,
  supportsAnchorPositioning,
  supportsAnchorScope,
} from './core/position';
export { bindMenuKeys } from './core/menu';
export {
  focusMainAfterNavigation,
  isSidebarCompact,
  showSidebarFlyout,
  toggleSidebarOverlay,
  watchSidebarCompact,
  watchSidebarLabels,
} from './core/sidebar';
// Foco devolvido ao gatilho quando o item que abriu o diálogo sumiu com o menu
export { focusOrigin, popoverChain } from './core/focus-origin';
// Esc dentro de um <dialog> e paleta sobre outro diálogo
export { containLooseEscape, dialogBlocking, holdEscape } from './core/dialog-escape';
export type { Behavior } from './core/registry';
export type { Placement } from './core/position';
// Erros de formulário e resumo de erros
export {
  applyValidator,
  applyValidatorBy,
  isFormControl,
  representativeOf,
  validatableControls,
  composeErrorText,
  fieldLabel,
  fieldMessage,
  summaryTitle,
  validatorMessage,
} from './core/form-errors';
export type { FormControl } from './core/form-errors';
export { isFormValid, isSubmitBlocked, isValidating, markValidating } from './core/form-state';
// Erros de validação devolvidos pelo servidor (422/400): leitura e pareamento com os campos
export { findControl, normalizeFieldName, parseServerErrors } from './core/server-errors';
export type { ServerErrors, ServerFieldError } from './core/server-errors';
// Galeria e cortador de imagem
export {
  announcement,
  clampIndex,
  downloadName,
  indexForKey,
  lightboxKeyAction,
  limitInfo,
  neighborIndexes,
  parseLimit,
  swipeDirection,
} from './image/gallery-logic';
export type { LightboxAction, LightboxKeyContext } from './image/gallery-logic';
export { createZoomController } from './image/zoom-controller';
export type { ZoomController, ZoomControllerOptions, ZoomState } from './image/zoom-controller';
export { LIGHTBOX_ZOOM_MAX, LIGHTBOX_ZOOM_MIN } from './image/zoom-logic';
export { createCarouselController } from './image/carousel-controller';
export type {
  CarouselController,
  CarouselControllerOptions,
  CarouselState,
  CarouselTexts,
} from './image/carousel-controller';
export {
  AUTOPLAY_MIN,
  DOTS_MAX,
  effectiveIndicators,
  normalizeAutoplay,
  startOfPage,
  visibleSummary,
} from './image/carousel-logic';
export type { CarouselIndicators, CarouselReason } from './image/carousel-logic';
export { clampPercent } from './image/compare-logic';
export { createCropperController } from './image/cropper-controller';
export type {
  CropperController,
  CropperControllerOptions,
  CropperTexts,
} from './image/cropper-controller';
// Visualizador de arquivos: tipo, tamanho e regras comuns ao HTML e ao React
export { extensionOf, formatFileSize, kindOf } from './core/file-kind';
// URL vinda de dados só vira src/href depois de passar por aqui
export { safeUrl } from './core/safe-url';
export type { SafeUrlOptions } from './core/safe-url';
// Cabeçalhos de CSRF só para a mesma origem
export { downloadNeedsNewTab, sameOriginHeaders } from './core/request-headers';
export type { FileKind } from './core/file-kind';
export {
  PAN_STEP,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEPS,
  ViewerLoadError,
  actualSizeZoom,
  blocksViewerKeys,
  canEmbedPdf,
  isBrokenPdf,
  clampPan,
  clampZoom,
  isSideways,
  nextRotation,
  readTextLimited,
  resolveViewerOptions,
  stepZoom,
  viewerDefaults,
  viewerKeyAction,
  sanitizeViewerItem,
  viewerKind,
} from './core/viewer-logic';
export type {
  ViewerAction,
  ViewerErrorReason,
  ViewerItem,
  ViewerKeyContext,
  ViewerOptions,
  ViewerPdfMode,
  ViewerTrack,
} from './core/viewer-logic';
// Gerenciador de arquivos: controlador, textos, caminhos, tipos e ícones
export { createFilesController } from './files/controller';
export type {
  AnyEntry,
  ConflictAnswer,
  FilesAction,
  FilesController,
  FilesControllerOptions,
  FilesEventName,
  FilesMode,
  FilesState,
  FilesStatus,
  FilesUi,
  FilesView,
  OpResult,
  UploadJob,
  ViewerEntry,
} from './files/controller';
export { FILES_ICONS } from './files/icons';
export type { FilesIcon } from './files/icons';
export {
  ancestorsOf,
  entryKind as filesEntryKind,
  formatDateTime as formatFilesDate,
  formatSize as formatFilesSize,
  isInside,
  nameProblem,
  parentOf,
  baseName as pathBaseName,
  extensionOf as filesExtensionOf,
} from './files/logic';
export type { SortKey as FilesSortKey, SortState as FilesSortState } from './files/logic';
export { defaultFilesTexts, fill as fillTemplate, plural as pluralTemplate } from './files/texts';
export type { FilesTexts } from './files/texts';
// Visões salvas: o mesmo modelo do DataGrid e da Table (React)
export {
  MAX_VIEW_NAME,
  VIEW_PARTS,
  checkViewName,
  createViewsModel,
  loadStoredViews,
  normalizeViewName,
  parseViews,
  pickViewState,
  sanitizeViewState,
  serializeViews,
  storeViews,
  viewMatches,
} from './core/table-views';
export type {
  SavedView,
  ViewChangeDetail,
  ViewChangeReason,
  ViewNameError,
  ViewPart,
  ViewResult,
  ViewState,
  ViewsConfig,
  ViewsModel,
} from './core/table-views';
