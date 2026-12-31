import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { agendaHandle, initAgenda } from './agenda';
import { initCarousel } from './carousel';
import { initConfirm } from './confirm';
import { confirm } from './dialogs';
import { initDirtyGuard } from './dirty-guard';
import { initDatepicker } from './datepicker';
import { initDropdown } from './dropdown';
import { initKanban } from './kanban';
import { initNumber } from './number';
import { initSortable } from './sortable';
import { tableBehavior } from './table';
import { tableEditBehavior } from './table-edit';
import { collectTable } from './table-export';
import { initTabs } from './tabs';
import { viewer } from './viewer';
import { bindAll } from '../core/registry';
import { watchScrollRegion } from '../core/dom';
import { flush, installDomPolyfills } from '../test-utils/dom-polyfills';

/** Defeitos achados ao montar telas completas sobre a biblioteca. */

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const press = (el: Element, key: string) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

let restore: () => void;
let stop: (() => void)[] = [];
beforeEach(() => {
  restore = installDomPolyfills();
});
afterEach(async () => {
  for (const off of stop) off();
  stop = [];
  vi.useRealTimers();
  vi.unstubAllGlobals();
  restore();
  history.replaceState(null, '', '/');
  document.body.innerHTML = '';
});

describe('NumberInput', () => {
  it('passo pelas setas dispara input e change nativos (o aviso de saída percebe)', async () => {
    document.body.innerHTML = `<form data-eds-dirty-guard>
      <div class="eds-number" data-eds-number><button type="button">-</button>
      <input name="q" value="1" aria-label="Qtd"><button type="button">+</button></div></form>`;
    stop.push(initNumber(document), initDirtyGuard(document));
    await flush();
    const seen: string[] = [];
    for (const type of ['input', 'change', 'eds:number-change']) {
      $('form').addEventListener(type, () => seen.push(type));
    }
    press($('input'), 'ArrowUp');
    expect(seen).toEqual(['input', 'change', 'eds:number-change']);
    expect($('form').hasAttribute('data-dirty')).toBe(true);
  });
});

describe('edição na célula em modo planilha', () => {
  const build = () => {
    document.body.innerHTML = `<table class="eds-table" data-eds-edit-advance="down"><caption>T</caption>
      <thead><tr><th scope="col">Cód</th><th scope="col" data-eds-editor="ed">A</th></tr></thead>
      <tbody><tr><td>L1</td><td data-eds-editable>1</td></tr><tr><td>L2</td><td data-eds-editable>2</td></tr></tbody></table>
      <template id="ed"><input class="eds-input" type="text"></template>`;
    stop.push(bindAll(document, [tableBehavior, tableEditBehavior]));
    // Como o navegador: tirar do DOM o elemento focado dispara `focusout` na hora.
    for (const td of document.querySelectorAll('td[data-eds-editable]')) {
      const replace = td.replaceChildren.bind(td);
      td.replaceChildren = (...nodes) => {
        const focused = document.activeElement;
        if (focused && td.contains(focused)) {
          focused.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        }
        replace(...nodes);
      };
    }
  };

  it('sair sem alterar abre a seguinte uma vez só; Esc devolve o foco à célula', () => {
    build();
    const cells = document.querySelectorAll<HTMLElement>('td[data-eds-editable]');
    const starts = vi.fn();
    $('table').addEventListener('eds:table-edit-start', starts);
    cells[0]!.querySelector('button')!.click();
    press(cells[0]!.querySelector('input')!, 'Enter');
    expect(starts).toHaveBeenCalledTimes(2);
    press(cells[1]!.querySelector('input')!, 'Escape');
    expect(cells[1]!.querySelector('input')).toBeNull();
    expect(document.activeElement).toBe(cells[1]!.querySelector('.eds-table-cell-edit'));
    expect(cells[0]!.querySelectorAll('button')).toHaveLength(1);
  });
});

describe('região rolável', () => {
  it('ignora a oculta para leitor de tela', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    document.body.innerHTML = '<div class="eds-visually-hidden"><div id="w"></div></div>';
    const wrap = $('#w');
    Object.defineProperty(wrap, 'scrollWidth', { value: 500 });
    watchScrollRegion(wrap, () => 'x');
    expect(wrap.hasAttribute('tabindex')).toBe(false);
  });
});

