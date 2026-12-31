import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import {
  addDays,
  formatBR,
  addMonths,
  clampIso,
  daysInMonth,
  makeDate,
  parseIso,
  toIso,
  useCalendarPosition,
  useDateNames,
  useMinWidth,
  type CalendarTexts,
} from './calendar-shared';
import { ChevronLeftGlyph, ChevronRightGlyph } from './glyphs';

export interface DayState {
  selected: boolean;
  range?: 'start' | 'middle' | 'end' | 'single';
  preview?: boolean;
  /** Complemento do nome acessível (ex.: "início do período"). */
  suffix?: string;
}

/**
 * Mês de `iso` sem nenhum dia disponível: o primeiro dia disponível à frente (até dois anos) ou,
 * não havendo, atrás.
 */
function openingIso(iso: string, isDisabled: (iso: string, date: Date) => boolean): string {
  const from = parseIso(iso);
  if (!from) return iso;
  const open = (date: Date) => !isDisabled(toIso(date), date);
  const days = daysInMonth(from.getFullYear(), from.getMonth());
  const first = addDays(from, 1 - from.getDate());
  for (let d = 0; d < days; d += 1) if (open(addDays(first, d))) return iso;
  for (const step of [1, -1]) {
    let at = step === 1 ? addDays(first, days - 1) : first;
    for (let i = 0; i < 731; i += 1) {
      at = addDays(at, step);
      if (open(at)) return toIso(at);
    }
  }
  return iso;
}

export interface CalendarPanelProps {
  id: string;
  label: string;
  open: boolean;
  /** Elemento sob o qual o popup se ancora (e fora do qual um clique fecha). */
  anchorRef: RefObject<HTMLElement | null>;
  /** Dia que recebe o foco ao abrir. */
  initialIso: string;
  /**
   * Meses lado a lado. Dois só valem a partir de 768 px de largura; abaixo disso a grade mostra um.
   * Padrão: 1.
   */
  months?: 1 | 2;
  /** Com dois meses, um dia que deve ficar à vista ao abrir se estiver no mês anterior ao de `initialIso`. */
  alsoShowIso?: string;
  locale: string;
  texts: CalendarTexts;
  min: string;
  max: string;
  isDisabled: (iso: string, date: Date) => boolean;
  /** `preview` = dia sob o ponteiro ou o foco (prévia de período). */
  dayState: (iso: string, preview: string) => DayState;
  onPick: (iso: string) => void;
  onClose: (returnFocus: boolean) => void;
  announce: (message: string) => void;
}

/** Largura mínima da viewport para mostrar dois meses lado a lado (breakpoint md do projeto). */
const TWO_MONTHS_MIN_WIDTH = 768;

const monthIdx = (d: Date) => d.getFullYear() * 12 + d.getMonth();
const fromIdx = (idx: number) => {
  const y = Math.floor(idx / 12);
  return { y, m: idx - y * 12 };
};
/** Ajusta o primeiro mês para que o mês do foco esteja entre os `count` visíveis. */
const keepVisible = (first: number, focus: number, count: number) =>
  focus < first ? focus : focus > first + count - 1 ? focus - (count - 1) : first;

const FOCUSABLE = 'button:not(:disabled), select:not(:disabled), td[tabindex="0"]';

/**
 * Diálogo de calendário (APG "Date Picker Dialog"), compartilhado por DatePicker e
 * DateRangePicker. Privado: o conteúdo só existe aberto; a grade usa roving tabindex.
 */
