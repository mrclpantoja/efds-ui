/**
 * Contador de palavras e caracteres: uma linha discreta abaixo do texto. Só vira região viva
 * (`aria-live`) quando o autor pede (`counter: { live: true }`), e mesmo assim com pausa de 1 s,
 * para não falar a cada tecla.
 */
import type { Node as PMNode } from 'prosemirror-model';
import { fmt, type EditorTexts } from './messages';

export interface CounterOptions {
  /** Anuncia a contagem (`aria-live="polite"`). Desligado por padrão. */
  live?: boolean;
}

export interface TextStats {
  words: number;
  characters: number;
}

/** Palavras (sequências de letras e números) e caracteres (sem quebras de bloco). */
export function textStats(doc: PMNode): TextStats {
  const text = doc.textBetween(0, doc.content.size, '\n', '\n');
  const words = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)?.length ?? 0;
  return { words, characters: text.replace(/\n/g, '').length };
}

export function describeStats(stats: TextStats, t: EditorTexts): string {
  const words =
    stats.words === 1
      ? t.counterWordsOne.replace('{n}', '1')
      : fmt(t.counterWordsMany, { n: stats.words });
  const chars =
    stats.characters === 1
      ? t.counterCharsOne.replace('{n}', '1')
      : fmt(t.counterCharsMany, { n: stats.characters });
  return `${words} · ${chars}`;
}

export interface Counter {
  el: HTMLElement;
  update: (doc: PMNode) => void;
  destroy: () => void;
}

export function createCounter(
  doc: Document,
  messages: EditorTexts,
  options: CounterOptions,
): Counter {
  const el = doc.createElement('div');
  el.className = 'eds-editor-footer eds-text-small';
  const text = doc.createElement('span');
  text.className = 'eds-editor-counter';
  el.append(text);
  const live = doc.createElement('span');
  live.className = 'eds-visually-hidden';
  let timer: ReturnType<typeof setTimeout> | null = null;
  if (options.live) {
    live.setAttribute('role', 'status');
    el.append(live);
  }
  let last = '';
  return {
    el,
    update(document) {
      last = describeStats(textStats(document), messages);
      text.textContent = last;
      if (!options.live) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        live.textContent = last;
      }, 1000);
    },
    destroy() {
      if (timer) clearTimeout(timer);
    },
  };
}
