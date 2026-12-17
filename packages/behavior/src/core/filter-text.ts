import { defaultCurrency, format, getLocale, getMessages, type Messages } from './config';
import {
  isFilterCondition,
  isFilterConditions,
  parseDate,
  parseNumber,
  type FilterValue,
} from './data';

/** Tipo da coluna para exibir o valor do filtro (os mesmos de `th[data-type]` do exportador). */
export type FilterTextType = 'text' | 'select' | 'number' | 'currency' | 'percent' | 'date';

export interface DescribeFilterOptions {
  /** Tipo da coluna: formata os limites (`number`, `currency`, `percent`, `date`); texto fica cru. */
  type?: FilterTextType;
  /** Locale da formatação. Padrão: o do `configure` (`pt-BR`). */
  locale?: string;
  /** Moeda de `currency`. Padrão: `BRL` (`EUR` no locale pt-PT). */
  currency?: string;
}

/**
 * Texto curto de um filtro por coluna para o chip: "de R$ 100,00 a R$ 500,00", "a partir de
 * 01/03/2026". Os limites seguem o tipo da coluna (número, moeda, percentual e data, no locale);
 * texto e seleção ficam como foram escritos. Só `Intl`, sem depender dos formatadores completos.
 */
export function describeColumnFilter(
  filter: FilterValue,
  options: DescribeFilterOptions = {},
): string {
  const m = getMessages();
  if (typeof filter === 'string') return filter;
  if (Array.isArray(filter)) return filter.join(', ');
  // Operadores e E/OU (filtro do DataGrid ou vindo da URL): a Table só descreve, não edita.
  if (isFilterConditions(filter))
    return filter.conditions
      .map((c) => describeColumnFilter(c, options))
      .join(` ${filter.logic === 'or' ? m.filterJoinOr : m.filterJoinAnd} `);
  const { type } = options;
  const locale = options.locale ?? getLocale();
  const currency = options.currency ?? defaultCurrency(locale);
  const show = (bound: string | undefined): string => {
    const raw = bound ?? '';
    if (raw === '' || type === undefined) return raw;
    if (type === 'date') {
      const stamp = parseDate(raw);
      return stamp === null
        ? raw
        : new Intl.DateTimeFormat(locale, {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          }).format(stamp);
    }
    if (type !== 'number' && type !== 'currency' && type !== 'percent') return raw;
    const n = parseNumber(raw);
    if (n === null) return raw;
    const text = new Intl.NumberFormat(
      locale,
      type === 'currency' ? { style: 'currency', currency } : {},
    ).format(n);
    return type === 'percent' ? `${text}%` : text;
  };
  if (isFilterCondition(filter)) {
    const { op } = filter;
    const name = m[`filterOp${op.charAt(0).toUpperCase()}${op.slice(1)}` as keyof Messages] as
      string | undefined;
    if (op === 'between') {
      return format(m.filterChipRange, { min: show(filter.value), max: show(filter.value2) });
    }
    if (op === 'empty' || op === 'notEmpty') return name ?? op;
    const shown =
      op === 'in' || op === 'notIn' ? (filter.values ?? []).join(', ') : show(filter.value);
    return `${name ?? op} ${shown}`;
  }
  if (filter.gte && filter.lte)
    return format(m.filterChipRange, { min: show(filter.gte), max: show(filter.lte) });
  if (filter.gte) return format(m.filterChipGte, { min: show(filter.gte) });
  return format(m.filterChipLte, { max: show(filter.lte) });
}
