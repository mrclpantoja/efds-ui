/**
 * Entrada `@efds-ui/behavior/debug`: modo de diagnóstico para desenvolvimento. `debug()` varre o
 * DOM e avisa no console (em pt-BR) atributos `data-eds-*` desconhecidos, ids inexistentes,
 * valores fora do conjunto aceito e alguns erros de markup. Não faz parte do `init`.
 */
export { debug, watchDebug } from './debug/debug';
export type { DebugIssue, DebugIssueCode, DebugOptions } from './debug/debug';
export { ATTRIBUTES, ATTRIBUTE_MAP } from './debug/registry';
export type { AttributeSpec } from './debug/registry';
