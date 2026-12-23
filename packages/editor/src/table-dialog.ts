/** Diálogo "Inserir tabela": quantas linhas (com a de cabeçalho) e colunas. */
import { addButton, addField, createDialogShell, createInput, createStack } from './dialogs';
import { fmt, type EditorTexts } from './messages';

export const MAX_TABLE_ROWS = 50;
export const MAX_TABLE_COLS = 20;

export interface TableDialogContext {
  host: HTMLElement;
  messages: EditorTexts;
  /** Fechou: o foco volta ao conteúdo. */
  onClose: () => void;
}

export function openTableDialog(
  ctx: TableDialogContext,
  onApply: (rows: number, cols: number) => void,
): void {
  const { host, messages: t } = ctx;
  const doc = host.ownerDocument;
  const shell = createDialogShell(host, { title: t.tableDialogTitle, onClose: ctx.onClose });
  const stack = createStack(doc);
  shell.body.append(stack);

  const addSize = (label: string, max: number, hint?: string) => {
    const input = createInput(doc, 'number');
    input.min = '1';
    input.max = String(max);
    input.step = '1';
    input.inputMode = 'numeric';
    input.value = '3';
    const field = addField(stack, label, input, hint);
    /** O número, ou `null` com o erro à mostra. */
    const read = (): number | null => {
      const n = Number(input.value);
      const ok = input.value.trim() !== '' && Number.isInteger(n) && n >= 1 && n <= max;
      field.show(ok ? '' : fmt(t.tableSizeInvalid, { max }));
      return ok ? n : null;
    };
    input.addEventListener('input', () => field.show(''));
    return { input, read };
  };
  const rows = addSize(t.tableRows, MAX_TABLE_ROWS, t.tableRowsHint);
  const cols = addSize(t.tableCols, MAX_TABLE_COLS);

  const apply = () => {
    const r = rows.read();
    const c = cols.read();
    if (r === null || c === null) {
      (r === null ? rows : cols).input.focus();
      return;
    }
    shell.close();
    onApply(r, c);
  };
  shell.dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    apply();
  });
  addButton(shell.actions, t.dialogCancel, 'secondary', () => shell.close());
  addButton(shell.actions, t.tableApply, 'primary', apply);
  shell.open(rows.input);
  rows.input.select();
}
