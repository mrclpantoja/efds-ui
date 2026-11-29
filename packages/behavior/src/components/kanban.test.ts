import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initKanban } from './kanban';
import { initSortable } from './sortable';

const card = (id: string, label: string, move = '') => `
  <div class="eds-sortable-item eds-kanban-card" data-id="${id}">
    <button type="button" class="eds-sortable-handle" aria-label="Mover ${label}">::</button>
    <div class="eds-kanban-card-body"><p class="eds-kanban-card-title">${label}</p>${move}</div>
  </div>`;

const moveTo = (id: string, name: string) =>
  `<button type="button" data-eds-kanban-move-to="${id}">${name}</button>`;

const column = (id: string, title: string, limit: number | null, cards: string) => `
  <section class="eds-kanban-column" data-id="${id}" aria-labelledby="${id}-t"${limit === null ? '' : ` data-eds-limit="${limit}"`}>
    <header class="eds-kanban-column-header"><h3 class="eds-kanban-column-title" id="${id}-t">${title}</h3></header>
    <div class="eds-sortable eds-kanban-list" id="${id}" data-eds-sortable data-eds-group="quadro" aria-labelledby="${id}-t">${cards}</div>
  </section>`;

const menu = () =>
  ['afazer:A fazer', 'fazendo:Em andamento', 'feito:Feito']
    .map((x) => x.split(':') as [string, string])
    .map(([id, name]) => moveTo(id, name))
    .join('');

const html = (attrs = '') => `
<div class="eds-kanban" id="quadro" data-eds-kanban ${attrs}>
  ${column('afazer', 'A fazer', null, card('c1', 'Revisar contrato', menu()) + card('c2', 'Enviar proposta', menu()))}
  ${column('fazendo', 'Em andamento', 1, card('c3', 'Montar relatório', menu()))}
  ${column('feito', 'Feito', null, '')}
</div>`;

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const ids = (c: HTMLElement) =>
  Array.from(c.children)
    .filter((e) => e.classList.contains('eds-sortable-item'))
    .map((e) => e.getAttribute('data-id'));
const handle = (id: string) =>
  document.querySelector(`[data-id="${id}"] .eds-sortable-handle`) as HTMLElement;
const kanbanStatus = () => $('quadro').nextElementSibling as HTMLElement;
const columnEl = (id: string) => document.querySelector(`.eds-kanban-column[data-id="${id}"]`)!;
const count = (id: string) => columnEl(id).querySelector('.eds-kanban-count');

