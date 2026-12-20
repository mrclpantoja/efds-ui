/**
 * Painel "Visões" do DataGrid: lista com a visão atual marcada, salvar, atualizar, renomear, excluir
 * (com confirmação) e voltar ao padrão. Só monta DOM com as classes do core; a lógica (nomes, lista,
 * armazenamento) é do modelo em `@efds-ui/behavior/export`.
 */
import { MAX_VIEW_NAME } from '@efds-ui/behavior/export';
import type { SavedView, ViewNameError, ViewResult } from '@efds-ui/behavior/export';
import { fill } from './texts';
import type { DataGridTexts } from './types';

export interface ViewsPanelHost {
  texts: DataGridTexts;
  uid: string;
  list(): SavedView[];
  current(): string | null;
  /** O estado atual difere da visão atual (e há uma visão atual da pessoa para atualizar). */
  canUpdate(): boolean;
  /** Aviso de que as visões ficam neste navegador, e com o quê; `null` se não ficam. */
  storedNote(): string | null;
  apply(name: string | null): void;
  save(name: string): ViewResult;
  update(): ViewResult;
  rename(from: string, to: string): ViewResult;
  remove(name: string): ViewResult;
  /** Redimensiona o popup depois de uma troca de conteúdo. */
  place(): void;
}

export interface ViewsPanel {
  root: HTMLElement;
  /** Refaz a lista (a lista mudou por fora). */
  refresh(): void;
  focus(): void;
}

type Mode =
  | { kind: 'list' }
  | { kind: 'save' }
  | { kind: 'rename'; name: string }
  | { kind: 'delete'; name: string };

function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  attrs: Record<string, string> = {},
): HTMLElementTagNameMap[K] {
  const out = document.createElement(tag);
  if (className) out.className = className;
  for (const [name, value] of Object.entries(attrs)) out.setAttribute(name, value);
  return out;
}

