import type { CategoryFormat } from './types';

export interface Formatter {
  /** Valor completo (dica, tabela, legenda). */
  value(n: number): string;
  /** Valor curto para o eixo (compacto quando a escala é grande). */
  axis(n: number, scaleMax: number): string;
  percent(fraction: number): string;
  /** Categoria; `short` = rótulo do eixo. */
  category(c: string, short: boolean): string;
}

const ISO = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/;

/** Data local (sem fuso) a partir de `aaaa-mm` ou `aaaa-mm-dd`; `null` se não for ISO. */
export function parseIsoDate(text: string): Date | null {
  const m = ISO.exec(text.trim());
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, m[3] ? Number(m[3]) : 1);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function createFormatter(
  locale: string,
  format: Intl.NumberFormatOptions | undefined,
  categoryFormat: CategoryFormat,
): Formatter {
  const base: Intl.NumberFormatOptions = format ?? { maximumFractionDigits: 2 };
  const full = new Intl.NumberFormat(locale, base);
  const compact = new Intl.NumberFormat(locale, {
    ...base,
    notation: 'compact',
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
  });
  const pct = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  const dateShort = new Intl.DateTimeFormat(
    locale,
    categoryFormat === 'month' ? { month: 'short' } : { day: '2-digit', month: 'short' },
  );
  const dateLong = new Intl.DateTimeFormat(
    locale,
    categoryFormat === 'month'
      ? { month: 'long', year: 'numeric' }
      : { day: 'numeric', month: 'long', year: 'numeric' },
  );
  return {
    value: (n) => full.format(n),
    axis: (n, scaleMax) => (Math.abs(scaleMax) >= 10000 ? compact.format(n) : full.format(n)),
    percent: (f) => pct.format(f),
    category(c, short) {
      if (categoryFormat === 'text') return c;
      const date = parseIsoDate(c);
      if (!date) return c;
      return (short ? dateShort : dateLong).format(date);
    },
  };
}
