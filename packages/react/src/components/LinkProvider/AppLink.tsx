import {
  createElement,
  forwardRef,
  useContext,
  type AnchorHTMLAttributes,
  type MouseEvent,
} from 'react';
import { LinkContext } from './LinkProvider';
import { isRoutable } from './routable';

/** `<a>` dos componentes: usa o link do roteador quando há `<LinkProvider>` e ele se aplica. */
export const AppLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(
  function AppLink(props, ref) {
    const { component, navigate } = useContext(LinkContext);
    const routed = isRoutable(props);
    if (routed && component) return createElement(component, { ...props, ref });
    if (!routed || !navigate) return createElement('a', { ...props, ref });
    return createElement('a', {
      ...props,
      ref,
      onClick: (event: MouseEvent<HTMLAnchorElement>) => {
        props.onClick?.(event);
        // Nova aba, janela e menu de contexto continuam do navegador.
        const plain =
          event.button === 0 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey;
        if (event.defaultPrevented || !plain) return;
        event.preventDefault();
        navigate(props.href as string);
      },
    });
  },
);
AppLink.displayName = 'AppLink';
