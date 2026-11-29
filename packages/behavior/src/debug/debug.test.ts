import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closest, debug, distance, watchDebug } from './debug';

const mount = (html: string): HTMLElement => {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  return host;
};

describe('debug', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'groupCollapsed').mockImplementation(() => undefined);
    vi.spyOn(console, 'groupEnd').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('mede distância com transposição', () => {
    expect(distance('tabel', 'table')).toBe(1);
    expect(distance('abc', 'abc')).toBe(0);
    expect(closest('tabel-filter', ['table-filter', 'otp'])).toBe('table-filter');
    expect(closest('zzzzzz', ['table-filter'])).toBeUndefined();
  });

  it('sugere o atributo mais parecido', () => {
    const host = mount('<input data-eds-tabel-filter="t"><table id="t" class="eds-table"></table>');
    const issues = debug(host);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      code: 'unknown-attribute',
      attribute: 'data-eds-tabel-filter',
      suggestion: 'data-eds-table-filter',
    });
    expect(issues[0]?.message).toContain('Você quis dizer "data-eds-table-filter"');
  });

  it('avisa atributo desconhecido sem sugestão', () => {
    const issues = debug(mount('<div data-eds-xyzxyzxyz></div>'), { log: false });
    expect(issues[0]?.code).toBe('unknown-attribute');
    expect(issues[0]?.suggestion).toBeUndefined();
  });

  it('avisa id inexistente e alvo de tipo errado', () => {
    const host = mount(`
      <input aria-label="Busca" data-eds-table-filter="nao-existe">
      <button data-eds-open="div-comum">Abrir</button><div id="div-comum"></div>
      <button data-eds-export="csv" data-eds-export-target="t">CSV</button><table id="t"></table>`);
    const issues = debug(host, { log: false });
    expect(issues.map((i) => [i.code, i.attribute])).toEqual([
      ['missing-target', 'data-eds-table-filter'],
      ['missing-target', 'data-eds-open'],
    ]);
  });

  it('avisa valor fora do conjunto aceito, booleano ambíguo, número e JSON inválidos', () => {
    const host = mount(`
      <form data-eds-submit="fecth"></form>
      <div data-eds-loader="auto"></div>
      <div data-eds-export-hidden-columns="no"></div>
      <div data-eds-otp-length="tres"></div>
      <table data-eds-table-prefs-save="order sort widthz" data-eds-table-params="{x"></table>`);
    const issues = debug(host, { log: false });
    const byAttr = Object.fromEntries(issues.map((i) => [i.attribute, i]));
    expect(byAttr['data-eds-submit']?.suggestion).toBe('fetch');
    expect(byAttr['data-eds-loader']).toBeUndefined();
    expect(byAttr['data-eds-export-hidden-columns']?.code).toBe('invalid-value');
    expect(byAttr['data-eds-otp-length']?.message).toContain('número');
    expect(byAttr['data-eds-table-prefs-save']?.suggestion).toBe('widths');
    expect(byAttr['data-eds-table-params']?.message).toContain('JSON');
  });

  it('valida cada item de uma lista', () => {
    const host = mount(
      '<div data-eds-export="csv, pdf"></div><div data-eds-export="csv,doc"></div>',
    );
    const issues = debug(host, { log: false });
    expect(issues).toHaveLength(1);
    expect(issues[0]?.value).toBe('doc');
  });

  it('avisa erros de markup certeiros', () => {
    const host = mount(`
      <dialog class="eds-modal"><p>sem título</p></dialog>
      <dialog class="eds-drawer" aria-labelledby="t"><h2 id="t">Menu</h2></dialog>
      <button class="eds-button eds-button-icon"><svg aria-hidden="true"></svg></button>
      <button class="eds-button eds-button-icon" aria-label="Fechar"><svg aria-hidden="true"></svg></button>
      <input class="eds-input" name="a">
      <label for="b">B</label><input class="eds-input" id="b">`);
    const issues = debug(host, { log: false });
    expect(issues.map((i) => i.code)).toEqual(['markup', 'markup', 'markup']);
    expect(issues[0]?.message).toContain('diálogo precisa de nome acessível');
    expect(issues[1]?.message).toContain('só com ícone');
    expect(issues[2]?.message).toContain('sem rótulo');
  });

  it('data-eds-editor depende do elemento: preset no textarea, id de <template> no th', () => {
    const ok = mount(`
      <textarea data-eds-editor="full" aria-label="A"></textarea>
      <textarea data-eds-editor aria-label="B"></textarea>
      <table><thead><tr><th data-eds-editor="edicao-total-x">Total<template id="edicao-total-x"><input aria-label="v"></template></th></tr></thead></table>`);
    expect(debug(ok, { log: false })).toEqual([]);
    document.body.innerHTML = '';
    const bad = mount(`
      <textarea data-eds-editor="fulll" aria-label="A"></textarea>
      <table><thead><tr><th data-eds-editor="nao-existe">Total</th><th data-eds-editor="div">X</th></tr></thead></table>
      <div id="div"></div>`);
    const issues = debug(bad, { log: false });
    expect(issues.map((i) => [i.code, i.value])).toEqual([
      ['invalid-value', 'fulll'],
      ['missing-target', 'nao-existe'],
      ['missing-target', 'div'],
    ]);
    expect(issues[1]?.message).toContain('id que não existe');
  });

  it('atributos com o mesmo nome em elementos diferentes (min/max/step, source, open, close, validate) não geram falso positivo', () => {
    const host = mount(`
      <div data-eds-datepicker data-eds-min="2026-01-01" data-eds-max="2026-12-31"></div>
      <div data-eds-timepicker data-eds-min="08:00" data-eds-max="18:00" data-eds-step="15"></div>
      <div data-eds-number data-eds-min="0" data-eds-max="10" data-eds-step="0.5"></div>
      <div data-eds-source="/api/x"></div><div data-eds-tree data-eds-source="/t"></div>
      <button data-eds-close="cancel">x</button><button data-eds-close>y</button>
      <input class="eds-input" aria-label="c" data-eds-validate="cpf">
      <div data-eds-export="csv,xlsx"></div>`);
    expect(debug(host, { log: false })).toEqual([]);
  });

  it('escreve no console uma vez por problema', () => {
    const host = mount('<div data-eds-tabel-filter></div>');
    debug(host);
    debug(host);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('data-eds-tabel-filter');
    expect(warn.mock.calls[0]?.[1]).toBe(host.firstElementChild);
  });

  it('não acusa nada em markup correto', () => {
    const host = mount(`
      <button class="eds-button" data-eds-open="m">Abrir</button>
      <dialog class="eds-modal" id="m" aria-labelledby="mt" data-eds-backdrop="static"><h2 id="mt">T</h2></dialog>
      <input class="eds-input" aria-label="Busca" data-eds-table-filter="t">
      <table id="t" class="eds-table" data-eds-table-remote data-eds-sort-multi="add"></table>`);
    expect(debug(host, { log: false })).toEqual([]);
  });

  it('watchDebug varre de novo quando o DOM muda', async () => {
    vi.useFakeTimers();
    const host = mount('<div></div>');
    const stop = watchDebug(host);
    host.innerHTML = '<div data-eds-tabel-filter></div>';
    await vi.advanceTimersByTimeAsync(200);
    stop();
    vi.useRealTimers();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
