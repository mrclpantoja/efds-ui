import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindAll } from '../core/registry';
import { tableBehavior } from './table';
import { tableEditBehavior } from './table-edit';

function build(advance: boolean): void {
  document.body.innerHTML = `
  <table class="eds-table" id="t"${advance ? ' data-eds-edit-advance="down"' : ''}>
    <caption>Pedidos</caption>
    <thead><tr>
      <th scope="col" data-eds-col="codigo">Código</th>
      <th scope="col" data-eds-col="a" data-eds-editor="ed">A</th>
      <th scope="col" data-eds-col="b" data-eds-editor="ed">B</th>
    </tr></thead>
    <tbody>
      <tr data-eds-row-id="1"><td>L1</td><td data-eds-editable>1</td><td data-eds-editable>2</td></tr>
      <tr data-eds-row-id="2" hidden><td>L2</td><td data-eds-editable>3</td><td data-eds-editable>4</td></tr>
      <tr data-eds-row-id="3"><td>L3</td><td data-eds-editable>5</td><td data-eds-editable>6</td></tr>
    </tbody>
  </table>
  <input id="fora" aria-label="fora">
  <p role="status" class="eds-visually-hidden"></p>
  <template id="ed"><input class="eds-input" type="text" required /></template>`;
}

const T = () => document.getElementById('t') as HTMLTableElement;
const cell = (row: number, col: number) =>
  T().tBodies[0]?.rows[row]?.cells[col] as HTMLTableCellElement;
const btn = (row: number, col: number) =>
  cell(row, col).querySelector('.eds-table-cell-edit') as HTMLElement;
const editing = () => document.querySelector('td[data-editing]') as HTMLTableCellElement | null;
const input = () => document.querySelector('td[data-editing] input') as HTMLInputElement;

let stop: () => void;
const bind = (advance: boolean) => {
  build(advance);
  stop = bindAll(document, [tableBehavior, tableEditBehavior]);
};
afterEach(() => {
  stop();
  document.body.innerHTML = '';
});

describe('edição na célula: modo planilha', () => {
  describe('com data-eds-edit-advance="down"', () => {
    beforeEach(() => bind(true));

    it('Enter confirma e abre a mesma coluna na próxima linha visível', async () => {
      const user = userEvent.setup();
      await user.click(btn(0, 1));
      await user.clear(input());
      await user.type(input(), '10{Enter}');
      expect(cell(0, 1).getAttribute('data-value')).toBe('10');
      expect(editing()).toBe(cell(2, 1));
      expect(document.activeElement).toBe(input());
    });

    it('na última linha só confirma e devolve o foco ao botão', async () => {
      const user = userEvent.setup();
      await user.click(btn(2, 1));
      await user.clear(input());
      await user.type(input(), '11{Enter}');
      expect(editing()).toBeNull();
      expect(document.activeElement).toBe(btn(2, 1));
    });

    it('Shift+Enter sobe', async () => {
      const user = userEvent.setup();
      await user.click(btn(2, 2));
      await user.clear(input());
      await user.type(input(), '12{Shift>}{Enter}{/Shift}');
      expect(cell(2, 2).getAttribute('data-value')).toBe('12');
      expect(editing()).toBe(cell(0, 2));
    });

    it('Tab segue a linha e quebra para a próxima; Shift+Tab volta', async () => {
      const user = userEvent.setup();
      await user.click(btn(0, 1));
      await user.keyboard('{Tab}');
      expect(editing()).toBe(cell(0, 2));
      await user.keyboard('{Tab}');
      expect(editing()).toBe(cell(2, 1));
      await user.keyboard('{Shift>}{Tab}{/Shift}');
      expect(editing()).toBe(cell(0, 2));
    });

    it('valor inválido não avança', async () => {
      const user = userEvent.setup();
      await user.click(btn(0, 1));
      await user.clear(input());
      await user.keyboard('{Enter}');
      expect(editing()).toBe(cell(0, 1));
      expect(cell(0, 1).querySelector('.eds-error')).not.toBeNull();
    });

    it('commit cancelado pelo app não avança, nem depois', async () => {
      const user = userEvent.setup();
      T().addEventListener('eds:table-edit-commit', (e) => e.preventDefault(), { once: true });
      await user.click(btn(0, 1));
      await user.clear(input());
      await user.type(input(), '7{Enter}');
      expect(editing()).toBe(cell(0, 1));
      await user.keyboard('{Escape}');
      expect(editing()).toBeNull();
    });

    it('com respondWith, avança só depois que o servidor aceita', async () => {
      const user = userEvent.setup();
      let done: () => void = () => undefined;
      T().addEventListener('eds:table-edit-commit', (e) => {
        (e as CustomEvent).detail.respondWith(new Promise<void>((r) => (done = r)));
      });
      await user.click(btn(0, 1));
      await user.clear(input());
      await user.type(input(), '8{Enter}');
      expect(editing()).toBe(cell(0, 1));
      done();
      await vi.waitFor(() => expect(editing()).toBe(cell(2, 1)));
    });

    it('com o servidor recusando, fica na célula e não avança', async () => {
      const user = userEvent.setup();
      T().addEventListener('eds:table-edit-commit', (e) => {
        (e as CustomEvent).detail.respondWith(Promise.reject(new Error('Não.')));
      });
      await user.click(btn(0, 1));
      await user.clear(input());
      await user.type(input(), '8{Enter}');
      await vi.waitFor(() => expect(cell(0, 1).querySelector('.eds-error')).not.toBeNull());
      expect(editing()).toBe(cell(0, 1));
    });
  });

  it('sem o atributo, Enter só confirma (como antes)', async () => {
    bind(false);
    const user = userEvent.setup();
    await user.click(btn(0, 1));
    await user.clear(input());
    await user.type(input(), '10{Enter}');
    expect(editing()).toBeNull();
    expect(document.activeElement).toBe(btn(0, 1));
  });
});

