/** Edição por linha sem DOM: diferença entre rascunho e linha, validação e leitura de erros do servidor. */
import { editText, parseEdited } from './model';
import type { DataGridColumn, DataGridRow } from './types';

export interface RowIssues {
  /** Mensagem por chave de coluna. */
  fields: Map<string, string>;
  /** Mensagens sem campo (ou de campo que não está na grade). */
  general: string[];
}

export const noIssues = (): RowIssues => ({ fields: new Map(), general: [] });
export const hasIssues = (i: RowIssues): boolean => i.fields.size > 0 || i.general.length > 0;

export interface RowDiff {
  /** Chaves alteradas, na ordem das colunas. */
  keys: string[];
  values: Record<string, unknown>;
  previous: Record<string, unknown>;
  /** Alteradas cujo texto não vira valor da coluna. */
  invalid: string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Compara o rascunho (texto por chave) com a linha; só as colunas alteradas entram. */
export function rowDiff(
  columns: readonly DataGridColumn[],
  base: DataGridRow,
  draft: ReadonlyMap<string, string>,
): RowDiff {
  const out: RowDiff = { keys: [], values: {}, previous: {}, invalid: [] };
  for (const def of columns) {
    const text = draft.get(def.key);
    if (text === undefined || text === editText(def, base[def.key])) continue;
    out.keys.push(def.key);
    out.previous[def.key] = base[def.key];
    const value = parseEdited(def, text);
    if (value === undefined) out.invalid.push(def.key);
    else out.values[def.key] = value;
  }
  return out;
}

/** `validate` de cada coluna alterada e, depois, `validateRow`; o primeiro erro de cada campo vale. */
export function collectIssues(
  columns: readonly DataGridColumn[],
  base: DataGridRow,
  diff: RowDiff,
  validateRow:
    | ((values: DataGridRow, row: DataGridRow) => Record<string, string> | null | undefined)
    | undefined,
  requiredText: string,
): RowIssues {
  const issues = noIssues();
  for (const def of columns) {
    if (!diff.keys.includes(def.key)) continue;
    if (diff.invalid.includes(def.key)) {
      issues.fields.set(def.key, requiredText);
      continue;
    }
    const message = def.validate?.(diff.values[def.key], base);
    if (message) issues.fields.set(def.key, message);
  }
  if (diff.invalid.length === 0 && validateRow) {
    const found = validateRow({ ...base, ...diff.values }, base);
    if (isRecord(found)) {
      for (const [key, message] of Object.entries(found)) {
        if (typeof message !== 'string' || message === '') continue;
        if (columns.some((c) => c.key === key)) {
          if (!issues.fields.has(key)) issues.fields.set(key, message);
        } else issues.general.push(`${key}: ${message}`);
      }
    }
  }
  return issues;
}

function messagesOf(value: unknown): string[] {
  if (typeof value === 'string') return value.trim() === '' ? [] : [value.trim()];
  if (Array.isArray(value)) return value.flatMap(messagesOf);
  return [];
}

/**
 * Lê o erro de uma gravação recusada: `error.errors` (`{ campo: 'texto' | ['texto'] }`, como o 422)
 * vira erro por campo; chave desconhecida ou de coluna oculta entra como mensagem geral; sem
 * nenhum dos dois, a mensagem geral é `error.message` ou `fallback`.
 */
export function normalizeRowErrors(
  error: unknown,
  keys: readonly string[],
  fallback: string,
): RowIssues {
  const issues = noIssues();
  const errors = isRecord(error) ? error.errors : undefined;
  if (isRecord(errors)) {
    for (const [key, raw] of Object.entries(errors)) {
      const messages = messagesOf(raw);
      if (messages.length === 0) continue;
      if (keys.includes(key)) issues.fields.set(key, messages.join(' '));
      else issues.general.push(...messages.map((m) => `${key}: ${m}`));
    }
  }
  if (!hasIssues(issues)) {
    const message =
      isRecord(error) && typeof error.message === 'string' ? error.message.trim() : '';
    issues.general.push(message || fallback);
  }
  return issues;
}

/** Linha gravada: valores enviados e, se o servidor devolveu um objeto, os campos dele por cima. */
export function mergeSaved(
  row: DataGridRow,
  values: Record<string, unknown>,
  result: unknown,
): DataGridRow {
  return { ...row, ...values, ...(isRecord(result) ? result : {}) };
}
