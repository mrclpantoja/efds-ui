/**
 * Visões salvas da Table avançada: `table[data-eds-table-views="chave"]` + botão
 * `[data-eds-views-for="ID"][popovertarget]` com o painel (`[popover]`) preenchido por aqui.
 * Uma visão guarda filtros, busca, ordenação e as colunas (ordem, largura, visibilidade); a lógica
 * (nomes, lista, armazenamento) é de `core/table-views.ts`, comum ao DataGrid.
 *
 * LGPD: filtros e busca podem ter dado pessoal. Nada é guardado sem `data-eds-table-views` e
 * `data-eds-views-include` deixa `search` e `filters` de fora. Só entra no IIFE completo.
 */
import { emit, uid } from '../core/dom';
import { format, getMessages } from '../core/config';
import type { Messages } from '../core/config';
import { bindAll, type Behavior } from '../core/registry';
import { refreshRows } from '../core/table-rows';
import { hubFor, isRemote, tableById } from '../core/table-hub';
import {
  MAX_VIEW_NAME,
  VIEW_PARTS,
  createViewsModel,
  keepsPersonal,
  normalizeViewName,
  pickViewState,
  sanitizeViewState,
  viewMatches,
} from '../core/table-views';
import type {
  SavedView,
  ViewNameError,
  ViewPart,
  ViewResult,
  ViewState,
} from '../core/table-views';
import { acquireColumns } from './table-columns';
import { popoverBehavior } from './popover';

type Mode =
  | { kind: 'list' }
  | { kind: 'save' }
  | { kind: 'rename'; name: string }
  | { kind: 'delete'; name: string };

const node = <K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className?: string,
  attrs: Record<string, string> = {},
): HTMLElementTagNameMap[K] => {
  const out = doc.createElement(tag);
  if (className) out.className = className;
  for (const [name, value] of Object.entries(attrs)) out.setAttribute(name, value);
  return out;
};

function readInclude(raw: string | null): ViewPart[] | undefined {
  if (raw === null) return undefined;
  const wanted = raw.split(/[\s,]+/).filter(Boolean);
  return VIEW_PARTS.filter((p) => wanted.includes(p));
}

