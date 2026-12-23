/**
 * Modo de diagnóstico: varre o DOM e avisa o que falha em silêncio (atributo `data-eds-*`
 * digitado errado, id inexistente, valor fora do conjunto aceito, markup que quebra a
 * acessibilidade). Só para desenvolvimento: não entra no `init`.
 */
import { ATTRIBUTE_MAP, ATTRIBUTES, type AttributeSpec } from './registry';

export type DebugIssueCode = 'unknown-attribute' | 'missing-target' | 'invalid-value' | 'markup';

export interface DebugIssue {
  code: DebugIssueCode;
  /** Mensagem em pt-BR, já com a descrição do elemento. */
  message: string;
  element: Element;
  /** Atributo envolvido, quando há. */
  attribute?: string;
  /** Valor do atributo, quando há. */
  value?: string;
  /** Correção sugerida (nome ou valor mais parecido). */
  suggestion?: string;
}

export interface DebugOptions {
  /** Escreve no console (padrão: sim). `false` só devolve a lista. */
  log?: boolean;
}

const PREFIX = 'data-eds-';

/** `<button#salvar.eds-button>`: o elemento, para a mensagem. */
export function describe(el: Element): string {
  const id = el.id ? `#${el.id}` : '';
  const classes = Array.from(el.classList)
    .slice(0, 2)
    .map((c) => `.${c}`)
    .join('');
  return `<${el.localName}${id}${classes}>`;
}

/** Distância de edição com transposição (Damerau, "optimal string alignment"). */
export function distance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) => {
    const row = new Array<number>(cols).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j < cols; j += 1) (d[0] as number[])[j] = j;
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const row = d[i] as number[];
      const prev = d[i - 1] as number[];
      let best = Math.min(
        (prev[j] as number) + 1,
        (row[j - 1] as number) + 1,
        (prev[j - 1] as number) + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, ((d[i - 2] as number[])[j - 2] as number) + 1);
      }
      row[j] = best;
    }
  }
  return (d[rows - 1] as number[])[cols - 1] as number;
}

/** O candidato mais parecido com `input` (distância pequena em relação ao tamanho), ou `undefined`. */
export function closest(input: string, candidates: Iterable<string>): string | undefined {
  const limit = input.length > 14 ? 3 : 2;
  let best: string | undefined;
  let bestDistance = Infinity;
  for (const candidate of candidates) {
    const dist = distance(input, candidate);
    if (dist < bestDistance || (dist === bestDistance && best !== undefined && candidate < best)) {
      best = candidate;
      bestDistance = dist;
    }
  }
  return best !== undefined && bestDistance <= limit && bestDistance < input.length
    ? best
    : undefined;
}

const NAMES = ATTRIBUTES.map((a) => a.name);

function isHidden(el: Element): boolean {
  return el.closest('[hidden], template') !== null;
}

function findById(el: Element, id: string): Element | null {
  const root = el.getRootNode() as Partial<Document>;
  return (
    (typeof root.getElementById === 'function' ? root.getElementById(id) : null) ??
    el.ownerDocument.getElementById(id)
  );
}

function checkAttribute(el: Element, name: string, value: string, out: DebugIssue[]): void {
  const where = describe(el);
  const known = ATTRIBUTE_MAP.get(name);

  if (!known) {
    const suggestion = closest(name, NAMES);
    out.push({
      code: 'unknown-attribute',
      attribute: name,
      value,
      suggestion,
      element: el,
      message: `${where}: atributo "${name}" desconhecido${
        suggestion ? `. Você quis dizer "${suggestion}"?` : '.'
      }`,
    });
    return;
  }
  checkValue(el, effective(el, known), value, where, out);
}

/** As regras de valor do atributo neste elemento (um contexto troca as do topo). */
function effective(el: Element, spec: AttributeSpec): AttributeSpec {
  const context = spec.contexts?.find((c) => el.matches(c.when));
  if (!context) return spec;
  const { name, component, description } = spec;
  return { name, component, description, ...context.rules };
}

