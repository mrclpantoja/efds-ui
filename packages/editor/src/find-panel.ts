/**
 * Painel de busca e troca (Ctrl+F / Ctrl+H dentro do editor). Não é modal: fica entre a barra e
 * o texto, o foco passa pelos campos e botões e Esc fecha devolvendo o foco ao conteúdo. A
 * contagem ("Resultado 2 de 5.") é anunciada em região `role="status"` a cada busca.
 */
import type { EditorView } from 'prosemirror-view';
import { createCheck, createInput, nextId } from './dialogs';
import { clearFind, getFind, replaceAll, replaceCurrent, setQuery, stepMatch } from './find';
import { fmt, type EditorTexts } from './messages';
import { createAnnouncer } from './status';

export interface FindPanel {
  el: HTMLElement;
  /** Abre o painel e leva o foco ao campo de busca (ou ao de troca). */
  open: (focus?: 'find' | 'replace') => void;
  close: () => void;
  isOpen: () => boolean;
  setEditable: (editable: boolean) => void;
  /** O documento mudou: refaz a contagem exibida. */
  refresh: () => void;
  destroy: () => void;
}

export function createFindPanel(
  view: EditorView,
  messages: EditorTexts,
  onClose: () => void,
): FindPanel {
  const t = messages;
  const doc = view.dom.ownerDocument;
  const id = nextId('eds-editor-find');
  const el = doc.createElement('div');
  el.className = 'eds-editor-find';
  el.setAttribute('role', 'search');
  el.setAttribute('aria-label', t.findPanel);
  el.hidden = true;

  const field = (label: string, input: HTMLInputElement) => {
    const wrap = doc.createElement('div');
    wrap.className = 'eds-editor-find-field';
    const lab = doc.createElement('label');
    lab.className = 'eds-label eds-visually-hidden';
    lab.htmlFor = input.id;
    lab.textContent = label;
    input.placeholder = label;
    wrap.append(lab, input);
    el.append(wrap);
  };
  const findInput = createInput(doc, 'search');
  findInput.id = `${id}-find`;
  findInput.setAttribute('aria-describedby', `${id}-count`);
  const replaceInput = createInput(doc);
  replaceInput.id = `${id}-replace`;
  field(t.findLabel, findInput);
  field(t.replaceLabel, replaceInput);

  const button = (label: string, onClick: () => void) => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'eds-button eds-button-secondary eds-button-sm';
    b.textContent = label;
    b.addEventListener('click', onClick);
    el.append(b);
    return b;
  };
  const prev = button(t.findPrev, () => step(-1));
  const next = button(t.findNext, () => step(1));
  const replaceBtn = button(t.findReplace, () => doReplace());
  const replaceAllBtn = button(t.findReplaceAll, () => doReplaceAll());
  const { label: caseLabel, input: caseInput } = createCheck(el, t.findCase);
  caseLabel.classList.add('eds-editor-find-case');
  const closeBtn = doc.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'eds-button eds-button-ghost eds-button-sm';
  closeBtn.textContent = t.findClose;
  closeBtn.addEventListener('click', () => close());
  el.append(closeBtn);
  const count = doc.createElement('span');
  count.id = `${id}-count`;
  count.className = 'eds-editor-find-count eds-text-small';
  el.append(count);
  const live = doc.createElement('span');
  live.className = 'eds-visually-hidden';
  live.setAttribute('role', 'status');
  el.append(live);
  const liveAnnouncer = createAnnouncer(live);

  let editable = true;

  const total = () => getFind(view.state)?.matches.length ?? 0;
  const summary = (): string => {
    const find = getFind(view.state);
    if (!find || find.query === '') return '';
    if (find.matches.length === 0) return t.findNone;
    if (find.current >= 0) {
      return fmt(t.findCount, { current: find.current + 1, total: find.matches.length });
    }
    return find.matches.length === 1
      ? t.findTotalOne
      : fmt(t.findTotalMany, { n: find.matches.length });
  };
  const render = () => {
    count.textContent = summary();
    const none = total() === 0;
    for (const b of [prev, next, replaceBtn, replaceAllBtn]) {
      if (none) b.setAttribute('aria-disabled', 'true');
      else b.removeAttribute('aria-disabled');
    }
    if (!editable || none) {
      replaceBtn.setAttribute('aria-disabled', 'true');
      replaceAllBtn.setAttribute('aria-disabled', 'true');
    }
  };
  const say = () => liveAnnouncer.say(summary());

  const search = () => {
    setQuery(view, findInput.value, caseInput.checked);
    render();
    say();
  };
  function step(direction: 1 | -1): void {
    if (total() === 0) return;
    stepMatch(view, direction);
    render();
    say();
  }
  function doReplace(): void {
    if (!editable || total() === 0) return;
    const find = getFind(view.state);
    // A primeira vez seleciona a ocorrência; a troca vale sobre a selecionada.
    if (!find || find.current < 0) {
      step(1);
      return;
    }
    replaceCurrent(view, replaceInput.value);
    render();
    liveAnnouncer.say(`${t.findReplaced} ${summary()}`.trim());
  }
  function doReplaceAll(): void {
    if (!editable || total() === 0) return;
    const n = replaceAll(view, replaceInput.value);
    render();
    liveAnnouncer.say(n === 1 ? t.findReplacedOne : fmt(t.findReplacedMany, { n }));
  }

  findInput.addEventListener('input', search);
  caseInput.addEventListener('change', search);
  findInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      step(event.shiftKey ? -1 : 1);
    }
  });
  replaceInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      doReplace();
    }
  });
  el.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  });

  function close(): void {
    if (el.hidden) return;
    el.hidden = true;
    clearFind(view);
    liveAnnouncer.say('');
    onClose();
  }

  return {
    el,
    open(focus = 'find') {
      el.hidden = false;
      const target = focus === 'replace' ? replaceInput : findInput;
      // O texto selecionado vira a busca (como nos editores comuns).
      const { from, to, empty } = view.state.selection;
      if (
        focus === 'find' &&
        !empty &&
        to - from < 80 &&
        !view.state.doc.textBetween(from, to).includes('\n')
      ) {
        findInput.value = view.state.doc.textBetween(from, to);
      }
      if (findInput.value !== '') search();
      else render();
      target.focus();
      target.select();
    },
    close,
    isOpen: () => !el.hidden,
    setEditable(value) {
      editable = value;
      replaceInput.disabled = !value;
      render();
    },
    refresh() {
      if (!el.hidden) render();
    },
    destroy() {
      liveAnnouncer.dispose();
      el.remove();
    },
  };
}
