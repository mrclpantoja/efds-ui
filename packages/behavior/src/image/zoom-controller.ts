/**
 * Zoom e deslocamento da imagem do visualizador da galeria: botões, teclado, roda com Ctrl, duplo
 * clique, duplo toque e pinça. Compartilhado entre o HTML (`components/lightbox.ts`) e o React.
 * Escreve só variáveis CSS no palco (`--_lightbox-zoom/-x/-y`) e `data-zoomed`/`data-dragging`;
 * a aparência é do core. Também decide o deslizar no toque (só com a imagem ajustada).
 */
import { PAN_STEP, clampPan } from '../core/viewer-logic';
import { swipeDirection } from './gallery-logic';
import {
  LIGHTBOX_ZOOM_MAX,
  LIGHTBOX_ZOOM_MIN,
  clampRange,
  distanceBetween,
  pinchZoom,
  stepInRange,
  toggledZoom,
  zoomAround,
  zoomPercent,
} from './zoom-logic';

export interface ZoomState {
  zoom: number;
  x: number;
  y: number;
  atMin: boolean;
  atMax: boolean;
}

export interface ZoomControllerOptions {
  /** Palco: recebe os ouvintes de ponteiro e roda e as variáveis CSS. */
  stage: HTMLElement;
  /** A imagem ampliada (`null` enquanto não há). */
  image: () => HTMLImageElement | null;
  /** `false` enquanto a imagem carrega ou falhou. */
  enabled?: () => boolean;
  min?: number;
  max?: number;
  onChange?: (state: ZoomState) => void;
  /** Percentual a falar, depois de `speakDelay` sem novas mudanças. */
  onSpeak?: (percent: number) => void;
  speakDelay?: number;
  /** Deslizar no toque com a imagem ajustada: `1` próxima, `-1` anterior (já sem inverter RTL). */
  onSwipe?: (direction: 1 | -1) => void;
}

export interface ZoomController {
  readonly zoom: number;
  isZoomed(): boolean;
  zoomIn(): void;
  zoomOut(): void;
  fit(): void;
  panBy(dx: number, dy: number): void;
  setZoom(value: number, point?: { x: number; y: number }): void;
  /** Volta a 1× sem falar (troca de imagem). */
  reset(): void;
  state(): ZoomState;
  destroy(): void;
}

const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_DISTANCE = 30;
const TAP_SLOP = 10;

