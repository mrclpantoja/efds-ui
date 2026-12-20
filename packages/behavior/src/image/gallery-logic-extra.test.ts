import { describe, expect, it } from 'vitest';
import { downloadName, lightboxKeyAction, limitInfo, parseLimit } from './gallery-logic';

const base = {
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  index: 2,
  total: 5,
  rtl: false,
  zoomed: false,
  panStep: 40,
};
const key = (k: string, extra: Partial<typeof base> = {}) =>
  lightboxKeyAction({ key: k, ...base, ...extra });

describe('lightboxKeyAction', () => {
  it('setas trocam de imagem com a imagem ajustada', () => {
    expect(key('ArrowRight')).toEqual({ type: 'go', index: 3 });
    expect(key('ArrowLeft')).toEqual({ type: 'go', index: 1 });
    expect(key('Home')).toEqual({ type: 'go', index: 0 });
    expect(key('End')).toEqual({ type: 'go', index: 4 });
    expect(key('ArrowRight', { rtl: true })).toEqual({ type: 'go', index: 1 });
  });

  it('PageUp e PageDown trocam sempre, ampliada ou não', () => {
    expect(key('PageDown')).toEqual({ type: 'go', index: 3 });
    expect(key('PageUp', { zoomed: true })).toEqual({ type: 'go', index: 1 });
    expect(key('PageDown', { index: 4 })).toEqual({ type: 'go', index: 4 });
  });

  it('ampliada, as setas deslocam a imagem', () => {
    expect(key('ArrowLeft', { zoomed: true })).toEqual({ type: 'pan', dx: -40, dy: 0 });
    expect(key('ArrowDown', { zoomed: true })).toEqual({ type: 'pan', dx: 0, dy: 40 });
    expect(key('ArrowUp')).toBeNull();
  });

  it('+, - e 0 controlam o zoom; teclas com modificador são ignoradas', () => {
    expect(key('+')).toEqual({ type: 'zoom-in' });
    expect(key('=')).toEqual({ type: 'zoom-in' });
    expect(key('-')).toEqual({ type: 'zoom-out' });
    expect(key('0')).toEqual({ type: 'zoom-fit' });
    expect(key('+', { ctrlKey: true })).toBeNull();
    expect(key('a')).toBeNull();
  });
});

describe('limite da galeria', () => {
  it('quantas aparecem e quantas sobram', () => {
    expect(limitInfo(20, 8)).toEqual({ shown: 8, hidden: 12 });
    expect(limitInfo(5, 8)).toEqual({ shown: 5, hidden: 0 });
    expect(limitInfo(8, 8)).toEqual({ shown: 8, hidden: 0 });
    expect(limitInfo(5, null)).toEqual({ shown: 5, hidden: 0 });
    expect(limitInfo(5, 0)).toEqual({ shown: 5, hidden: 0 });
  });

  it('lê o atributo', () => {
    expect(parseLimit('8')).toBe(8);
    expect(parseLimit('0')).toBeNull();
    expect(parseLimit('x')).toBeNull();
    expect(parseLimit('2.5')).toBeNull();
    expect(parseLimit(null)).toBeNull();
  });
});

describe('downloadName', () => {
  it('último trecho do caminho, sem consulta', () => {
    expect(downloadName('/fotos/obra-1.png?v=2#x')).toBe('obra-1.png');
    expect(downloadName('https://x.test/a%20b.jpg')).toBe('a b.jpg');
    expect(downloadName('/')).toBe('imagem');
  });
});