function checkValue(
  el: Element,
  spec: AttributeSpec,
  value: string,
  where: string,
  out: DebugIssue[],
): void {
  const { name } = spec;
  const trimmed = value.trim();

  if (spec.boolean && !['', 'true', 'false'].includes(trimmed)) {
    out.push({
      code: 'invalid-value',
      attribute: name,
      value,
      suggestion: 'false',
      element: el,
      message: `${where}: ${name}="${value}" liga o recurso (só "false" desliga). Use o atributo sem valor para ligar e ="false" ou remova-o para desligar.`,
    });
  }

  if (spec.values && (trimmed !== '' || !spec.values.includes(''))) {
    const accepted = spec.values;
    const items = spec.list ? trimmed.split(/[\s,]+/).filter(Boolean) : [trimmed];
    const lower = (s: string) => s.toLowerCase();
    for (const item of items) {
      if (accepted.includes(item)) continue;
      const suggestion = closest(
        lower(item),
        accepted.filter((v) => v !== ''),
      );
      out.push({
        code: 'invalid-value',
        attribute: name,
        value: item,
        suggestion,
        element: el,
        message: `${where}: ${name}="${item}" não é um valor aceito (${accepted
          .filter((v) => v !== '')
          .join(', ')})${suggestion ? `. Você quis dizer "${suggestion}"?` : '.'}`,
      });
    }
  }

  if (spec.number && trimmed !== '' && Number.isNaN(Number(trimmed))) {
    out.push({
      code: 'invalid-value',
      attribute: name,
      value,
      element: el,
      message: `${where}: ${name}="${value}" deveria ser um número.`,
    });
  }

  if (spec.json && trimmed !== '') {
    try {
      JSON.parse(trimmed);
    } catch {
      out.push({
        code: 'invalid-value',
        attribute: name,
        value,
        element: el,
        message: `${where}: ${name} não é um JSON válido.`,
      });
    }
  }

  if (spec.ref && trimmed !== '') checkTarget(el, spec, trimmed, where, out);
}

function checkTarget(
  el: Element,
  spec: AttributeSpec,
  value: string,
  where: string,
  out: DebugIssue[],
): void {
  const { name } = spec;
  let target: Element | null;
  if (spec.ref === 'selector') {
    try {
      target = el.ownerDocument.querySelector(value);
    } catch {
      out.push({
        code: 'invalid-value',
        attribute: name,
        value,
        element: el,
        message: `${where}: ${name}="${value}" não é um seletor CSS válido.`,
      });
      return;
    }
  } else {
    target = findById(el, value);
  }
  if (!target) {
    out.push({
      code: 'missing-target',
      attribute: name,
      value,
      element: el,
      message:
        spec.ref === 'selector'
          ? `${where}: ${name}="${value}" não encontra nenhum elemento.`
          : `${where}: ${name}="${value}" aponta para um id que não existe no documento.`,
    });
    return;
  }
  const tag = spec.refTag;
  if (tag && !target.matches(tag) && target.querySelector(tag) === null) {
    out.push({
      code: 'missing-target',
      attribute: name,
      value,
      element: el,
      message: `${where}: ${name}="${value}" aponta para ${describe(target)}, que não é (nem contém) <${tag}>.`,
    });
  }
}

const hasName = (el: Element): boolean =>
  el.hasAttribute('aria-label') ||
  el.hasAttribute('aria-labelledby') ||
  (el.getAttribute('title') ?? '').trim() !== '' ||
  (el.textContent ?? '').trim() !== '' ||
  el.querySelector('img[alt]:not([alt=""]), svg[aria-label], svg title') !== null;

