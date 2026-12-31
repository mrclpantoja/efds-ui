/**
 * Devolver o foco depois de um diálogo aberto a partir de um menu ou popover: o item que abriu pode
 * ter sido escondido (o `showModal()` fecha os popovers) ou removido. O foco vai então ao gatilho.
 */
import { safeMatches } from './dom';

/** `id` dos popovers em volta de `el`, do mais próximo ao mais externo. */
export function popoverChain(el: Element | null): string[] {
  const ids: string[] = [];
  let at = el?.closest<HTMLElement>('[popover]') ?? null;
  while (at) {
    if (at.id) ids.push(at.id);
    at = at.parentElement?.closest<HTMLElement>('[popover]') ?? null;
  }
  return ids;
}

const reachable = (el: HTMLElement): boolean => {
  const popover = el.closest<HTMLElement>('[popover]');
  return el.isConnected && (!popover || safeMatches(popover, ':popover-open'));
};

/** Foca `origin`; se não dá mais, o gatilho do popover que o continha (`popoverChain`). */
export function focusOrigin(origin: HTMLElement | null, popovers: readonly string[]): void {
  if (!origin) return;
  if (reachable(origin)) {
    origin.focus();
    return;
  }
  for (const id of popovers) {
    const triggers = origin.ownerDocument.querySelectorAll<HTMLElement>(
      `[popovertarget="${id.replace(/["\\]/g, '\\$&')}"]`,
    );
    const trigger = Array.from(triggers).find(
      (t) => reachable(t) && t.closest('[popover]')?.id !== id,
    );
    if (trigger) {
      trigger.focus();
      return;
    }
  }
}
