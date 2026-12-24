/**
 * Pares de contraste mostrados na tabela de cores da documentação (e conferidos no teste). Dado puro.
 */

export interface ColorPair {
  /** Token sem o prefixo `--eds-`. */
  token: string;
  /** Token com que é comparado. */
  against: string;
  /** Mínimo WCAG: 4.5 para texto, 3 para limite de controle e foco. */
  min: 3 | 4.5;
  /** O que o par representa, em texto. */
  use: string;
}

/** Cores que mudam com o tema (e com o modo). */
export const THEME_PAIRS: readonly ColorPair[] = [
  {
    token: 'color-action-primary',
    against: 'color-text-on-action',
    min: 4.5,
    use: 'texto do botão',
  },
  {
    token: 'color-action-primary-hover',
    against: 'color-text-on-action',
    min: 4.5,
    use: 'texto do botão em hover',
  },
  {
    token: 'color-action-primary-active',
    against: 'color-text-on-action',
    min: 4.5,
    use: 'texto do botão pressionado',
  },
  {
    token: 'color-action-primary-subtle',
    against: 'color-action-primary',
    min: 4.5,
    use: 'ação escrita sobre o realce',
  },
  { token: 'color-focus-ring', against: 'color-bg-page', min: 3, use: 'anel de foco na página' },
];

/** Cores iguais em todos os temas (mudam só com o modo). */
export const MODE_PAIRS: readonly ColorPair[] = [
  {
    token: 'color-text-primary',
    against: 'color-bg-surface',
    min: 4.5,
    use: 'texto na superfície',
  },
  {
    token: 'color-text-secondary',
    against: 'color-bg-surface',
    min: 4.5,
    use: 'texto na superfície',
  },
  { token: 'color-text-muted', against: 'color-bg-subtle', min: 4.5, use: 'texto na área sutil' },
  { token: 'color-border-strong', against: 'color-bg-surface', min: 3, use: 'borda de campo' },
  {
    token: 'color-action-danger',
    against: 'color-text-on-action',
    min: 4.5,
    use: 'texto do botão',
  },
  {
    token: 'color-status-info-text',
    against: 'color-status-info-subtle',
    min: 4.5,
    use: 'texto no fundo suave',
  },
  {
    token: 'color-status-success-text',
    against: 'color-status-success-subtle',
    min: 4.5,
    use: 'texto no fundo suave',
  },
  {
    token: 'color-status-warning-text',
    against: 'color-status-warning-subtle',
    min: 4.5,
    use: 'texto no fundo suave',
  },
  {
    token: 'color-status-danger-text',
    against: 'color-status-danger-subtle',
    min: 4.5,
    use: 'texto no fundo suave',
  },
];