function checkMarkup(el: Element, out: DebugIssue[]): void {
  const where = describe(el);

  if (el.matches('dialog.eds-modal, dialog.eds-drawer')) {
    const labelled = el.getAttribute('aria-labelledby');
    const ids = (labelled ?? '').split(/\s+/).filter(Boolean);
    const resolved = ids.some((id) => findById(el, id) !== null);
    if (!resolved && !(el.getAttribute('aria-label') ?? '').trim()) {
      out.push({
        code: 'markup',
        element: el,
        message: `${where}: o diálogo precisa de nome acessível. Use aria-labelledby com o id do título${
          labelled ? ` (os ids "${labelled}" não existem)` : ''
        } ou aria-label.`,
      });
    }
  }

  if (el.matches('button.eds-button-icon, a.eds-button-icon') && !hasName(el)) {
    out.push({
      code: 'markup',
      element: el,
      message: `${where}: botão só com ícone sem nome acessível. Acrescente aria-label (ou texto em .eds-visually-hidden).`,
    });
  }

  if (
    el.matches('table.eds-table:not([data-eds-table-merge])') &&
    el.querySelector('tbody [rowspan]:not([rowspan="1"])') &&
    (el.querySelector('.eds-table-sort, [data-eds-column-filter]') ||
      (el.id !== '' &&
        el.ownerDocument.querySelector(
          ['data-eds-table-filter', 'data-eds-export-target']
            .map((name) => `[${name}="${CSS.escape(el.id)}"]`)
            .join(','),
        )))
  ) {
    out.push({
      code: 'markup',
      element: el,
      message: `${where}: tabela com rowspan no corpo e busca, ordenação ou exportação. Acrescente data-eds-table-merge, senão as colunas são lidas na posição errada.`,
    });
  }

  if (el.matches('input.eds-input, select.eds-select, textarea.eds-textarea')) {
    const field = el as HTMLInputElement;
    const type = field.type;
    const skip = ['hidden', 'submit', 'button', 'reset', 'image'].includes(type);
    const labels = field.labels?.length ?? 0;
    if (
      !skip &&
      labels === 0 &&
      !el.hasAttribute('aria-label') &&
      !el.hasAttribute('aria-labelledby') &&
      !(el.getAttribute('title') ?? '').trim()
    ) {
      out.push({
        code: 'markup',
        element: el,
        message: `${where}: campo sem rótulo. Use <label for="id"> (ou aria-label).`,
      });
    }
  }
}

/** Já avisados no console: um aviso por problema, mesmo em várias varreduras. */
const warned = new WeakMap<Element, Set<string>>();

function keyOf(issue: DebugIssue): string {
  return `${issue.code}|${issue.attribute ?? ''}|${issue.value ?? ''}|${issue.message}`;
}

/** Varre `root` e devolve os problemas (todos); no console só os que ainda não foram avisados. */
export function debug(root: ParentNode = document, options: DebugOptions = {}): DebugIssue[] {
  const elements: Element[] = [];
  if (root instanceof Element) elements.push(root);
  elements.push(...Array.from(root.querySelectorAll('*')));

  const issues: DebugIssue[] = [];
  for (const el of elements) {
    if (el.localName === 'template' || el.closest('template')) continue;
    for (const attr of Array.from(el.attributes)) {
      if (!attr.name.startsWith(PREFIX) || attr.name === PREFIX) continue;
      checkAttribute(el, attr.name, attr.value, issues);
    }
    if (!isHidden(el) || el.matches('dialog')) checkMarkup(el, issues);
  }

  if (options.log !== false) {
    const fresh = issues.filter((issue) => {
      const seen = warned.get(issue.element) ?? new Set<string>();
      const key = keyOf(issue);
      if (seen.has(key)) return false;
      seen.add(key);
      warned.set(issue.element, seen);
      return true;
    });
    if (fresh.length > 0) {
      console.groupCollapsed(`[efDS.ui] ${fresh.length} problema(s) encontrado(s) no HTML`);
      for (const issue of fresh) console.warn(issue.message, issue.element);
      console.groupEnd();
    }
  }
  return issues;
}

/**
 * Como `debug`, mas continua olhando: roda de novo (com atraso) a cada mudança no DOM de `root`.
 * Devolve a função que para.
 */
export function watchDebug(root: ParentNode = document, options: DebugOptions = {}): () => void {
  const target: Node = root instanceof Document ? root.documentElement : (root as unknown as Node);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    timer = undefined;
    debug(root, options);
  };
  const observer = new MutationObserver(() => {
    if (timer === undefined) timer = setTimeout(run, 150);
  });
  observer.observe(target, { subtree: true, childList: true, attributes: true });
  run();
  return () => {
    observer.disconnect();
    if (timer !== undefined) clearTimeout(timer);
  };
}