export function createViewsPanel(host: ViewsPanelHost): ViewsPanel {
  const { texts } = host;
  const root = node('div', 'eds-datagrid-pop-form eds-datagrid-views');
  let mode: Mode = { kind: 'list' };
  let focusTarget: () => HTMLElement | null = () => null;
  let serial = 0;

  const errorText = (code: ViewNameError | 'missing' | 'preset'): string =>
    code === 'empty'
      ? texts.viewNameEmpty
      : code === 'long'
        ? fill(texts.viewNameLong, { max: MAX_VIEW_NAME })
        : texts.viewNameDuplicate;

  const button = (label: string, className: string, onClick: () => void): HTMLButtonElement => {
    const b = node('button', className, { type: 'button' });
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  };

  const byView = (name: string | null): HTMLElement | null =>
    Array.from(root.querySelectorAll<HTMLElement>('[data-view]')).find(
      (b) => b.dataset.view === name,
    ) ?? null;
  const byAct = (act: string, label?: string): HTMLElement | null =>
    Array.from(root.querySelectorAll<HTMLElement>(`[data-act="${act}"]`)).find(
      (b) => label === undefined || b.getAttribute('aria-label') === label,
    ) ?? null;

  const back = (target?: () => HTMLElement | null): void => {
    mode = { kind: 'list' };
    render(target);
  };

  function renderList(): void {
    const title = node('p', 'eds-datagrid-pop-title');
    title.textContent = texts.viewsTitle;
    root.append(title);
    const views = host.list();
    const current = host.current();
    if (views.length === 0) {
      const empty = node('p', 'eds-datagrid-pop-note');
      empty.textContent = texts.viewsEmpty;
      root.append(empty);
    } else {
      const list = node('ul', 'eds-datagrid-pop-list eds-datagrid-view-list');
      for (const view of views) {
        const item = node('li', 'eds-datagrid-view');
        const apply = node('button', 'eds-datagrid-view-apply', {
          type: 'button',
          'data-view': view.name,
        });
        if (view.name === current) apply.setAttribute('aria-current', 'true');
        const name = node('span', 'eds-datagrid-view-name');
        name.textContent = view.name;
        apply.append(name);
        if (view.preset) {
          const fixed = node('span', 'eds-datagrid-view-fixed');
          fixed.textContent = texts.viewFixed;
          apply.append(fixed);
        }
        apply.addEventListener('click', () => host.apply(view.name));
        item.append(apply);
        if (!view.preset) {
          const rename = button(
            texts.viewRename,
            'eds-button eds-button-ghost eds-button-sm',
            () => {
              mode = { kind: 'rename', name: view.name };
              render();
            },
          );
          rename.setAttribute('aria-label', `${texts.viewRename} ${view.name}`);
          rename.dataset.act = 'rename';
          const remove = button(
            texts.viewDelete,
            'eds-button eds-button-ghost eds-button-sm',
            () => {
              mode = { kind: 'delete', name: view.name };
              render();
            },
          );
          remove.setAttribute('aria-label', `${texts.viewDelete} ${view.name}`);
          remove.dataset.act = 'delete';
          item.append(rename, remove);
        }
        list.append(item);
      }
      root.append(list);
    }
    const stored = host.storedNote();
    if (stored !== null) {
      const note = node('p', 'eds-datagrid-pop-note');
      note.textContent = stored;
      root.append(note);
    }
    const actions = node('div', 'eds-datagrid-pop-actions');
    const save = button(texts.viewSave, 'eds-button eds-button-secondary eds-button-sm', () => {
      mode = { kind: 'save' };
      render();
    });
    save.dataset.act = 'save';
    actions.append(save);
    if (host.canUpdate()) {
      const update = button(
        texts.viewUpdate,
        'eds-button eds-button-secondary eds-button-sm',
        () => {
          const done = host.update();
          if (done.ok) render(() => byView(host.current()));
        },
      );
      update.dataset.act = 'update';
      actions.append(update);
    }
    const reset = button(texts.viewReset, 'eds-button eds-button-ghost eds-button-sm', () =>
      host.apply(null),
    );
    reset.dataset.act = 'reset';
    actions.append(reset);
    root.append(actions);
  }

  function renderNameForm(
    initial: string,
    onSubmit: (name: string) => ViewResult,
    origin: string,
    returnTo: () => HTMLElement | null,
  ): void {
    const id = `${host.uid}-view-${++serial}`;
    const form = node('form', 'eds-datagrid-pop-form', { novalidate: '' });
    const title = node('p', 'eds-datagrid-pop-title');
    title.textContent = origin;
    const wrap = node('div', 'eds-datagrid-pop-field');
    const label = node('label', 'eds-label', { for: id });
    label.textContent = texts.viewName;
    const input = node('input', 'eds-input eds-input-sm', {
      id,
      type: 'text',
      autocomplete: 'off',
      'aria-describedby': `${id}-hint`,
    });
    input.value = initial;
    const hint = node('p', 'eds-datagrid-pop-note', { id: `${id}-hint` });
    hint.textContent = fill(texts.viewNameHint, { max: MAX_VIEW_NAME });
    const error = node('p', 'eds-error', { id: `${id}-error`, role: 'alert' });
    error.hidden = true;
    wrap.append(label, input, hint, error);
    const actions = node('div', 'eds-datagrid-pop-actions');
    const submit = node('button', 'eds-button eds-button-primary eds-button-sm', {
      type: 'submit',
    });
    submit.textContent = texts.save;
    const cancel = button(texts.cancel, 'eds-button eds-button-secondary eds-button-sm', () =>
      back(returnTo),
    );
    actions.append(submit, cancel);
    form.append(title, wrap, actions);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const result = onSubmit(input.value);
      if (result.ok) {
        const saved = host.current();
        back(() => byView(saved));
        return;
      }
      error.textContent = errorText(result.error);
      error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', `${id}-error ${id}-hint`);
      input.focus();
    });
    input.addEventListener('input', () => {
      if (error.hidden) return;
      error.hidden = true;
      input.removeAttribute('aria-invalid');
      input.setAttribute('aria-describedby', `${id}-hint`);
    });
    form.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      cancel.click();
    });
    root.append(form);
    focusTarget = () => input;
    queueMicrotask(() => input.select());
  }

  function renderDelete(name: string): void {
    const id = `${host.uid}-view-${++serial}`;
    // O nome do grupo é a pergunta: o foco cai em Cancelar e o leitor de tela a diz.
    const form = node('div', 'eds-datagrid-pop-form', { role: 'group', 'aria-labelledby': id });
    const text = node('p', 'eds-datagrid-pop-title', { id });
    text.textContent = fill(texts.viewConfirmDelete, { name });
    const actions = node('div', 'eds-datagrid-pop-actions');
    const confirm = button(texts.viewDelete, 'eds-button eds-button-danger eds-button-sm', () => {
      host.remove(name);
      back(() => byAct('save'));
    });
    const cancel = button(texts.cancel, 'eds-button eds-button-secondary eds-button-sm', () =>
      back(() => byAct('delete', `${texts.viewDelete} ${name}`)),
    );
    actions.append(confirm, cancel);
    form.append(text, actions);
    form.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      cancel.click();
    });
    root.append(form);
    focusTarget = () => cancel;
  }

  function render(target?: () => HTMLElement | null): void {
    root.replaceChildren();
    focusTarget = target ?? (() => null);
    if (mode.kind === 'list') renderList();
    else if (mode.kind === 'save') {
      renderNameForm(
        '',
        (name) => host.save(name),
        texts.viewSave.replace(/…$/, ''),
        () => byAct('save'),
      );
    } else if (mode.kind === 'rename') {
      const from = mode.name;
      renderNameForm(
        from,
        (name) => host.rename(from, name),
        `${texts.viewRename}: ${from}`,
        () => byAct('rename', `${texts.viewRename} ${from}`),
      );
    } else renderDelete(mode.name);
    host.place();
    const next = focusTarget();
    // Só devolve o foco se ele estava dentro do painel (o painel pode ter sido fechado por fora).
    if (next && root.isConnected) next.focus({ preventScroll: true });
  }

  render();
  // Ao abrir, quem chama decide o foco (`focus()`); a primeira montagem não rouba nada.
  return {
    root,
    refresh() {
      if (mode.kind !== 'list') return;
      const active = document.activeElement;
      const had = root.contains(active) && active instanceof HTMLElement;
      const view = had ? (active as HTMLElement).dataset.view : undefined;
      const act = had ? (active as HTMLElement).dataset.act : undefined;
      const label = had ? (active as HTMLElement).getAttribute('aria-label') : null;
      render(() =>
        !had
          ? null
          : view !== undefined
            ? (byView(view) ?? byAct('save'))
            : act !== undefined
              ? (byAct(act, label ?? undefined) ?? byAct('save'))
              : byAct('save'),
      );
    },
    focus() {
      const first = root.querySelector<HTMLElement>(
        '[aria-current="true"], .eds-datagrid-view-apply',
      );
      (first ?? root.querySelector<HTMLElement>('button, input'))?.focus({ preventScroll: true });
    },
  };
}
