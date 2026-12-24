import { Stack } from '@efds-ui/react';
import changelog from '../../../../../CHANGELOG.md?raw';
import { renderMarkdown } from '../../lib/markdown';
import { REPOSITORY_URL } from '../../site';

const blocks = renderMarkdown(changelog);

export default function Novidades() {
  return (
    <>
      <p className="eds-text-body-lg">
        O que mudou em cada versão, a partir do mesmo CHANGELOG do repositório. Os pacotes saem
        juntos, com o mesmo número; veja também as{' '}
        <a href={`${REPOSITORY_URL}/releases`}>Releases no GitHub</a>.
      </p>
      <Stack gap={3}>{blocks}</Stack>
    </>
  );
}
