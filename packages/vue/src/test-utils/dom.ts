/**
 * Polyfills mínimos, só para testes: o jsdom não implementa `showModal()` nem a Popover API.
 * `showModal`/`close` emulam o atributo `open` e o evento `close`; `showPopover`/`hidePopover`
 * emulam `:popover-open` e o evento `toggle`.
 */
export function installDomPolyfills(): void {
  const dialog = HTMLDialogElement.prototype;
  dialog.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  dialog.close = function close(this: HTMLDialogElement, returnValue?: string) {
    if (!this.open) return;
    if (returnValue !== undefined) this.returnValue = returnValue;
    this.removeAttribute('open');
    queueMicrotask(() => this.dispatchEvent(new Event('close')));
  };

  const open = new WeakSet<Element>();
  const toggle = (el: Element, newState: 'open' | 'closed') => {
    el.dispatchEvent(Object.assign(new Event('toggle'), { newState, oldState: 'closed' }));
  };
  const proto = HTMLElement.prototype as HTMLElement & {
    showPopover?: () => void;
    hidePopover?: () => void;
  };
  proto.showPopover = function showPopover(this: HTMLElement) {
    open.add(this);
    toggle(this, 'open');
  };
  proto.hidePopover = function hidePopover(this: HTMLElement) {
    open.delete(this);
    toggle(this, 'closed');
  };
  const matches = Element.prototype.matches;
  Element.prototype.matches = function patched(this: Element, selector: string): boolean {
    if (selector === ':popover-open') return open.has(this);
    return matches.call(this, selector);
  } as typeof Element.prototype.matches;
}

/** Espera microtarefas e o ciclo de renderização do Vue. */
export async function settle(): Promise<void> {
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}
