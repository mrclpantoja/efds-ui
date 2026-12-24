/**
 * Importação seletiva: o que cada CSS de `@efds-ui/core/components` precisa (dado puro, sem Node;
 * a documentação importa este arquivo). `scripts/css-deps.test.ts` confere que todo componente está
 * aqui e que toda classe de outro arquivo citada no CSS está classificada.
 *
 * - needs: arquivos sem os quais o markup documentado fica sem estilo;
 * - optional: só para um recurso ou composição (botão de ação, campo em volta, tabela dentro).
 */
export interface CssDeps {
  needs?: readonly string[];
  optional?: readonly string[];
}

export const CSS_DEPS: Readonly<Record<string, CssDeps>> = {
  accordion: {},
  agenda: { needs: ['button', 'popover'] },
  alert: { optional: ['button'] },
  'alert-dialog': { needs: ['modal'], optional: ['field', 'input'] },
  avatar: {},
  badge: {},
  banner: { optional: ['button'] },
  breadcrumb: {},
  button: {},
  'button-group': { needs: ['button'], optional: ['dropdown'] },
  calendar: { needs: ['button'], optional: ['select'] },
  card: { optional: ['button'] },
  carousel: { needs: ['button'], optional: ['image'] },
  chart: { needs: ['table'], optional: ['card', 'stat'] },
  checkbox: { optional: ['field'] },
  chip: {},
  combobox: { needs: ['input'], optional: ['field', 'spinner'] },
  command: { needs: ['modal'], optional: ['button', 'spinner'] },
  copy: { needs: ['button'] },
  cropper: { needs: ['modal', 'button'], optional: ['avatar', 'field', 'file'] },
  datagrid: {
    needs: ['button', 'checkbox', 'input', 'select', 'field'],
    optional: ['chip'],
  },
  datepicker: { needs: ['input', 'calendar'], optional: ['field'] },
  'description-list': {},
  divider: {},
  drawer: { optional: ['button', 'modal', 'sidebar'] },
  dropdown: { needs: ['button'] },
  editor: {
    needs: ['button', 'prose', 'dropdown'],
    optional: ['field', 'textarea', 'file', 'toast'],
  },
  empty: { optional: ['button'] },
  'error-state': { needs: ['empty'], optional: ['button'] },
  'error-summary': {},
  field: {},
  file: { optional: ['field'] },
  files: {
    needs: ['button', 'table', 'dropdown', 'empty', 'input', 'checkbox', 'modal', 'field'],
    optional: ['badge', 'progress', 'skeleton', 'tree'],
  },
  'filter-bar': { needs: ['field', 'input'], optional: ['button', 'chip', 'datepicker', 'select'] },
  gallery: { needs: ['modal', 'button', 'image'] },
  'icon-disc': {},
  image: {},
  'image-compare': { optional: ['image'] },
  input: { optional: ['field'] },
  'input-group': { needs: ['input'], optional: ['button', 'field'] },
  kanban: { needs: ['sortable'], optional: ['button', 'dropdown', 'tag'] },
  lookup: {
    needs: ['input', 'button', 'modal', 'table', 'combobox'],
    optional: ['field', 'spinner'],
  },
  modal: { needs: ['button'], optional: ['drawer'] },
  navbar: { optional: ['button', 'input'] },
  notifications: { needs: ['button', 'popover'], optional: ['icon-disc'] },
  number: { optional: ['field', 'input'] },
  'option-card': { optional: ['field', 'icon-disc'] },
  otp: { optional: ['field'] },
  'page-loader': { needs: ['spinner'], optional: ['button'] },
  pagination: {},
  password: { needs: ['input', 'input-group', 'button'], optional: ['field'] },
  popover: { optional: ['button'] },
  progress: {},
  prose: { optional: ['table'] },
  secret: { needs: ['input', 'input-group', 'button', 'copy'] },
  segmented: {},
  select: { optional: ['field'] },
  session: { needs: ['alert-dialog'] },
  sidebar: {},
  skeleton: {},
  sortable: { optional: ['button'] },
  spinner: {},
  stat: { optional: ['card', 'chart', 'icon-disc', 'skeleton'] },
  stepper: { optional: ['button', 'error-summary', 'field', 'input'] },
  switch: { optional: ['field'] },
  tabs: {},
  table: {
    optional: ['button', 'card', 'checkbox', 'empty', 'pagination', 'popover', 'skeleton'],
  },
  'table-columns': { needs: ['table', 'button', 'popover', 'checkbox'] },
  'table-edit': { needs: ['table', 'input'], optional: ['field', 'select', 'textarea'] },
  tag: { optional: ['chip'] },
  textarea: { optional: ['field'] },
  'time-picker': { needs: ['input'], optional: ['field'] },
  timeline: {},
  toast: { needs: ['button'], optional: ['drawer'] },
  tooltip: {},
  tree: { needs: ['dropdown', 'input'], optional: ['sortable'] },
  upload: { needs: ['button'], optional: ['field'] },
  viewer: { needs: ['button', 'empty'] },
};

/** Fecho transitivo de `needs`: o próprio componente e tudo o que ele exige, em ordem de import. */
export function filesFor(component: string): string[] {
  const out: string[] = [];
  const visit = (name: string): void => {
    if (out.includes(name)) return;
    for (const next of CSS_DEPS[name]?.needs ?? []) visit(next);
    if (!out.includes(name)) out.push(name);
  };
  visit(component);
  return out;
}

/** Recortes medidos na documentação (os arquivos de base entram em todos). */
export const CSS_RECIPES: readonly { name: string; components: readonly string[] }[] = [
  { name: 'Só botões', components: ['button'] },
  { name: 'Formulário simples', components: ['button', 'field', 'input', 'select', 'checkbox'] },
  { name: 'Listagem', components: ['table', 'pagination', 'filter-bar', 'badge', 'dropdown'] },
  { name: 'Shell da aplicação', components: ['sidebar', 'navbar', 'button', 'dropdown'] },
];

/** Base comum dos recortes, relativa a `dist/` do core. */
export const CSS_BASE_FILES = [
  'tokens.css',
  'base.css',
  'layout/stack.css',
  'layout/utilities.css',
];
export const CSS_SHELL_FILES = ['layout/app.css'];
