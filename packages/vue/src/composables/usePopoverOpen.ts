import { onMounted, watch, type Ref } from 'vue';

/**
 * Liga `v-model:open` a um elemento com a Popover API: o modelo abre e fecha o popover, e o evento
 * `toggle` (clique fora, Esc, item do menu) devolve o estado ao modelo.
 */
export function usePopoverOpen(
  el: Ref<HTMLElement | null | undefined>,
  open: () => boolean | undefined,
  onChange: (open: boolean) => void,
): void {
  const apply = (wanted: boolean) => {
    const node = el.value;
    if (!node || typeof node.showPopover !== 'function') return;
    const shown = node.matches(':popover-open');
    try {
      if (wanted && !shown) node.showPopover();
      else if (!wanted && shown) node.hidePopover();
    } catch {
      /* já no estado pedido */
    }
  };
  onMounted(() => {
    const node = el.value;
    if (!node) return;
    node.addEventListener('toggle', (event) => {
      onChange((event as ToggleEvent).newState === 'open');
    });
    if (open()) apply(true);
  });
  watch(open, (wanted) => {
    if (wanted !== undefined) apply(wanted);
  });
}