describe('edição na célula: avanço e colunas ocultas', () => {
  it('não avança para coluna oculta (hidden) nem display:none; Tab salta a oculta', async () => {
    bind(true);
    // Esconde a coluna B (cabeçalho e células), como a Table avançada.
    for (const row of Array.from(T().rows)) (row.cells[2] as HTMLElement).hidden = true;
    const user = userEvent.setup();
    await user.click(btn(0, 1));
    await user.keyboard('{Tab}');
    // B está oculta: o Tab quebra direto para A da linha seguinte visível.
    expect(editing()).toBe(cell(2, 1));
    await user.keyboard('{Escape}');
    // Última coluna oculta e coluna visível sem destino abaixo: Enter só confirma.
    (cell(2, 1) as HTMLElement).style.display = 'none';
    await user.click(btn(0, 1));
    await user.clear(input());
    await user.type(input(), '5{Enter}');
    expect(editing()).toBeNull();
  });

  it('confirmação demorada: se o usuário foi para outro lugar, não avança', async () => {
    bind(true);
    const user = userEvent.setup();
    let done: () => void = () => undefined;
    T().addEventListener('eds:table-edit-commit', (e) => {
      (e as CustomEvent).detail.respondWith(new Promise<void>((r) => (done = r)));
    });
    await user.click(btn(0, 1));
    await user.clear(input());
    await user.type(input(), '8{Enter}');
    (document.getElementById('fora') as HTMLInputElement).focus();
    done();
    await vi.waitFor(() => expect(editing()).toBeNull());
    expect(cell(0, 1).getAttribute('data-value')).toBe('8');
    expect(document.activeElement).toBe(document.getElementById('fora'));
  });
});

describe('edição na célula: erro tardio não rouba o foco', () => {
  beforeEach(() => bind(false));

  it('se o usuário já foi para outro campo, mantém o foco, mostra o erro e anuncia a coluna', async () => {
    const user = userEvent.setup();
    let fail: (e: Error) => void = () => undefined;
    T().addEventListener('eds:table-edit-commit', (e) => {
      (e as CustomEvent).detail.respondWith(new Promise<void>((_, rej) => (fail = rej)));
    });
    await user.click(btn(0, 1));
    await user.clear(input());
    await user.type(input(), '9{Enter}');
    const outside = document.getElementById('fora') as HTMLInputElement;
    outside.focus();
    fail(new Error('Total acima do limite.'));
    await vi.waitFor(() => expect(cell(0, 1).querySelector('.eds-error')).not.toBeNull());
    expect(document.activeElement).toBe(outside);
    expect(cell(0, 1).querySelector('.eds-error')?.textContent).toBe('Total acima do limite.');
    expect(document.querySelector('[role="status"]')?.textContent).toBe(
      'Erro em A: Total acima do limite. A célula continua em edição.',
    );
  });
});
