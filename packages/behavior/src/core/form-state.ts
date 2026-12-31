/**
 * Registro mínimo dos formulários com a validação do efDS.ui ligada. Fica à parte para que a
 * confirmação declarativa saiba se um envio inválido será recusado sem importar a validação.
 */
const validating = new WeakSet<HTMLFormElement>();

export function markValidating(form: HTMLFormElement, on: boolean): void {
  if (on) validating.add(form);
  else validating.delete(form);
}

export const isValidating = (form: HTMLFormElement): boolean => validating.has(form);

/** Validade atual sem disparar `invalid` (sem efeito visível). */
export function isFormValid(form: HTMLFormElement): boolean {
  for (const el of Array.from(form.elements)) {
    const control = el as Partial<HTMLInputElement>;
    if (control.willValidate && control.validity && !control.validity.valid) return false;
  }
  return true;
}

/**
 * Há campo que só se recusa no envio (o `required` do editor de conteúdo, que não usa a validação
 * nativa)? Pergunta por um evento cancelável no formulário, sem depender do pacote do editor.
 */
export const isSubmitBlocked = (form: HTMLFormElement): boolean =>
  !form.dispatchEvent(new CustomEvent('efds:form-check', { cancelable: true }));
