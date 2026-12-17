import { afterEach, describe, expect, it } from 'vitest';
import { getDataGrid, initDataGrids } from './auto';

afterEach(() => {
  document.body.innerHTML = '';
});

const html = `
<div data-eds-datagrid data-eds-label="Pessoas" data-eds-selectable data-eds-row-id="cpf">
  <script type="application/json">
    {"columns":[{"key":"nome","label":"Nome"},{"key":"cpf","label":"Código"}],
     "rows":[{"nome":"Ana Exemplo","cpf":"001"},{"nome":"Bia Exemplo","cpf":"002"}]}
  </script>
</div>`;

describe('data-eds-datagrid', () => {
  it('liga a grade a partir do JSON embutido e dos atributos', () => {
    document.body.innerHTML = html;
    const [grid] = initDataGrids();
    expect(grid).toBeDefined();
    const el = document.querySelector('[data-eds-datagrid]') as HTMLElement;
    expect(el).toHaveAttribute('data-eds-datagrid-ready');
    expect(el.querySelector('[role="grid"]')).toHaveAccessibleName('Pessoas');
    expect(el.querySelectorAll('.eds-datagrid-body [role="row"]')).toHaveLength(2);
    expect(el.querySelector('[role="grid"]')).toHaveAttribute('aria-multiselectable', 'true');
    (el.querySelector('.eds-datagrid-body input') as HTMLInputElement).click();
    expect(getDataGrid(el)?.getSelection()).toEqual(['001']);
  });

  it('não liga duas vezes e destroy devolve o JSON original', () => {
    document.body.innerHTML = html;
    initDataGrids();
    expect(initDataGrids()).toHaveLength(0);
    const el = document.querySelector('[data-eds-datagrid]') as HTMLElement;
    getDataGrid(el)?.destroy();
    expect(el.querySelector('script[type="application/json"]')).not.toBeNull();
  });

  it('liga agrupamento, totais e chips por atributos; colunas trazem aggregate e filterOperators', () => {
    document.body.innerHTML = `
<div data-eds-datagrid data-eds-group-by="faixa, nada" data-eds-groups-collapsed data-eds-filter-chips="false">
  <script type="application/json">
    {"columns":[{"key":"faixa","label":"Faixa"},
      {"key":"valor","label":"Valor","type":"number","aggregate":"sum","filterOperators":["gt","lt"]}],
     "rows":[{"faixa":"A","valor":1},{"faixa":"B","valor":2},{"faixa":"A","valor":4}]}
  </script>
</div>`;
    const [grid] = initDataGrids();
    const el = document.querySelector('[data-eds-datagrid]') as HTMLElement;
    expect(grid?.getState().groupBy).toEqual(['faixa']);
    expect(el.querySelector('[role="treegrid"]')).not.toBeNull();
    expect(el.querySelectorAll('.eds-datagrid-body [role="row"]')).toHaveLength(2);
    expect(el.querySelector('.eds-datagrid-foot')?.textContent).toContain('7');
    grid?.setFilters({ valor: { op: 'gt', value: '1' } });
    expect(el.querySelector('.eds-datagrid-filters')).toBeNull();
  });

  it('flags desligam com "false": totais, exportação de totais e botão Agrupar', () => {
    document.body.innerHTML = `
<div data-eds-datagrid data-eds-totals="false" data-eds-groupable="false" data-eds-export-totals="false">
  <script type="application/json">
    {"columns":[{"key":"a","label":"A","aggregate":"count"}],"rows":[{"a":"x"}]}
  </script>
</div>`;
    initDataGrids();
    const el = document.querySelector('[data-eds-datagrid]') as HTMLElement;
    expect(el.querySelector('.eds-datagrid-foot')).toBeNull();
    expect(el.querySelector<HTMLElement>('.eds-datagrid-group-btn')?.hidden).toBe(true);
  });
});
