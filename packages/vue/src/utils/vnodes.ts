import { Comment, Fragment, Text, type VNode } from 'vue';

/** Primeiro nó "de verdade" de um slot (pula comentários, espaços e fragmentos vazios). */
export function firstVNode(nodes: VNode[] | undefined): VNode | undefined {
  for (const node of nodes ?? []) {
    if (node.type === Comment) continue;
    if (node.type === Text) {
      if (typeof node.children === 'string' && node.children.trim() === '') continue;
      return node;
    }
    if (node.type === Fragment) {
      const inner = firstVNode(node.children as VNode[] | undefined);
      if (inner) return inner;
      continue;
    }
    return node;
  }
  return undefined;
}

/** Junta ids de `aria-describedby`/`aria-labelledby`, sem repetir nem deixar vazio. */
export function joinIds(...ids: (string | undefined | false)[]): string | undefined {
  const list = ids.filter((id): id is string => typeof id === 'string' && id !== '');
  return list.length > 0 ? [...new Set(list.join(' ').split(/\s+/))].join(' ') : undefined;
}
