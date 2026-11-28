import type { ReactNode, RefObject } from 'react';
import { Spinner } from '../components/Spinner';

export interface ListboxPopupProps {
  popupRef: RefObject<HTMLDivElement | null>;
  /** `id` da lista (alvo do `aria-controls` do campo). */
  listId: string;
  /** Opções (`li.eds-combobox-option[role=option]`). */
  children: ReactNode;
  /** Nome da lista. */
  label?: string;
  labelledBy?: string;
  /** Seleção múltipla (MultiSelect): `aria-multiselectable`. */
  multiselectable?: boolean;
  /** Esconde a lista (sem opções). */
  listHidden: boolean;
  busy?: boolean;
  /** Mensagem de "nenhum resultado" ou de erro. */
  message: ReactNode;
  messageHidden: boolean;
  loadingText: ReactNode;
  loadingHidden: boolean;
}

/**
 * Popup de lista do padrão APG "combobox com lista" (`.eds-combobox-popup`): o mesmo markup no
 * Combobox, no MultiSelect e no Lookup. A posição fica por conta de `usePopupPosition`.
 */
export function ListboxPopup({
  popupRef,
  listId,
  children,
  label,
  labelledBy,
  multiselectable,
  listHidden,
  busy,
  message,
  messageHidden,
  loadingText,
  loadingHidden,
}: ListboxPopupProps) {
  return (
    <div
      ref={popupRef}
      className="eds-combobox-popup"
      popover="manual"
      aria-busy={busy || undefined}
    >
      <ul
        id={listId}
        className="eds-combobox-listbox"
        role="listbox"
        aria-multiselectable={multiselectable ? 'true' : undefined}
        aria-label={label}
        aria-labelledby={labelledBy}
        hidden={listHidden}
      >
        {children}
      </ul>
      <p className="eds-combobox-empty" hidden={messageHidden}>
        {message}
      </p>
      <p className="eds-combobox-loading" hidden={loadingHidden}>
        <Spinner size="sm" decorative /> {loadingText}
      </p>
    </div>
  );
}
