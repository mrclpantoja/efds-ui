import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { findControl, normalizeFieldName, parseServerErrors } from '../core/server-errors';
import { initFormSubmit, resetSubmitConfig } from './form-submit';
import { initValidate } from './validate-init';

const html = (summary = true) => `
${
  summary
    ? `<div class="eds-error-summary" data-eds-error-summary="f" id="resumo" tabindex="-1" hidden>
  <h2 class="eds-error-summary-title"></h2><ul class="eds-error-summary-list"></ul></div>`
    : ''
}
<form id="f" data-eds-submit="fetch" action="/salvar" method="post">
  <label for="nome">Nome</label><input id="nome" name="Nome" />
  <label for="email">E-mail</label><input id="email" name="usuario[email]" />
  <label for="rua">Rua</label><input id="rua" name="endereco.rua" />
  <button type="submit" id="ok">Salvar</button>
</form>`;

const $ = <T extends HTMLElement = HTMLInputElement>(id: string) =>
  document.getElementById(id) as T;
const form = () => $<HTMLFormElement>('f');
const json = (status: number, body: unknown, type = 'application/json'): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': type } });
const send = () =>
  form().dispatchEvent(
    new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: $('ok') }),
  );
const errorOf = (id: string) => {
  const ref = $(id).getAttribute('aria-describedby');
  return ref ? document.getElementById(ref.split(' ')[0] ?? '') : null;
};

describe('parseServerErrors e pareamento', () => {
  it('lê Laravel, ProblemDetails e Spring', () => {
    expect(
      parseServerErrors({
        message: 'The given data was invalid.',
        errors: { nome: ['Obrigatório'] },
      }),
    ).toEqual({ fields: [{ name: 'nome', message: 'Obrigatório' }], general: [] });
    expect(
      parseServerErrors({ title: 'Um ou mais erros', errors: { Nome: ['A', 'B'], '': ['Geral'] } }),
    ).toEqual({
      fields: [
        { name: 'Nome', message: 'A' },
        { name: 'Nome', message: 'B' },
      ],
      general: ['Geral'],
    });
    expect(
      parseServerErrors({ errors: [{ field: 'nome', defaultMessage: 'não pode ser vazio' }] }),
    ).toEqual({ fields: [{ name: 'nome', message: 'não pode ser vazio' }], general: [] });
  });

  it('sem erros por campo, message vira aviso geral; corpo desconhecido é null', () => {
    expect(parseServerErrors({ message: 'Falhou' })).toEqual({ fields: [], general: ['Falhou'] });
    expect(parseServerErrors({ foo: 1 })).toBeNull();
    expect(parseServerErrors('x')).toBeNull();
    expect(parseServerErrors(null)).toBeNull();
  });

  it('normaliza a.b, a[b] e caixa', () => {
    expect(normalizeFieldName('Usuario[Email]')).toBe('usuario.email');
    expect(normalizeFieldName('usuario.email')).toBe('usuario.email');
    expect(normalizeFieldName('tags[]')).toBe('tags');
    document.body.innerHTML = html(false);
    expect(findControl(form(), 'NOME')).toBe($('nome'));
    expect(findControl(form(), 'usuario.email')).toBe($('email'));
    expect(findControl(form(), 'endereco[rua]')).toBe($('rua'));
    expect(findControl(form(), 'nada')).toBeNull();
  });
});

