import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installDomPolyfills } from '../test-utils/dom-polyfills';
import { initDirtyGuard } from './dirty-guard';
import { initSession, session, type SessionHandle } from './session';

const dlg = () => document.querySelector<HTMLDialogElement>('dialog[role="alertdialog"]');
const button = (label: string) =>
  [...dlg()!.querySelectorAll('button')].find((b) => b.textContent === label)!;
const status = () => dlg()?.querySelector('[role="status"]')?.textContent ?? '';

describe('sessão por inatividade', () => {
  let restore: () => void;
  let handle: SessionHandle | undefined;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-20T10:00:00Z'));
    restore = installDomPolyfills();
    localStorage.clear();
  });
  afterEach(() => {
    handle?.destroy();
    handle = undefined;
    restore();
    vi.useRealTimers();
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-eds-leaving');
    localStorage.clear();
  });

  it('não faz nada antes do aviso e abre o alertdialog faltando warnBefore', async () => {
    const onWarn = vi.fn();
    handle = session({ timeout: 120, warnBefore: 30, onWarn });
    await vi.advanceTimersByTimeAsync(89_000);
    expect(dlg()).toBeNull();
    await vi.advanceTimersByTimeAsync(1_000);
    const d = dlg()!;
    expect(d).not.toBeNull();
    expect(d.getAttribute('role')).toBe('alertdialog');
    expect(d.open).toBe(true);
    expect(onWarn).toHaveBeenCalledWith(30);
    expect(d.getAttribute('aria-labelledby')).toBeTruthy();
    expect(d.querySelector('h2')!.textContent).toBe('Sua sessão vai expirar');
    expect(document.activeElement).toBe(button('Continuar conectado'));
    // descrição falada uma vez, contagem visual escondida do leitor de tela
    expect(d.getAttribute('aria-describedby')).toBe(d.querySelector('p')!.id);
    expect(d.querySelector('.eds-visually-hidden')!.textContent).toBe('30 segundos');
    expect(d.querySelector('[data-eds-session-countdown]')).toHaveAttribute('aria-hidden', 'true');
  });

  it('a contagem visual anda por segundo, mas o anúncio é raro', async () => {
    handle = session({ timeout: 200, warnBefore: 130 });
    await vi.advanceTimersByTimeAsync(70_000);
    const countdown = () => dlg()!.querySelector('[data-eds-session-countdown]')!.textContent;
    expect(countdown()).toBe('02:10');
    const seen: string[] = [];
    for (let i = 0; i < 125; i += 1) {
      await vi.advanceTimersByTimeAsync(1000);
      if (status() && seen[seen.length - 1] !== status()) seen.push(status());
    }
    // um por minuto cheio (120, 60) e o dos 10 s: três no total em 125 s
    expect(seen).toEqual([
      'A sessão expira em 2 minutos.',
      'A sessão expira em 1 minuto.',
      'A sessão expira em 10 segundos.',
    ]);
    expect(countdown()).toBe('00:05');
  });

  it('atividade antes do aviso reinicia a contagem; durante o aviso não', async () => {
    handle = session({ timeout: 100, warnBefore: 20 });
    await vi.advanceTimersByTimeAsync(70_000);
    document.dispatchEvent(new Event('keydown', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(70_000);
    expect(dlg()).toBeNull();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(dlg()).not.toBeNull();
    document.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(5_000);
    expect(dlg()).not.toBeNull();
    expect(handle.remaining()).toBeLessThanOrEqual(15);
  });

  it('"Continuar conectado" reinicia, fecha, devolve o foco e emite', async () => {
    document.body.innerHTML = '<button id="origem">Origem</button>';
    document.getElementById('origem')!.focus();
    const onExtend = vi.fn();
    document.documentElement.addEventListener('eds:session-extend', onExtend);
    handle = session({ timeout: 100, warnBefore: 20 });
    await vi.advanceTimersByTimeAsync(80_000);
    button('Continuar conectado').click();
    expect(dlg()).toBeNull();
    expect(document.activeElement).toBe(document.getElementById('origem'));
    expect(handle.remaining()).toBe(100);
    expect(onExtend).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(70_000);
    expect(dlg()).toBeNull();
    document.documentElement.removeEventListener('eds:session-extend', onExtend);
  });

  it('Esc no aviso continua conectado', async () => {
    handle = session({ timeout: 100, warnBefore: 20 });
    await vi.advanceTimersByTimeAsync(80_000);
    dlg()!.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(dlg()).toBeNull();
    expect(handle.remaining()).toBe(100);
  });

  it('ao zerar expira: onExpire, evento e logoutUrl', async () => {
    const onExpire = vi.fn();
    const onEvent = vi.fn();
    document.documentElement.addEventListener('eds:session-expire', onEvent);
    const assign = vi.fn();
    const original = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...original, assign },
    });
    handle = session({ timeout: 60, warnBefore: 10, onExpire, logoutUrl: '/sair' });
    await vi.advanceTimersByTimeAsync(61_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledWith('/sair');
    expect(dlg()).toBeNull();
    Object.defineProperty(window, 'location', { configurable: true, value: original });
    document.documentElement.removeEventListener('eds:session-expire', onEvent);
  });

  it('"Sair" expira na hora', async () => {
    const onExpire = vi.fn();
    handle = session({ timeout: 100, warnBefore: 20, onExpire });
    await vi.advanceTimersByTimeAsync(85_000);
    button('Sair').click();
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(dlg()).toBeNull();
  });

  it('sem keepAliveUrl não faz chamada de rede; com ele, avisa o servidor ao continuar', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response('')));
    vi.stubGlobal('fetch', fetchMock);
    handle = session({ timeout: 100, warnBefore: 20 });
    await vi.advanceTimersByTimeAsync(85_000);
    button('Continuar conectado').click();
    expect(fetchMock).not.toHaveBeenCalled();
    handle.destroy();
    handle = session({ timeout: 100, warnBefore: 20, keepAliveUrl: '/api/sessao/renovar' });
    await vi.advanceTimersByTimeAsync(85_000);
    button('Continuar conectado').click();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]).toEqual([
      '/api/sessao/renovar',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin' }),
    ]);
    vi.unstubAllGlobals();
  });

  it('sincroniza entre abas: atividade em outra aba fecha o aviso; expiração expira aqui', async () => {
    const onExpire = vi.fn();
    handle = session({ timeout: 100, warnBefore: 20, onExpire });
    await vi.advanceTimersByTimeAsync(85_000);
    expect(dlg()).not.toBeNull();
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'eds-session',
        newValue: `outra-aba|activity|${Date.now()}|1`,
      }),
    );
    expect(dlg()).toBeNull();
    expect(handle.remaining()).toBe(100);
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'eds-session', newValue: 'outra-aba|expired|1|2' }),
    );
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('textos configuráveis por sessão', async () => {
    handle = session({
      timeout: 60,
      warnBefore: 20,
      messages: { sessionTitle: 'Session expiring', sessionContinue: 'Stay signed in' },
    });
    await vi.advanceTimersByTimeAsync(41_000);
    expect(dlg()!.querySelector('h2')!.textContent).toBe('Session expiring');
    expect(button('Stay signed in')).toBeTruthy();
  });

  it('initSession lê os atributos do script; sem eles não liga nada', async () => {
    const stop0 = initSession(document);
    stop0();
    document.body.innerHTML =
      '<script data-eds-session-timeout="50" data-eds-session-warn="10"></script>';
    const stop = initSession(document);
    await vi.advanceTimersByTimeAsync(41_000);
    expect(dlg()).not.toBeNull();
    stop();
    expect(dlg()).toBeNull();
  });

  describe('expirada sem saída configurada', () => {
    it('mostra "Sessão expirada" com "Entrar novamente", que recarrega a página', async () => {
      const reload = vi.fn();
      const original = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { ...original, reload },
      });
      handle = session({ timeout: 60, warnBefore: 10 });
      await vi.advanceTimersByTimeAsync(61_000);
      const d = dlg()!;
      expect(d).not.toBeNull();
      expect(d.getAttribute('role')).toBe('alertdialog');
      expect(d.querySelector('h2')!.textContent).toBe('Sessão expirada');
      expect(d.querySelectorAll('button')).toHaveLength(1);
      // Esc não fecha: não há como continuar.
      const cancel = new Event('cancel', { cancelable: true });
      d.dispatchEvent(cancel);
      expect(cancel.defaultPrevented).toBe(true);
      expect(dlg()).not.toBeNull();
      button('Entrar novamente').click();
      expect(reload).toHaveBeenCalledTimes(1);
      Object.defineProperty(window, 'location', { configurable: true, value: original });
    });

    it('não aparece com onExpire, com logoutUrl nem com expiredDialog: false', async () => {
      handle = session({ timeout: 60, warnBefore: 10, onExpire: () => undefined });
      await vi.advanceTimersByTimeAsync(61_000);
      expect(dlg()).toBeNull();
      handle.destroy();
      localStorage.clear();
      handle = session({ timeout: 60, warnBefore: 10, expiredDialog: false });
      await vi.advanceTimersByTimeAsync(61_000);
      expect(dlg()).toBeNull();
    });

    it('texto configurável e destroy remove o diálogo', async () => {
      handle = session({
        timeout: 60,
        warnBefore: 10,
        messages: { sessionExpiredTitle: 'Expired', sessionReload: 'Sign in again' },
      });
      await vi.advanceTimersByTimeAsync(61_000);
      expect(dlg()!.querySelector('h2')!.textContent).toBe('Expired');
      expect(button('Sign in again')).toBeTruthy();
      handle.destroy();
      expect(dlg()).toBeNull();
    });

    it('data-eds-session-expired-dialog="false" desliga pelo HTML', async () => {
      document.body.innerHTML =
        '<script data-eds-session-timeout="50" data-eds-session-warn="10" data-eds-session-expired-dialog="false"></script>';
      const stop = initSession(document);
      await vi.advanceTimersByTimeAsync(51_000);
      expect(dlg()).toBeNull();
      stop();
    });
  });

  describe('aviso mínimo e texto do diálogo de expiração', () => {
    it('o aviso nunca tem menos de 20 s (WCAG 2.2.1); warnBefore 0 desliga', async () => {
      handle = session({ timeout: 120, warnBefore: 5 });
      await vi.advanceTimersByTimeAsync(99_000);
      expect(dlg()).toBeNull();
      await vi.advanceTimersByTimeAsync(1_500);
      expect(dlg()).not.toBeNull();
      handle.destroy();
      localStorage.clear();
      handle = session({ timeout: 120, warnBefore: 0, onExpire: () => undefined });
      await vi.advanceTimersByTimeAsync(110_000);
      expect(dlg()).toBeNull();
    });

    it('sessão de 20 s (curta demais para o aviso de 20 s) usa a metade do tempo total', async () => {
      handle = session({ timeout: 20, warnBefore: 20 });
      await vi.advanceTimersByTimeAsync(9_000);
      expect(dlg()).toBeNull();
      await vi.advanceTimersByTimeAsync(1_500);
      expect(dlg()).not.toBeNull();
    });

    it('o diálogo não culpa a inatividade e avisa das alterações não salvas, sem gravar nada', async () => {
      handle = session({ timeout: 60, warnBefore: 20 });
      await vi.advanceTimersByTimeAsync(41_000);
      button('Sair').click();
      const text = dlg()!.querySelector('.eds-alert-dialog-text')!.textContent!;
      expect(text).toBe('Sua sessão foi encerrada. Entre novamente para continuar.');
      expect(text).not.toContain('inatividade');
      handle.destroy();
      localStorage.clear();
      document.body.innerHTML = '<form data-dirty></form>';
      const keys = Object.keys(localStorage).length;
      handle = session({ timeout: 60, warnBefore: 20 });
      const before = Object.keys(localStorage).length;
      await vi.advanceTimersByTimeAsync(61_000);
      expect(dlg()!.querySelector('.eds-alert-dialog-text')!.textContent).toBe(
        'Sua sessão foi encerrada. Entre novamente para continuar. As alterações não salvas serão perdidas.',
      );
      expect(keys).toBeLessThanOrEqual(before);
      expect(Object.keys(localStorage).length).toBe(before);
    });
  });

  describe('indicador e botão de renovar', () => {
    it('atualiza o texto sem aria-live, por minuto e por segundo no último minuto', async () => {
      document.body.innerHTML =
        '<span id="r" data-eds-session-remaining></span><button id="x" data-eds-session-extend>Renovar</button>';
      handle = session({ timeout: 300, warnBefore: 20 });
      const r = document.getElementById('r')!;
      expect(r.textContent).toBe('Sessão expira em 5 min');
      expect(r).not.toHaveAttribute('aria-live');
      await vi.advanceTimersByTimeAsync(30_000);
      expect(r.textContent).toBe('Sessão expira em 5 min');
      await vi.advanceTimersByTimeAsync(31_000);
      expect(r.textContent).toBe('Sessão expira em 4 min');
      await vi.advanceTimersByTimeAsync(182_000);
      expect(r.textContent).toBe('Sessão expira em 58 s');
      await vi.advanceTimersByTimeAsync(10_000);
      expect(r.textContent).toBe('Sessão expira em 48 s');
    });

    it('o botão renova a sessão em qualquer lugar da página', async () => {
      document.body.innerHTML =
        '<span id="r" data-eds-session-remaining></span><button id="x" data-eds-session-extend>Renovar</button>';
      const onExtend = vi.fn();
      document.documentElement.addEventListener('eds:session-extend', onExtend);
      handle = session({ timeout: 300, warnBefore: 20 });
      await vi.advanceTimersByTimeAsync(130_000);
      expect(document.getElementById('r')!.textContent).toBe('Sessão expira em 3 min');
      document.getElementById('x')!.click();
      expect(onExtend).toHaveBeenCalledTimes(1);
      expect(document.getElementById('r')!.textContent).toBe('Sessão expira em 5 min');
      expect(handle.remaining()).toBe(300);
      document.documentElement.removeEventListener('eds:session-extend', onExtend);
    });

    it('ao expirar o indicador mostra o texto de sessão encerrada', async () => {
      document.body.innerHTML = '<span id="r" data-eds-session-remaining></span>';
      handle = session({ timeout: 60, warnBefore: 10, onExpire: () => undefined });
      await vi.advanceTimersByTimeAsync(61_000);
      expect(document.getElementById('r')!.textContent).toBe('Sessão expirada');
    });
  });

  describe('alterações não salvas', () => {
    it('a expiração com logoutUrl não fica presa no aviso de saída', async () => {
      document.body.innerHTML = '<form data-eds-dirty-guard><input name="a" value="x"></form>';
      const stop = initDirtyGuard(document);
      const input = document.querySelector('input')!;
      input.value = 'mudou';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      const unload = () => {
        const event = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(event);
        return event.defaultPrevented;
      };
      expect(unload()).toBe(true);
      const assign = vi.fn(() => {
        // No momento da navegação o aviso de saída já está desligado.
        expect(unload()).toBe(false);
      });
      const original = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { ...original, assign },
      });
      handle = session({ timeout: 60, warnBefore: 10, logoutUrl: '/sair' });
      await vi.advanceTimersByTimeAsync(61_000);
      expect(assign).toHaveBeenCalledWith('/sair');
      Object.defineProperty(window, 'location', { configurable: true, value: original });
      stop();
    });
  });
});
