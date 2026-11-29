import { defineComponent, h, type PropType } from 'vue';
import { cx } from '../utils/cx';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Botão (`<button class="eds-button">`), ou `<a>` com a aparência de botão quando há `href`.
 * Só ícone (`iconOnly`) exige `aria-label` (ou `aria-labelledby`): sem ele, o console avisa.
 * `loading`: `aria-busy`, spinner do core e clique/Enter/Espaço ignorados; o botão segue focável.
 */
export const Button = defineComponent({
  name: 'EdsButton',
  props: {
    /** Hierarquia da ação. Padrão: `secondary`. */
    variant: { type: String as PropType<ButtonVariant>, default: 'secondary' },
    /** Padrão: `md`. */
    size: { type: String as PropType<ButtonSize>, default: 'md' },
    loading: { type: Boolean, default: false },
    iconOnly: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    /** Com `href`, renderiza `<a>`. */
    href: { type: String, default: undefined },
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
  },
  emits: { click: (_event: MouseEvent) => true },
  setup(props, { slots, emit, attrs }) {
    if (props.iconOnly && !attrs['aria-label'] && !attrs['aria-labelledby']) {
      console.warn('[efDS.ui] <Button iconOnly> exige aria-label (ou aria-labelledby).');
    }
    return () => {
      const isLink = props.href !== undefined;
      const blocked = props.loading || (isLink && props.disabled);
      const onClick = (event: MouseEvent) => {
        if (blocked) {
          event.preventDefault();
          return;
        }
        emit('click', event);
      };
      const onKeydown = (event: KeyboardEvent) => {
        if (blocked && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
      };
      return h(
        isLink ? 'a' : 'button',
        {
          class: cx(
            'eds-button',
            `eds-button-${props.variant}`,
            props.size !== 'md' && `eds-button-${props.size}`,
            props.iconOnly && 'eds-button-icon',
          ),
          ...(isLink
            ? {
                href: props.href,
                'aria-disabled': props.disabled || undefined,
                tabindex: props.disabled ? -1 : undefined,
              }
            : { type: props.type, disabled: props.disabled }),
          'aria-busy': props.loading || undefined,
          onClick,
          onKeydown,
        },
        slots.default?.(),
      );
    };
  },
});
