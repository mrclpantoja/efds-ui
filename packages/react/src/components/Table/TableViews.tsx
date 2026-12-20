import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import {
  formatMessage as format,
  getMessages,
  MAX_VIEW_NAME,
  normalizeViewName,
} from '@efds-ui/behavior/export';
import type { ViewNameError } from '@efds-ui/behavior/export';
import { useAnnouncer } from '../../internal/announcer';
import { mergeTexts } from '../../utils/texts';
import { Button } from '../Button';
import { Popover } from '../Popover';
import type { TableViewsController } from './useTableViews';

export interface TableViewsTexts {
  /** Botão que abre o painel (sem visão atual). */
  button: string;
  current: (name: string) => string;
  modified: (name: string) => string;
  title: string;
  empty: string;
  /** Aviso de que as visões ficam neste navegador e podem ter dado pessoal. */
  stored: string;
  /** O mesmo aviso quando `include` deixa busca e filtros de fora. */
  storedPlain: string;
  fixed: string;
  save: string;
  update: string;
  rename: string;
  remove: string;
  reset: string;
  name: string;
  nameHint: string;
  nameEmpty: string;
  nameLong: string;
  nameDuplicate: string;
  confirmDelete: (name: string) => string;
  submit: string;
  cancel: string;
  /** Falas para leitor de tela depois de cada ação. */
  saved: (name: string) => string;
  updated: (name: string) => string;
  renamed: (name: string) => string;
  removed: (name: string) => string;
  applied: (name: string) => string;
  resetDone: string;
}

const defaultTexts = (): TableViewsTexts => {
  const m = getMessages();
  return {
    button: m.tableViewsButton,
    current: (name) => format(m.tableViewCurrent, { name }),
    modified: (name) => format(m.tableViewModified, { name: format(m.tableViewCurrent, { name }) }),
    title: m.tableViewsTitle,
    empty: m.tableViewsEmpty,
    stored: m.tableViewsStored,
    storedPlain: m.tableViewsStoredPlain,
    fixed: m.tableViewFixed,
    save: m.tableViewSave,
    update: m.tableViewUpdate,
    rename: m.tableViewRename,
    remove: m.tableViewDelete,
    reset: m.tableViewReset,
    name: m.tableViewName,
    nameHint: format(m.tableViewNameHint, { max: MAX_VIEW_NAME }),
    nameEmpty: m.tableViewNameEmpty,
    nameLong: format(m.tableViewNameLong, { max: MAX_VIEW_NAME }),
    nameDuplicate: m.tableViewNameDuplicate,
    confirmDelete: (name) => format(m.tableViewConfirmDelete, { name }),
    submit: m.tableViewSubmit,
    cancel: m.tableViewCancel,
    saved: (name) => format(m.tableViewSaved, { name }),
    updated: (name) => format(m.tableViewUpdated, { name }),
    renamed: (name) => format(m.tableViewRenamed, { name }),
    removed: (name) => format(m.tableViewDeleted, { name }),
    applied: (name) => format(m.tableViewApplied, { name }),
    resetDone: m.tableViewResetDone,
  };
};

export interface TableViewsProps {
  controller: TableViewsController;
  texts?: Partial<TableViewsTexts>;
}

type Mode =
  | { kind: 'list' }
  | { kind: 'save' }
  | { kind: 'rename'; name: string }
  | { kind: 'delete'; name: string };

/**
 * Painel "Visões": lista com a atual marcada, salvar, atualizar, renomear, excluir (com
 * confirmação) e voltar ao padrão. A lógica e o armazenamento são do `useTableViews`.
 */
