# Publicação no npm

Os pacotes `@efds-ui/*` são publicados pelo GitHub Actions (`.github/workflows/publish.yml`), com **proveniência**: cada versão no npm traz um selo assinado que liga o pacote ao commit e ao build que o geraram. Não há token do npm guardado no GitHub; o npm confia no fluxo pela publicação confiável (OIDC).

## Configuração única no npm

Para cada um dos 9 pacotes (`core`, `themes`, `icons`, `react`, `behavior`, `editor`, `charts`, `datagrid`, `vue`), em npmjs.com > pacote > **Settings** > **Trusted Publisher** > **GitHub Actions**:

| Campo             | Valor         |
| ----------------- | ------------- |
| Organization/user | `mrclpantoja` |
| Repository        | `efds-ui`     |
| Workflow filename | `publish.yml` |
| Environment name  | `npm`         |

Em **Allowed actions**, marcar **Allow npm publish** (o fluxo publica direto com `npm publish`, sem 2FA no npm) e deixar **Allow npm dist-tag** desmarcado. A trava humana é a aprovação do environment `npm` no GitHub. Até 28/11/2026 (1.1.0) o fluxo enviava em etapas (`npm stage publish`) e cada versão esperava aprovação com 2FA em Staged Packages; a troca foi decisão do mantenedor.

Depois, na mesma página, em **Publishing access**, escolher "Require two-factor authentication and disallow bypass 2fa tokens" e salvar (Update Package Settings). A publicação confiável não usa token, então continua funcionando; a regra barra publicação manual ou por token.

## Pacote novo

O npm só aceita configurar o Trusted Publisher num pacote que já existe. A **primeira versão** de um pacote novo sai da máquina do mantenedor, com 2FA, antes da tag (o fluxo do Actions pula versões que já existem):

```powershell
pnpm --filter @efds-ui/<pacote> build
cd packages/<pacote>
pnpm publish --access public --no-git-checks
```

Use `pnpm publish` (não `npm publish`): ele troca `workspace:*` e `catalog:` pelas versões reais e aplica o `publishConfig.exports`. Depois, configure o Trusted Publisher e o "Require two-factor authentication" do pacote como acima; dali em diante ele sai pelo Actions. Essa primeira versão não tem selo de proveniência.

## Proteções no GitHub

- **Dois jobs**: `build` roda as verificações e empacota os tarballs sem nenhuma credencial; `publish` só baixa esses tarballs (artifact) e os envia. Só o `publish` tem `id-token: write` e usa o environment `npm`.
- **Environment `npm`**: exige aprovação do mantenedor (Settings > Environments > npm > Required reviewers) e só aceita deploy de tags `v*` e do `main` (o `main` é a simulação manual). O Trusted Publisher do npm aceita só esse repositório, esse workflow e esse environment: nada publica sem essa aprovação.
- **Rulesets**: "Tags de versão" impede apagar, mover ou reescrever tags `v*`; "Proteção do main" impede force push e exclusão do `main`.
- **Actions fixadas por SHA** (com a versão em comentário) e npm em versão exata no job de publicação. Ao atualizar uma action, trocar o SHA e o comentário juntos.
- **Commits e tags assinados** (SSH). Configuração local: `git config gpg.format ssh`, `git config user.signingkey <chave>.pub`, `git config commit.gpgsign true`, `git config tag.gpgsign true`; a mesma chave cadastrada no GitHub como _signing key_.

## Publicar uma versão

1. Subir a versão em `packages/*/package.json` (todas iguais) e datar a seção no `CHANGELOG.md`.
2. Commitar e criar a tag assinada: `git tag -s v1.0.0 -m v1.0.0` e `git push origin main v1.0.0`.
3. O job `build` roda todas as verificações; em Actions, aprove o deploy no environment `npm`. O job `publish` publica os pacotes que ainda não existem nessa versão.
4. O job `release` cria a Release no GitHub com a seção da versão no `CHANGELOG.md`.
5. Depois de publicado, atualizar `apps/docs/src/cdn.ts` (versão e hashes SRI, sha384 dos arquivos do jsDelivr), commitar e publicar o site.

A tag precisa ser `v` + a versão dos pacotes; senão o fluxo recusa. Se falhar no meio, rodar de novo é seguro: versões já publicadas são puladas.

## Simular

- No GitHub: Actions > **Publicar no npm** > Run workflow (só simula).
- Localmente: `node scripts/publish.ts --dry-run` (empacota e simula, exige npm 11.15.0 ou mais novo; enviar de verdade fora do CI é recusado).
