import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installDialogPolyfill } from '../../test-utils/dom-polyfills';
import { useUnsavedChanges } from '../UnsavedChanges/useUnsavedChanges';
import { SessionTimeout } from './SessionTimeout';
import { useSessionTimeout } from './useSessionTimeout';

let restore: () => void;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-20T10:00:00Z'));
  restore = installDialogPolyfill();
  localStorage.clear();
});
afterEach(() => {
  restore();
  vi.useRealTimers();
  localStorage.clear();
});

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

describe('SessionTimeout', () => {
  it('não renderiza nada antes do aviso e abre o alertdialog depois', async () => {
    const onWarn = vi.fn();
    render(<SessionTimeout timeout={100} warnBefore={20} onWarn={onWarn} />);
    await advance(70_000);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    await advance(10_000);
    const dialog = screen.getByRole('alertdialog', { name: 'Sua sessão vai expirar' });
    expect(dialog).toHaveClass('eds-modal', 'eds-alert-dialog');
    expect(onWarn).toHaveBeenCalledWith(20);
    expect(dialog.querySelector('.eds-session-countdown')).toHaveAttribute('aria-hidden', 'true');
    expect(dialog.querySelector('.eds-session-countdown')).toHaveTextContent('00:20');
    expect(dialog.querySelector('.eds-visually-hidden')).toHaveTextContent('20 segundos');
    await advance(5_000);
    expect(dialog.querySelector('.eds-session-countdown')).toHaveTextContent('00:15');
  });

  it('Continuar conectado reinicia a contagem e fecha o aviso', async () => {
    render(<SessionTimeout timeout={100} warnBefore={20} />);
    await advance(85_000);
    act(() => {
      screen.getByRole('button', { name: 'Continuar conectado' }).click();
    });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    await advance(70_000);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    await advance(15_000);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('expira ao zerar e chama onExpire uma vez; Sair expira na hora', async () => {
    const onExpire = vi.fn();
    const { unmount } = render(<SessionTimeout timeout={60} warnBefore={10} onExpire={onExpire} />);
    await advance(61_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    unmount();
    localStorage.clear();
    const onExpire2 = vi.fn();
    render(<SessionTimeout timeout={60} warnBefore={20} onExpire={onExpire2} />);
    await advance(45_000);
    act(() => {
      screen.getByRole('button', { name: 'Sair' }).click();
    });
    expect(onExpire2).toHaveBeenCalledTimes(1);
  });

  it('atividade antes do aviso reinicia; sem keepAliveUrl não há chamada de rede', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<SessionTimeout timeout={100} warnBefore={20} />);
    await advance(70_000);
    act(() => {
      document.dispatchEvent(new Event('keydown', { bubbles: true }));
    });
    await advance(70_000);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('keepAliveUrl é chamada ao continuar conectado', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response('')));
    vi.stubGlobal('fetch', fetchMock);
    render(<SessionTimeout timeout={100} warnBefore={20} keepAliveUrl="/api/sessao" />);
    await advance(85_000);
    act(() => {
      screen.getByRole('button', { name: 'Continuar conectado' }).click();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('enabled=false não conta; texts troca os textos', async () => {
    const { rerender } = render(<SessionTimeout timeout={30} warnBefore={10} enabled={false} />);
    await advance(40_000);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    rerender(
      <SessionTimeout
        timeout={30}
        warnBefore={10}
        texts={{ title: 'Session ending', continue: 'Stay' }}
      />,
    );
    await advance(25_000);
    expect(screen.getByRole('alertdialog', { name: 'Session ending' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Stay' })).toBeInTheDocument();
  });

  it('sem onExpire, mostra "Sessão expirada" e "Entrar novamente" recarrega', async () => {
    const reload = vi.fn();
    const original = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...original, reload },
    });
    render(<SessionTimeout timeout={60} warnBefore={10} />);
    await advance(61_000);
    const dialog = screen.getByRole('alertdialog', { name: 'Sessão expirada' });
    expect(dialog).toBeInTheDocument();
    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    act(() => {
      screen.getByRole('button', { name: 'Entrar novamente' }).click();
    });
    expect(reload).toHaveBeenCalledTimes(1);
    Object.defineProperty(window, 'location', { configurable: true, value: original });
    document.documentElement.removeAttribute('data-eds-leaving');
  });

  it('expiredDialog=false e onExpire dispensam o diálogo; os textos são trocáveis', async () => {
    const { unmount } = render(
      <SessionTimeout timeout={60} warnBefore={10} expiredDialog={false} />,
    );
    await advance(61_000);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    unmount();
    localStorage.clear();
    render(
      <SessionTimeout
        timeout={60}
        warnBefore={10}
        texts={{ expiredTitle: 'Expired', reload: 'Sign in again' }}
      />,
    );
    await advance(61_000);
    expect(screen.getByRole('alertdialog', { name: 'Expired' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in again' })).toBeInTheDocument();
    document.documentElement.removeAttribute('data-eds-leaving');
  });

  it('a expiração desliga o aviso de saída do useUnsavedChanges', async () => {
    function Page() {
      useUnsavedChanges(true);
      return <SessionTimeout timeout={60} warnBefore={10} onExpire={() => undefined} />;
    }
    render(<Page />);
    const unload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(true);
    await advance(61_000);
    expect(unload()).toBe(false);
    document.documentElement.removeAttribute('data-eds-leaving');
  });

  it('trackRemaining acompanha o tempo por minuto e, no último minuto, por segundo', async () => {
    function Probe() {
      const { secondsLeft } = useSessionTimeout({
        timeout: 300,
        warnBefore: 20,
        trackRemaining: true,
      });
      return <p data-testid="left">{secondsLeft}</p>;
    }
    render(<Probe />);
    expect(screen.getByTestId('left')).toHaveTextContent('300');
    await advance(61_000);
    expect(screen.getByTestId('left')).toHaveTextContent('240');
    await advance(182_000);
    expect(screen.getByTestId('left')).toHaveTextContent('58');
  });

  it('o aviso tem piso de 20 s mesmo pedindo menos', async () => {
    render(<SessionTimeout timeout={120} warnBefore={5} />);
    await advance(99_000);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    await advance(1_500);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('o diálogo de expiração é neutro quanto ao motivo e avisa das alterações não salvas', async () => {
    function Page() {
      useUnsavedChanges(true);
      return <SessionTimeout timeout={60} warnBefore={20} />;
    }
    const { unmount } = render(<SessionTimeout timeout={60} warnBefore={20} />);
    await advance(41_000);
    act(() => {
      screen.getByRole('button', { name: 'Sair' }).click();
    });
    const plain = screen.getByRole('alertdialog', { name: 'Sessão expirada' });
    expect(plain).toHaveTextContent('Sua sessão foi encerrada. Entre novamente para continuar.');
    expect(plain.textContent).not.toContain('inatividade');
    expect(plain.textContent).not.toContain('alterações não salvas');
    unmount();
    localStorage.clear();
    document.documentElement.removeAttribute('data-eds-leaving');
    render(<Page />);
    await advance(61_000);
    expect(screen.getByRole('alertdialog', { name: 'Sessão expirada' })).toHaveTextContent(
      'As alterações não salvas serão perdidas.',
    );
    document.documentElement.removeAttribute('data-eds-leaving');
  });
});