describe('Kanban', () => {
  it('anuncia a posição que ficou depois de o app reordenar', async () => {
    const card = (id: string, menu = '') =>
      `<div class="eds-sortable-item" data-id="${id}"><button type="button" class="eds-sortable-handle" aria-label="${id}">::</button>${menu}</div>`;
    document.body.innerHTML = `<div class="eds-kanban" data-eds-kanban>
      <section class="eds-kanban-column" data-id="a"><h3 class="eds-kanban-column-title">A</h3>
        <div data-eds-sortable data-eds-group="g">${card('c1', '<button type="button" data-eds-kanban-move-to="b">B</button>')}</div></section>
      <section class="eds-kanban-column" data-id="b"><h3 class="eds-kanban-column-title">B</h3>
        <div data-eds-sortable data-eds-group="g">${card('c2')}</div></section></div>`;
    stop.push(initSortable(document), initKanban(document));
    $('.eds-kanban').addEventListener('eds:kanban-change', (event) => {
      const { item } = (event as CustomEvent<{ item: HTMLElement }>).detail;
      item.parentElement!.prepend(item);
    });
    $('[data-eds-kanban-move-to]').click();
    await flush();
    expect($('.eds-kanban').nextElementSibling!.textContent).toContain('posição 1 de 2');
  });
});

describe('Carrossel', () => {
  it('não põe role="group" em li e mantém o nome "N de M"', () => {
    document.body.innerHTML = `<section class="eds-carousel" data-eds-carousel aria-label="Obras">
      <ul class="eds-carousel-track"><li class="eds-carousel-slide">a</li><li class="eds-carousel-slide">b</li></ul></section>`;
    stop.push(initCarousel(document));
    const slide = $('.eds-carousel-slide');
    expect(slide.hasAttribute('role')).toBe(false);
    expect(slide.getAttribute('aria-label')).toBe('1 de 2');
    expect(slide.getAttribute('aria-roledescription')).toBe('slide');
    expect($('ul').hasAttribute('role')).toBe(false);
  });
});

describe('diálogos rápidos', () => {
  it('item de menu que fecha: o foco volta ao gatilho', async () => {
    document.body.innerHTML = `<button type="button" id="g" popovertarget="m">Ações</button>
      <div class="eds-dropdown" id="m" popover><button type="button" id="i">Excluir</button></div>`;
    stop.push(initDropdown(document));
    const item = $('#i');
    item.focus();
    const done = confirm('Excluir?');
    // O `showModal()` fecha o menu: o item deixa de aceitar foco.
    item.focus = () => undefined;
    $('dialog .eds-button-secondary').click();
    await done;
    expect(document.activeElement).toBe($('#g'));
  });

  it.each([
    ['danger', 'Cancelar'],
    ['warning', 'Cancelar'],
    ['question', 'Confirmar'],
    ['info', 'Confirmar'],
  ] as const)('confirm %s começa em %s', async (tone, label) => {
    const done = confirm('Seguir?', 'Título', tone);
    expect(document.activeElement?.textContent).toBe(label);
    $('dialog .eds-button-secondary').click();
    await done;
  });
});

describe('editor no formulário', () => {
  it('dirty-guard ignora os campos internos do editor', async () => {
    document.body.innerHTML = `<form data-eds-dirty-guard><textarea name="t">x</textarea></form>`;
    stop.push(initDirtyGuard(document));
    await flush();
    $('form').insertAdjacentHTML(
      'afterbegin',
      '<div class="eds-editor"><select><option>1</option></select><input type="search"></div>',
    );
    const search = $<HTMLInputElement>('.eds-editor input');
    search.value = 'abc';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    expect($('form').hasAttribute('data-dirty')).toBe(false);
  });

  it('data-eds-confirm não pergunta quando o obrigatório do editor vai barrar', () => {
    document.body.innerHTML = `<form data-eds-confirm="Enviar?"><button>Enviar</button></form>`;
    stop.push(initConfirm(document));
    // O editor responde à consulta assim quando está vazio.
    $('form').addEventListener('efds:form-check', (event) => event.preventDefault());
    const submit = vi.fn((event: Event) => event.preventDefault());
    $('form').addEventListener('submit', submit);
    $<HTMLFormElement>('form').requestSubmit();
    expect(submit).toHaveBeenCalledOnce();
    expect(document.querySelector('dialog')).toBeNull();
  });
});

describe('exportador de tabela', () => {
  it('título da coluna sem o popover de filtro nem botões internos', () => {
    document.body.innerHTML = `<table><thead><tr><th>
      <button type="button" class="eds-table-sort">Cliente</button>
      <button type="button" popovertarget="f">Filtrar</button>
      <div popover id="f"><form><label>Contém <input></label><button>Aplicar</button></form></div></th></tr></thead>
      <tbody><tr><td>Exemplo</td></tr></tbody></table>`;
    const { data } = collectTable($<HTMLTableElement>('table'), 'all');
    expect(data.columns[0]!.label).toBe('Cliente');
  });
});

