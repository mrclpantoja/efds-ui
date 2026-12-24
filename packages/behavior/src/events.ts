/**
 * Tipos dos eventos `eds:*`: depois de importar `@efds-ui/behavior` (ou
 * `@efds-ui/behavior/events`), `addEventListener('eds:table-sort', (e) => e.detail.reason)` já
 * vem com `e.detail` tipado em `HTMLElement`, `Document` e `Window`.
 *
 * Só tipos: nenhum byte de JavaScript. O teste `events.test.ts` confere esta lista contra os
 * `emit(...)` dos fontes. Os eventos do editor (`eds:editor-*`) e do DataGrid (`eds:datagrid-*`)
 * vêm de outros pacotes e entram aqui com o `detail` simplificado, para quem usa só HTML.
 */
import type { FilterChange } from './components/filter-bar';
import type { KanbanBeforeChangeDetail, KanbanChangeDetail } from './components/kanban';
import type { LoaderHideReason } from './components/loader';
import type { TableQueryDetail } from './components/table-remote';
import type { TreeChangeAction } from './components/tree';
import type { ViewerOpenDetail } from './components/viewer';
import type { FilterValue, SortCriterion } from './core/data';
import type { InvalidField } from './core/form-errors';
import type { ViewerErrorReason, ViewerItem } from './core/viewer-logic';
import type { ExportData, ExportFormat } from './export/types';
import type { FileEntry } from './files/types';
import type { ThemeResult } from './theme/create-theme';
import type { TableQuery } from './core/table-query';
import type { SavedView } from './core/table-views';

type Ev<Detail> = CustomEvent<Detail>;
/** Detalhe vazio (`{}`). */
type None = Record<string, never>;

type ExportScope = 'auto' | 'visible' | 'selected' | 'all';
type TableScope = 'page' | 'all';

interface TableEditBase {
  cell: HTMLTableCellElement;
  row: HTMLTableRowElement;
  rowId: string | null;
  field: string;
}

/** Mapa nome do evento -> `CustomEvent` com o `detail` do evento. */
export interface EdsEventMap {
  // ---- Navegação e sobreposições -----------------------------------------------------------
  'eds:tabs-change': Ev<{ tab: HTMLElement; panel: HTMLElement | null; id: string | null }>;
  'eds:modal-open': Ev<{ trigger: HTMLElement | null }>;
  'eds:modal-close': Ev<{ returnValue: string }>;
  'eds:drawer-open': Ev<{ trigger: HTMLElement | null }>;
  'eds:drawer-close': Ev<{ returnValue: string }>;
  'eds:dropdown-open': Ev<None>;
  'eds:dropdown-close': Ev<None>;
  'eds:dropdown-select': Ev<{ item: HTMLElement; checked?: boolean }>;
  'eds:popover-open': Ev<{ trigger: HTMLElement }>;
  'eds:popover-close': Ev<{ trigger: HTMLElement }>;
  'eds:sidebar-toggle': Ev<{ collapsed: boolean }>;
  'eds:sidebar-compact-change': Ev<{ compact: boolean }>;
  'eds:wizard-beforechange': Ev<{ from: number; to: number; direction: 'next' | 'prev' | 'jump' }>;
  'eds:wizard-change': Ev<{ from: number; to: number; step: HTMLElement; total: number }>;

  // ---- Feedback -----------------------------------------------------------------------------
  'eds:alert-close': Ev<{ alert: HTMLElement }>;
  'eds:toast-close': Ev<{ id: string }>;
  'eds:copy-success': Ev<{ text: string }>;
  'eds:copy-error': Ev<{ text: string }>;
  'eds:notifications-read': Ev<{ id: string | null; unread: number }>;
  'eds:notifications-read-all': Ev<{ unread: number }>;
  'eds:loader-open': Ev<None>;
  'eds:loader-close': Ev<{ reason: LoaderHideReason }>;
  'eds:loader-timeout': Ev<{ pending: number }>;
  'eds:banner-close': Ev<{ id: string | null }>;

