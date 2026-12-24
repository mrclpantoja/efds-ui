/**
 * Recuperação do texto não salvo (`draft`): cópia do conteúdo no `localStorage` do navegador,
 * DESLIGADA por padrão. A cópia nunca volta sozinha ao editor: ao reabrir, um aviso pergunta se a
 * pessoa quer recuperar ou descartar. Nada sai do navegador.
 */
import { addButton } from './dialogs';
import { fmt, type EditorTexts } from './messages';

const PREFIX = 'eds-editor-draft:';
const SAVE_MS = 1000;
/** Validade da cópia. */
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;
/** Depois do envio do formulário a cópia só serve se o envio falhar: vale por pouco tempo. */
const SENT_AGE = 60 * 60 * 1000;
/** A cópia do texto atual e a anterior, ainda sem resposta da pessoa. */
const MAX_ENTRIES = 2;

interface Entry {
  html: string;
  at: number;
  sent?: boolean;
}

export interface Draft {
  /** A pessoa mudou o texto. */
  changed: (html: string) => void;
  /** O sistema trocou o texto (`setHTML`, `reset`): ele passa a ser o ponto de partida. */
  reset: (html: string) => void;
  /** O formulário foi enviado. */
  submitted: () => void;
  /** O texto está salvo no sistema: apaga a cópia. */
  clear: (html: string) => void;
  /** Fora da edição (desabilitado ou somente leitura) o aviso some, sem perder a cópia. */
  setEditable: (editable: boolean) => void;
  destroy: () => void;
}

export interface DraftContext {
  key: string;
  root: HTMLElement;
  /** O aviso entra antes deste elemento. */
  before: HTMLElement;
  messages: EditorTexts;
  html: string;
  /** Texto que veio do sistema, quando o navegador pode ter devolvido outro ao campo. */
  saved?: string;
  restore: (html: string) => void;
  /** Manda para `changed` o que ainda espera a pausa da digitação. */
  sync: () => void;
  say: (text: string) => void;
  focus: () => void;
}

/** Navegação privada, cota cheia ou armazenamento bloqueado: segue sem cópia. */
function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function read(store: Storage, name: string): Entry[] {
  try {
    const data: unknown = JSON.parse(store.getItem(name) ?? '[]');
    if (!Array.isArray(data)) return [];
    const now = Date.now();
    return data.filter(
      (e: Entry | null): e is Entry =>
        typeof e?.html === 'string' &&
        typeof e.at === 'number' &&
        now - e.at < (e.sent ? SENT_AGE : MAX_AGE),
    );
  } catch {
    return [];
  }
}

function write(store: Storage, name: string, entries: Entry[]): void {
  try {
    if (entries.length === 0) store.removeItem(name);
    else store.setItem(name, JSON.stringify(entries));
  } catch {
    // Sem espaço: a edição segue normalmente, só sem cópia.
  }
}

/** Apaga as cópias vencidas de todos os editores do sistema (dado esquecido no navegador). */
function purge(store: Storage): void {
  try {
    for (const name of Object.keys(store)) {
      if (name.startsWith(PREFIX)) write(store, name, read(store, name));
    }
  } catch {
    // Armazenamento bloqueado.
  }
}

/** Apaga a cópia guardada com esta chave (ex.: na página que confirma a gravação). */
export function clearDraft(key: string): void {
  const store = storage();
  if (store) write(store, PREFIX + key, []);
}

function formatDate(at: number, lang: string): string {
  const options = { dateStyle: 'short', timeStyle: 'short' } as const;
  try {
    return new Date(at).toLocaleString(lang || 'pt-BR', options);
  } catch {
    return new Date(at).toLocaleString('pt-BR', options);
  }
}

const drafts = new WeakMap<HTMLElement, Draft>();
/** Cópia ligada a este `.eds-editor`, se houver. */
export const draftOf = (root: HTMLElement): Draft | undefined => drafts.get(root);

export function createDraft(ctx: DraftContext): Draft | null {
  const store = storage();
  if (!store) return null;
  const { root, messages: t } = ctx;
  const doc = root.ownerDocument;
  const name = PREFIX + ctx.key;

  purge(store);
  let base = ctx.saved ?? ctx.html;
  const found = read(store, name).filter((e) => e.html !== base);
  // Ao recarregar, o Firefox devolve ao campo o texto digitado: já está na tela, mas não foi salvo.
  let live: Entry | null = found.find((e) => e.html === ctx.html) ?? null;
  let pending = found.filter((e) => e.html !== ctx.html);
  let timer: ReturnType<typeof setTimeout> | null = null;
  let notice: HTMLElement | null = null;
  let editable = true;

  const save = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    write(store, name, [...(live ? [live] : []), ...pending].slice(0, MAX_ENTRIES));
  };

  const answer = (entry: Entry, recover: boolean) => {
    pending = pending.filter((e) => e !== entry);
    if (recover) ctx.restore(entry.html);
    save();
    paint();
    ctx.say(recover ? t.draftRestored : t.draftDiscarded);
    ctx.focus();
  };

  function paint(): void {
    notice?.remove();
    notice = null;
    const entry = pending[0];
    if (!entry || !editable) return;
    notice = doc.createElement('div');
    notice.className = 'eds-editor-draft';
    notice.setAttribute('role', 'group');
    notice.setAttribute('aria-label', t.draftLabel);
    const text = doc.createElement('p');
    text.textContent = fmt(t.draftFound, {
      date: formatDate(entry.at, doc.documentElement.lang),
    });
    const actions = doc.createElement('div');
    actions.className = 'eds-stack eds-stack-row eds-gap-2 eds-stack-wrap';
    for (const [label, kind, recover] of [
      [t.draftRestore, 'secondary', true],
      [t.draftDiscard, 'tertiary', false],
    ] as const) {
      addButton(actions, label, kind, () => answer(entry, recover)).classList.add('eds-button-sm');
    }
    notice.append(text, actions);
    ctx.before.before(notice);
  }

  // Fechar a aba não espera a pausa da digitação.
  const onHide = () => {
    ctx.sync();
    if (timer) save();
  };
  window.addEventListener('pagehide', onHide);

  save();
  paint();
  if (pending[0]) {
    ctx.say(fmt(t.draftFound, { date: formatDate(pending[0].at, doc.documentElement.lang) }));
  }

  const draft: Draft = {
    changed(html) {
      live = html === base ? null : { html, at: Date.now() };
      if (!timer) timer = setTimeout(save, SAVE_MS);
    },
    reset(html) {
      base = html;
      live = null;
      pending = pending.filter((e) => e.html !== base);
      save();
      paint();
    },
    submitted() {
      if (live) live = { ...live, at: Date.now(), sent: true };
      save();
    },
    clear(html) {
      base = html;
      live = null;
      pending = [];
      save();
      paint();
    },
    setEditable(value) {
      if (value === editable) return;
      editable = value;
      paint();
    },
    destroy() {
      onHide();
      window.removeEventListener('pagehide', onHide);
      notice?.remove();
      drafts.delete(root);
    },
  };
  drafts.set(root, draft);
  return draft;
}
