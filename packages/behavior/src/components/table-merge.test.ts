import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { init } from '../index';
import { tableController } from '../core/table-hub';
import { debug } from '../debug/debug';
import { collectTable } from './table-export';

let stop: (() => void) | null = null;
afterEach(() => {
  stop?.();
  stop = null;
  document.body.innerHTML = '';
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const table = () => document.querySelector('table') as HTMLTableElement;
const bodyRows = () => Array.from(table().tBodies).flatMap((b) => Array.from(b.rows));

/** O que a pessoa vê: texto e tamanho das células à mostra em cada linha visível. */
const seen = () =>
  bodyRows()
    .filter((row) => !row.hidden)
    .map((row) =>
      Array.from(row.cells)
        .filter((c) => !c.hidden && c.getAttribute('data-merge') !== 'covered')
        .map((c) => {
          const size = [c.rowSpan > 1 ? `v${c.rowSpan}` : '', c.colSpan > 1 ? `h${c.colSpan}` : ''];
          return [c.textContent?.trim(), ...size.filter(Boolean)].join('|');
        }),
    );

const mount = (html: string) => {
  document.body.innerHTML = html;
  stop = init(document);
};

const AUTO = `
<input type="search" aria-label="Buscar" data-eds-table-filter="vendas" />
<table class="eds-table" id="vendas" data-eds-table-merge="regiao uf">
  <caption>Vendas</caption>
  <thead><tr>
    <th scope="col" data-eds-col="regiao"><button type="button" class="eds-table-sort">Região</button></th>
    <th scope="col" data-eds-col="uf"><button type="button" class="eds-table-sort">UF</button></th>
    <th scope="col" data-eds-col="cidade"><button type="button" class="eds-table-sort">Cidade</button></th>
    <th scope="col" data-eds-col="total" data-type="number"><button type="button" class="eds-table-sort">Total</button></th>
  </tr></thead>
  <tbody>
    <tr><td>Sul</td><td>SC</td><td>Itajaí</td><td>30</td></tr>
    <tr><td>Sul</td><td>SC</td><td>Lages</td><td>10</td></tr>
    <tr><td>Sul</td><td>RS</td><td>Pelotas</td><td>50</td></tr>
    <tr><td>Norte</td><td>AP</td><td>Macapá</td><td>20</td></tr>
    <tr><td>Norte</td><td>AP</td><td>Santana</td><td>40</td></tr>
  </tbody>
</table>`;

describe('mesclagem automática por coluna', () => {
  it('junta valores iguais e mantém todas as células no DOM', () => {
    mount(AUTO);
    expect(seen()).toEqual([
      ['Sul|v3', 'SC|v2', 'Itajaí', '30'],
      ['Lages', '10'],
      ['RS', 'Pelotas', '50'],
      ['Norte|v2', 'AP|v2', 'Macapá', '20'],
      ['Santana', '40'],
    ]);
    expect(bodyRows().every((row) => row.cells.length === 4)).toBe(true);
    // A borda de baixo some só na mescla que chega ao fim da tabela.
    expect(bodyRows()[3]?.cells[0]?.hasAttribute('data-merge-last')).toBe(true);
    expect(bodyRows()[0]?.cells[0]?.hasAttribute('data-merge-last')).toBe(false);
  });

  it('a busca acha a linha pelo valor mesclado e a mescla encolhe', async () => {
    mount(AUTO);
    const input = document.querySelector('input') as HTMLInputElement;
    await userEvent.type(input, 'sul');
    await vi.waitFor(() => expect(seen()).toHaveLength(3));
    await userEvent.clear(input);
    await userEvent.type(input, 'lages');
    await vi.waitFor(() => expect(seen()).toEqual([['Sul', 'SC', 'Lages', '10']]));
    await userEvent.clear(input);
    await vi.waitFor(() => expect(seen()[0]?.[0]).toBe('Sul|v3'));
  });

  it('a ordenação desfaz e refaz as mesclas', async () => {
    mount(AUTO);
    await userEvent.click(document.querySelectorAll('.eds-table-sort')[3] as HTMLElement);
    await settle();
    expect(seen()).toEqual([
      ['Sul', 'SC', 'Lages', '10'],
      ['Norte', 'AP', 'Macapá', '20'],
      ['Sul', 'SC', 'Itajaí', '30'],
      ['Norte', 'AP', 'Santana', '40'],
      ['Sul', 'RS', 'Pelotas', '50'],
    ]);
    await userEvent.click(document.querySelectorAll('.eds-table-sort')[0] as HTMLElement);
    await settle();
    expect(seen()[0]?.[0]).toBe('Norte|v2');
    expect(seen()[2]?.[0]).toBe('Sul|v3');
  });

  it('não junta célula vazia nem editável', () => {
    mount(`<table class="eds-table" data-eds-table-merge="1 2"><thead><tr><th>A</th><th>B</th></tr></thead>
      <tbody><tr><td></td><td data-eds-editable>x</td></tr><tr><td></td><td data-eds-editable>x</td></tr></tbody></table>`);
    expect(document.querySelector('[data-merge]')).toBeNull();
  });

  it('="false" desliga', () => {
    mount(AUTO.replace('regiao uf', 'false'));
    expect(document.querySelector('[data-merge]')).toBeNull();
  });

  it('não atravessa tbody', () => {
    mount(`<table class="eds-table" data-eds-table-merge="1"><thead><tr><th>A</th></tr></thead>
      <tbody><tr><td>x</td></tr></tbody><tbody><tr><td>x</td></tr></tbody></table>`);
    expect(document.querySelector('[data-merge]')).toBeNull();
  });

  it('destroy devolve a tabela como estava', () => {
    mount(AUTO);
    stop?.();
    stop = null;
    expect(table().querySelector('[rowspan], [data-merge], [data-merge-last]')).toBeNull();
  });
});

const MANUAL = `
<input type="search" aria-label="Buscar" data-eds-table-filter="contratos" />
<table class="eds-table" id="contratos" data-eds-table-merge>
  <caption>Contratos</caption>
  <thead>
    <tr>
      <th scope="col" rowspan="2" data-eds-col="contrato"><button type="button" class="eds-table-sort">Contrato</button></th>
      <th scope="col" rowspan="2" data-eds-col="parcela"><button type="button" class="eds-table-sort">Parcela</button></th>
      <th scope="colgroup" colspan="2">Valores</th>
    </tr>
    <tr>
      <th scope="col" data-eds-col="previsto" data-type="number">Previsto</th>
      <th scope="col" data-eds-col="pago" data-type="number"><button type="button" class="eds-table-sort">Pago</button></th>
    </tr>
  </thead>
  <tbody>
    <tr id="r1"><td rowspan="2" data-sort-value="001"><a id="link" href="#c1"><strong>CT-001</strong></a></td><td>1</td><td>100</td><td>90</td></tr>
    <tr id="r2"><td>2</td><td>200</td><td>10</td></tr>
    <tr id="r3"><td data-sort-value="002">CT-002</td><td>1</td><td colspan="2">Sem movimento</td></tr>
  </tbody>
</table>`;

describe('mesclas escritas no HTML (rowspan e colspan)', () => {
  it('completa as linhas sem mudar o que se vê', () => {
    mount(MANUAL);
    expect(seen()).toEqual([
      ['CT-001|v2', '1', '100', '90'],
      ['2', '200', '10'],
      ['CT-002', '1', 'Sem movimento|h2'],
    ]);
    expect(bodyRows().every((row) => row.cells.length === 4)).toBe(true);
    expect(document.querySelectorAll('#link')).toHaveLength(1);
  });

  it('a linha de baixo é achada pelo valor de cima, e o conteúdo vai com ela', async () => {
    mount(MANUAL);
    const input = document.querySelector('input') as HTMLInputElement;
    const link = document.getElementById('link');
    await userEvent.type(input, 'ct-001 2');
    await vi.waitFor(() => expect(seen()).toEqual([['CT-001', '2', '200', '10']]));
    // O próprio link (com os ouvintes dele) foi para a linha que ficou à mostra.
    expect(document.getElementById('link')).toBe(link);
    expect(link?.closest('tr')?.id).toBe('r2');
    await userEvent.clear(input);
    await vi.waitFor(() => expect(seen()[0]?.[0]).toBe('CT-001|v2'));
  });

  it('ordena pela coluna certa com cabeçalho agrupado; a mescla partida repete o conteúdo', async () => {
    mount(MANUAL);
    const buttons = document.querySelectorAll<HTMLElement>('.eds-table-sort');
    // "Pago" é a 4ª coluna do corpo, mas a 2ª célula da própria linha do cabeçalho.
    await userEvent.click(buttons[2] as HTMLElement);
    await settle();
    expect(seen()).toEqual([
      ['CT-001|v2', '2', '200', '10'],
      ['1', '100', '90'],
      ['CT-002', '1', 'Sem movimento|h2'],
    ]);
    await userEvent.click(buttons[1] as HTMLElement);
    await settle();
    expect(seen()).toEqual([
      ['CT-001', '1', '100', '90'],
      ['CT-002', '1', 'Sem movimento|h2'],
      ['CT-001', '2', '200', '10'],
    ]);
    expect(document.querySelectorAll('tbody strong')).toHaveLength(2);
    expect(document.querySelectorAll('#link')).toHaveLength(1);
    await userEvent.click(document.querySelectorAll('.eds-table-sort')[0] as HTMLElement);
    await settle();
    expect(seen()[0]?.[0]).toBe('CT-001|v2');
    expect(document.querySelectorAll('tbody strong')).toHaveLength(1);
  });

  it('acompanha o texto trocado pelo sistema', async () => {
    mount(MANUAL);
    (document.querySelector('#link strong') as HTMLElement).textContent = 'CT-900';
    await settle();
    expect(document.querySelector<HTMLTableRowElement>('#r2')?.cells[0]?.textContent).toBe(
      'CT-900',
    );
  });

  it('linhas novas com rowspan também são completadas', async () => {
    mount(MANUAL);
    const body = table().tBodies[0] as HTMLTableSectionElement;
    body.innerHTML =
      '<tr><td rowspan="2">CT-010</td><td>1</td><td>1</td><td>1</td></tr><tr><td>2</td><td>2</td><td>2</td></tr>';
    await settle();
    expect(seen()).toEqual([
      ['CT-010|v2', '1', '1', '1'],
      ['2', '2', '2'],
    ]);
    expect(body.rows[1]?.cells[0]?.textContent).toBe('CT-010');
  });

  it('exporta os valores repetidos, as mesclas e o grupo do cabeçalho', () => {
    mount(MANUAL);
    const { data } = collectTable(table());
    expect(data.columns.map((c) => c.label)).toEqual([
      'Contrato',
      'Parcela',
      'Valores - Previsto',
      'Valores - Pago',
    ]);
    expect(data.rows.map((r) => r.contrato)).toEqual(['CT-001', 'CT-001', 'CT-002']);
    expect(data.merges).toEqual([
      { row: 0, key: 'contrato', rowSpan: 2, colSpan: 1 },
      { row: 2, key: 'valores-previsto', rowSpan: 1, colSpan: 2 },
    ]);
  });

  it('destroy volta para rowspan e colspan comuns', () => {
    mount(MANUAL);
    stop?.();
    stop = null;
    expect(bodyRows().map((r) => r.cells.length)).toEqual([4, 3, 3]);
    expect(bodyRows()[0]?.cells[0]?.rowSpan).toBe(2);
    expect(document.querySelector('[data-merge]')).toBeNull();
  });

  it('campo dentro da célula mesclada não é duplicado no envio', async () => {
    mount(MANUAL.replace('<strong>CT-001</strong>', '<input name="ct" value="1" />CT-001'));
    await userEvent.click(document.querySelectorAll('.eds-table-sort')[1] as HTMLElement);
    await settle();
    expect(document.querySelectorAll('input[name="ct"]')).toHaveLength(1);
  });
});

describe('com colunas ocultas e reordenadas', () => {
  it('a mescla horizontal encolhe com a coluna oculta', async () => {
    mount(`<table class="eds-table" id="t" data-eds-table-merge data-eds-table-columns>
      <thead><tr><th data-eds-col="a">A</th><th data-eds-col="b">B</th><th data-eds-col="c">C</th></tr></thead>
      <tbody><tr><td>1</td><td colspan="2">Sem dados</td></tr><tr><td>2</td><td>x</td><td>y</td></tr></tbody></table>`);
    tableController(table())?.setState({ columns: { hidden: ['b'] } });
    await settle();
    expect(seen()).toEqual([
      ['1', 'Sem dados'],
      ['2', 'y'],
    ]);
    tableController(table())?.setState({ columns: { hidden: [], order: ['b', 'a', 'c'] } });
    await settle();
    expect(seen()).toEqual([
      ['Sem dados', '1', 'Sem dados'],
      ['x', '2', 'y'],
    ]);
  });
});

describe('diagnóstico', () => {
  it('avisa da tabela com rowspan e ordenação sem o atributo', () => {
    document.body.innerHTML = MANUAL.replace(' data-eds-table-merge', '');
    const issues = debug(document, { log: false });
    expect(issues.some((i) => i.message.includes('data-eds-table-merge'))).toBe(true);
    document.body.innerHTML = MANUAL;
    expect(debug(document, { log: false }).filter((i) => i.message.includes('rowspan'))).toEqual(
      [],
    );
  });
});