describe('data-eds-submit="fetch" com erros do servidor', () => {
  let destroy: () => void;
  const start = (summary = true) => {
    document.body.innerHTML = html(summary);
    const a = initFormSubmit(document);
    const b = initValidate(document);
    destroy = () => {
      b();
      a();
    };
  };
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    destroy();
    resetSubmitConfig();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('422 Laravel: erro no campo, resumo com o foco e o evento de erro com response', async () => {
    start();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        json(422, {
          message: 'The given data was invalid.',
          errors: { Nome: ['Informe o nome.'], 'usuario.email': ['E-mail já cadastrado.'] },
        }),
      ),
    );
    const onError = vi.fn();
    form().addEventListener('eds:form-error', onError);
    send();
    await vi.advanceTimersByTimeAsync(0);
    expect($('nome')).toHaveAttribute('aria-invalid', 'true');
    expect(errorOf('nome')).toHaveTextContent('Informe o nome.');
    expect(errorOf('email')).toHaveTextContent('E-mail já cadastrado.');
    expect($('nome').validity.customError).toBe(true);
    expect($('resumo').hidden).toBe(false);
    expect($('resumo').querySelectorAll('li')).toHaveLength(2);
    expect(document.activeElement).toBe($('resumo'));
    const detail = (onError.mock.calls[0]?.[0] as CustomEvent).detail;
    expect(detail.status).toBe(422);
    expect(detail.response).toBeInstanceOf(Response);
    expect(detail.serverErrors.fields).toHaveLength(2);
  });

  it('sem resumo o foco vai ao primeiro campo inválido', async () => {
    start(false);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(json(422, { errors: { Nome: ['Informe o nome.'] } })),
    );
    send();
    await vi.advanceTimersByTimeAsync(0);
    expect(document.activeElement).toBe($('nome'));
  });

  it('ProblemDetails (application/problem+json) e Spring', async () => {
    start();
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(
          json(400, { title: 'x', errors: { Nome: ['Obrigatório'] } }, 'application/problem+json'),
        )
        .mockResolvedValueOnce(
          json(400, { errors: [{ field: 'endereco.rua', defaultMessage: 'inválida' }] }),
        ),
    );
    send();
    await vi.advanceTimersByTimeAsync(0);
    expect(errorOf('nome')).toHaveTextContent('Obrigatório');
    send();
    await vi.advanceTimersByTimeAsync(0);
    expect(errorOf('rua')).toHaveTextContent('inválida');
    // O novo envio limpou o erro anterior.
    expect($('nome').validity.customError).toBe(false);
  });

  it('o erro do servidor sai quando o usuário altera o campo', async () => {
    start();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(json(422, { errors: { nome: ['Informe o nome.'] } })),
    );
    send();
    await vi.advanceTimersByTimeAsync(0);
    expect($('nome').validity.valid).toBe(false);
    $('nome').value = 'Ana Exemplo';
    $('nome').dispatchEvent(new Event('input', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect($('nome').validity.valid).toBe(true);
    expect($('nome')).not.toHaveAttribute('aria-invalid');
    expect(errorOf('nome')).toBeNull();
    expect($('resumo').hidden).toBe(true);
  });

  it('erro sem campo correspondente vai ao resumo, sem link', async () => {
    start();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(422, { message: 'Cota excedida.' })));
    send();
    await vi.advanceTimersByTimeAsync(0);
    const items = $('resumo').querySelectorAll('li');
    expect(items).toHaveLength(1);
    expect(items[0]?.textContent).toBe('Cota excedida.');
    expect(items[0]?.querySelector('a')).toBeNull();
    expect(document.activeElement).toBe($('resumo'));
  });

  it('sem resumo, o aviso geral vira p.eds-error no topo do form', async () => {
    start(false);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(422, { message: 'Cota excedida.' })));
    send();
    await vi.advanceTimersByTimeAsync(0);
    const box = form().firstElementChild as HTMLElement;
    expect(box).toHaveClass('eds-error');
    expect(box).toHaveAttribute('role', 'alert');
    expect(box.textContent).toBe('Cota excedida.');
  });

  it('corpo que não é JSON de validação segue como erro HTTP comum', async () => {
    start();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<html>erro</html>', {
          status: 422,
          headers: { 'content-type': 'text/html' },
        }),
      ),
    );
    send();
    await vi.advanceTimersByTimeAsync(0);
    expect($('ok')).toHaveAttribute('data-state', 'error');
    expect($('nome')).not.toHaveAttribute('aria-invalid');
  });
});