export function createZoomController(options: ZoomControllerOptions): ZoomController {
  const { stage } = options;
  const min = options.min ?? LIGHTBOX_ZOOM_MIN;
  const max = options.max ?? LIGHTBOX_ZOOM_MAX;
  const speakDelay = options.speakDelay ?? 300;
  const enabled = options.enabled ?? (() => true);
  const ac = new AbortController();
  const { signal } = ac;

  let zoom = min;
  let panX = 0;
  let panY = 0;
  let speakTimer: ReturnType<typeof setTimeout> | null = null;

  const snapshot = (): ZoomState => ({
    zoom,
    x: panX,
    y: panY,
    atMin: zoom <= min + 1e-6,
    atMax: zoom >= max - 1e-6,
  });

  const apply = () => {
    const img = options.image();
    if (img) {
      const bounds = clampPan(
        panX,
        panY,
        zoom,
        { width: stage.clientWidth, height: stage.clientHeight },
        { width: img.clientWidth, height: img.clientHeight },
      );
      panX = bounds.x;
      panY = bounds.y;
    }
    stage.style.setProperty('--_lightbox-zoom', String(zoom));
    stage.style.setProperty('--_lightbox-x', `${panX}px`);
    stage.style.setProperty('--_lightbox-y', `${panY}px`);
    stage.toggleAttribute('data-zoomed', zoom > min + 1e-6);
    options.onChange?.(snapshot());
  };

  const speak = () => {
    if (!options.onSpeak) return;
    if (speakTimer) clearTimeout(speakTimer);
    speakTimer = setTimeout(() => {
      speakTimer = null;
      options.onSpeak?.(zoomPercent(zoom));
    }, speakDelay);
  };

  /** Posição do ponteiro medida a partir do centro do palco. */
  const fromCenter = (clientX: number, clientY: number) => {
    const rect = stage.getBoundingClientRect();
    return {
      x: clientX - (rect.left + rect.width / 2),
      y: clientY - (rect.top + rect.height / 2),
    };
  };

  const setZoom = (value: number, point?: { x: number; y: number }, announce = true) => {
    if (!enabled()) return;
    const next = clampRange(value, min, max);
    if (next === zoom) return;
    if (next <= min + 1e-6) {
      panX = 0;
      panY = 0;
    } else {
      const moved = zoomAround({ x: panX, y: panY }, zoom, next, point ?? { x: 0, y: 0 });
      panX = moved.x;
      panY = moved.y;
    }
    zoom = next;
    apply();
    if (announce) speak();
  };

  // --- Roda com Ctrl ---
  stage.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey || !enabled()) return;
      event.preventDefault();
      setZoom(
        stepInRange(zoom, event.deltaY < 0 ? 1 : -1, min, max),
        fromCenter(event.clientX, event.clientY),
      );
    },
    { signal, passive: false },
  );

  // --- Duplo clique (mouse) ---
  let lastTouchToggle = 0;
  stage.addEventListener(
    'dblclick',
    (event) => {
      if (!enabled() || Date.now() - lastTouchToggle < 500) return;
      event.preventDefault();
      setZoom(toggledZoom(zoom), fromCenter(event.clientX, event.clientY));
    },
    { signal },
  );

  // --- Ponteiros: arrastar, pinça, duplo toque e deslizar ---
  const pointers = new Map<number, { x: number; y: number }>();
  const origins = new Map<number, { x: number; y: number }>();
  let drag: { id: number; x: number; y: number; px: number; py: number } | null = null;
  let pinch: { distance: number; zoom: number } | null = null;
  let swipe: { id: number; x: number; y: number } | null = null;
  let multi = false;
  let lastTap: { t: number; x: number; y: number } | null = null;

  const endDrag = () => {
    drag = null;
    stage.removeAttribute('data-dragging');
  };

  stage.addEventListener(
    'pointerdown',
    (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      origins.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size >= 2 && enabled()) {
        const [a, b] = [...pointers.values()];
        if (a && b) pinch = { distance: distanceBetween(a, b), zoom };
        multi = true;
        swipe = null;
        endDrag();
        return;
      }
      if (zoom > min + 1e-6) {
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, px: panX, py: panY };
        stage.setAttribute('data-dragging', '');
        try {
          stage.setPointerCapture(event.pointerId);
        } catch {
          /* ponteiro sintético */
        }
        event.preventDefault();
      } else if (event.pointerType !== 'mouse') {
        // O mouse não desliza (brigaria com o arrasto); toque e caneta sim.
        swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }
    },
    { signal },
  );

  stage.addEventListener(
    'pointermove',
    (event) => {
      const known = pointers.get(event.pointerId);
      if (known) {
        known.x = event.clientX;
        known.y = event.clientY;
      }
      if (pinch && pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        if (a && b) {
          const mid = fromCenter((a.x + b.x) / 2, (a.y + b.y) / 2);
          setZoom(
            pinchZoom(pinch.zoom, pinch.distance, distanceBetween(a, b), min, max),
            mid,
            false,
          );
        }
        return;
      }
      if (!drag || drag.id !== event.pointerId) return;
      panX = drag.px + (event.clientX - drag.x);
      panY = drag.py + (event.clientY - drag.y);
      apply();
    },
    { signal },
  );

  const endPointer = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    const origin = origins.get(event.pointerId);
    origins.delete(event.pointerId);
    if (pinch && pointers.size < 2) {
      pinch = null;
      speak();
    }
    if (drag && drag.id === event.pointerId) endDrag();
    const start = swipe;
    swipe = null;
    const wasMulti = multi;
    if (pointers.size === 0) multi = false;
    if (event.type !== 'pointerup' || wasMulti) return;
    const touch = event.pointerType !== 'mouse';
    if (start && start.id === event.pointerId) {
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      const dir = swipeDirection(dx, dy);
      if (dir !== 0 && zoom <= min + 1e-6) {
        lastTap = null;
        options.onSwipe?.(dir);
        return;
      }
    }
    if (!enabled()) return;
    const moved = origin
      ? distanceBetween(origin, { x: event.clientX, y: event.clientY }) > TAP_SLOP
      : false;
    if (moved) {
      lastTap = null;
      return;
    }
    // Com a imagem ampliada, um clique ou toque traz o ponto para o centro: alternativa ao arrasto
    // para quem usa só o ponteiro (WCAG 2.5.7).
    const recentre = () => {
      if (zoom <= min + 1e-6) return;
      const point = fromCenter(event.clientX, event.clientY);
      panX -= point.x;
      panY -= point.y;
      apply();
    };
    if (!touch) {
      recentre();
      return;
    }
    // Duplo toque: dois toques curtos e próximos.
    const now = Date.now();
    if (
      lastTap &&
      now - lastTap.t < DOUBLE_TAP_MS &&
      distanceBetween(lastTap, { x: event.clientX, y: event.clientY }) < DOUBLE_TAP_DISTANCE
    ) {
      lastTap = null;
      lastTouchToggle = now;
      setZoom(toggledZoom(zoom), fromCenter(event.clientX, event.clientY));
    } else {
      lastTap = { t: now, x: event.clientX, y: event.clientY };
      recentre();
    }
  };
  stage.addEventListener('pointerup', endPointer, { signal });
  stage.addEventListener('pointercancel', endPointer, { signal });

  return {
    get zoom() {
      return zoom;
    },
    isZoomed: () => zoom > min + 1e-6,
    zoomIn: () => setZoom(stepInRange(zoom, 1, min, max)),
    zoomOut: () => setZoom(stepInRange(zoom, -1, min, max)),
    fit() {
      if (!enabled()) return;
      const changed = zoom !== min || panX !== 0 || panY !== 0;
      zoom = min;
      panX = 0;
      panY = 0;
      apply();
      if (changed) speak();
    },
    panBy(dx, dy) {
      if (!enabled() || zoom <= min + 1e-6) return;
      panX += dx;
      panY += dy;
      apply();
    },
    setZoom: (value, point) => setZoom(value, point),
    reset() {
      if (speakTimer) clearTimeout(speakTimer);
      speakTimer = null;
      pointers.clear();
      origins.clear();
      pinch = null;
      swipe = null;
      multi = false;
      lastTap = null;
      endDrag();
      zoom = min;
      panX = 0;
      panY = 0;
      apply();
    },
    state: snapshot,
    destroy() {
      ac.abort();
      if (speakTimer) clearTimeout(speakTimer);
      speakTimer = null;
      for (const prop of ['--_lightbox-zoom', '--_lightbox-x', '--_lightbox-y'])
        stage.style.removeProperty(prop);
      stage.removeAttribute('data-zoomed');
      stage.removeAttribute('data-dragging');
    },
  };
}

export { PAN_STEP };
