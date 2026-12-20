/** Linha nova sem DOM: colunas editáveis na inclusão, valores iniciais, validação e identificador. */
import { editText, parseEdited } from './model';
import type { RowIssues } from './row-edit';
import { noIssues } from './row-edit';
import type { DataGridColumn, DataGridRow } from './types';

/** Colunas que a linha nova edita: as `editable` e as `editableOnAdd` (entre as exibidas). */
export const addColumns = (shown: readonly DataGridColumn[]): DataGridColumn[] =>
  shown.filter((c) => c.editable || c.editableOnAdd);

/** `defaultValue` da coluna (valor ou função) com os valores passados a `startAddRow` por cima. */
export function addDefaults(
  columns: readonly DataGridColumn[],
  given: Readonly<Record<string, unknown>> = {},
): DataGridRow {
  const out: DataGridRow = {};
  for (const def of columns) {
    const base = typeof def.defaultValue === 'function' ? def.defaultValue() : def.defaultValue;
    if (base !== undefined) out[def.key] = base;
  }
  for (const [key, value] of Object.entries(given)) out[key] = value;
  return out;
}

/** Texto inicial do editor de cada coluna da linha nova. */
export function addDraft(
  columns: readonly DataGridColumn[],
  defaults: DataGridRow,
): Map<string, string> {
  const draft = new Map<string, string>();
  for (const def of columns) draft.set(def.key, editText(def, defaults[def.key]));
  return draft;
}

export interface AddOutcome {
  /** Valores da linha: os iniciais com o que foi digitado por cima. */
  values: DataGridRow;
  issues: RowIssues;
}

/**
 * Converte o rascunho em valores e valida: `validate` de cada coluna (a linha é a dos valores
 * iniciais), depois `validateRow(values, null)`. Texto que não vira valor da coluna é erro.
 */
export function collectAddValues(
  columns: readonly DataGridColumn[],
  defaults: DataGridRow,
  draft: ReadonlyMap<string, string>,
  validateRow:
    | ((values: DataGridRow, row: DataGridRow | null) => Record<string, string> | null | undefined)
    | undefined,
  invalidText: string,
): AddOutcome {
  const issues = noIssues();
  const values: DataGridRow = { ...defaults };
  let invalid = false;
  for (const def of columns) {
    const value = parseEdited(def, draft.get(def.key) ?? '');
    if (value === undefined) {
      issues.fields.set(def.key, invalidText);
      invalid = true;
      continue;
    }
    values[def.key] = value;
  }
  for (const def of columns) {
    if (issues.fields.has(def.key)) continue;
    const message = def.validate?.(values[def.key], values);
    if (message) issues.fields.set(def.key, message);
  }
  if (!invalid && validateRow) {
    const found = validateRow({ ...values }, null);
    if (found && typeof found === 'object') {
      for (const [key, message] of Object.entries(found)) {
        if (typeof message !== 'string' || message === '') continue;
        if (columns.some((c) => c.key === key)) {
          if (!issues.fields.has(key)) issues.fields.set(key, message);
        } else issues.general.push(`${key}: ${message}`);
      }
    }
  }
  return { values, issues };
}

let serial = 0;

/** Identificador temporário único para a linha incluída sem servidor. */
export const tempRowId = (): string => `novo-${Date.now().toString(36)}-${++serial}`;