export const TableViews = forwardRef<HTMLDivElement, TableViewsProps>(function TableViews(
  { controller, texts },
  ref,
) {
  const t = mergeTexts(defaultTexts(), texts);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>({ kind: 'list' });
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<ViewNameError | null>(null);
  const current = controller.current;
  const label = !current
    ? t.button
    : controller.modified
      ? t.modified(current)
      : t.current(current);
  const id = useId();
  const { text: status, announce } = useAnnouncer();
  const panel = useRef<HTMLDivElement>(null);
  // Quem recebe o foco depois do próximo render: o botão clicado some quando o modo muda.
  const nextFocus = useRef<string | null>(null);
  const currentView = controller.views.find((v) => v.name === current);

  useEffect(() => {
    const key = nextFocus.current;
    if (key === null || !panel.current) return;
    nextFocus.current = null;
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>('[data-focus]'));
    const target =
      key === 'open'
        ? (panel.current.querySelector<HTMLElement>('[aria-current="true"]') ?? items[0])
        : items.find((el) => el.dataset.focus === key);
    target?.focus({ preventScroll: true });
    if (target instanceof HTMLInputElement) target.select();
  });
  const enter = (next: Mode) => {
    setMode(next);
    nextFocus.current = next.kind === 'delete' ? 'cancel' : 'name';
  };

  const errorText = (code: ViewNameError | 'missing' | 'preset') =>
    code === 'empty' ? t.nameEmpty : code === 'long' ? t.nameLong : t.nameDuplicate;
  const toList = (focus: string | null) => {
    nextFocus.current = focus;
    setMode({ kind: 'list' });
    setError(null);
  };
  /** Desiste do formulário: o foco volta ao botão que o abriu. */
  const cancel = () =>
    toList(mode.kind === 'rename' || mode.kind === 'delete' ? `${mode.kind}:${mode.name}` : 'save');
  const choose = (name: string | null) => {
    controller.apply(name);
    setOpen(false);
    announce(name === null ? t.resetDone : t.applied(name));
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const result =
      mode.kind === 'rename' ? controller.rename(mode.name, draft) : controller.save(draft);
    if (!result.ok) {
      setError(result.error as ViewNameError);
      nextFocus.current = 'name';
      return;
    }
    const name = normalizeViewName(draft);
    announce(mode.kind === 'rename' ? t.renamed(name) : t.saved(name));
    toList(`view:${name}`);
  };
  const onEscape = (event: React.KeyboardEvent) => {
    if (event.key !== 'Escape' || mode.kind === 'list') return;
    event.preventDefault();
    event.stopPropagation();
    cancel();
  };

  return (
    <>
      <Popover
        ref={ref}
        className="eds-table-views"
        aria-label={t.title}
        onKeyDown={onEscape}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) toList('open');
        }}
        trigger={
          <Button variant="secondary" size="sm">
            {label}
          </Button>
        }
      >
        <div ref={panel}>
          {mode.kind === 'list' && (
            <>
              <p className="eds-table-views-title">{t.title}</p>
              {controller.views.length === 0 ? (
                <p className="eds-table-views-note">{t.empty}</p>
              ) : (
                <ul className="eds-table-views-list">
                  {controller.views.map((v) => (
                    <li key={v.name} className="eds-table-view">
                      <button
                        type="button"
                        className="eds-table-view-apply"
                        data-view={v.name}
                        data-focus={`view:${v.name}`}
                        aria-current={v.name === current ? 'true' : undefined}
                        onClick={() => choose(v.name)}
                      >
                        <span className="eds-table-view-name">{v.name}</span>
                        {v.preset && <span className="eds-table-view-fixed">{t.fixed}</span>}
                      </button>
                      {!v.preset && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`${t.rename} ${v.name}`}
                            data-focus={`rename:${v.name}`}
                            onClick={() => {
                              setDraft(v.name);
                              enter({ kind: 'rename', name: v.name });
                            }}
                          >
                            {t.rename}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`${t.remove} ${v.name}`}
                            data-focus={`delete:${v.name}`}
                            onClick={() => enter({ kind: 'delete', name: v.name })}
                          >
                            {t.remove}
                          </Button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {controller.persists && (
                <p className="eds-table-views-note">
                  {controller.personal ? t.stored : t.storedPlain}
                </p>
              )}
              <div className="eds-table-views-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  data-focus="save"
                  onClick={() => {
                    setDraft('');
                    enter({ kind: 'save' });
                  }}
                >
                  {t.save}
                </Button>
                {currentView && !currentView.preset && controller.modified && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      // O botão some: o foco vai à visão atualizada.
                      if (!controller.update().ok) return;
                      announce(t.updated(currentView.name));
                      nextFocus.current = `view:${currentView.name}`;
                    }}
                  >
                    {t.update}
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => choose(null)}>
                  {t.reset}
                </Button>
              </div>
            </>
          )}
          {(mode.kind === 'save' || mode.kind === 'rename') && (
            <form className="eds-table-views-form" noValidate onSubmit={submit}>
              <p className="eds-table-views-title">
                {mode.kind === 'save' ? t.save.replace(/…$/, '') : `${t.rename}: ${mode.name}`}
              </p>
              <div className="eds-table-views-field">
                <label className="eds-label" htmlFor={`${id}-name`}>
                  {t.name}
                </label>
                <input
                  id={`${id}-name`}
                  data-focus="name"
                  className="eds-input eds-input-sm"
                  type="text"
                  autoComplete="off"
                  value={draft}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${id}-error ${id}-hint` : `${id}-hint`}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    setError(null);
                  }}
                />
                <p className="eds-table-views-note" id={`${id}-hint`}>
                  {t.nameHint}
                </p>
                {error && (
                  <p className="eds-error" id={`${id}-error`} role="alert">
                    {errorText(error)}
                  </p>
                )}
              </div>
              <div className="eds-table-views-actions">
                <Button type="submit" variant="primary" size="sm">
                  {t.submit}
                </Button>
                <Button variant="secondary" size="sm" onClick={cancel}>
                  {t.cancel}
                </Button>
              </div>
            </form>
          )}
          {mode.kind === 'delete' && (
            <div className="eds-table-views-form" role="group" aria-labelledby={`${id}-ask`}>
              <p className="eds-table-views-title" id={`${id}-ask`}>
                {t.confirmDelete(mode.name)}
              </p>
              <div className="eds-table-views-actions">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    if (controller.remove(mode.name).ok) announce(t.removed(mode.name));
                    toList('save');
                  }}
                >
                  {t.remove}
                </Button>
                <Button data-focus="cancel" variant="secondary" size="sm" onClick={cancel}>
                  {t.cancel}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Popover>
      {/* Fora do popover: ele fecha ao aplicar, e a fala continua. */}
      <p className="eds-visually-hidden" role="status">
        {status}
      </p>
    </>
  );
});
TableViews.displayName = 'TableViews';
