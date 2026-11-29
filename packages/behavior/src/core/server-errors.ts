/**
 * Erros de validação devolvidos pelo servidor (HTTP 422/400 com JSON): leitura dos formatos comuns
 * e pareamento com os campos do formulário. Funções puras, sem estado.
 *
 * Formatos lidos:
 * - Laravel: `{ message, errors: { campo: ["msg"] } }`
 * - ASP.NET ProblemDetails: `{ title, errors: { Campo: ["msg"] } }` (chave `""` ou `$` = geral)
 * - Spring: `{ errors: [{ field, defaultMessage }] }` (também `message`) ou `fieldErrors`
 */
export interface ServerFieldError {
  /** Nome do campo como o servidor mandou. */
  name: string;
  message: string;
}

export interface ServerErrors {
  fields: ServerFieldError[];
  /** Mensagens sem campo (modelo inteiro, erro geral). */
  general: string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

function messagesOf(value: unknown): string[] {
  if (typeof value === 'string') return text(value) ? [text(value)] : [];
  if (Array.isArray(value)) return value.flatMap(messagesOf);
  return [];
}

/** Nome comparável: `a.b`, `a[b]` e `A.B` valem o mesmo; `tags[]` vale `tags`. */
export function normalizeFieldName(name: string): string {
  return name
    .trim()
    .replace(/\[\]$/, '')
    .replace(/\]\[/g, '.')
    .replace(/\[/g, '.')
    .replace(/\]/g, '')
    .replace(/^\.+|\.+$/g, '')
    .toLowerCase();
}

/** Lê o corpo JSON; `null` se não tiver nenhum formato reconhecido. */
export function parseServerErrors(body: unknown): ServerErrors | null {
  if (!isRecord(body)) return null;
  const fields: ServerFieldError[] = [];
  const general: string[] = [];
  const push = (name: string, messages: string[]) => {
    const key = name.trim();
    if (key === '' || key === '$') general.push(...messages);
    else for (const message of messages) fields.push({ name: key, message });
  };

  const list = body.errors ?? body.fieldErrors;
  let recognized = false;
  if (isRecord(list)) {
    recognized = true;
    for (const [name, value] of Object.entries(list)) push(name, messagesOf(value));
  } else if (Array.isArray(list)) {
    recognized = true;
    for (const item of list) {
      if (typeof item === 'string') {
        general.push(...messagesOf(item));
      } else if (isRecord(item)) {
        const message = text(item.defaultMessage) || text(item.message) || text(item.error);
        const name = text(item.field) || text(item.name) || text(item.property);
        if (message) push(name, [message]);
      }
    }
  }
  // Sem erros por campo, o `message` (ou o `title`) é o aviso geral. Com eles, é só o resumo
  // genérico ("The given data was invalid."), que não vale repetir.
  if (fields.length === 0 && general.length === 0) {
    const message = text(body.message) || text(body.title) || text(body.detail);
    if (message) general.push(message);
    else if (!recognized) return null;
  }
  if (fields.length === 0 && general.length === 0) return null;
  return { fields, general };
}

/**
 * Controle de `form` que corresponde ao `name` do servidor (sem diferenciar caixa; `a.b` ≡ `a[b]`).
 * Prefere o controle visível; um `hidden` (valor ISO do DatePicker, id do upload) cai no campo
 * visível do mesmo componente, e sem ele devolve `null`.
 */
export function findControl(form: HTMLFormElement, name: string): HTMLElement | null {
  const wanted = normalizeFieldName(name);
  if (wanted === '') return null;
  let hidden: HTMLInputElement | null = null;
  for (const el of form.elements) {
    if (!(
      el instanceof HTMLInputElement ||
      el instanceof HTMLSelectElement ||
      el instanceof HTMLTextAreaElement
    ))
      continue;
    if (el.name === '' || normalizeFieldName(el.name) !== wanted) continue;
    if (el instanceof HTMLInputElement && (el.type === 'hidden' || el.type === 'submit')) {
      hidden ??= el;
      continue;
    }
    return el;
  }
  if (hidden) {
    const visible = hidden.parentElement?.querySelector<HTMLElement>(
      'input:not([type="hidden"]), select, textarea',
    );
    if (visible) return visible;
  }
  return null;
}
