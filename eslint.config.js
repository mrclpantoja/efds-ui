import edsConfig from '@efds-ui/eslint-config';

// `.wt-release/` é um worktree de outra sessão (cópia do repositório): o lint não o varre.
export default [{ ignores: ['.wt-release/**'] }, ...edsConfig];
