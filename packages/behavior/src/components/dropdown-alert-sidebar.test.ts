import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { flush, installDomPolyfills } from '../test-utils/dom-polyfills';
import { initAlert } from './alert';
import { initDropdown } from './dropdown';
import { initDropdownMenu } from './dropdown-menu';
import { initSidebar } from './sidebar';

const byId = (id: string) => document.getElementById(id) as HTMLElement;

describe('dropdown', () => {
  let restore: () => void;
  let destroy: () => void;
  beforeEach(() => {
    restore = installDomPolyfills();
    document.body.innerHTML = `
      <button type="button" id="gatilho" popovertarget="menu" aria-expanded="false">Ações</button>
      <div id="menu" class="eds-dropdown" role="group" aria-labelledby="gatilho" popover="auto">
        <button type="button" id="editar" class="eds-dropdown-item" popovertarget="menu" popovertargetaction="hide">Editar</button>
        <button type="button" id="duplicar" class="eds-dropdown-item" aria-disabled="true">Duplicar</button>
      </div>
      <button type="button" id="fora">Fora</button>`;
    destroy = initDropdown(document);
  });
  afterEach(() => {
    destroy();
    restore();
    document.body.innerHTML = '';
  });

  it('sincroniza aria-expanded do gatilho com o toggle', async () => {
    const user = userEvent.setup();
    await user.click(byId('gatilho'));
    await flush();
    expect(byId('gatilho')).toHaveAttribute('aria-expanded', 'true');
    await user.click(byId('editar'));
    await flush();
    expect(byId('gatilho')).toHaveAttribute('aria-expanded', 'false');
  });

  it('emite dropdown-open e dropdown-close no menu', async () => {
    const user = userEvent.setup();
    const log: string[] = [];
    byId('menu').addEventListener('eds:dropdown-open', () => log.push('open'));
    byId('menu').addEventListener('eds:dropdown-close', () => log.push('close'));
    await user.click(byId('gatilho'));
    await flush();
    await user.keyboard('{Escape}');
    await flush();
    expect(log).toEqual(['open', 'close']);
  });

  it('sem anchor positioning, posiciona o menu junto ao gatilho e para ao fechar', async () => {
    vi.stubGlobal('CSS', { supports: () => false });
    onTestFinished(() => void vi.unstubAllGlobals());
    const user = userEvent.setup();
    await user.click(byId('gatilho'));
    await flush();
    expect(byId('menu').style.getPropertyValue('--_dropdown-x')).not.toBe('');
    expect(byId('menu')).toHaveAttribute('data-placement');
    await user.keyboard('{Escape}');
    await flush();
    byId('menu').style.removeProperty('--_dropdown-y');
    window.dispatchEvent(new Event('scroll'));
    expect(byId('menu').style.getPropertyValue('--_dropdown-y')).toBe('');
  });

  it('com anchor positioning não escreve coordenadas', async () => {
    vi.stubGlobal('CSS', { supports: () => true });
    onTestFinished(() => void vi.unstubAllGlobals());
    const user = userEvent.setup();
    await user.click(byId('gatilho'));
    await flush();
    expect(byId('menu').style.getPropertyValue('--_dropdown-x')).toBe('');
  });

  it('Esc fecha e atualiza aria-expanded', async () => {
    const user = userEvent.setup();
    await user.click(byId('gatilho'));
    await flush();
    await user.keyboard('{Escape}');
    await flush();
    expect(byId('gatilho')).toHaveAttribute('aria-expanded', 'false');
  });

  it('fecha quando o foco sai do menu por Tab', async () => {
    const user = userEvent.setup();
    await user.click(byId('gatilho'));
    await flush();
    byId('editar').focus();
    byId('fora').focus();
    await flush();
    expect(byId('menu').matches(':popover-open')).toBe(false);
    expect(byId('gatilho')).toHaveAttribute('aria-expanded', 'false');
  });

  it('item aria-disabled não age', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn((e: Event) => e.defaultPrevented);
    byId('duplicar').addEventListener('click', onClick);
    await user.click(byId('gatilho'));
    await user.click(byId('duplicar'));
    expect(onClick).toHaveBeenCalled();
  });
});

