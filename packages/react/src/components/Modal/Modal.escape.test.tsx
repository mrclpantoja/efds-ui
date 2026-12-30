import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installDialogPolyfill } from '../../test-utils/dom-polyfills';
import { Modal } from '.';

let restore: () => void;
beforeEach(() => {
  restore = installDialogPolyfill();
});
afterEach(() => restore());

describe('Modal sobre painel de outra biblioteca', () => {
  it('o Esc passa pelos controles de dentro e para no diálogo, sem chegar ao documento', () => {
    const outside = vi.fn();
    const inside = vi.fn();
    const own = vi.fn();
    const onClose = vi.fn();
    document.addEventListener('keydown', outside);
    render(
      <Modal open onClose={onClose} title="Editar" onKeyDown={own}>
        <input aria-label="Nome" onKeyDown={inside} />
      </Modal>,
    );
    fireEvent.keyDown(screen.getByLabelText('Nome'), { key: 'Escape' });
    expect(inside).toHaveBeenCalledOnce();
    expect(own).toHaveBeenCalledOnce();
    expect(outside).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();

    // Clique numa área vazia do diálogo deixa o foco no body.
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(outside).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByLabelText('Nome'), { key: 'a' });
    expect(outside).toHaveBeenCalledOnce();
    document.removeEventListener('keydown', outside);
  });
});
