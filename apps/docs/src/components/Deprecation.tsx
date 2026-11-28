import type { ReactNode } from 'react';
import { Badge } from '@efds-ui/react';

/** Item da API marcado como depreciado (política em Começar > Políticas > Depreciação). */
export interface Deprecation {
  /** Versão em que foi depreciado (ex.: "1.3.0"). */
  since: string;
  /** O que usar no lugar (ex.: <code>tone</code>). */
  use?: ReactNode;
}

/**
 * Selo de item depreciado nas tabelas de API: o texto diz a situação e a versão, a cor só reforça.
 * A remoção acontece na próxima versão maior; itens removidos saem das tabelas e ficam no
 * CHANGELOG e no guia de migração.
 */
export function DeprecationBadge({ since, use }: Deprecation) {
  return (
    <>
      {' '}
      <Badge tone="danger" size="sm">
        Depreciado na {since}
      </Badge>
      {use ? <span className="eds-text-small docs-muted"> Use {use}.</span> : null}
    </>
  );
}
