/**
 * Caracteres especiais: grade navegável por setas (padrão APG Grid, uma só parada de Tab,
 * `roving tabindex`). Enter ou clique insere o caractere e fecha; o nome do caractere em foco
 * aparece numa região `role="status"`. Nomes em pt-BR.
 */
import { addButton, createDialogShell } from './dialogs';
import type { EditorTexts } from './messages';

export const SPECIAL_CHARS: readonly (readonly [string, string])[] = [
  ['©', 'copyright'],
  ['®', 'marca registrada'],
  ['™', 'marca comercial'],
  ['§', 'parágrafo'],
  ['¶', 'fim de parágrafo'],
  ['†', 'adaga'],
  ['‡', 'adaga dupla'],
  ['•', 'marcador'],
  ['·', 'ponto médio'],
  ['…', 'reticências'],
  ['–', 'travessão curto'],
  ['—', 'travessão longo'],
  ['«', 'aspas francesas de abertura'],
  ['»', 'aspas francesas de fechamento'],
  ['“', 'aspas curvas de abertura'],
  ['”', 'aspas curvas de fechamento'],
  ['‘', 'aspa simples de abertura'],
  ['’', 'aspa simples de fechamento'],
  ['°', 'grau'],
  ['ª', 'ordinal feminino'],
  ['º', 'ordinal masculino'],
  ['№', 'número'],
  ['±', 'mais ou menos'],
  ['×', 'multiplicação'],
  ['÷', 'divisão'],
  ['≠', 'diferente'],
  ['≈', 'aproximadamente'],
  ['≤', 'menor ou igual'],
  ['≥', 'maior ou igual'],
  ['∞', 'infinito'],
  ['√', 'raiz quadrada'],
  ['∑', 'somatório'],
  ['π', 'pi'],
  ['µ', 'micro'],
  ['Ω', 'ômega'],
  ['Δ', 'delta'],
  ['¼', 'um quarto'],
  ['½', 'um meio'],
  ['¾', 'três quartos'],
  ['¹', 'sobrescrito um'],
  ['²', 'sobrescrito dois'],
  ['³', 'sobrescrito três'],
  ['‰', 'por mil'],
  ['%', 'por cento'],
  ['€', 'euro'],
  ['£', 'libra'],
  ['¥', 'iene'],
  ['¢', 'centavo'],
  ['$', 'cifrão'],
  ['←', 'seta à esquerda'],
  ['→', 'seta à direita'],
  ['↑', 'seta para cima'],
  ['↓', 'seta para baixo'],
  ['↔', 'seta nos dois sentidos'],
  ['⇒', 'implica'],
  ['✓', 'marca de verificação'],
  ['✗', 'marca de erro'],
  ['★', 'estrela'],
  ['☆', 'estrela vazia'],
  ['♥', 'coração'],
  ['¿', 'interrogação invertida'],
  ['¡', 'exclamação invertida'],
  ['Á', 'A com acento agudo'],
  ['À', 'A com crase'],
  ['Â', 'A com circunflexo'],
  ['Ã', 'A com til'],
  ['Ç', 'C cedilha'],
  ['É', 'E com acento agudo'],
  ['Ê', 'E com circunflexo'],
  ['Í', 'I com acento agudo'],
  ['Ó', 'O com acento agudo'],
  ['Ô', 'O com circunflexo'],
  ['Õ', 'O com til'],
  ['Ú', 'U com acento agudo'],
  ['Ü', 'U com trema'],
  ['Ñ', 'N com til'],
  ['ß', 'S agudo alemão'],
  [' ', 'espaço não separável'],
];

const COLUMNS = 10;

export interface CharsDialogContext {
  host: HTMLElement;
  messages: EditorTexts;
  onClose: () => void;
}

/** Nome mostrado ao usuário (o espaço não separável é invisível). */
function display(char: string): string {
  return char === ' ' ? '␣' : char;
}

export function openCharsDialog(
  ctx: CharsDialogContext,
  onPick: (char: string, name: string) => void,
): void {
  const { host, messages: t } = ctx;
  const doc = host.ownerDocument;
  const shell = createDialogShell(host, { title: t.charsTitle, size: 'md', onClose: ctx.onClose });
  const hint = doc.createElement('p');
  hint.className = 'eds-text-small eds-editor-chars-hint';
  hint.textContent = t.charsHint;
  const grid = doc.createElement('div');
  grid.className = 'eds-editor-chars';
  grid.setAttribute('role', 'grid');
  grid.setAttribute('aria-label', t.charsGrid);
  const status = doc.createElement('p');
  status.className = 'eds-editor-chars-name';
  status.setAttribute('role', 'status');
  shell.body.append(hint, grid, status);

  const cells: HTMLButtonElement[] = [];
  const rows = Math.ceil(SPECIAL_CHARS.length / COLUMNS);
  for (let r = 0; r < rows; r++) {
    const row = doc.createElement('div');
    row.setAttribute('role', 'row');
    row.className = 'eds-editor-chars-row';
    for (let c = 0; c < COLUMNS; c++) {
      const entry = SPECIAL_CHARS[r * COLUMNS + c];
      if (!entry) break;
      const cell = doc.createElement('div');
      cell.setAttribute('role', 'gridcell');
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'eds-editor-char';
      button.textContent = display(entry[0]);
      button.setAttribute('aria-label', entry[1]);
      button.title = entry[1];
      button.tabIndex = cells.length === 0 ? 0 : -1;
      button.addEventListener('click', () => {
        shell.close();
        onPick(entry[0], entry[1]);
      });
      cell.append(button);
      row.append(cell);
      cells.push(button);
    }
    grid.append(row);
  }

  let active = 0;
  const focusAt = (index: number) => {
    const next = Math.max(0, Math.min(cells.length - 1, index));
    cells[active]!.tabIndex = -1;
    active = next;
    cells[active]!.tabIndex = 0;
    cells[active]!.focus();
  };
  grid.addEventListener('focusin', (event) => {
    const index = cells.indexOf(event.target as HTMLButtonElement);
    if (index >= 0) {
      cells[active]!.tabIndex = -1;
      active = index;
      cells[active]!.tabIndex = 0;
      status.textContent = SPECIAL_CHARS[index]?.[1] ?? '';
    }
  });
  grid.addEventListener('keydown', (event) => {
    const keys: Record<string, number> = {
      ArrowRight: active + 1,
      ArrowLeft: active - 1,
      ArrowDown: active + COLUMNS,
      ArrowUp: active - COLUMNS,
      Home: active - (active % COLUMNS),
      End: Math.min(cells.length - 1, active - (active % COLUMNS) + COLUMNS - 1),
      PageDown: active + COLUMNS * 3,
      PageUp: active - COLUMNS * 3,
    };
    const target = keys[event.key];
    if (target === undefined) return;
    event.preventDefault();
    if (event.key === 'ArrowDown' && target >= cells.length) return;
    focusAt(target);
  });

  addButton(shell.actions, t.dialogClose, 'secondary', () => shell.close());
  shell.open(cells[0]);
}