export function CalendarPanel({
  id,
  label,
  open,
  anchorRef,
  initialIso,
  months = 1,
  alsoShowIso,
  locale,
  texts,
  min,
  max,
  isDisabled,
  dayState,
  onPick,
  onClose,
  announce,
}: CalendarPanelProps) {
  const names = useDateNames(locale);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const focusRequest = useRef(false);
  const wasOpen = useRef(false);

  const wide = useMinWidth(TWO_MONTHS_MIN_WIDTH);
  const count = months === 2 && wide ? 2 : 1;

  const [focusIso, setFocusIso] = useState(initialIso);
  const [previewIso, setPreviewIso] = useState(initialIso);
  const [prevOpen, setPrevOpen] = useState(false);
  const [prevCount, setPrevCount] = useState(count);
  // Primeiro mês visível, como índice (ano * 12 + mês). O foco sempre fica entre os visíveis.
  const [viewIdx, setViewIdx] = useState(() => monthIdx(parseIso(initialIso) ?? new Date()));
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      const clamped = clampIso(initialIso, min, max);
      // Sem data escolhida (abre em hoje) e com o mês todo indisponível: primeiro dia disponível.
      const start = initialIso === toIso(new Date()) ? openingIso(clamped, isDisabled) : clamped;
      const focus = parseIso(start) ?? new Date();
      const also = parseIso(alsoShowIso);
      setFocusIso(start);
      setPreviewIso(start);
      setViewIdx(
        count === 2 && also && monthIdx(also) === monthIdx(focus) - 1
          ? monthIdx(also)
          : monthIdx(focus),
      );
    }
  }
  if (count !== prevCount) {
    setPrevCount(count);
    setViewIdx(keepVisible(viewIdx, monthIdx(parseIso(focusIso) ?? new Date()), count));
  }

  const focusDate = parseIso(focusIso) ?? new Date();
  const focusIdx = monthIdx(focusDate);
  const firstIdx = keepVisible(viewIdx, focusIdx, count);
  const panels = Array.from({ length: count }, (_, i) => {
    const { y, m } = fromIdx(firstIdx + i);
    const monthDays = daysInMonth(y, m);
    const offset = new Date(y, m, 1).getDay();
    const rows = Math.ceil((offset + monthDays) / 7);
    return { y, m, monthDays, offset, rows };
  });
  const viewYear = panels[0]?.y ?? focusDate.getFullYear();
  const viewMonth = panels[0]?.m ?? focusDate.getMonth();
  const todayIso = toIso(new Date());
  const maxRows = Math.max(...panels.map((panel) => panel.rows));

  useCalendarPosition(popupRef, anchorRef, open, `${count}-${maxRows}`);

  // Foco inicial no dia e acompanhamento do roving tabindex (só por teclado).
  useEffect(() => {
    const justOpened = open && !wasOpen.current;
    wasOpen.current = open;
    if (justOpened) focusRequest.current = true;
    if (!open || !focusRequest.current) return;
    focusRequest.current = false;
    popupRef.current?.querySelector<HTMLElement>(`[data-date="${focusIso}"]`)?.focus();
  }, [open, focusIso]);

  // Com a largura mudando entre um e dois meses, o foco acompanha o dia (se estava na grade).
  const lastCount = useRef(count);
  useEffect(() => {
    if (lastCount.current === count) return;
    lastCount.current = count;
    if (!open) return;
    const active = document.activeElement;
    if (!active || active === document.body || popupRef.current?.contains(active)) {
      popupRef.current?.querySelector<HTMLElement>(`[data-date="${focusIso}"]`)?.focus();
    }
  }, [count, open, focusIso]);

  // Clique fora fecha (sem tirar o foco de onde o usuário clicou).
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && anchorRef.current && !anchorRef.current.contains(target)) onClose(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, anchorRef, onClose]);

  /** Leva o foco a `date`; `shift` (PageUp/PageDown) move todos os painéis juntos. */
  const goTo = (date: Date, focus: boolean, shift = 0) => {
    const next = clampIso(toIso(date), min, max);
    if (focus) focusRequest.current = true;
    setFocusIso(next);
    setPreviewIso(next);
    const nextFocus = parseIso(next) ?? date;
    setViewIdx(keepVisible(firstIdx + shift, monthIdx(nextFocus), count));
  };

  const pick = (iso: string) => {
    const date = parseIso(iso);
    if (!date) return;
    if (isDisabled(iso, date)) {
      announce(texts.unavailable(formatBR(iso)));
      return;
    }
    onPick(iso);
  };

  /** Mostra o mês `idx` como primeiro; o foco fica num mês visível, no mesmo dia. */
  const showMonth = (idx: number) => {
    const at = Math.min(Math.max(focusIdx, idx), idx + count - 1);
    const { y, m } = fromIdx(at);
    const date = makeDate(y, m, Math.min(focusDate.getDate(), daysInMonth(y, m)));
    const next = clampIso(toIso(date ?? focusDate), min, max);
    setFocusIso(next);
    setPreviewIso(next);
    setViewIdx(keepVisible(idx, monthIdx(parseIso(next) ?? focusDate), count));
  };

  const lastIdx = firstIdx + count - 1;
  const prevBlocked = (() => {
    const { y, m } = fromIdx(firstIdx - 1);
    return !!min && toIso(new Date(y, m + 1, 0)) < min;
  })();
  const nextBlocked = (() => {
    const { y, m } = fromIdx(lastIdx + 1);
    return !!max && toIso(new Date(y, m, 1)) > max;
  })();

  const setView = (y: number, m: number) => showMonth(y * 12 + m);

  const onGridKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const weekday = focusDate.getDay();
    let target: Date;
    let shift = 0;
    switch (event.key) {
      case 'ArrowLeft':
        target = addDays(focusDate, -1);
        break;
      case 'ArrowRight':
        target = addDays(focusDate, 1);
        break;
      case 'ArrowUp':
        target = addDays(focusDate, -7);
        break;
      case 'ArrowDown':
        target = addDays(focusDate, 7);
        break;
      case 'Home':
        target = addDays(focusDate, -weekday);
        break;
      case 'End':
        target = addDays(focusDate, 6 - weekday);
        break;
      case 'PageUp':
        shift = event.shiftKey ? -12 : -1;
        target = addMonths(focusDate, shift);
        break;
      case 'PageDown':
        shift = event.shiftKey ? 12 : 1;
        target = addMonths(focusDate, shift);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        pick(focusIso);
        return;
      default:
        return;
    }
    event.preventDefault();
    goTo(target, true, shift);
  };

  const onDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
      return;
    }
    if (event.key !== 'Tab') return;
    const nodes = Array.from(popupRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (!first || !last) return;
    const active = document.activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const today = parseIso(todayIso);
  const currentYear = (today ?? focusDate).getFullYear();
  const minYear = parseIso(min)?.getFullYear() ?? Math.min(currentYear - 100, viewYear);
  const maxYear = parseIso(max)?.getFullYear() ?? Math.max(currentYear + 50, viewYear);
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);
  const titleId = (i: number) => (i === 0 ? `${id}-title` : `${id}-title${i + 1}`);
  // Um mês: anterior e próximo no cabeçalho. Dois: vêm antes das grades (ordem de foco) e o CSS
  // os põe nas pontas do topo.
  const prevButton = (
    <button
      type="button"
      className="eds-calendar-nav"
      aria-label={texts.previousMonth}
      aria-disabled={prevBlocked || undefined}
      onClick={() => !prevBlocked && showMonth(firstIdx - 1)}
    >
      <ChevronLeftGlyph />
    </button>
  );
  const nextButton = (
    <button
      type="button"
      className="eds-calendar-nav"
      aria-label={texts.nextMonth}
      aria-disabled={nextBlocked || undefined}
      onClick={() => !nextBlocked && showMonth(firstIdx + 1)}
    >
      <ChevronRightGlyph />
    </button>
  );

  return (
    // O diálogo só intercepta Esc e Tab (armadilha de foco); os controles tratam o resto.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      id={id}
      ref={popupRef}
      className="eds-calendar"
      role="dialog"
      aria-label={label}
      aria-modal="true"
      popover="manual"
      data-months={open ? count : undefined}
      onKeyDown={onDialogKeyDown}
    >
      {open ? (
        <>
          <div className="eds-calendar-months">
            {count > 1 ? (
              <>
                {prevButton}
                {nextButton}
              </>
            ) : null}
            {panels.map((panel, i) => {
              const first = i === 0;
              const titleDate = new Date(panel.y, panel.m, 1);
              const weeks = Array.from({ length: panel.rows }, (_, row) =>
                Array.from({ length: 7 }, (_, col) => row * 7 + col - panel.offset + 1),
              );
              return (
                <div className="eds-calendar-month" key={i}>
                  <div className="eds-calendar-header">
                    {count === 1 ? prevButton : null}
                    <h2
                      className="eds-calendar-title"
                      id={titleId(i)}
                      aria-live={first ? 'polite' : undefined}
                    >
                      {names.formatTitle(titleDate)}
                    </h2>
                    {count === 1 ? nextButton : null}
                  </div>
                  {first ? (
                    <div className="eds-calendar-jump">
                      <select
                        className="eds-select eds-select-sm"
                        aria-label={texts.month}
                        value={viewMonth}
                        onChange={(event) => setView(viewYear, Number(event.target.value))}
                      >
                        {names.months.map((name, m) => (
                          <option
                            key={name}
                            value={m}
                            disabled={
                              (!!min && toIso(new Date(viewYear, m + 1, 0)) < min) ||
                              (!!max && toIso(new Date(viewYear, m, 1)) > max)
                            }
                          >
                            {name}
                          </option>
                        ))}
                      </select>
                      <select
                        className="eds-select eds-select-sm"
                        aria-label={texts.year}
                        value={viewYear}
                        onChange={(event) => setView(Number(event.target.value), viewMonth)}
                      >
                        {years.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                  <table
                    className="eds-calendar-grid"
                    role="grid"
                    aria-labelledby={titleId(i)}
                    onKeyDown={onGridKeyDown}
                  >
                    <thead>
                      <tr>
                        {names.weekdaysShort.map((short, w) => (
                          <th
                            key={w}
                            scope="col"
                            abbr={names.weekdaysLong[w]}
                            className="eds-calendar-weekday"
                          >
                            {short}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {weeks.map((week, row) => (
                        <tr key={row}>
                          {week.map((day, col) => {
                            if (day < 1 || day > panel.monthDays) return <td key={col} />;
                            const date = new Date(panel.y, panel.m, day);
                            const iso = toIso(date);
                            const state = dayState(iso, previewIso);
                            const disabled = isDisabled(iso, date);
                            const full = [
                              names.formatLong(date),
                              names.formatWeekday(date),
                              state.suffix,
                            ]
                              .filter(Boolean)
                              .join(', ');
                            // 2.5.3: o número visível vem primeiro no nome acessível.
                            const name = full.startsWith(String(day)) ? full : `${day}, ${full}`;
                            return (
                              // Teclado: tratado na grade (roving tabindex); a célula só recebe o clique.
                              <td
                                key={col}
                                role="gridcell"
                                className="eds-calendar-day"
                                tabIndex={iso === focusIso ? 0 : -1}
                                data-date={iso}
                                aria-label={name}
                                aria-selected={state.selected ? true : undefined}
                                aria-current={iso === todayIso ? 'date' : undefined}
                                aria-disabled={disabled || undefined}
                                data-range={state.range}
                                data-range-preview={state.preview ? '' : undefined}
                                onClick={() => {
                                  setFocusIso(iso);
                                  setPreviewIso(iso);
                                  pick(iso);
                                }}
                                onPointerMove={() => previewIso !== iso && setPreviewIso(iso)}
                              >
                                {day}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
          <div className="eds-calendar-footer">
            <button
              type="button"
              className="eds-button eds-button-ghost eds-button-sm"
              onClick={() => {
                if (today && isDisabled(todayIso, today)) {
                  announce(texts.unavailable(formatBR(todayIso)));
                  goTo(today, true);
                } else pick(todayIso);
              }}
            >
              {texts.today}
            </button>
            <button
              type="button"
              className="eds-button eds-button-secondary eds-button-sm"
              onClick={() => onClose(true)}
            >
              {texts.close}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
