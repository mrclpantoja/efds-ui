import { alert, confirm, prompt, type DialogOptions, type DialogTone } from '@efds-ui/behavior';

export type { DialogOptions, DialogTone };

export interface DialogApi {
  /** Aviso com um botão. Resolve quando fechado. */
  alert: (
    text: string,
    title?: string,
    tone?: DialogTone,
    options?: DialogOptions,
  ) => Promise<void>;
  /** Pergunta. Resolve `true` ao confirmar e `false` ao cancelar, Esc ou backdrop. */
  confirm: (
    text: string,
    title?: string,
    tone?: DialogTone,
    options?: DialogOptions,
  ) => Promise<boolean>;
  /** Pede um texto. Resolve a string ou `null` ao cancelar. */
  prompt: (
    text: string,
    defaultValue?: string,
    title?: string,
    options?: DialogOptions,
  ) => Promise<string | null>;
}

/** Diálogos rápidos (`alert`, `confirm`, `prompt` do behavior), sem provider. */
export function useDialog(): DialogApi {
  return { alert, confirm, prompt };
}
