import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';

/** Ligação automática entre Field e o controle (privado ao pacote). */
export interface FieldContextValue {
  id?: string;
  labelId?: string;
  describedBy?: string;
  invalid: boolean;
  valid: boolean;
  required?: boolean;
}

const FieldKey: InjectionKey<ComputedRef<FieldContextValue>> = Symbol('eds-field');

export function provideField(value: ComputedRef<FieldContextValue>): void {
  provide(FieldKey, value);
}

export function useField(): ComputedRef<FieldContextValue> {
  return inject(
    FieldKey,
    computed(() => ({ invalid: false, valid: false })),
  );
}

export interface ControlOwn {
  id?: string;
  describedBy?: string;
  invalid?: boolean;
  valid?: boolean;
  required?: boolean;
  ariaInvalid?: unknown;
}

/** Une as props do controle com o que o Field ao redor fornece (mesma regra do React). */
export function useControlAttrs(own: () => ControlOwn, { useId = true } = {}) {
  const field = useField();
  return computed(() => {
    const o = own();
    const ctx = field.value;
    const invalid = o.invalid === true || ctx.invalid;
    const valid = !invalid && (o.valid === true || ctx.valid);
    const describedBy = [o.describedBy, ctx.describedBy].filter(Boolean).join(' ') || undefined;
    return {
      id: o.id ?? (useId ? ctx.id : undefined),
      'aria-describedby': describedBy,
      'aria-invalid': invalid ? 'true' : (o.ariaInvalid as string | undefined),
      required: o.required ?? ctx.required,
      'data-valid': valid ? '' : undefined,
    };
  });
}
