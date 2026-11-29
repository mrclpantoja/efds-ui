import { init } from '@efds-ui/behavior';
import { nextTick, onBeforeUnmount, onMounted, watch, type Ref, type WatchSource } from 'vue';

/** Liga o comportamento do `@efds-ui/behavior` em `root` e devolve a limpeza. */
export type BehaviorInit = (root: ParentNode) => () => void;

/** Ouvinte de um evento `eds:<nome>`; recebe o `detail` e o evento original. */
export type EdsEventHandler<D = never> = (detail: D, event: CustomEvent<D>) => void;

export interface UseEdsBehaviorOptions {
  /**
   * Função que liga o comportamento. Padrão: `init` do behavior (liga tudo que houver no elemento).
   * Os componentes do pacote passam a função estreita (`initTabs`, `initDropdown`...), para o
   * bundler descartar o resto.
   */
  init?: BehaviorInit;
  /**
   * Ponte dos eventos `eds:*`: a chave é o nome sem o prefixo (`'tabs-change'`). O ouvinte fica no
   * próprio elemento (os eventos do behavior sobem pela árvore).
   */
  events?: Record<string, EdsEventHandler<never>>;
  /**
   * Quando muda, desliga o behavior e liga de novo no elemento atual (use quando o elemento é
   * recriado, por exemplo com `key`).
   */
  rebindOn?: WatchSource;
}

/**
 * Liga o `@efds-ui/behavior` no elemento quando o componente monta (`init(root)`) e o desliga
 * (`destroy()`) antes de desmontar. O behavior só enxerga `root` e o que aparecer dentro dele.
 */
export function useEdsBehavior(
  target: Ref<Element | null | undefined>,
  options: UseEdsBehaviorOptions = {},
): void {
  let stop: (() => void) | undefined;

  const bind = () => {
    const el = target.value;
    if (!el) return;
    const ac = new AbortController();
    for (const [name, handler] of Object.entries(options.events ?? {})) {
      el.addEventListener(
        `eds:${name}`,
        (event) =>
          (handler as EdsEventHandler<unknown>)(
            (event as CustomEvent).detail,
            event as CustomEvent,
          ),
        { signal: ac.signal },
      );
    }
    const destroy = (options.init ?? init)(el);
    stop = () => {
      ac.abort();
      destroy();
    };
  };
  const unbind = () => {
    stop?.();
    stop = undefined;
  };

  onMounted(bind);
  if (options.rebindOn) {
    watch(options.rebindOn, () => {
      unbind();
      void nextTick(bind);
    });
  }
  onBeforeUnmount(unbind);
}
