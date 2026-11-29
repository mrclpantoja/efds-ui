/** Só para testes: o jsdom não tem layout. A janela de 400 px e a linha de 40 px tornam a virtualização previsível. */
export const TEST_VIEWPORT = 400;
export const TEST_ROW = 40;

Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
  configurable: true,
  get(this: HTMLElement) {
    return this.classList.contains('eds-datagrid-viewport') ? TEST_VIEWPORT : 0;
  },
});
Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
  configurable: true,
  get(this: HTMLElement) {
    return this.classList.contains('eds-datagrid-viewport') ? 1000 : 0;
  },
});
const original = Element.prototype.getBoundingClientRect;
Element.prototype.getBoundingClientRect = function patched(this: Element): DOMRect {
  if (this.classList.contains('eds-datagrid-row')) {
    return { ...original.call(this), height: TEST_ROW } as DOMRect;
  }
  return original.call(this);
};