function readPresets(panel: HTMLElement): SavedView[] {
  const script = panel.querySelector<HTMLScriptElement>(
    'script[type="application/json"][data-eds-views-presets]',
  );
  if (!script) return [];
  try {
    const raw: unknown = JSON.parse(script.textContent ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((item): SavedView[] =>
      item && typeof item === 'object' && typeof (item as SavedView).name === 'string'
        ? [{ name: (item as SavedView).name, state: (item as SavedView).state ?? {} }]
        : [],
    );
  } catch {
    return [];
  }
}

/** `button[data-eds-views-for="ID"]`: painel "Visões" da tabela. */
export const tableViewsBehavior: Behavior = {
  name: 'table-views',
  selector: '[data-eds-views-for]',
  bind(el) {
    const button = el;
    const doc = button.ownerDocument;
    const table = tableById(doc, button.getAttribute('data-eds-views-for'));
    const key = table?.getAttribute('data-eds-table-views')?.trim();
    const panelId = button.getAttribute('popovertarget');
    const panel = panelId ? doc.getElementById(panelId) : null;
    // Sem a chave na tabela nada é guardado: o botão fica como o autor o deixou.
    if (!table || !key || !panel) return;

    const hub = hubFor(table);
    const { api: columns, release } = acquireColumns(table);
    const presets = readPresets(panel);
    panel.querySelector('script[data-eds-views-presets]')?.remove();
    const include = readInclude(table.getAttribute('data-eds-views-include'));
    const wasHidden = button.hidden;
    const originalLabel = button.textContent ?? '';
    button.hidden = false;
    const stopPopover =
      !button.hasAttribute('data-eds-popover') && button.hasAttribute('popovertarget')
        ? popoverBehavior.bind(button)
        : undefined;
    const ac = new AbortController();
    const { signal } = ac;
    const id = uid('eds-views');

    const model = createViewsModel({ storageKey: key, presets, include }, (detail) =>
      emit(table, 'table-view-change', detail),
    );
    const m = (): Messages => getMessages();
    let defaults: ViewState = {};
    const searchInput = (): HTMLInputElement | null =>
      doc.querySelector<HTMLInputElement>(`input[data-eds-table-filter="${table.id}"]`);

    const known = (): string[] => {
      const keys = new Set(columns.ids());
      for (const th of table.querySelectorAll('thead th[data-eds-col]')) {
        const col = th.getAttribute('data-eds-col');
        if (col) keys.add(col);
      }
      return [...keys];
    };

    const capture = (): ViewState => {
      const state = hub.controller.getState();
      const widths = columns.canResize() ? state.columns.widths : {};
      return pickViewState(
        {
          search: state.query.q,
          filters: state.query.filters,
          sort: state.query.sort,
          order: state.columns.order,
          hidden: state.columns.hidden,
          widths,
        },
        model.include,
      );
    };

    const modified = (): boolean => {
      const name = model.current();
      const view = name ? model.find(name) : undefined;
      return !!view && !viewMatches(capture(), view.state, model.include);
    };

    /** Painel aberto na lista: acompanha o estado (marca "alterada", Atualizar) sem tirar o foco do lugar. */
    const refreshOpenList = (): void => {
      if (mode.kind !== 'list' || !root.isConnected) return;
      let open = false;
      try {
        open = panel.matches(':popover-open');
      } catch {
        open = false;
      }
      if (!open) return;
      const buttons = [...root.querySelectorAll<HTMLElement>('button')];
      const at = buttons.indexOf(document.activeElement as HTMLElement);
      const before = root.innerHTML;
      render();
      if (root.innerHTML === before && at < 0) return;
      if (at >= 0) {
        const after = [...root.querySelectorAll<HTMLElement>('button')];
        (after[Math.min(at, after.length - 1)] ?? after[0])?.focus({ preventScroll: true });
      }
    };

    /**
     * Troca o rótulo sem recriar o nó de texto: o filtro chama isto enquanto a pessoa clica, e o Safari
     * descarta o clique quando o nó apertado sai do DOM antes de soltar.
     */
    const setLabel = (text: string): void => {
      if (button.textContent === text) return;
      const only = button.childNodes.length === 1 ? button.firstChild : null;
      if (only?.nodeType === Node.TEXT_NODE) only.nodeValue = text;
      else button.textContent = text;
    };

    const syncButton = (): void => {
      const name = model.current();
      if (!name) {
        setLabel(originalLabel);
        return;
      }
      const label = format(m().tableViewCurrent, { name });
      setLabel(modified() ? format(m().tableViewModified, { name: label }) : label);
      refreshOpenList();
    };

    /** Aplica o estado (já limpo) à tabela: uma só consulta ao servidor, um só refresh local. */
    const applyState = (raw: ViewState): void => {
      const state = sanitizeViewState(raw, known());
      const inc = (part: ViewPart) => !model.include || model.include.includes(part);
      const next: Parameters<typeof hub.controller.setState>[0] = { page: 1 };
      if (inc('sort') && raw.sort) next.sort = state.sort ?? [];
      if (inc('filters') && raw.filters) next.filters = state.filters ?? {};
      if (inc('columns')) {
        const cols: NonNullable<typeof next.columns> = {};
        if (state.order) {
          const current = hub.getColumns().order;
          cols.order = [...state.order, ...current.filter((c) => !state.order?.includes(c))];
        }
        if (raw.hidden) cols.hidden = state.hidden ?? [];
        if (raw.widths) cols.widths = state.widths ?? {};
        if (Object.keys(cols).length > 0) next.columns = cols;
      }
      const searching = inc('search') && raw.search !== undefined;
      const text = (raw.search ?? '').trim();
      const input = searchInput();
      if (searching) {
        hub.query.q = text;
        if (input) input.value = text;
      }
      hub.controller.setState(next);
      if (isRemote(table)) {
        hub.request('filter');
      } else {
        if (searching && input) {
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('search', { bubbles: true }));
        }
        refreshRows(table);
      }
    };

    // ---- Painel --------------------------------------------------------------------------
    const root = node(doc, 'div', 'eds-table-views');
    let mode: Mode = { kind: 'list' };
    let serial = 0;

    const errorText = (code: ViewNameError | 'missing' | 'preset'): string =>
      code === 'empty'
        ? m().tableViewNameEmpty
        : code === 'long'
          ? format(m().tableViewNameLong, { max: MAX_VIEW_NAME })
          : m().tableViewNameDuplicate;

    const small = 'eds-button eds-button-sm';
    const makeButton = (label: string, className: string, onClick: () => void) => {
      const b = node(doc, 'button', className, { type: 'button' });
      b.textContent = label;
      b.addEventListener('click', onClick, { signal });
      return b;
    };
    const byView = (name: string | null) =>
      Array.from(root.querySelectorAll<HTMLElement>('[data-view]')).find(
        (b) => b.dataset.view === name,
      ) ?? null;
    const byAct = (act: string, label?: string) =>
      Array.from(root.querySelectorAll<HTMLElement>(`[data-act="${act}"]`)).find(
        (b) => label === undefined || b.getAttribute('aria-label') === label,
      ) ?? null;
    const back = (target?: () => HTMLElement | null) => {
      mode = { kind: 'list' };
      render(target);
    };

    const choose = (name: string | null): void => {
      if (name === null) {
        // Voltar ao padrão: busca, filtros e ordem de quando a tabela foi ligada. As colunas ficam com o
        // `reset()`: o estado ao ligar já trazia as preferências guardadas da pessoa.
        columns.reset();
        applyState({
          search: defaults.search ?? '',
          filters: defaults.filters,
          sort: defaults.sort,
        });
        model.select(null);
        emit(table, 'table-view-change', {
          name: null,
          views: model.list(),
          reason: 'reset',
        });
        hub.announce(m().tableViewResetDone);
      } else {
        const view = model.find(name);
        if (!view) return;
        applyState(view.state);
        model.select(name);
        emit(table, 'table-view-change', {
          name,
          views: model.list(),
          reason: 'apply',
        });
        hub.announce(format(m().tableViewApplied, { name }));
      }
      syncButton();
      try {
        if (panel.matches(':popover-open')) panel.hidePopover();
      } catch {
        // Sem Popover API (ambiente antigo): o painel já está como o autor o deixou.
      }
      button.focus();
    };

    const renderList = (): void => {
      const title = node(doc, 'p', 'eds-table-views-title');
      title.textContent = m().tableViewsTitle;
      root.append(title);
      const views = model.list();
      const current = model.current();
      if (views.length === 0) {
        const empty = node(doc, 'p', 'eds-table-views-note');
        empty.textContent = m().tableViewsEmpty;
        root.append(empty);
      } else {
        const list = node(doc, 'ul', 'eds-table-views-list');
        for (const view of views) {
          const item = node(doc, 'li', 'eds-table-view');
          const apply = node(doc, 'button', 'eds-table-view-apply', {
            type: 'button',
            'data-view': view.name,
          });
          if (view.name === current) apply.setAttribute('aria-current', 'true');
          const name = node(doc, 'span', 'eds-table-view-name');
          name.textContent = view.name;
          apply.append(name);
          if (view.preset) {
            const fixed = node(doc, 'span', 'eds-table-view-fixed');
            fixed.textContent = m().tableViewFixed;
            apply.append(fixed);
          }
          apply.addEventListener('click', () => choose(view.name), { signal });
          item.append(apply);
          if (!view.preset) {
            const rename = makeButton(m().tableViewRename, `${small} eds-button-ghost`, () => {
              mode = { kind: 'rename', name: view.name };
              render();
            });
            rename.setAttribute('aria-label', `${m().tableViewRename} ${view.name}`);
            rename.dataset.act = 'rename';
            const remove = makeButton(m().tableViewDelete, `${small} eds-button-ghost`, () => {
              mode = { kind: 'delete', name: view.name };
              render();
            });
            remove.setAttribute('aria-label', `${m().tableViewDelete} ${view.name}`);
            remove.dataset.act = 'delete';
            item.append(rename, remove);
          }
          list.append(item);
        }
        root.append(list);
      }
      if (model.persists) {
        const note = node(doc, 'p', 'eds-table-views-note');
        note.textContent = keepsPersonal(model.include)
          ? m().tableViewsStored
          : m().tableViewsStoredPlain;
        root.append(note);
      }
      const actions = node(doc, 'div', 'eds-table-views-actions');
      const save = makeButton(m().tableViewSave, `${small} eds-button-secondary`, () => {
        mode = { kind: 'save' };
        render();
      });
      save.dataset.act = 'save';
      actions.append(save);
      const currentView = current ? model.find(current) : undefined;
      if (currentView && !currentView.preset && modified()) {
        const update = makeButton(m().tableViewUpdate, `${small} eds-button-secondary`, () => {
          const done = model.update(capture());
          if (done.ok) {
            hub.announce(format(m().tableViewUpdated, { name: model.current() ?? '' }));
            syncButton();
            render(() => byView(model.current()));
          }
        });
        update.dataset.act = 'update';
        actions.append(update);
      }
      const reset = makeButton(m().tableViewReset, `${small} eds-button-ghost`, () => choose(null));
      reset.dataset.act = 'reset';
      actions.append(reset);
      root.append(actions);
    };

    const renderNameForm = (
      initial: string,
      onSubmit: (name: string) => ViewResult,
      heading: string,
      returnTo: () => HTMLElement | null,
      done: (name: string) => string,
    ): void => {
      const fid = `${id}-${++serial}`;
      const form = node(doc, 'form', 'eds-table-views-form', { novalidate: '' });
      const title = node(doc, 'p', 'eds-table-views-title');
      title.textContent = heading;
      const wrap = node(doc, 'div', 'eds-table-views-field');
      const label = node(doc, 'label', 'eds-label', { for: fid });
      label.textContent = m().tableViewName;
      const input = node(doc, 'input', 'eds-input eds-input-sm', {
        id: fid,
        type: 'text',
        autocomplete: 'off',
        'aria-describedby': `${fid}-hint`,
      });
      input.value = initial;
      const hint = node(doc, 'p', 'eds-table-views-note', { id: `${fid}-hint` });
      hint.textContent = format(m().tableViewNameHint, { max: MAX_VIEW_NAME });
      const error = node(doc, 'p', 'eds-error', { id: `${fid}-error`, role: 'alert' });
      error.hidden = true;
      wrap.append(label, input, hint, error);
      const actions = node(doc, 'div', 'eds-table-views-actions');
      const submit = node(doc, 'button', `${small} eds-button-primary`, { type: 'submit' });
      submit.textContent = m().tableViewSubmit;
      const cancel = makeButton(m().tableViewCancel, `${small} eds-button-secondary`, () =>
        back(returnTo),
      );
      actions.append(submit, cancel);
      form.append(title, wrap, actions);
      form.addEventListener(
        'submit',
        (event) => {
          event.preventDefault();
          const result = onSubmit(input.value);
          if (result.ok) {
            const saved = model.current();
            hub.announce(done(normalizeViewName(input.value)));
            syncButton();
            back(() => byView(saved));
            return;
          }
          error.textContent = errorText(result.error);
          error.hidden = false;
          input.setAttribute('aria-invalid', 'true');
          input.setAttribute('aria-describedby', `${fid}-error ${fid}-hint`);
          input.focus();
        },
        { signal },
      );
      input.addEventListener(
        'input',
        () => {
          if (error.hidden) return;
          error.hidden = true;
          input.removeAttribute('aria-invalid');
          input.setAttribute('aria-describedby', `${fid}-hint`);
        },
        { signal },
      );
      form.addEventListener(
        'keydown',
        (event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          cancel.click();
        },
        { signal },
      );
      root.append(form);
      queueMicrotask(() => {
        input.focus({ preventScroll: true });
        input.select();
      });
    };

    const renderDelete = (name: string): void => {
      const fid = `${id}-${++serial}`;
      // O nome do grupo é a pergunta: o foco cai em Cancelar e o leitor de tela a diz.
      const box = node(doc, 'div', 'eds-table-views-form', {
        role: 'group',
        'aria-labelledby': fid,
      });
      const text = node(doc, 'p', 'eds-table-views-title', { id: fid });
      text.textContent = format(m().tableViewConfirmDelete, { name });
      const actions = node(doc, 'div', 'eds-table-views-actions');
      const confirm = makeButton(m().tableViewDelete, `${small} eds-button-danger`, () => {
        if (model.remove(name).ok) {
          hub.announce(format(m().tableViewDeleted, { name }));
          syncButton();
        }
        back(() => byAct('save'));
      });
      const cancel = makeButton(m().tableViewCancel, `${small} eds-button-secondary`, () =>
        back(() => byAct('delete', `${m().tableViewDelete} ${name}`)),
      );
      actions.append(confirm, cancel);
      box.append(text, actions);
      box.addEventListener(
        'keydown',
        (event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          cancel.click();
        },
        { signal },
      );
      root.append(box);
      queueMicrotask(() => cancel.focus({ preventScroll: true }));
    };

    function render(target?: () => HTMLElement | null): void {
      root.replaceChildren();
      if (mode.kind === 'list') renderList();
      else if (mode.kind === 'save') {
        renderNameForm(
          '',
          (name) => model.save(name, capture()),
          m().tableViewSave.replace(/…$/, ''),
          () => byAct('save'),
          (name) => format(m().tableViewSaved, { name }),
        );
      } else if (mode.kind === 'rename') {
        const from = mode.name;
        renderNameForm(
          from,
          (name) => model.rename(from, name),
          `${m().tableViewRename}: ${from}`,
          () => byAct('rename', `${m().tableViewRename} ${from}`),
          (name) => format(m().tableViewRenamed, { name }),
        );
      } else renderDelete(mode.name);
      const next = target?.();
      if (next && root.isConnected) next.focus({ preventScroll: true });
    }

    panel.append(root);
    render();
    const onToggle = (event: Event): void => {
      if ((event as ToggleEvent).newState !== 'open') return;
      mode = { kind: 'list' };
      model.reload();
      render();
      syncButton();
      const first = root.querySelector<HTMLElement>('[aria-current="true"], .eds-table-view-apply');
      (first ?? root.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
    };
    panel.addEventListener('toggle', onToggle, { signal });

    const initial = table.getAttribute('data-eds-views-initial');
    queueMicrotask(() => {
      if (signal.aborted) return;
      defaults = capture();
      if (initial && model.find(initial)) {
        const view = model.find(initial);
        if (view) {
          applyState(view.state);
          model.select(initial);
        }
      }
      syncButton();
    });

    const stops = [
      hub.on('sync', syncButton),
      hub.on('filters', syncButton),
      hub.on('columns-state', syncButton),
    ];
    for (const name of [
      'eds:table-sort',
      'eds:table-filter',
      'eds:table-column-filter',
      'eds:table-columns-change',
    ]) {
      table.addEventListener(name, () => queueMicrotask(syncButton), { signal });
    }

    return () => {
      ac.abort();
      for (const stop of stops) stop();
      stopPopover?.();
      root.remove();
      button.textContent = originalLabel;
      button.hidden = wasHidden;
      release();
    };
  },
};

export function initTableViews(root: ParentNode = document): () => void {
  return bindAll(root, [tableViewsBehavior]);
}
