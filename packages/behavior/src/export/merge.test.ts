import { describe, expect, it } from 'vitest';
import { readZip } from '../test-utils/zip';
import { toCsv } from './csv';
import { toJson } from './json';
import { resolveMerges } from './model';
import { toPdf } from './pdf';
import { toXlsx } from './xlsx';
import type { ExportData } from './types';

const now = new Date(2026, 10, 20);

const data: ExportData = {
  columns: [
    { key: 'regiao', label: 'Região' },
    { key: 'meta', label: 'Meta', type: 'number' },
    { key: 'cidade', label: 'Cidade' },
    { key: 'obs', label: 'Observação' },
  ],
  rows: [
    { regiao: 'Sul', meta: 100, cidade: 'Lages', obs: 'ok' },
    { regiao: 'Sul', meta: 100, cidade: 'Pelotas', obs: 'ok2' },
    { regiao: 'Norte', meta: 5, cidade: 'Sem dados', obs: 'Sem dados' },
  ],
  merges: [
    { row: 0, key: 'regiao', rowSpan: 2 },
    { row: 0, key: 'meta', rowSpan: 2 },
    { row: 2, key: 'cidade', colSpan: 2 },
  ],
};

const sheetOf = (d: ExportData) =>
  readZip(toXlsx(d, { now })).find((f) => f.name === 'xl/worksheets/sheet1.xml')?.text ?? '';

const latin = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join('');
/** Textos desenhados no PDF, na ordem. */
const drawn = (d: ExportData): string[] =>
  [...latin(toPdf(d, { now })).matchAll(/<([0-9a-f]+)> Tj/g)].map((m) =>
    (m[1]?.match(/../g) ?? []).map((h) => String.fromCharCode(parseInt(h, 16))).join(''),
  );

describe('resolveMerges', () => {
  it('encolhe onde os valores deixam de ser iguais e ignora o que não existe', () => {
    const rows = [{ a: 'x' }, { a: 'x' }, { a: 'y' }];
    const columns = [{ key: 'a', label: 'A' }];
    const merge = (m: ExportData['merges']) => resolveMerges({ columns, rows, merges: m });
    expect(merge([{ row: 0, key: 'a', rowSpan: 3 }])).toEqual([
      { row: 0, column: 0, rowSpan: 2, colSpan: 1 },
    ]);
    expect(merge([{ row: 1, key: 'a', rowSpan: 2 }])).toEqual([]);
    expect(merge([{ row: 9, key: 'a', rowSpan: 2 }])).toEqual([]);
    expect(merge([{ row: 0, key: 'fora', rowSpan: 2 }])).toEqual([]);
  });

  it('nunca devolve mesclas sobrepostas', () => {
    const rows = [{ a: 'x' }, { a: 'x' }, { a: 'x' }];
    expect(
      resolveMerges({
        columns: [{ key: 'a', label: 'A' }],
        rows,
        merges: [
          { row: 0, key: 'a', rowSpan: 2 },
          { row: 1, key: 'a', rowSpan: 2 },
        ],
      }),
    ).toHaveLength(1);
  });
});

describe('XLSX com mesclas', () => {
  it('grava mergeCells na posição que o Excel exige', () => {
    const xml = sheetOf(data);
    expect(xml).toContain(
      '<mergeCells count="3"><mergeCell ref="A2:A3"/><mergeCell ref="B2:B3"/><mergeCell ref="C4:D4"/></mergeCells>',
    );
    expect(xml.indexOf('<autoFilter')).toBeLessThan(xml.indexOf('<mergeCells'));
    expect(xml.indexOf('<mergeCells')).toBeLessThan(xml.indexOf('<pageMargins'));
  });

  it('a célula coberta guarda o texto (autofiltro), mas não o número (soma)', () => {
    const xml = sheetOf(data);
    expect(xml).toContain('<c r="A3"');
    expect(xml).toContain('<c r="B2"');
    expect(xml).not.toContain('<c r="B3"');
  });

  it('os estilos usados existem; sem mescla o arquivo não muda', () => {
    const styles = (d: ExportData) =>
      readZip(toXlsx(d, { now })).find((f) => f.name === 'xl/styles.xml')?.text ?? '';
    const parse = (xml: string) => new DOMParser().parseFromString(xml, 'application/xml');
    const count = parse(styles(data)).querySelectorAll('cellXfs > xf').length;
    expect(count).toBe(20);
    const used = [...sheetOf(data).matchAll(/ s="(\d+)"/g)].map((m) => Number(m[1]));
    expect(Math.max(...used)).toBeLessThan(count);
    const plain = { ...data, merges: undefined };
    expect(parse(styles(plain)).querySelectorAll('cellXfs > xf')).toHaveLength(10);
    expect(sheetOf(plain)).not.toContain('mergeCells');
  });
});

describe('CSV e JSON com mesclas', () => {
  it('repetem o valor em cada linha', () => {
    expect(toCsv(data, { now }).match(/Sul/g)).toHaveLength(2);
    expect(JSON.parse(toJson(data))[1]).toMatchObject({ regiao: 'Sul', meta: 100 });
  });
});

describe('PDF com mesclas', () => {
  it('escreve o valor mesclado uma vez por página', () => {
    const texts = drawn(data);
    expect(texts.filter((t) => t === 'Sul')).toHaveLength(1);
    expect(texts.filter((t) => t === 'Sem dados')).toHaveLength(1);
  });

  it('a mescla que passa da página repete o valor na seguinte', () => {
    const rows = Array.from({ length: 120 }, (_, i) => ({ regiao: 'Sul', cidade: `C${i}` }));
    const big: ExportData = {
      columns: [
        { key: 'regiao', label: 'Região' },
        { key: 'cidade', label: 'Cidade' },
      ],
      rows,
      merges: [{ row: 0, key: 'regiao', rowSpan: 120 }],
    };
    const pages = Number(/\/Count (\d+)/.exec(latin(toPdf(big, { now })))?.[1]);
    expect(pages).toBeGreaterThan(1);
    expect(drawn(big).filter((t) => t === 'Sul')).toHaveLength(pages);
  });

  it('texto maior que as linhas mescladas não se perde', () => {
    const long = Array.from({ length: 60 }, (_, i) => `palavra${i}`).join(' ');
    const rows = Array.from({ length: 2 }, (_, i) => ({
      a: long,
      b: `x${i}`,
      c: 'texto comprido para apertar as colunas '.repeat(6).trim(),
    }));
    const texts = drawn({
      columns: ['a', 'b', 'c'].map((key) => ({ key, label: key })),
      rows,
      merges: [{ row: 0, key: 'a', rowSpan: 2 }],
    }).join(' ');
    for (let i = 0; i < 60; i += 1) {
      expect(texts.match(new RegExp(`palavra${i}\\b`, 'g'))).toHaveLength(1);
    }
  });
});