  // ---- Tabelas e filtros ----------------------------------------------------------------------
  'eds:table-sort': Ev<{
    column: number;
    label: string;
    direction: 'ascending' | 'descending';
    th: HTMLTableCellElement | null;
    key: string | null;
    sort: SortCriterion[];
    multi: boolean;
    reason: 'replace' | 'add' | 'toggle' | 'remove' | 'clear';
  }>;
  'eds:table-select-change': Ev<{
    count: number;
    rows: HTMLTableRowElement[];
    total: number;
    ids: string[];
    scope: TableScope;
  }>;
  'eds:table-select-all-results': Ev<{ total: number }>;
  'eds:table-bulk-action': Ev<{
    action: string;
    ids: string[];
    rows: HTMLTableRowElement[];
    count: number;
    scope: TableScope;
  }>;
  'eds:table-filter': Ev<{ query: string; count: number }>;
  'eds:table-column-filter': Ev<{
    key: string;
    value: FilterValue | null;
    filters: Record<string, FilterValue>;
    count: number | undefined;
  }>;
  'eds:table-columns-change': Ev<{
    order: string[];
    hidden: string[];
    widths: Record<string, number>;
    reason: 'move' | 'resize' | 'visibility' | 'reset' | 'prefs';
  }>;
  'eds:table-view-change': Ev<{
    name: string | null;
    views: SavedView[];
    reason: 'apply' | 'save' | 'update' | 'rename' | 'delete' | 'reset';
  }>;
  'eds:table-query': Ev<TableQueryDetail>;
  'eds:table-load': Ev<{ query: TableQuery; total: number }>;
  'eds:table-error': Ev<{ error: unknown; retry: () => void }>;
  'eds:table-edit-start': Ev<TableEditBase & { value: string }>;
  'eds:table-edit-commit': Ev<
    TableEditBase & {
      value: string;
      number: number | null;
      previous: string;
      setError: (text: string) => void;
      respondWith: (promise: Promise<{ value?: string; text?: string } | void>) => void;
    }
  >;
  'eds:table-edit-cancel': Ev<TableEditBase>;
  'eds:table-edit-error': Ev<TableEditBase & { message: string; error: unknown }>;
  'eds:table-beforeexport': Ev<{
    format: ExportFormat;
    scope: ExportScope;
    filename: string;
    count: number;
    data: ExportData;
  }>;
  'eds:table-export': Ev<{
    format: ExportFormat;
    scope: ExportScope;
    filename: string;
    count: number;
  }>;
  'eds:filter-change': Ev<FilterChange>;

  // ---- Campos ---------------------------------------------------------------------------------
  'eds:combobox-change': Ev<
    { value: string; label: string } | { values: string[]; labels: string[] }
  >;
  'eds:date-change': Ev<{ value: string | null; date: Date | null }>;
  'eds:daterange-change': Ev<{ start: string | null; end: string | null }>;
  'eds:time-change': Ev<{ value: string; minutes: number | null }>;
  'eds:mask-change': Ev<{ value: string; raw: string }>;
  'eds:number-change': Ev<{ value: number | null; text: string }>;
  'eds:otp-change': Ev<{ value: string }>;
  'eds:otp-complete': Ev<{ value: string }>;
  'eds:password-strength-change': Ev<{ level: number; rules: unknown }>;
  'eds:conditional-change': Ev<{ visible: boolean }>;
  'eds:upload-change': Ev<File[]>;
  'eds:upload-progress': Ev<{ file: File; percent: number }>;
  'eds:upload-complete': Ev<{ file: File; response: unknown }>;
  'eds:upload-error': Ev<{ file: File; message: string }>;
  'eds:lookup-change': Ev<{ code: string; description: string; item: unknown }>;
  'eds:lookup-create': Ev<{ text: string }>;
  'eds:cep-lookup': Ev<{ cep: string; status: 'found' | 'notfound' | 'error'; data?: unknown }>;
  'eds:theme-change': Ev<{ result: ThemeResult }>;

  // ---- Formulários e página -------------------------------------------------------------------
  'eds:form-invalid': Ev<{ fields: InvalidField[] }>;
  'eds:form-submit': Ev<{
    submitter: HTMLElement | null;
    mode: 'native' | 'manual' | 'fetch';
    data: FormData;
  }>;
  'eds:form-success': Ev<{
    text: string;
    response?: Response;
    status?: number;
    value?: unknown;
  }>;
  'eds:form-error': Ev<{
    text: string;
    response?: Response;
    status?: number;
    error?: unknown;
    /** HTTP 422/400 com erros de validação do servidor, já aplicados aos campos. */
    serverErrors?: { fields: InvalidField[]; general: string[] };
  }>;
  'eds:dirty-change': Ev<{ dirty: boolean }>;
  'eds:stepper-section-change': Ev<{ id: string; index: number; label: string }>;
  'eds:session-extend': Ev<None>;
  'eds:session-expire': Ev<None>;

