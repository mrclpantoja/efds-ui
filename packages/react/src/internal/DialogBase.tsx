import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  type DialogHTMLAttributes,
  type ReactNode,
  type RefObject,
} from 'react';
import { cx } from '../utils/cx';
import { mergeTexts } from '../utils/texts';
import { Button } from '../components/Button';
import { CloseGlyph } from './glyphs';
import { useContainEscape } from './useContainEscape';
import { useScrollRegion } from './useScrollRegion';

export interface DialogShellTexts {
  /** Nome acessível do botão de fechar. */
  close: string;
}

export interface DialogBehaviorProps {
  /** Abertura controlada: `true` chama `showModal()`, `false` chama `close()`. */
  open: boolean;
  /**
   * Pedido de fechamento (Esc, botão Fechar, backdrop). O componente não se fecha sozinho:
   * quem controla deve passar `open={false}`.
   */
  onClose: () => void;
  /** Título (obrigatório: nomeia o diálogo via `aria-labelledby`). */
  title: ReactNode;
  /** Rodapé com as ações. Omitido, o rodapé não é renderizado. */
  footer?: ReactNode;
  /** Textos internos (padrões em pt-BR): `close`, o nome do botão de fechar ("Fechar"). */
  texts?: Partial<DialogShellTexts>;
  /**
   * Fecha ao clicar no backdrop, só se `pointerdown` e `click` ocorreram no próprio `<dialog>`
   * (WCAG 2.5.2). Padrão: `true`. Em formulário com dados a perder, use `false`.
   */
  closeOnBackdrop?: boolean;
  /**
   * Elemento que recebe o foco ao abrir. Padrão: o elemento com `data-autofocus` e, na falta,
   * o foco nativo do `showModal()` (primeiro focável, em geral o Fechar).
   * `autoFocus` do React só age na montagem, por isso não serve aqui.
   */
  initialFocus?: RefObject<HTMLElement | null>;
}

export type DialogNativeProps = Omit<
  DialogHTMLAttributes<HTMLDialogElement>,
  'open' | 'title' | 'onClose' | 'onCancel' | 'aria-labelledby'
>;

interface DialogBaseProps extends DialogBehaviorProps, DialogNativeProps {
  part: 'modal' | 'drawer';
  rootClassName: string;
}

/** Casca compartilhada por Modal e Drawer: `<dialog>` + `showModal()` e as partes do core. */
export const DialogBase = forwardRef<HTMLDialogElement, DialogBaseProps>(function DialogBase(
  {
    part,
    rootClassName,
    open,
    onClose,
    title,
    footer,
    texts,
    closeOnBackdrop = true,
    initialFocus,
    className,
    children,
    onKeyDown,
    ...rest
  },
  ref,
) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  const onCloseRef = useRef(onClose);
  const initialFocusRef = useRef(initialFocus);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    openRef.current = open;
    onCloseRef.current = onClose;
    initialFocusRef.current = initialFocus;
  });

  const setRefs = useCallback(
    (node: HTMLDialogElement | null) => {
      dialogRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // `open` (prop) -> showModal()/close(), com foco inicial depois de abrir.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      const target =
        initialFocusRef.current?.current ?? dialog.querySelector<HTMLElement>('[data-autofocus]');
      target?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Esc (cancel) e fechamento nativo viram onClose; o estado segue com quem controla.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onCancel = (event: Event) => {
      event.preventDefault();
      onCloseRef.current();
    };
    const onNativeClose = () => {
      if (dialog.open) return;
      // Fechado pela prop (open=false) não é pedido do usuário.
      if (!openRef.current) return;
      onCloseRef.current();
      // O 2º Esc sem nova ativação do usuário fecha o dialog nativamente (cancel não cancelável).
      // Se quem controla manteve open=true, o dialog é reaberto: a prop manda.
      // Espera o React confirmar o setState do consumidor (open=false) antes de decidir.
      setTimeout(() => {
        if (openRef.current && !dialog.open && dialog.isConnected) {
          // Lido antes: o foco inicial do showModal() também dispara focusin.
          const last = lastFocusedRef.current;
          dialog.showModal();
          if (last?.isConnected && dialog.contains(last)) last.focus();
        }
      }, 50);
    };
    dialog.addEventListener('cancel', onCancel);
    // Último foco dentro do dialog: o reabrir devolve o foco a ele (senão iria ao 1º focável).
    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement) lastFocusedRef.current = event.target;
    };
    dialog.addEventListener('focusin', onFocusIn);
    // O atributo `open` é a fonte da verdade: o evento `close` é assíncrono e pode não disparar
    // com a aba oculta.
    const observer = new MutationObserver(onNativeClose);
    observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    return () => {
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('focusin', onFocusIn);
      observer.disconnect();
    };
  }, []);

  // Backdrop: pointerdown E click no próprio <dialog> (arrastar seleção de dentro para fora não fecha).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !closeOnBackdrop) return;
    let downOnDialog = false;
    const onDown = (event: Event) => {
      downOnDialog = event.target === dialog;
    };
    const onClick = (event: Event) => {
      if (downOnDialog && event.target === dialog) onCloseRef.current();
      downOnDialog = false;
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('click', onClick);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('click', onClick);
    };
  }, [closeOnBackdrop]);

  useScrollRegion(bodyRef, titleId);
  const handleKeyDown = useContainEscape(dialogRef, onKeyDown);

  return (
    <dialog
      {...rest}
      ref={setRefs}
      className={cx(rootClassName, className)}
      aria-labelledby={titleId}
      onKeyDown={handleKeyDown}
    >
      <header className={`eds-${part}-header`}>
        <h2 className={`eds-${part}-title`} id={titleId}>
          {title}
        </h2>
        <Button
          variant="ghost"
          iconOnly
          aria-label={mergeTexts({ close: 'Fechar' }, texts).close}
          onClick={() => onClose()}
        >
          <CloseGlyph />
        </Button>
      </header>
      <div ref={bodyRef} className={`eds-${part}-body`}>
        {children}
      </div>
      {footer ? <footer className={`eds-${part}-footer`}>{footer}</footer> : null}
    </dialog>
  );
});
