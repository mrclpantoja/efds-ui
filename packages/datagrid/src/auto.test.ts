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
});
