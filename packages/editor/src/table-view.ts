/**
 * Tabela dentro do editor: ganha o mesmo contêiner de rolagem do conteúdo exibido
 * (`.eds-prose-table`), para só ela rolar. Vale só na tela: o HTML salvo sai do esquema, sem ele.
 * Sem região nem parada de Tab: no texto editável, o próprio cursor rola a tabela.
 */
import { DOMSerializer, type Node as PMNode } from 'prosemirror-model';
import type { EditorView, NodeView } from 'prosemirror-view';

export function tableNodeView(node: PMNode, view: EditorView): NodeView {
  const doc = view.dom.ownerDocument;
  const box = doc.createElement('div');
  box.className = 'eds-prose-table';
  const rendered = DOMSerializer.renderSpec(doc, node.type.spec.toDOM!(node));
  const contentDOM = rendered.contentDOM!;
  box.append(rendered.dom);
  let current = node;
  return {
    dom: box,
    contentDOM,
    update(next) {
      // Legenda nova ou retirada: o ProseMirror desenha a tabela de novo.
      if (next.type !== current.type || next.attrs.caption !== current.attrs.caption) return false;
      current = next;
      return true;
    },
    ignoreMutation: (mutation) =>
      mutation.type !== 'selection' && !contentDOM.contains(mutation.target),
  };
}