describe('DatePicker', () => {
  it('mês atual todo bloqueado: abre no primeiro com dia disponível', () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 0, 10));
    document.body.innerHTML = `<div class="eds-datepicker" data-eds-datepicker data-eds-min="2026-03-05">
      <input class="eds-input" aria-label="Data" name="d">
      <button type="button" class="eds-datepicker-toggle" aria-label="Escolher data">c</button>
      <div class="eds-calendar" role="dialog" aria-label="Escolher data" popover="manual"></div></div>`;
    stop.push(initDatepicker(document));
    $<HTMLButtonElement>('.eds-datepicker-toggle').click();
    expect((document.activeElement as HTMLElement).getAttribute('data-date')).toBe('2026-03-05');
  });

  it('dias bloqueados um a um: idem', () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 0, 10));
    const january = Array.from(
      { length: 31 },
      (_, i) => `2026-01-${String(i + 1).padStart(2, '0')}`,
    );
    document.body.innerHTML = `<div class="eds-datepicker" data-eds-datepicker data-eds-disabled-dates="${january.join(' ')}">
      <input class="eds-input" aria-label="Data" name="d">
      <button type="button" class="eds-datepicker-toggle" aria-label="Escolher data">c</button>
      <div class="eds-calendar" role="dialog" aria-label="Escolher data" popover="manual"></div></div>`;
    stop.push(initDatepicker(document));
    $<HTMLButtonElement>('.eds-datepicker-toggle').click();
    expect((document.activeElement as HTMLElement).getAttribute('data-date')).toBe('2026-02-01');
  });
});

describe('Agenda', () => {
  const markup = `<div class="eds-agenda" data-eds-agenda data-eds-agenda-month="2026-03">
    <script type="application/json" data-eds-agenda-events>[]</script></div>`;

  it('relê o script de eventos quando ele muda', async () => {
    document.body.innerHTML = markup;
    stop.push(initAgenda(document));
    $('script').textContent = '[{"title":"Vistoria","date":"2026-03-10"}]';
    await flush();
    expect($('.eds-agenda-event-title')?.textContent).toBe('Vistoria');
  });

  it('setEvents e nome acessível por evento', () => {
    document.body.innerHTML = markup;
    stop.push(initAgenda(document));
    agendaHandle($('.eds-agenda'))!.setEvents([
      { title: 'Obra', date: '2026-03-11', label: 'Obra, sala 2' },
    ]);
    expect($('.eds-agenda-event').getAttribute('aria-label')).toBe('Obra, sala 2');
  });
});

describe('FileViewer', () => {
  const open = (response: Response) => {
    Object.defineProperty(navigator, 'pdfViewerEnabled', { value: true, configurable: true });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(response)),
    );
    viewer.open([{ src: '/f/a.pdf', name: 'A.pdf', type: 'application/pdf' }], 0, {
      pdf: 'embed',
    });
    return () => viewer.close();
  };

  it('cabeçalho e rodapé não viram marcos da página', () => {
    stop.push(open(new Response('', { headers: { 'content-type': 'application/pdf' } })));
    expect(document.querySelector('dialog header, dialog footer')).toBeNull();
    expect($('.eds-viewer-header')).not.toBeNull();
  });

  it.each([
    ['sem application/pdf', 200, 'application/octet-stream'],
    ['com 404', 404, 'text/html'],
  ])('PDF %s sai do carregando com erro e ações', async (_, status, type) => {
    stop.push(open(new Response('x', { status, headers: { 'content-type': type } })));
    await flush();
    await flush();
    expect($('.eds-viewer-stage').getAttribute('data-state')).toBe('error');
    expect(document.querySelectorAll('.eds-empty-actions a')).toHaveLength(2);
  });
});

describe('Tabs com data-eds-tabs-hash', () => {
  const markup = `<div class="eds-tabs" data-eds-tabs-hash><div class="eds-tablist" role="tablist">
    <button class="eds-tab" role="tab" aria-controls="p1" aria-selected="true">Um</button>
    <button class="eds-tab" role="tab" aria-controls="p2">Dois</button></div>
    <div id="p1"></div><div id="p2"></div></div>`;

  it('abre pelo #, segue hashchange e escreve o # ao escolher', () => {
    history.replaceState({ rota: 1 }, '', '#p2');
    document.body.innerHTML = markup;
    stop.push(initTabs(document));
    expect($('#p2').hidden).toBe(false);
    $('[aria-controls="p1"]').click();
    expect(location.hash).toBe('#p1');
    expect(history.state).toEqual({ rota: 1 });
    history.replaceState(null, '', '#p2');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect($('#p2').hidden).toBe(false);
  });

  it('sem o atributo, o endereço não muda', () => {
    document.body.innerHTML = markup.replace(' data-eds-tabs-hash', '');
    stop.push(initTabs(document));
    $('[aria-controls="p2"]').click();
    expect(location.hash).toBe('');
  });
});

describe('pacote completo para <script>', () => {
  it('exporta o adaptador em memória, como o ESM', async () => {
    const iife = await import('../iife');
    expect(typeof iife.createMemoryAdapter).toBe('function');
  });
});
