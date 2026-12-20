import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pointer, stubRect } from '../test-utils/pointer';
import { createZoomController, type ZoomController } from './zoom-controller';

function setup(extra: { enabled?: boolean } = {}) {
  const stage = document.createElement('div');
  const img = document.createElement('img');
  stage.append(img);
  document.body.append(stage);
  stubRect(stage, { left: 0, top: 0, width: 400, height: 300 });
  Object.defineProperty(stage, 'clientWidth', { value: 400 });
  Object.defineProperty(stage, 'clientHeight', { value: 300 });
  Object.defineProperty(img, 'clientWidth', { value: 400 });
  Object.defineProperty(img, 'clientHeight', { value: 300 });
  const onChange = vi.fn();
  const onSpeak = vi.fn();
  const onSwipe = vi.fn();
  const ctl: ZoomController = createZoomController({
    stage,
    image: () => img,
    enabled: () => extra.enabled ?? true,
    onChange,
    onSpeak,
    onSwipe,
  });
  return { stage, img, ctl, onChange, onSpeak, onSwipe };
}

describe('createZoomController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('botões: amplia por passos até 4× e reduz até 1×, escrevendo as variáveis do palco', () => {
    const { stage, ctl, onChange } = setup();
    expect(ctl.state()).toMatchObject({ zoom: 1, atMin: true, atMax: false });
    ctl.zoomIn();
    expect(ctl.zoom).toBe(1.5);
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('1.5');
    expect(stage).toHaveAttribute('data-zoomed');
    ctl.zoomIn();
    ctl.zoomIn();
    ctl.zoomIn();
    ctl.zoomIn();
    expect(ctl.zoom).toBe(4);
    expect(ctl.state().atMax).toBe(true);
    ctl.zoomIn();
    expect(ctl.zoom).toBe(4);
    ctl.zoomOut();
    expect(ctl.zoom).toBe(3);
    ctl.fit();
    expect(ctl.zoom).toBe(1);
    expect(stage).not.toHaveAttribute('data-zoomed');
    expect(onChange).toHaveBeenCalled();
  });

  it('a fala do zoom espera 300 ms e junta mudanças seguidas', () => {
    const { ctl, onSpeak } = setup();
    ctl.zoomIn();
    ctl.zoomIn();
    vi.advanceTimersByTime(299);
    expect(onSpeak).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2);
    expect(onSpeak).toHaveBeenCalledTimes(1);
    expect(onSpeak).toHaveBeenCalledWith(200);
  });

  it('sem imagem carregada (enabled false) nada muda', () => {
    const { ctl } = setup({ enabled: false });
    ctl.zoomIn();
    ctl.fit();
    expect(ctl.zoom).toBe(1);
  });

  it('Ctrl + roda amplia e reduz; roda sem Ctrl segue o fluxo normal', () => {
    const { stage, ctl } = setup();
    const plain = new WheelEvent('wheel', { deltaY: -100, cancelable: true, bubbles: true });
    stage.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    expect(ctl.zoom).toBe(1);
    const up = new WheelEvent('wheel', {
      deltaY: -100,
      ctrlKey: true,
      cancelable: true,
      bubbles: true,
    });
    stage.dispatchEvent(up);
    expect(up.defaultPrevented).toBe(true);
    expect(ctl.zoom).toBe(1.5);
    stage.dispatchEvent(
      new WheelEvent('wheel', { deltaY: 100, ctrlKey: true, cancelable: true, bubbles: true }),
    );
    expect(ctl.zoom).toBe(1);
  });

  it('duplo clique alterna entre 1× e 2×', () => {
    const { stage, ctl } = setup();
    stage.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    expect(ctl.zoom).toBe(2);
    stage.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    expect(ctl.zoom).toBe(1);
  });

  it('duplo toque amplia e não repete pelo dblclick do navegador', () => {
    const { stage, ctl } = setup();
    for (let i = 0; i < 2; i += 1) {
      pointer(stage, 'pointerdown', 100, 100, { pointerType: 'touch' });
      pointer(stage, 'pointerup', 100, 100, { pointerType: 'touch' });
      vi.advanceTimersByTime(100);
    }
    expect(ctl.zoom).toBe(2);
    stage.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    expect(ctl.zoom).toBe(2);
  });

  it('pinça com dois dedos amplia pela razão das distâncias', () => {
    const { stage, ctl } = setup();
    pointer(stage, 'pointerdown', 150, 150, { pointerId: 1, pointerType: 'touch' });
    pointer(stage, 'pointerdown', 250, 150, { pointerId: 2, pointerType: 'touch' });
    pointer(stage, 'pointermove', 50, 150, { pointerId: 1, pointerType: 'touch' });
    pointer(stage, 'pointermove', 350, 150, { pointerId: 2, pointerType: 'touch' });
    expect(ctl.zoom).toBe(3);
    pointer(stage, 'pointerup', 50, 150, { pointerId: 1, pointerType: 'touch' });
    pointer(stage, 'pointerup', 350, 150, { pointerId: 2, pointerType: 'touch' });
    expect(ctl.zoom).toBe(3);
  });

  it('arrastar com o mouse desloca a imagem ampliada, dentro do limite', () => {
    const { stage, ctl } = setup();
    ctl.setZoom(2);
    pointer(stage, 'pointerdown', 200, 150);
    expect(stage).toHaveAttribute('data-dragging');
    pointer(stage, 'pointermove', 260, 150);
    expect(ctl.state().x).toBe(60);
    pointer(stage, 'pointermove', 900, 150);
    // Limite: metade do que sobra (400 * 2 - 400) / 2 = 200.
    expect(ctl.state().x).toBe(200);
    pointer(stage, 'pointerup', 900, 150);
    expect(stage).not.toHaveAttribute('data-dragging');
  });

  it('o teclado desloca só com a imagem ampliada', () => {
    const { ctl } = setup();
    ctl.panBy(40, 0);
    expect(ctl.state().x).toBe(0);
    ctl.setZoom(2);
    ctl.panBy(40, 0);
    expect(ctl.state().x).toBe(40);
  });

  it('deslizar só troca de imagem com a imagem ajustada e por toque', () => {
    const { stage, ctl, onSwipe } = setup();
    pointer(stage, 'pointerdown', 300, 100, { pointerType: 'mouse' });
    pointer(stage, 'pointerup', 100, 100, { pointerType: 'mouse' });
    expect(onSwipe).not.toHaveBeenCalled();
    pointer(stage, 'pointerdown', 300, 100, { pointerType: 'touch' });
    pointer(stage, 'pointerup', 100, 100, { pointerType: 'touch' });
    expect(onSwipe).toHaveBeenCalledWith(1);
    ctl.setZoom(2);
    onSwipe.mockClear();
    pointer(stage, 'pointerdown', 300, 100, { pointerType: 'touch' });
    pointer(stage, 'pointerup', 100, 100, { pointerType: 'touch' });
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('reset volta a 1× sem falar e destroy limpa as variáveis', () => {
    const { stage, ctl, onSpeak } = setup();
    ctl.zoomIn();
    ctl.reset();
    vi.advanceTimersByTime(1000);
    expect(onSpeak).not.toHaveBeenCalled();
    expect(ctl.zoom).toBe(1);
    ctl.zoomIn();
    ctl.destroy();
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('');
    expect(stage).not.toHaveAttribute('data-zoomed');
    // Depois de destruído, a roda não age mais.
    stage.dispatchEvent(
      new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, cancelable: true, bubbles: true }),
    );
    vi.advanceTimersByTime(1000);
    expect(onSpeak).not.toHaveBeenCalled();
  });
});

describe('clique na imagem ampliada', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('traz o ponto para o centro, sem arrasto; ajustada, nada muda', () => {
    const { stage, ctl } = setup();
    const click = (x: number, y: number) => {
      pointer(stage, 'pointerdown', x, y);
      pointer(stage, 'pointerup', x, y);
    };
    click(300, 200);
    expect(ctl.state()).toMatchObject({ x: 0, y: 0 });
    ctl.setZoom(2);
    // O centro do palco é (200, 150).
    click(300, 200);
    expect(ctl.state()).toMatchObject({ x: -100, y: -50 });
  });
});