  // ---- Listas, árvores e Kanban ---------------------------------------------------------------
  'eds:sortable-change': Ev<{
    /** Fala do movimento; quem chama `defer()` fica responsável por dizê-la (ou não). */
    announcement: string;
    defer: () => void;
    id: string;
    from: HTMLElement;
    to: HTMLElement;
    fromIndex: number;
    toIndex: number;
    order: string[];
  }>;
  'eds:kanban-beforechange': Ev<KanbanBeforeChangeDetail>;
  'eds:kanban-change': Ev<KanbanChangeDetail>;
  'eds:tree-select': Ev<{ node: HTMLElement; id: string; selected: string[] }>;
  'eds:tree-toggle': Ev<{ node: HTMLElement; id: string; expanded: boolean }>;
  'eds:tree-activate': Ev<{ node: HTMLElement; id: string }>;
  'eds:tree-beforechange': Ev<{
    action: TreeChangeAction;
    node: HTMLElement;
    parent: HTMLElement | null;
    index: number;
    [extra: string]: unknown;
  }>;
  'eds:tree-change': Ev<{
    action: TreeChangeAction;
    node: HTMLElement;
    parent: HTMLElement | null;
    index: number;
    id: string;
    label: string;
    tree: unknown;
  }>;

  // ---- Busca, agenda, imagem e arquivos --------------------------------------------------------
  'eds:command-select': Ev<{
    value: string;
    label: string;
    href: string | null;
    item: HTMLElement | null;
  }>;
  'eds:agenda-month-change': Ev<{ year: number; month: number; from: string; to: string }>;
  'eds:agenda-event-click': Ev<{
    id: string | null;
    title: string;
    date: string | null;
    item: HTMLElement;
  }>;
  'eds:image-load': Ev<{ src: string }>;
  'eds:image-error': Ev<{ src: string }>;
  'eds:gallery-open': Ev<{ index: number; total: number; trigger: HTMLElement | null }>;
  'eds:gallery-change': Ev<{ index: number; total: number; src: string }>;
  'eds:gallery-close': Ev<{ index: number; total: number }>;
  'eds:carousel-change': Ev<{ index: number; total: number; reason: 'user' | 'autoplay' | 'api' }>;
  'eds:compare-change': Ev<{ value: number }>;
  'eds:cropper-apply': Ev<{
    file: File;
    blob: Blob;
    crop: { x: number; y: number; width: number; height: number; rotation: number };
    width: number;
    height: number;
  }>;
  'eds:cropper-cancel': Ev<{ file: File | null }>;
  'eds:viewer-open': Ev<ViewerOpenDetail>;
  'eds:viewer-change': Ev<{ item: ViewerItem; index: number }>;
  'eds:viewer-close': Ev<{ item: ViewerItem; index: number }>;
  'eds:viewer-error': Ev<{ item: ViewerItem; reason: ViewerErrorReason }>;
  'eds:files-request': Ev<{ url: string; init: RequestInit }>;
  'eds:files-navigate': Ev<{ path: string }>;
  'eds:files-select': Ev<{ items: FileEntry[] }>;
  'eds:files-open': Ev<{ item: FileEntry }>;
  'eds:files-change': Ev<{ action: string; items: FileEntry[]; target?: string }>;
  'eds:files-error': Ev<{ action: string; status?: number; error: unknown }>;

  // ---- Outros pacotes (detail simplificado) ----------------------------------------------------
  'eds:editor-change': Ev<{ html: string }>;
  'eds:editor-focus': Ev<None>;
  'eds:editor-blur': Ev<None>;
  'eds:editor-ready': Ev<{ editor: unknown }>;
  'eds:datagrid-load': Ev<{ block: number; rows: number; total: number }>;
  'eds:datagrid-error': Ev<{ error: unknown }>;
  'eds:datagrid-select-change': Ev<{ selected: string[]; count: number; total: number }>;
  'eds:datagrid-copy': Ev<{
    scope: 'selection' | 'cell';
    rows: Record<string, unknown>[];
    columns: string[];
    text: string;
  }>;
  'eds:datagrid-sort': Ev<{ sort: SortCriterion[] }>;
  'eds:datagrid-filter': Ev<{ filters: Record<string, unknown>; search: string }>;
  'eds:datagrid-column-change': Ev<{ action: string; key: string; [extra: string]: unknown }>;
  'eds:datagrid-edit': Ev<{
    rowId: string;
    key: string;
    value: unknown;
    previous: unknown;
    row: unknown;
  }>;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- só mescla o mapa de eventos
  interface HTMLElementEventMap extends EdsEventMap {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- só mescla o mapa de eventos
  interface DocumentEventMap extends EdsEventMap {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- só mescla o mapa de eventos
  interface WindowEventMap extends EdsEventMap {}
}
