import { describe, expect, it } from 'vitest';
import { safeUrl } from './safe-url';

describe('safeUrl', () => {
  it.each([
    'https://exemplo.test/a.pdf',
    'http://exemplo.test/a.pdf',
    'blob:https://exemplo.test/0b1c',
    '/arquivos/a.pdf?x=1',
    'a/b.png',
    '../a.png',
    '#ancora',
    '//cdn.exemplo.test/a.png',
    'HTTPS://EXEMPLO.TEST/A',
  ])('aceita %s', (url) => {
    expect(safeUrl(url)).toBe(url);
  });

  it.each([
    'javascript:alert(1)',
    ' jAvAsCrIpT:alert(1)',
    '\tjavascript:alert(1)',
    '\njavascript:alert(1)',
    'java\nscript:alert(1)',
    'java\tscript:alert(1)',
    'JAVASCRIPT:alert(1)',
    '\u0001javascript:alert(1)',
    'vbscript:msgbox(1)',
    ' VBScript:x',
    'file:///etc/passwd',
    'data:text/html,<script>alert(1)</script>',
    'data:text/html;base64,PHNjcmlwdD4=',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'data:image/svg+xml,<svg onload=alert(1)>',
    'data:image/png;base64,AAAA',
    'ftp://exemplo.test/a',
    'ms-msdt:x',
    'http://',
    '',
    '   ',
  ])('recusa %j', (url) => {
    expect(safeUrl(url)).toBeNull();
  });

  it('recusa o que não é texto', () => {
    expect(safeUrl(undefined)).toBeNull();
    expect(safeUrl(null)).toBeNull();
    expect(safeUrl(42)).toBeNull();
  });

  it('com allowDataImage aceita só imagens raster', () => {
    const opt = { allowDataImage: true };
    expect(safeUrl('data:image/png;base64,AAAA', opt)).toBe('data:image/png;base64,AAAA');
    expect(safeUrl('DATA:image/JPEG;base64,AAAA', opt)).not.toBeNull();
    expect(safeUrl('data:image/webp,abc', opt)).not.toBeNull();
    expect(safeUrl('data:image/avif;base64,AAAA', opt)).not.toBeNull();
    expect(safeUrl('data:image/gif;base64,AAAA', opt)).not.toBeNull();
    expect(safeUrl('data:image/svg+xml;base64,PHN2Zz4=', opt)).toBeNull();
    expect(safeUrl('data:image/svg+xml,<svg/>', opt)).toBeNull();
    expect(safeUrl('data:text/html,<b>', opt)).toBeNull();
    expect(safeUrl('data:application/pdf;base64,AA', opt)).toBeNull();
    expect(safeUrl('javascript:alert(1)', opt)).toBeNull();
  });

  it('tira espaços das pontas da URL aceita', () => {
    expect(safeUrl('  /a.pdf  ')).toBe('/a.pdf');
  });
});
