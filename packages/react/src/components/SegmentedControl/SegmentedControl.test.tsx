import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ErrorSummary } from '../ErrorSummary';
import { useFormValidation } from '../FormValidation';
import { SegmentedControl } from '.';

const options = [
  { value: 'dia', label: 'Dia' },
  { value: 'semana', label: 'Semana' },
  { value: 'mes', label: 'Mês', disabled: true },
];

describe('SegmentedControl', () => {
  it('fieldset com legenda e rádios nativos', () => {
    render(
      <SegmentedControl legend="Período" options={options} defaultValue="dia" size="sm" fill />,
    );
    const group = screen.getByRole('group', { name: 'Período' });
    expect(group).toHaveClass('eds-segmented', 'eds-segmented-sm', 'eds-segmented-fill');
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'Dia' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Mês' })).toBeDisabled();
    const names = new Set(screen.getAllByRole('radio').map((r) => r.getAttribute('name')));
    expect(names.size).toBe(1);
  });

  it('não controlado: clique e setas trocam e avisam', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(
      <SegmentedControl
        legend="Período"
        options={options}
        defaultValue="dia"
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole('radio', { name: 'Semana' }));
    expect(onValueChange).toHaveBeenCalledWith('semana');
    expect(screen.getByRole('radio', { name: 'Semana' })).toBeChecked();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Dia' })).toBeChecked();
  });

  it('controlado', async () => {
    function Harness() {
      const [v, setV] = useState('dia');
      return <SegmentedControl legend="P" options={options} value={v} onValueChange={setV} />;
    }
    render(<Harness />);
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Semana' }));
    expect(screen.getByRole('radio', { name: 'Semana' })).toBeChecked();
  });

  it('legenda escondida e ícone sem texto visível', () => {
    render(
      <SegmentedControl
        legend="Visualização"
        hideLegend
        options={[{ value: 'l', label: 'Lista', icon: <svg data-testid="i" />, iconOnly: true }]}
      />,
    );
    expect(screen.getByText('Visualização')).toHaveClass('eds-visually-hidden');
    expect(screen.getByRole('radio', { name: 'Lista' })).toBeInTheDocument();
    expect(screen.getByText('Lista')).toHaveClass('eds-visually-hidden');
  });

  it('required vai para cada rádio e o formulário recusa o envio vazio', async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="f">
        <SegmentedControl legend="Período" name="periodo" options={options} required />
      </form>,
    );
    const radios = screen.getAllByRole('radio');
    for (const r of radios) expect(r).toBeRequired();
    const form = screen.getByRole('form', { name: 'f' }) as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    await user.click(screen.getByRole('radio', { name: 'Dia' }));
    expect(form.checkValidity()).toBe(true);
  });

  it('invalid marca aria-invalid nos rádios', () => {
    render(<SegmentedControl legend="Período" options={options} invalid />);
    for (const r of screen.getAllByRole('radio')) expect(r).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('SegmentedControl na validação do formulário', () => {
  it('required entra no useFormValidation e no ErrorSummary', async () => {
    const user = userEvent.setup();
    const onInvalid = vi.fn();
    function Form() {
      const { formProps, errorOf, summaryProps } = useFormValidation({ onInvalid });
      return (
        <form {...formProps} aria-label="Agenda">
          <ErrorSummary {...summaryProps} />
          <SegmentedControl
            legend="Período"
            name="periodo"
            options={options}
            required
            invalid={errorOf('periodo') !== undefined}
          />
          <button type="submit">Enviar</button>
        </form>
      );
    }
    render(<Form />);
    await user.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(onInvalid).toHaveBeenCalledTimes(1);
    expect(onInvalid.mock.calls[0]![0][0]).toMatchObject({ name: 'periodo' });
    expect(screen.getAllByRole('radio')[0]).toHaveAttribute('aria-invalid', 'true');
  });
});
