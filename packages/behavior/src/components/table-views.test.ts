import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindAll } from '../core/registry';
import { tableController } from '../core/table-hub';
import type { SavedView, ViewChangeDetail } from '../core/table-views';
import { tableBehavior } from './table';
import { tableColumnsBehavior } from './table-columns';
import { columnFilterBehavior } from './table-column-filter';
import { tableFilterBehavior } from './table-filter';
import { tableViewsBehavior } from './table-views';

const rows = `
  <tr data-eds-row-id="1"><td>Beta</td><td>Pago</td></tr>
  <tr data-eds-row-id="2"><td>Alfa</td><td>Pendente</td></tr>
  <tr data-eds-row-id="3"><td>Gama</td><td>Pago</td></tr>`;

function build(attrs = 'data-eds-table-views="t1"', panelExtra = ''): void {
  document.body.innerHTML = `
  <input data-eds-table-filter="t" id="busca" />
  <button type="button" id="vb" class="eds-button" data-eds-views-for="t" popovertarget="vp">Visões</button>
  <div id="vp" class="eds-popover" popover>${panelExtra}</div>
  <table class="eds-table" id="t" data-eds-table-reorder ${attrs}>
    <caption>Pedidos</caption>
    <thead><tr>
      <th scope="col" data-eds-col="cliente" aria-sort="none"><button type="button" class="eds-table-sort">Cliente</button></th>
      <th scope="col" data-eds-col="situacao" aria-sort="none"><button type="button" class="eds-table-sort">Situação</button></th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

const T = () => document.getElementById('t') as HTMLTableElement;
const names = () =>
  Array.from(T().tBodies[0]?.rows ?? [])
    .filter((r) => !r.hidden)
    .map((r) => (r.cells[0] as HTMLElement).textContent);
const button = () => document.getElementById('vb') as HTMLButtonElement;
const panel = () => document.getElementById('vp') as HTMLElement;
const byText = (text: string | RegExp) =>
  Array.from(panel().querySelectorAll('button')).find((b) =>
    typeof text === 'string' ? b.textContent === text : text.test(b.textContent ?? ''),
  ) as HTMLButtonElement;
const search = (value: string) => {
  const input = document.getElementById('busca') as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('search', { bubbles: true }));
};
const saveAs = (name: string) => {
  byText('Salvar visão atual…').click();
  const input = panel().querySelector('input') as HTMLInputElement;
  input.value = name;
  byText('Salvar').click();
};
const stored = () =>
  JSON.parse(localStorage.getItem('eds:views:t1') ?? '{}') as { views?: SavedView[] };
const reopen = () =>
  panel().dispatchEvent(
    Object.assign(new Event('toggle'), { newState: 'open', oldState: 'closed' }),
  );
const flush = () => new Promise<void>((r) => queueMicrotask(r));

let stop: () => void;
const start = async () => {
  stop = bindAll(document, [
    tableBehavior,
    tableFilterBehavior,
    columnFilterBehavior,
    tableColumnsBehavior,
    tableViewsBehavior,
  ]);
  await flush();
};

beforeEach(() => localStorage.clear());
afterEach(() => {
  stop?.();
  document.body.innerHTML = '';
});

describe('visões da Table avançada', () => {
  it('sem data-eds-table-views nada é ligado nem guardado', async () => {
    build('');
    button().hidden = true;
    await start();
    expect(button().hidden).toBe(true);
    expect(panel().children).toHaveLength(0);
  });

  it('salva busca e ordenação, guarda no navegador e marca a visão atual', async () => {
    build();
    await start();
    const events: ViewChangeDetail[] = [];
    T().addEventListener('eds:table-view-change', (e) =>
      events.push((e as CustomEvent<ViewChangeDetail>).detail),
    );
    search('a');
    tableController(T())?.setState({ sort: [{ key: 'cliente', direction: 'descending' }] });
    saveAs('Com A');
    expect(events.at(-1)).toMatchObject({ name: 'Com A', reason: 'save' });
    expect(stored().views?.[0]?.state.search).toBe('a');
    expect(stored().views?.[0]?.state.sort).toEqual([{ key: 'cliente', direction: 'descending' }]);
    expect(button().textContent).toBe('Visão: Com A');
    expect(panel().querySelector('[data-view="Com A"]')).toHaveAttribute('aria-current', 'true');
  });

  it('aplicar restaura busca e ordenação e anuncia', async () => {
    build();
    await start();
    search('a');
    tableController(T())?.setState({ sort: [{ key: 'cliente', direction: 'ascending' }] });
    saveAs('Alfa');
    search('');
    expect(names()).toHaveLength(3);
    (panel().querySelector('[data-view="Alfa"]') as HTMLElement).click();
    expect(tableController(T())?.getState().query.q).toBe('a');
    expect(tableController(T())?.getState().query.sort).toEqual([
      { key: 'cliente', direction: 'ascending' },
    ]);
    expect(names()).toEqual(['Alfa', 'Beta', 'Gama']);
    expect((document.getElementById('busca') as HTMLInputElement).value).toBe('a');
    expect(document.querySelector('[role="status"]')?.textContent).toContain(
      'Visão aplicada: Alfa.',
    );
  });

  it('mostra "(alterada)" quando o estado muda depois de aplicar', async () => {
    build();
    await start();
    search('beta');
    saveAs('Beta');
    expect(button().textContent).toBe('Visão: Beta');
    search('gama');
    await flush();
    expect(button().textContent).toBe('Visão: Beta (alterada)');
  });

  it('filtrar não recria o texto do botão (no Safari o clique em andamento se perderia)', async () => {
    build();
    await start();
    const text = button().firstChild;
    search('a');
    tableController(T())?.setState({ filters: { situacao: 'Pago' } });
    await flush();
    expect(button().firstChild).toBe(text);
    saveAs('Pagos');
    search('b');
    await flush();
    expect(button().textContent).toBe('Visão: Pagos (alterada)');
    expect(button().firstChild).toBe(text);
  });

  it('recusa nome vazio, repetido e longo, com erro visível', async () => {
    build();
    await start();
    saveAs('Uma');
    byText('Salvar visão atual…').click();
    const input = panel().querySelector('input') as HTMLInputElement;
    byText('Salvar').click();
    const error = () => panel().querySelector('p.eds-error') as HTMLElement;
    expect(error().textContent).toBe('Informe um nome.');
    input.value = 'UMA';
    byText('Salvar').click();
    expect(error().textContent).toBe('Já existe uma visão com este nome.');
    input.value = 'x'.repeat(61);
    byText('Salvar').click();
    expect(error().textContent).toBe('Use até 60 caracteres.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('renomeia, atualiza e exclui com confirmação', async () => {
    build();
    await start();
    search('a');
    saveAs('Velha');
    byText('Renomear').click();
    const input = panel().querySelector('input') as HTMLInputElement;
    input.value = 'Nova';
    byText('Salvar').click();
    expect(button().textContent).toBe('Visão: Nova');
    expect(stored().views?.map((v) => v.name)).toEqual(['Nova']);
    search('gama');
    await flush();
    reopen();
    byText('Atualizar').click();
    expect(stored().views?.[0]?.state.search).toBe('gama');
    byText('Excluir').click();
    expect(panel().textContent).toContain('Excluir a visão Nova?');
    (panel().querySelector('.eds-button-danger') as HTMLElement).click();
    expect(stored().views).toEqual([]);
    expect(button().textContent).toBe('Visões');
    expect(panel().textContent).toContain('Nenhuma visão salva.');
  });

  it('com o painel aberto, a lista e o Atualizar acompanham o estado sem reabrir', async () => {
    build();
    await start();
    search('a');
    saveAs('A');
    const matches = vi.spyOn(panel(), 'matches').mockImplementation(() => true);
    expect(byText('Atualizar')).toBeUndefined();
    search('gama');
    await flush();
    await flush();
    expect(byText('Atualizar')).toBeDefined();
    search('a');
    await flush();
    await flush();
    expect(byText('Atualizar')).toBeUndefined();
    matches.mockRestore();
  });

  it('voltar ao padrão limpa busca, ordenação e filtros', async () => {
    build();
    await start();
    search('a');
    tableController(T())?.setState({ sort: [{ key: 'cliente', direction: 'ascending' }] });
    saveAs('A');
    byText('Voltar ao padrão').click();
    const state = tableController(T())?.getState();
    expect(state?.query.q).toBe('');
    expect(state?.query.sort).toEqual([]);
    expect(button().textContent).toBe('Visões');
    expect(names()).toHaveLength(3);
  });

  it('voltar ao padrão devolve as colunas de fábrica, não as preferências guardadas', async () => {
    const attrs = 'data-eds-table-views="t1" data-eds-table-prefs="t1"';
    // Numa visita anterior a pessoa ocultou a coluna: as preferências já entram ao ligar.
    localStorage.setItem('eds:table:t1', JSON.stringify({ v: 1, hidden: ['situacao'] }));
    build(attrs);
    await start();
    expect(tableController(T())?.getState().columns.hidden).toEqual(['situacao']);
    byText('Voltar ao padrão').click();
    expect(tableController(T())?.getState().columns.hidden).toEqual([]);
  });

  it('presets são fixos; JSON inválido no armazenamento é lista vazia', async () => {
    localStorage.setItem('eds:views:t1', '{ruim');
    build(
      'data-eds-table-views="t1"',
      '<script type="application/json" data-eds-views-presets>[{"name":"Só Pago","state":{"search":"pago"}}]</script>',
    );
    await start();
    const item = panel().querySelector('[data-view="Só Pago"]') as HTMLElement;
    expect(item.textContent).toContain('fixa');
    expect(panel().querySelectorAll('[data-act="rename"]')).toHaveLength(0);
    item.click();
    expect(names()).toEqual(['Beta', 'Gama']);
    expect(localStorage.getItem('eds:views:t1')).toBe('{ruim');
  });

  it('include deixa a busca fora', async () => {
    build('data-eds-table-views="t1" data-eds-views-include="sort,columns"');
    await start();
    search('a');
    tableController(T())?.setState({ sort: [{ key: 'cliente', direction: 'ascending' }] });
    saveAs('Só ordem');
    expect(stored().views?.[0]?.state.search).toBeUndefined();
    expect(stored().views?.[0]?.state.sort).toHaveLength(1);
  });

  it('ignora colunas que não existem mais ao aplicar', async () => {
    localStorage.setItem(
      'eds:views:t1',
      JSON.stringify({
        v: 1,
        views: [
          {
            name: 'Antiga',
            state: {
              sort: [{ key: 'fantasma', direction: 'ascending' }],
              hidden: ['fantasma'],
              order: ['fantasma', 'situacao', 'cliente'],
            },
          },
        ],
      }),
    );
    build();
    await start();
    (panel().querySelector('[data-view="Antiga"]') as HTMLElement).click();
    const state = tableController(T())?.getState();
    expect(state?.query.sort).toEqual([]);
    expect(state?.columns.hidden).toEqual([]);
    expect(state?.columns.order).toEqual(['situacao', 'cliente']);
  });

  it('visão inicial é aplicada ao ligar', async () => {
    localStorage.setItem(
      'eds:views:t1',
      JSON.stringify({ v: 1, views: [{ name: 'Início', state: { search: 'gama' } }] }),
    );
    build('data-eds-table-views="t1" data-eds-views-initial="Início"');
    await start();
    expect(names()).toEqual(['Gama']);
    expect(button().textContent).toBe('Visão: Início');
  });

  it('avisa que as visões ficam neste navegador (LGPD)', async () => {
    build();
    await start();
    expect(panel().textContent).toContain('guardadas neste navegador');
  });

  it('o evento cancelar do painel não é emitido sem mudança', async () => {
    build();
    await start();
    const spy = vi.fn();
    T().addEventListener('eds:table-view-change', spy);
    byText('Salvar visão atual…').click();
    byText('Cancelar').click();
    expect(spy).not.toHaveBeenCalled();
  });
});