describe('dropdown em modo menu (data-eds-menu)', () => {
  let restore: () => void;
  let destroy: () => void;
  beforeEach(() => {
    restore = installDomPolyfills();
    document.body.innerHTML = `
      <button type="button" id="gatilho" popovertarget="menu" aria-expanded="false">Ações</button>
      <div id="menu" class="eds-dropdown" data-eds-menu popover="auto" aria-labelledby="gatilho">
        <button type="button" id="editar" class="eds-dropdown-item" popovertarget="menu" popovertargetaction="hide">Editar</button>
        <button type="button" id="duplicar" class="eds-dropdown-item" aria-disabled="true">Duplicar</button>
        <hr class="eds-dropdown-separator" />
        <button type="button" id="negrito" class="eds-dropdown-item" role="menuitemcheckbox" popovertarget="menu">Negrito</button>
        <div role="group" aria-labelledby="ord">
          <div id="ord" class="eds-dropdown-label">Ordem</div>
          <button type="button" id="asc" class="eds-dropdown-item" role="menuitemradio" aria-checked="true">Crescente</button>
          <button type="button" id="desc" class="eds-dropdown-item" role="menuitemradio" aria-checked="false">Decrescente</button>
        </div>
      </div>
      <button type="button" id="fora">Fora</button>`;
    const stops = [initDropdown(document), initDropdownMenu(document)];
    destroy = () => stops.forEach((stop) => stop());
  });
  afterEach(() => {
    destroy();
    restore();
    document.body.innerHTML = '';
  });

  it('aplica role="menu" e menuitem, com itens fora da ordem de Tab', () => {
    expect(byId('menu')).toHaveAttribute('role', 'menu');
    expect(byId('editar')).toHaveAttribute('role', 'menuitem');
    expect(byId('duplicar')).toHaveAttribute('role', 'menuitem');
    expect(byId('negrito')).toHaveAttribute('aria-checked', 'false');
    expect(byId('negrito')).not.toHaveAttribute('popovertarget');
    expect(byId('editar')).toHaveAttribute('tabindex', '-1');
  });

  it('abrir pelo gatilho foca o primeiro item; setas andam com volta; Home/End', async () => {
    const user = userEvent.setup();
    await user.click(byId('gatilho'));
    await flush();
    expect(byId('editar')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(byId('duplicar')).toHaveFocus(); // desabilitado continua focável
    await user.keyboard('{End}');
    expect(byId('desc')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(byId('editar')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(byId('desc')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(byId('editar')).toHaveFocus();
  });

  it('seta no gatilho abre; ArrowUp foca o último item', async () => {
    const user = userEvent.setup();
    byId('gatilho').focus();
    await user.keyboard('{ArrowUp}');
    await flush();
    expect(byId('desc')).toHaveFocus();
  });

  it('digitar foca o próximo item que começa com as letras', async () => {
    const user = userEvent.setup();
    await user.click(byId('gatilho'));
    await flush();
    await user.keyboard('n');
    expect(byId('negrito')).toHaveFocus();
    await user.keyboard('{Home}dec');
    expect(byId('desc')).toHaveFocus();
  });

  it('Tab fecha o menu', async () => {
    const user = userEvent.setup();
    await user.click(byId('gatilho'));
    await flush();
    await user.keyboard('{Tab}');
    await flush();
    expect(byId('gatilho')).toHaveAttribute('aria-expanded', 'false');
  });

  it('checkbox alterna aria-checked, rádio troca no grupo, ambos emitem dropdown-select sem fechar', async () => {
    const user = userEvent.setup();
    const log: Array<{ id: string; checked: boolean | undefined }> = [];
    byId('menu').addEventListener('eds:dropdown-select', (e) => {
      const d = (e as CustomEvent<{ item: HTMLElement; checked?: boolean }>).detail;
      log.push({ id: d.item.id, checked: d.checked });
    });
    await user.click(byId('gatilho'));
    await flush();
    await user.click(byId('negrito'));
    expect(byId('negrito')).toHaveAttribute('aria-checked', 'true');
    await user.click(byId('desc'));
    expect(byId('desc')).toHaveAttribute('aria-checked', 'true');
    expect(byId('asc')).toHaveAttribute('aria-checked', 'false');
    await flush();
    expect(byId('gatilho')).toHaveAttribute('aria-expanded', 'true');
    await user.click(byId('editar'));
    await user.click(byId('duplicar'));
    expect(log).toEqual([
      { id: 'negrito', checked: true },
      { id: 'desc', checked: true },
      { id: 'editar', checked: undefined },
    ]);
  });
});

describe('alert fechável', () => {
  let destroy: () => void;
  beforeEach(() => {
    document.body.innerHTML = `
      <main id="main">
        <button type="button" id="antes">Antes</button>
        <div class="eds-alert eds-alert-info" id="aviso">
          <div class="eds-alert-content">Novidade</div>
          <button type="button" id="fechar" class="eds-alert-close" data-eds-close aria-label="Fechar aviso">x</button>
        </div>
        <button type="button" id="depois">Depois</button>
      </main>`;
    destroy = initAlert(document);
  });
  afterEach(() => {
    destroy();
    document.body.innerHTML = '';
  });

  it('remove o aviso e move o foco para o elemento seguinte', async () => {
    const user = userEvent.setup();
    await user.click(byId('fechar'));
    expect(document.getElementById('aviso')).toBeNull();
    expect(document.activeElement).toBe(byId('depois'));
  });

  it('eds:alert-close cancelável mantém o aviso', async () => {
    const user = userEvent.setup();
    document.addEventListener('eds:alert-close', (e) => e.preventDefault(), { once: true });
    await user.click(byId('fechar'));
    expect(document.getElementById('aviso')).not.toBeNull();
  });

  it('sem elemento seguinte, usa o anterior', async () => {
    byId('depois').remove();
    const user = userEvent.setup();
    await user.click(byId('fechar'));
    expect(document.activeElement).toBe(byId('antes'));
  });
});

describe('sidebar: scrollTop do trilho (tooltip da compacta)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });
  const nav = () => document.getElementById('trilho') as HTMLElement;

  it('sem anchor-scope, publica o scrollTop em --_sidebar-scroll e limpa ao destruir', () => {
    vi.stubGlobal('CSS', { supports: () => false });
    document.body.innerHTML = '<nav class="eds-sidebar" id="trilho" data-collapsed></nav>';
    const destroy = initSidebar(document);
    expect(nav().style.getPropertyValue('--_sidebar-scroll')).toBe('0px');
    nav().scrollTop = 26;
    nav().dispatchEvent(new Event('scroll'));
    expect(nav().style.getPropertyValue('--_sidebar-scroll')).toBe('26px');
    destroy();
    expect(nav().style.getPropertyValue('--_sidebar-scroll')).toBe('');
  });

  it('com anchor-scope não faz nada', () => {
    vi.stubGlobal('CSS', { supports: () => true });
    document.body.innerHTML = '<nav class="eds-sidebar" id="trilho" data-collapsed></nav>';
    const destroy = initSidebar(document);
    nav().dispatchEvent(new Event('scroll'));
    expect(nav().style.getPropertyValue('--_sidebar-scroll')).toBe('');
    destroy();
  });
});

describe('sidebar', () => {
  let restore: () => void;
  let destroy: () => void;
  beforeEach(() => {
    restore = installDomPolyfills();
    document.body.innerHTML = `
      <div class="eds-app">
        <a class="eds-skip-link" href="#conteudo">Pular</a>
        <nav class="eds-sidebar" id="nav" popover aria-label="Principal">
          <div class="eds-sidebar-header">Marca<button type="button" id="fechar" class="eds-sidebar-close" popovertarget="nav" popovertargetaction="hide" aria-label="Fechar menu">x</button></div>
          <a class="eds-sidebar-item" id="home" href="/dashboard" aria-current="page">Dashboard</a>
          <a class="eds-sidebar-item" id="users" href="/usuarios">Usuários</a>
          <div class="eds-sidebar-footer">
            <button type="button" class="eds-sidebar-item" id="colapsar" data-eds-sidebar-collapse>Menu lateral</button>
          </div>
        </nav>
        <header class="eds-app-header"><button type="button" id="menu" popovertarget="nav" aria-expanded="false">Menu</button></header>
        <main class="eds-app-main" id="conteudo" tabindex="-1">Conteúdo</main>
      </div>`;
    destroy = initSidebar(document);
  });
  afterEach(() => {
    destroy();
    restore();
    document.body.innerHTML = '';
  });

  it('ao abrir: inert nos irmãos, aria-expanded e foco na página atual', async () => {
    const user = userEvent.setup();
    await user.click(byId('menu'));
    await flush();
    expect(byId('menu')).toHaveAttribute('aria-expanded', 'true');
    expect(document.querySelector('.eds-app-header')).toHaveAttribute('inert');
    expect(byId('conteudo')).toHaveAttribute('inert');
    expect(document.querySelector('.eds-skip-link')).toHaveAttribute('inert');
    expect(document.activeElement).toBe(byId('home'));
  });

  it('ao abrir numa página filha: o foco vai ao item da seção (aria-current="true")', async () => {
    const user = userEvent.setup();
    byId('home').removeAttribute('aria-current');
    byId('users').setAttribute('aria-current', 'true');
    await user.click(byId('menu'));
    await flush();
    expect(document.activeElement).toBe(byId('users'));
  });

  it('ao fechar (Esc): remove inert e devolve o foco ao gatilho', async () => {
    const user = userEvent.setup();
    await user.click(byId('menu'));
    await flush();
    document.body.focus();
    await user.keyboard('{Escape}');
    await flush();
    expect(byId('menu')).toHaveAttribute('aria-expanded', 'false');
    expect(byId('conteudo')).not.toHaveAttribute('inert');
    expect(document.activeElement).toBe(byId('menu'));
  });

  it('Fechar menu fecha, devolve o foco ao gatilho de fora e não ganha aria-expanded', async () => {
    const user = userEvent.setup();
    await user.click(byId('menu'));
    await flush();
    expect(byId('fechar')).not.toHaveAttribute('aria-expanded');
    await user.click(byId('fechar'));
    await flush();
    expect(byId('nav').matches(':popover-open')).toBe(false);
    expect(byId('menu')).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(byId('menu'));
  });

  it('clicar em link fecha e foca o main', async () => {
    const user = userEvent.setup();
    await user.click(byId('menu'));
    await flush();
    byId('users').addEventListener('click', (e) => e.preventDefault());
    await user.click(byId('users'));
    await flush();
    expect(byId('nav').matches(':popover-open')).toBe(false);
    expect(document.activeElement).toBe(byId('conteudo'));
  });

  it('botão de colapsar alterna data-collapsed e aria-expanded', async () => {
    const user = userEvent.setup();
    const onCollapse = vi.fn();
    document.addEventListener('eds:sidebar-toggle', onCollapse);
    expect(byId('colapsar')).toHaveAttribute('aria-expanded', 'true');
    expect(byId('colapsar')).toHaveAttribute('aria-controls', 'nav');
    await user.click(byId('colapsar'));
    expect(byId('nav')).toHaveAttribute('data-collapsed');
    expect(byId('colapsar')).toHaveAttribute('aria-expanded', 'false');
    await user.click(byId('colapsar'));
    expect(byId('nav')).not.toHaveAttribute('data-collapsed');
    expect(onCollapse).toHaveBeenCalledTimes(2);
    document.removeEventListener('eds:sidebar-toggle', onCollapse);
  });
});

describe('sidebar: por cima do conteúdo, rótulo cortado e foco depois de navegar', () => {
  let restore: () => void;
  let destroy: () => void;
  const shell = (main = 'conteudo') => `
    <div class="eds-app">
      <nav class="eds-sidebar" id="nav" popover aria-label="Principal">
        <a class="eds-sidebar-item" id="longo" href="#a"><span class="eds-sidebar-label">Financeiro do servidor</span></a>
        <a class="eds-sidebar-item" id="curto" href="#b"><span class="eds-sidebar-label">Folha</span></a>
        <div class="eds-sidebar-footer">
          <button type="button" class="eds-sidebar-item" id="colapsar" data-eds-sidebar-collapse>Menu lateral</button>
        </div>
      </nav>
      <header class="eds-app-header"></header>
      <main class="eds-app-main" id="${main}">Conteúdo</main>
    </div>`;
  /** O CSS (que o jsdom não carrega) diz a faixa e se os rótulos estão à vista. */
  const range = (over: '0' | '1', text: '0' | '1') => {
    byId('nav').style.setProperty('--_sidebar-over', over);
    byId('nav').style.setProperty('--_sidebar-text', text);
  };
  const isOpen = () => byId('nav').matches(':popover-open');
  const tip = () => document.querySelector('.eds-tooltip');

  beforeEach(() => {
    restore = installDomPolyfills();
    document.body.innerHTML = shell();
    const label = byId('longo').firstElementChild as HTMLElement;
    Object.defineProperty(label, 'scrollWidth', { value: 200 });
    Object.defineProperty(label, 'clientWidth', { value: 120 });
    destroy = initSidebar(document);
  });
  afterEach(() => {
    window.dispatchEvent(new Event('pointerdown'));
    destroy();
    restore();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('com o trilho forçado, o botão abre por cima, sem mudar a escolha; Esc fecha', async () => {
    const onToggle = vi.fn();
    byId('nav').addEventListener('eds:sidebar-toggle', onToggle);
    range('1', '0');
    byId('colapsar').focus();
    byId('colapsar').click();
    range('1', '1');
    await flush();
    expect(isOpen()).toBe(true);
    expect(byId('colapsar')).toHaveAttribute('aria-expanded', 'true');
    expect(byId('conteudo')).toHaveAttribute('inert');
    expect(byId('colapsar')).toHaveFocus();
    expect(byId('nav')).not.toHaveAttribute('data-collapsed');
    range('1', '0');
    byId('colapsar').click();
    await flush();
    expect(isOpen()).toBe(false);
    expect(byId('colapsar')).toHaveAttribute('aria-expanded', 'false');
    expect(byId('conteudo')).not.toHaveAttribute('inert');
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('se a janela cresce com ela aberta por cima, volta ao lugar', async () => {
    range('1', '0');
    byId('colapsar').click();
    range('0', '1');
    await flush();
    await flush();
    expect(isOpen()).toBe(false);
  });

  it('rótulo cortado: balão no ponteiro e no foco; Esc dispensa sem sair do item', async () => {
    byId('longo').focus();
    await flush();
    expect(tip()).toHaveTextContent('Financeiro do servidor');
    expect(tip()).toHaveAttribute('aria-hidden', 'true');
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    byId('longo').dispatchEvent(esc);
    expect(tip()).toBeNull();
    expect(esc.defaultPrevented).toBe(true);
    expect(byId('longo')).toHaveFocus();

    byId('curto').focus();
    byId('longo').focus();
    await flush();
    expect(tip()).not.toBeNull();
    byId('longo').click();
    expect(tip()).toBeNull();

    vi.useFakeTimers();
    byId('curto').dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    vi.advanceTimersByTime(400);
    expect(tip()).toBeNull();
    byId('longo').dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    vi.advanceTimersByTime(400);
    expect(tip()).not.toBeNull();
  });

  it('no trilho não há balão: o próprio rótulo aparece por CSS', async () => {
    range('0', '0');
    byId('longo').focus();
    await flush();
    expect(tip()).toBeNull();
  });

  it('o roteador troca a página depois do clique: o foco vai para o main novo', async () => {
    range('1', '1');
    byId('nav').showPopover();
    await flush();
    byId('curto').click();
    await flush();
    expect(byId('conteudo')).toHaveFocus();
    document.body.innerHTML = shell('novo');
    await flush();
    expect(byId('novo')).toHaveFocus();
  });

  it('a pessoa agiu antes de a página chegar: o foco não é mexido', async () => {
    range('1', '1');
    byId('nav').showPopover();
    await flush();
    byId('curto').click();
    await flush();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    document.body.innerHTML = shell('novo');
    await flush();
    expect(byId('novo')).not.toHaveFocus();
  });
});

describe('sidebar: compacta e grupos', () => {
  let restore: () => void;
  let destroy: () => void;
  const group = (id: string) => byId(id) as HTMLDetailsElement;
  const compact = async (on: boolean) => {
    byId('nav').toggleAttribute('data-collapsed', on);
    await flush();
  };
  beforeEach(() => {
    restore = installDomPolyfills();
    document.body.innerHTML = `
      <nav class="eds-sidebar" id="nav" aria-label="Principal">
        <div class="eds-sidebar-body">
          <details class="eds-sidebar-group" id="folha" open>
            <summary class="eds-sidebar-item" id="t-folha"><span class="eds-sidebar-label">Folha</span></summary>
            <div class="eds-sidebar-group-items"><a class="eds-sidebar-item" id="calculo" href="#calculo">Cálculo</a></div>
          </details>
          <details class="eds-sidebar-group" id="cadastros">
            <summary class="eds-sidebar-item" id="t-cadastros"><span class="eds-sidebar-label">Cadastros</span></summary>
            <div class="eds-sidebar-group-items"><a class="eds-sidebar-item" href="#cargos">Cargos</a></div>
          </details>
        </div>
      </nav>
      <button type="button" id="fora">Fora</button>`;
    destroy = initSidebar(document);
  });
  afterEach(() => {
    destroy();
    restore();
    document.body.innerHTML = '';
  });

  it('marca data-compact, emite o evento e guarda os grupos abertos', async () => {
    const log: boolean[] = [];
    byId('nav').addEventListener('eds:sidebar-compact-change', (e) => log.push(e.detail.compact));
    expect(byId('nav')).not.toHaveAttribute('data-compact');
    await compact(true);
    expect(byId('nav')).toHaveAttribute('data-compact');
    expect(group('folha').open).toBe(false);
    await compact(false);
    expect(byId('nav')).not.toHaveAttribute('data-compact');
    expect(group('folha').open).toBe(true);
    expect(group('cadastros').open).toBe(false);
    expect(log).toEqual([true, false]);
  });

  it('na compacta abre um painel por vez; Esc fecha e devolve o foco ao título', async () => {
    await compact(true);
    byId('t-folha').click();
    expect(group('folha')).toHaveAttribute('data-flyout');
    expect(group('folha').open).toBe(true);
    expect(byId('calculo').parentElement).toHaveAttribute('data-title', 'Folha');
    byId('t-cadastros').click();
    expect(group('folha').open).toBe(false);
    expect(group('cadastros').open).toBe(true);
    byId('t-folha').click();
    byId('calculo').focus();
    byId('calculo').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    expect(group('folha').open).toBe(false);
    expect(byId('t-folha')).toHaveFocus();
    expect(byId('calculo').parentElement).not.toHaveAttribute('popover');
  });

  it('o painel fecha ao clicar fora, ao sair com o foco e ao escolher', async () => {
    await compact(true);
    byId('t-folha').click();
    byId('fora').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(group('folha').open).toBe(false);
    byId('t-folha').click();
    byId('fora').focus();
    expect(group('folha').open).toBe(false);
    byId('t-folha').click();
    byId('calculo').click();
    expect(group('folha').open).toBe(false);
  });

  it('destroy devolve os grupos e tira os atributos', async () => {
    await compact(true);
    destroy();
    expect(group('folha').open).toBe(true);
    expect(byId('nav')).not.toHaveAttribute('data-compact');
  });
});
