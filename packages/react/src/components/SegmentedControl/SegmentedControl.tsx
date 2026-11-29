import { forwardRef, useId, type FieldsetHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { useControllable } from '../../internal/useControllable';

export type SegmentedControlSize = 'sm' | 'md';

export interface SegmentedControlOption {
  value: string;
  /** Texto do segmento. Com `icon` e `iconOnly`, vira texto oculto (nome acessível). */
  label: string;
  /** Ícone decorativo antes do texto. */
  icon?: ReactNode;
  /** Mostra só o ícone; o `label` continua como texto oculto. */
  iconOnly?: boolean;
  disabled?: boolean;
}

export interface SegmentedControlProps extends Omit<
  FieldsetHTMLAttributes<HTMLFieldSetElement>,
  'onChange' | 'defaultValue' | 'children' | 'name'
> {
  /** Nome do grupo (a `<legend>`), obrigatório. */
  legend: ReactNode;
  /** Esconde a legenda visualmente (o contexto já nomeia o grupo); ela segue lida. */
  hideLegend?: boolean;
  /** 2 a 4 opções; para mais, use Select ou Tabs. */
  options: readonly SegmentedControlOption[];
  /** Valor escolhido (controlado). */
  value?: string;
  /** Valor inicial (não controlado). Padrão: nenhum. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** `name` dos rádios (envio em formulário). Padrão: gerado. */
  name?: string;
  /** Padrão: `md`. */
  size?: SegmentedControlSize;
  /** Segmentos iguais ocupando a largura toda. */
  fill?: boolean;
  /**
   * Escolha obrigatória: `required` real em cada rádio, então o grupo entra na validação nativa do
   * formulário e no `useFormValidation`/`ErrorSummary`. Passe `name` para ler o erro por `errorOf(name)`.
   */
  required?: boolean;
  /** Marca os rádios com `aria-invalid="true"` (o texto do erro fica a cargo de quem o exibe, ligado por `aria-describedby`). */
  invalid?: boolean;
}

/**
 * Escolha única entre poucas opções, em faixa (Dia / Semana / Mês): rádios nativos dentro de
 * um `<fieldset>`; as setas, o Tab em grupo e o envio no formulário são do navegador.
 */
export const SegmentedControl = forwardRef<HTMLFieldSetElement, SegmentedControlProps>(
  function SegmentedControl(
    {
      legend,
      hideLegend = false,
      options,
      value: valueProp,
      defaultValue = '',
      onValueChange,
      name: nameProp,
      size = 'md',
      fill = false,
      required = false,
      invalid = false,
      className,
      ...rest
    },
    ref,
  ) {
    const generated = useId();
    const name = nameProp ?? generated;
    // Espalhado: o erro do grupo vale para cada rádio (mesma técnica do OptionCard).
    const ariaProps = {
      'aria-invalid': invalid || undefined,
      'aria-describedby': rest['aria-describedby'],
    };
    const [value, setValue] = useControllable<string>(valueProp, defaultValue, onValueChange);
    return (
      <fieldset
        {...rest}
        ref={ref}
        className={cx(
          'eds-segmented',
          size === 'sm' && 'eds-segmented-sm',
          fill && 'eds-segmented-fill',
          className,
        )}
      >
        <legend className={hideLegend ? 'eds-visually-hidden' : undefined}>{legend}</legend>
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              required={required || undefined}
              {...ariaProps}
              onChange={() => setValue(option.value)}
            />
            {option.icon}
            {option.icon && option.iconOnly ? (
              <span className="eds-visually-hidden">{option.label}</span>
            ) : (
              option.label
            )}
          </label>
        ))}
      </fieldset>
    );
  },
);
SegmentedControl.displayName = 'SegmentedControl';
