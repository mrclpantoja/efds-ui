/**
 * A página está de saída por decisão do sistema (sessão expirada): as proteções de saída
 * (alterações não salvas) ficam desligadas, senão o `beforeunload` prende a navegação a
 * `logoutUrl` num aviso do navegador. Marca em `<html>` para valer também para o React,
 * que não importa este módulo.
 */
const ATTR = 'data-eds-leaving';

export function markLeaving(doc: Document = document): void {
  doc.documentElement.setAttribute(ATTR, '');
}

export function isLeaving(doc: Document = document): boolean {
  return doc.documentElement.hasAttribute(ATTR);
}
