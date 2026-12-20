import { useCallback, useEffect, useRef, useState } from 'react';
import { createViewsModel, keepsPersonal, viewMatches } from '@efds-ui/behavior/export';
import type {
  SavedView,
  ViewChangeDetail,
  ViewResult,
  ViewState,
  ViewsConfig,
  ViewsModel,
} from '@efds-ui/behavior/export';

export interface UseTableViewsOptions extends Omit<ViewsConfig, 'onChange' | 'initial'> {
  /**
   * Estado atual da tabela (busca, filtros, ordenação, colunas), montado pelo app a partir dos seus
   * próprios estados. Quem guarda a visão é o hook; quem sabe aplicá-la é o app.
   */
  state: ViewState;
  /** Aplica o estado de uma visão (ou o padrão, com `null`) aos estados do app. */
  onApply: (state: ViewState | null, name: string | null) => void;
  /** Estado de fábrica, aplicado por "Voltar ao padrão". */
  defaultState?: ViewState;
  /** Chamado a cada mudança da lista da pessoa (modo controlado: o app guarda). */
  onListChange?: ViewsConfig['onChange'];
  /** Nome da visão aplicada ao montar. */
  initial?: string;
  onViewChange?: (detail: ViewChangeDetail) => void;
}

export interface TableViewsController {
  /** Presets primeiro, depois as da pessoa. */
  views: SavedView[];
  /** Nome da visão atual (`null` = padrão). */
  current: string | null;
  /** O estado atual difere da visão atual. */
  modified: boolean;
  /** As visões ficam guardadas (chave ou lista do app): a interface avisa a pessoa. */
  persists: boolean;
  /** As visões guardam filtros ou busca (`include`), que podem ter dado pessoal. */
  personal: boolean;
  apply: (name: string | null) => void;
  save: (name: string) => ViewResult;
  update: () => ViewResult;
  rename: (from: string, to: string) => ViewResult;
  remove: (name: string) => ViewResult;
}

/** Visões salvas da `<Table>`: lista, atual, "alterada" e as ações; a interface é `<TableViews>`. */
export function useTableViews(options: UseTableViewsOptions): TableViewsController {
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  const [, bump] = useState(0);
  // Os retornos de chamada só leem `latest` em eventos, nunca durante o render.
  // eslint-disable-next-line react-hooks/refs
  const [m] = useState<ViewsModel>(() =>
    createViewsModel(
      {
        storageKey: options.storageKey,
        list: options.list,
        presets: options.presets,
        include: options.include,
        // Modo controlado só quando o app pediu para guardar a lista (senão, `storageKey` guarda).
        onChange: options.onListChange
          ? (list, detail) => latest.current.onListChange?.(list, detail)
          : undefined,
      },
      (detail) => {
        latest.current.onViewChange?.(detail);
        bump((n) => n + 1);
      },
    ),
  );

  // Lista do app (servidor) manda: troca por fora.
  const listKey = options.list ? JSON.stringify(options.list) : null;
  useEffect(() => {
    if (!latest.current.list) return;
    const own = JSON.stringify(m.own().map((v) => ({ name: v.name, state: v.state })));
    const next = JSON.stringify(latest.current.list.map((v) => ({ name: v.name, state: v.state })));
    if (own === next) return;
    m.setOwn(latest.current.list);
    bump((n) => n + 1);
  }, [listKey, m]);

  // Outra aba do mesmo sistema salvou, renomeou ou excluiu uma visão.
  const { storageKey } = options;
  useEffect(() => {
    if (!storageKey) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && !event.key.endsWith(`:${storageKey}`)) return;
      m.reload();
      bump((n) => n + 1);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [m, storageKey]);

  const [initialName] = useState(options.initial);
  useEffect(() => {
    const name = initialName;
    const view = name ? m.find(name) : undefined;
    if (!view || !name) return;
    m.select(name);
    latest.current.onApply(view.state, name);
    // Aplicar a visão inicial muda o estado do app e a marca da visão atual: uma só vez ao montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    bump((n) => n + 1);
  }, [m, initialName]);

  const apply = useCallback(
    (name: string | null) => {
      if (name === null) {
        m.select(null);
        latest.current.onApply(latest.current.defaultState ?? null, null);
        latest.current.onViewChange?.({ name: null, views: m.list(), reason: 'reset' });
      } else {
        const view = m.find(name);
        if (!view) return;
        m.select(name);
        latest.current.onApply(view.state, name);
        latest.current.onViewChange?.({ name, views: m.list(), reason: 'apply' });
      }
      bump((n) => n + 1);
    },
    [m],
  );

  const current = m.current();
  const view = current ? m.find(current) : undefined;
  const modified = !!view && !viewMatches(options.state, view.state, m.include);

  return {
    views: m.list(),
    current,
    modified,
    persists: m.persists,
    personal: keepsPersonal(m.include),
    apply,
    save: (name) => {
      const done = m.save(name, latest.current.state);
      bump((n) => n + 1);
      return done;
    },
    update: () => {
      const done = m.update(latest.current.state);
      bump((n) => n + 1);
      return done;
    },
    rename: (from, to) => {
      const done = m.rename(from, to);
      bump((n) => n + 1);
      return done;
    },
    remove: (name) => {
      const done = m.remove(name);
      bump((n) => n + 1);
      return done;
    },
  };
}
