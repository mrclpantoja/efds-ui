import { toast, type ToastOptions } from '@efds-ui/behavior';

export type { ToastOptions };

export interface ToastApi {
  /** Mostra um aviso e devolve o id (use com `close`). */
  show: (options: ToastOptions) => number;
  /** Fecha um aviso pelo id. */
  close: (id: number) => void;
  /** Fecha todos os avisos. */
  closeAll: () => void;
}

/**
 * Avisos transitórios (`toast` do behavior). A região `aria-live` é criada pelo behavior no
 * primeiro uso; não precisa de provider.
 */
export function useToast(): ToastApi {
  return {
    show: (options) => toast(options),
    close: (id) => toast.close(id),
    closeAll: () => toast.closeAll(),
  };
}
