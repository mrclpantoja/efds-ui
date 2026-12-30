/**
 * Esc dado dentro de um `<dialog>` não chega a quem ouve no `document`: um painel de outra biblioteca
 * (Base UI, Radix) por baixo fecharia junto, ou no lugar dele. Nada de `preventDefault()`: quem fecha
 * o diálogo é o navegador.
 */

const isEscape = (event: Event): boolean => (event as KeyboardEvent).key === 'Escape';

const isLoose = ({ target }: Event): boolean =>
  target === document.body || target === document.documentElement;

/**
 * Segura o Esc antes de qualquer outro ouvinte (captura na janela) enquanto `dialog` está aberto: o que
 * nasce dentro dele e o que nasce no `<body>`. Só serve a diálogos em que nenhum controle usa Esc, como
 * a paleta.
 */
export function holdEscape(dialog: HTMLDialogElement): () => void {
  const onKey = (event: Event) => {
    if (!isEscape(event) || !dialog.open) return;
    if (isLoose(event) || (event.target instanceof Node && dialog.contains(event.target))) {
      event.stopPropagation();
    }
  };
  window.addEventListener('keydown', onKey, true);
  return () => window.removeEventListener('keydown', onKey, true);
}

/**
 * Esc com o foco no `<body>` (o elemento focado saiu da tela) e um diálogo aberto: para no `<html>`, na
 * subida. Quem ouve na captura (balão, arraste) age antes e pode cancelar o fechamento.
 */
export function containLooseEscape(getDialog: () => HTMLDialogElement | null): () => void {
  const onKey = (event: Event) => {
    if (isEscape(event) && isLoose(event) && getDialog()?.open) event.stopPropagation();
  };
  const root = document.documentElement;
  root.addEventListener('keydown', onKey);
  return () => root.removeEventListener('keydown', onKey);
}

/**
 * Para diálogos com conteúdo próprio (Modal, Drawer): os controles de dentro (lista, calendário)
 * recebem o Esc primeiro e só então ele para no diálogo.
 */
export function containEscape(dialog: HTMLDialogElement): () => void {
  const release = containLooseEscape(() => dialog);
  const onKey = (event: Event) => {
    if (isEscape(event)) event.stopPropagation();
  };
  dialog.addEventListener('keydown', onKey);
  return () => {
    release();
    dialog.removeEventListener('keydown', onKey);
  };
}

/**
 * Diálogo aberto que impede a paleta de abrir por cima. Sem `overDialogs`, qualquer um; com ele, só os
 * que esperam uma resposta (`alertdialog`) ou bloqueiam a página (PageLoader).
 */
export function dialogBlocking(own: Element | null, overDialogs: boolean): Element | null {
  const selector = overDialogs
    ? 'dialog[open][role="alertdialog"], dialog[open].eds-alert-dialog, dialog[open].eds-page-loader'
    : 'dialog[open]';
  const found = Array.from((own?.ownerDocument ?? document).querySelectorAll(selector));
  return found.find((dialog) => dialog !== own) ?? null;
}
