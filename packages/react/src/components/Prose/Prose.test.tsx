import { render, waitFor } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Prose } from '.';

const TABLE = '<table><tbody><tr><td>a</td></tr></tbody></table>';

/** O jsdom não tem layout: a tabela "transborda". */
function overflow() {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(900);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
}

afterEach(() => vi.restoreAllMocks());

describe('Prose', () => {
  it('com html, envolve a tabela e acompanha a troca do conteúdo', async () => {
    overflow();
    const ref = createRef<HTMLDivElement>();
    const { rerender, container } = render(
      <StrictMode>
        <Prose ref={ref} html={TABLE} texts={{ table: 'Preços' }} />
      </StrictMode>,
    );
    expect(ref.current).toHaveClass('eds-prose');
    const boxes = () => container.querySelectorAll('.eds-prose-table');
    expect(boxes()).toHaveLength(1);
    expect(boxes()[0]).toHaveAttribute('role', 'region');
    expect(boxes()[0]).toHaveAttribute('aria-label', 'Preços');
    rerender(
      <StrictMode>
        <Prose ref={ref} html={`<p>b</p>${TABLE}${TABLE}`} texts={{ table: 'Preços' }} />
      </StrictMode>,
    );
    await waitFor(() => expect(boxes()).toHaveLength(2));
  });

  it('com children não move nós: o React remove e troca a tabela sem erro', () => {
    overflow();
    const table = (
      <table>
        <tbody>
          <tr>
            <td>a</td>
          </tr>
        </tbody>
      </table>
    );
    const { rerender, container, unmount } = render(
      <Prose>
        {table}
        <div className="eds-prose-table">{table}</div>
      </Prose>,
    );
    const root = container.firstElementChild!;
    expect(root.firstElementChild?.tagName).toBe('TABLE');
    expect(root.querySelector('.eds-prose-table')).toHaveAttribute('tabindex', '0');
    rerender(
      <Prose>
        <p>fim</p>
      </Prose>,
    );
    expect(root.querySelector('table')).toBeNull();
    unmount();
  });
});
