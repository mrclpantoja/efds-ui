import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Wizard } from './Wizard';

const steps = [
  {
    title: 'Dados',
    content: (
      <>
        <label htmlFor="nome">Nome</label>
        <input id="nome" name="nome" required />
      </>
    ),
  },
  {
    title: 'Endereço',
    content: (
      <>
        <label htmlFor="rua">Rua</label>
        <input id="rua" name="rua" required />
      </>
    ),
  },
  { title: 'Confirmação', content: <p>Revise.</p> },
];

const items = () => Array.from(document.querySelectorAll<HTMLElement>('.eds-stepper-item'));

describe('Wizard', () => {
  it('mostra só o painel atual, com o stepper e os botões', () => {
    render(<Wizard aria-label="Etapas do cadastro" steps={steps} />);
    expect(screen.getByRole('list', { name: 'Etapas do cadastro' })).toHaveClass('eds-stepper');
    expect(screen.getByLabelText('Nome')).toBeVisible();
    expect(
      document.getElementById(screen.getByLabelText('Rua').id)?.closest('section'),
    ).toHaveAttribute('hidden');
    expect(screen.getByRole('button', { name: 'Avançar' })).toBeInTheDocument();
    expect(items()[0]).toHaveAttribute('aria-current', 'step');
  });

  it('título do painel em h3 por padrão e no nível de headingLevel', () => {
    const { unmount } = render(<Wizard aria-label="Etapas" steps={steps} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Dados' })).toHaveClass('eds-text-h4');
    unmount();
    render(<Wizard aria-label="Etapas" steps={steps} headingLevel={2} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Dados' })).toHaveClass('eds-text-h4');
    expect(screen.getByRole('region', { name: 'Dados' })).toBeInTheDocument();
  });

  it('não avança com campo inválido', async () => {
    const user = userEvent.setup();
    const onStepChange = vi.fn();
    render(<Wizard aria-label="E" steps={steps} onStepChange={onStepChange} />);
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(onStepChange).not.toHaveBeenCalled();
    expect(items()[0]).toHaveAttribute('data-state', 'current');
  });

  it('campo inválido ganha erro visível, aria-invalid e foco; some ao ficar válido', async () => {
    const user = userEvent.setup();
    render(<Wizard aria-label="E" steps={steps} />);
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    const nome = screen.getByLabelText('Nome');
    expect(nome).toHaveAttribute('aria-invalid', 'true');
    expect(nome).toHaveFocus();
    const err = document.getElementById(nome.getAttribute('aria-describedby') ?? '');
    expect(err).toHaveClass('eds-error');
    expect(err?.textContent).not.toBe('');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(document.querySelectorAll('.eds-error')).toHaveLength(1);
    await user.type(nome, 'M');
    expect(nome).not.toHaveAttribute('aria-invalid');
    expect(document.querySelector('.eds-error')).toBeNull();
  });

  it('usa data-eds-error-message como mensagem', async () => {
    const user = userEvent.setup();
    render(
      <Wizard
        aria-label="E"
        steps={[
          {
            title: 'Dados',
            content: <input aria-label="Nome" required data-eds-error-message="Informe o nome." />,
          },
          { title: 'Fim', content: <p>ok</p> },
        ]}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(document.querySelector('.eds-error')).toHaveTextContent('Informe o nome.');
  });

  it('avança, foca o título, anuncia e marca a anterior como concluída', async () => {
    const user = userEvent.setup();
    const onStepChange = vi.fn();
    render(<Wizard aria-label="E" steps={steps} onStepChange={onStepChange} />);
    await user.type(screen.getByLabelText('Nome'), 'Maria Exemplo');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(onStepChange).toHaveBeenCalledWith(1, 0);
    expect(screen.getByRole('heading', { name: 'Endereço' })).toHaveFocus();
    expect(
      screen.getAllByRole('status').some((s) => s.textContent === 'Etapa 2 de 3: Endereço.'),
    ).toBe(true);
    expect(items()[0]).toHaveAttribute('data-state', 'done');
    expect(items()[1]).toHaveAttribute('data-state', 'current');
    expect(items()[1]?.querySelector('.eds-stepper-summary')).toHaveTextContent('Etapa 2 de 3');
  });

  it('Voltar e a etapa concluída voltam, preservando os valores', async () => {
    const user = userEvent.setup();
    render(<Wizard aria-label="E" steps={steps} />);
    await user.type(screen.getByLabelText('Nome'), 'Maria');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    await user.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByLabelText('Nome')).toHaveValue('Maria');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    await user.click(screen.getByRole('button', { name: /Dados/ }));
    expect(items()[0]).toHaveAttribute('data-state', 'current');
  });

  it('Enter avança; onBeforeStepChange pode cancelar', async () => {
    const user = userEvent.setup();
    const before = vi.fn(() => false);
    render(<Wizard aria-label="E" steps={steps} onBeforeStepChange={before} />);
    await user.type(screen.getByLabelText('Nome'), 'Maria{Enter}');
    expect(before).toHaveBeenCalledWith(0, 1);
    expect(items()[0]).toHaveAttribute('data-state', 'current');
  });

  it('validate extra impede o avanço', async () => {
    const user = userEvent.setup();
    const validate = vi.fn(() => false);
    render(<Wizard aria-label="E" steps={steps} validate={validate} />);
    await user.type(screen.getByLabelText('Nome'), 'Maria');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(validate).toHaveBeenCalled();
    expect(items()[0]).toHaveAttribute('data-state', 'current');
  });

  it('na última etapa Concluir valida tudo e chama onComplete com os dados', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Wizard aria-label="E" steps={steps} onComplete={onComplete} />);
    await user.type(screen.getByLabelText('Nome'), 'Maria');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    await user.type(screen.getByLabelText('Rua'), 'Rua das Flores');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(screen.queryByRole('button', { name: 'Avançar' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Concluir' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    const data = onComplete.mock.calls[0]?.[0] as FormData;
    expect(data.get('nome')).toBe('Maria');
    expect(data.get('rua')).toBe('Rua das Flores');
  });

  it('o envio final leva ao painel anterior que ficou inválido', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Wizard aria-label="E" steps={steps} onComplete={onComplete} />);
    await user.type(screen.getByLabelText('Nome'), 'Maria');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    await user.type(screen.getByLabelText('Rua'), 'Rua');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    fireEvent.change(screen.getByLabelText('Nome', { selector: 'input' }), {
      target: { value: '' },
    });
    await user.click(screen.getByRole('button', { name: 'Concluir' }));
    expect(onComplete).not.toHaveBeenCalled();
    expect(items()[0]).toHaveAttribute('data-state', 'current');
  });

  it('textos substituíveis', () => {
    render(<Wizard aria-label="E" steps={steps} texts={{ next: 'Next', back: 'Back' }} />);
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
  });
});

describe('Wizard: etapa controlada', () => {
  it('step manda; Avançar só avisa onStepChange', async () => {
    const user = userEvent.setup();
    const onStepChange = vi.fn();
    const { rerender } = render(
      <Wizard aria-label="E" steps={steps} step={0} onStepChange={onStepChange} />,
    );
    await user.type(screen.getByLabelText('Nome'), 'Fulana');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(onStepChange).toHaveBeenCalledWith(1, 0);
    expect(items()[0]).toHaveAttribute('data-state', 'current');
    rerender(<Wizard aria-label="E" steps={steps} step={1} onStepChange={onStepChange} />);
    expect(items()[1]).toHaveAttribute('data-state', 'current');
    expect(items()[0]).toHaveAttribute('data-state', 'done');
  });
});

describe('Wizard com errorSummary', () => {
  const group = () => document.querySelector('.eds-error-summary') as HTMLElement;
  const links = () =>
    Array.from(group().querySelectorAll('a')).map((a) => (a.textContent ?? '').split(':')[0]);

  it('lista os inválidos do painel, foca o resumo e leva ao campo pelo link', async () => {
    const user = userEvent.setup();
    render(<Wizard aria-label="E" steps={steps} errorSummary />);
    expect(group()).toHaveAttribute('hidden');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(group()).not.toHaveAttribute('hidden');
    expect(links()).toEqual(['Nome']);
    expect(group()).toHaveFocus();
    expect(screen.getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'true');
    await user.click(group().querySelector('a') as HTMLElement);
    expect(screen.getByLabelText('Nome')).toHaveFocus();
  });

  it('corrigir esconde o resumo e avançar segue sem ele', async () => {
    const user = userEvent.setup();
    render(<Wizard aria-label="E" steps={steps} errorSummary={{ headingLevel: 3 }} />);
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(group().querySelector('h3')).not.toBeNull();
    await user.type(screen.getByLabelText('Nome'), 'Ana');
    expect(group()).toHaveAttribute('hidden');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(screen.getByLabelText('Rua')).toBeVisible();
    expect(group()).toHaveAttribute('hidden');
  });

  it('sem a prop, o foco vai ao campo e não há resumo', async () => {
    const user = userEvent.setup();
    render(<Wizard aria-label="E" steps={steps} />);
    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    expect(document.querySelector('.eds-error-summary')).toBeNull();
    expect(screen.getByLabelText('Nome')).toHaveFocus();
  });
});