describe('kanban', () => {
  let destroy: () => void;
  const start = (attrs = '') => {
    document.body.innerHTML = html(attrs);
    const offSortable = initSortable(document);
    const offKanban = initKanban(document);
    destroy = () => {
      offKanban();
      offSortable();
    };
  };
  beforeEach(() => start());
  afterEach(() => {
    destroy();
    document.body.innerHTML = '';
  });

  it('mostra o contador de cada coluna, com o limite quando há', () => {
    expect(count('afazer')).toHaveTextContent('2');
    expect(count('fazendo')).toHaveTextContent('1 de 1');
    expect(count('feito')).toHaveTextContent('0');
    expect(columnEl('fazendo')).not.toHaveAttribute('data-over');
  });

  it('teclado: pega, passa à coluna vizinha citando a coluna, solta e emite eds:kanban-change', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    $('quadro').addEventListener('eds:kanban-change', onChange);
    handle('c1').focus();
    await user.keyboard(' {ArrowRight}');
    expect(ids($('afazer'))).toEqual(['c2']);
    expect(ids($('fazendo'))).toEqual(['c1', 'c3']);
    expect(($('afazer').nextElementSibling as HTMLElement).textContent).toContain(
      'Movido para Em andamento, posição 1 de 2.',
    );
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledTimes(1);
    const detail = onChange.mock.calls[0]?.[0].detail;
    expect(detail).toMatchObject({
      id: 'c1',
      fromId: 'afazer',
      toId: 'fazendo',
      fromIndex: 0,
      toIndex: 0,
      source: 'drag',
    });
    expect(detail.from).toBe(columnEl('afazer'));
    expect(detail.to).toBe(columnEl('fazendo'));
    expect(count('afazer')).toHaveTextContent('1');
    expect(count('fazendo')).toHaveTextContent('2 de 1');
  });

  it('PageDown também troca de coluna', async () => {
    const user = userEvent.setup();
    handle('c2').focus();
    await user.keyboard(' {PageDown}{PageDown}');
    expect(ids($('feito'))).toEqual(['c2']);
    await user.keyboard(' ');
    expect(count('feito')).toHaveTextContent('1');
  });

  it('acima do limite: marca a coluna, mostra o aviso em texto e anuncia', async () => {
    const user = userEvent.setup();
    handle('c1').focus();
    await user.keyboard(' {ArrowRight} ');
    const col = columnEl('fazendo');
    expect(col).toHaveAttribute('data-over');
    const warning = col.querySelector('.eds-kanban-warning') as HTMLElement;
    expect(warning.hidden).toBe(false);
    expect(warning).toHaveTextContent('Limite excedido: 2 de 1.');
    expect(kanbanStatus()).toHaveTextContent('Em andamento: limite excedido, 2 de 1 cartões.');
    // Tirando o cartão, o aviso some.
    handle('c1').focus();
    await user.keyboard(' {ArrowLeft} ');
    expect(col).not.toHaveAttribute('data-over');
    expect(warning.hidden).toBe(true);
  });

  it('eds:kanban-beforechange cancelável: o cartão volta ao lugar e o motivo é falado', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    $('quadro').addEventListener('eds:kanban-change', onChange);
    $('quadro').addEventListener('eds:kanban-beforechange', (event) => {
      const e = event as CustomEvent<{ toId: string; reason?: string }>;
      if (e.detail.toId === 'feito') {
        e.detail.reason = 'Falta aprovação.';
        event.preventDefault();
      }
    });
    handle('c2').focus();
    await user.keyboard(' {ArrowRight}{ArrowRight} ');
    expect(ids($('afazer'))).toEqual(['c1', 'c2']);
    expect(ids($('feito'))).toEqual([]);
    expect(onChange).not.toHaveBeenCalled();
    expect(kanbanStatus()).toHaveTextContent('Falta aprovação.');
    expect(document.activeElement).toBe(handle('c2'));
    expect(count('afazer')).toHaveTextContent('2');
  });

  it('recusa sem motivo usa a fala padrão', async () => {
    const user = userEvent.setup();
    $('quadro').addEventListener('eds:kanban-beforechange', (e) => e.preventDefault());
    handle('c1').focus();
    await user.keyboard(' {ArrowRight} ');
    expect(ids($('afazer'))).toEqual(['c1', 'c2']);
    expect(kanbanStatus()).toHaveTextContent('Movimento recusado.');
  });

  it('reordenar na mesma coluna também passa pelo beforechange', async () => {
    const user = userEvent.setup();
    const before = vi.fn((e: Event) => e.preventDefault());
    $('quadro').addEventListener('eds:kanban-beforechange', before);
    handle('c1').focus();
    await user.keyboard(' {ArrowDown} ');
    expect(before).toHaveBeenCalledTimes(1);
    expect(before.mock.calls[0]?.[0]).toMatchObject({
      detail: { fromId: 'afazer', toId: 'afazer' },
    });
    expect(ids($('afazer'))).toEqual(['c1', 'c2']);
  });

  it('menu "Mover para…": move ao fim da coluna, cita a coluna e emite a mudança', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    $('quadro').addEventListener('eds:kanban-change', onChange);
    const options = columnEl('afazer').querySelectorAll<HTMLElement>('[data-eds-kanban-move-to]');
    // A opção que leva à própria coluna fica oculta; as outras, não.
    for (const option of options) {
      expect(option.hidden).toBe(option.getAttribute('data-eds-kanban-move-to') === 'afazer');
    }
    await user.click(
      columnEl('afazer').querySelector('[data-id="c1"] [data-eds-kanban-move-to="fazendo"]')!,
    );
    expect(ids($('fazendo'))).toEqual(['c3', 'c1']);
    expect(onChange.mock.calls[0]?.[0].detail).toMatchObject({
      id: 'c1',
      toId: 'fazendo',
      toIndex: 1,
      source: 'menu',
    });
    expect(kanbanStatus()).toHaveTextContent('Movido para Em andamento, posição 2 de 2.');
    expect(document.activeElement).toBe(handle('c1'));
  });

  it('menu respeita o beforechange', async () => {
    const user = userEvent.setup();
    $('quadro').addEventListener('eds:kanban-beforechange', (e) => e.preventDefault());
    await user.click(
      columnEl('afazer').querySelector('[data-id="c1"] [data-eds-kanban-move-to="feito"]')!,
    );
    expect(ids($('afazer'))).toEqual(['c1', 'c2']);
    expect(ids($('feito'))).toEqual([]);
  });

  it('o destroy remove o que o JS criou', () => {
    destroy();
    expect(document.querySelector('[data-eds-created]')).toBeNull();
    expect(columnEl('fazendo')).not.toHaveAttribute('data-over');
    start();
  });
});

describe('kanban: limite que bloqueia', () => {
  let destroy: () => void;
  beforeEach(() => {
    document.body.innerHTML = html('data-eds-limit-block');
    const a = initSortable(document);
    const b = initKanban(document);
    destroy = () => {
      b();
      a();
    };
  });
  afterEach(() => {
    destroy();
    document.body.innerHTML = '';
  });

  it('recusa soltar numa coluna cheia, sem consultar os ouvintes', async () => {
    const user = userEvent.setup();
    const before = vi.fn();
    $('quadro').addEventListener('eds:kanban-beforechange', before);
    handle('c1').focus();
    await user.keyboard(' {ArrowRight} ');
    expect(ids($('afazer'))).toEqual(['c1', 'c2']);
    expect(ids($('fazendo'))).toEqual(['c3']);
    expect(before).not.toHaveBeenCalled();
    expect(kanbanStatus()).toHaveTextContent(
      'Movimento recusado: Em andamento atingiu o limite de 1.',
    );
  });
});
