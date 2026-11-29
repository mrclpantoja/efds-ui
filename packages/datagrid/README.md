# @efds-ui/datagrid

DataGrid do efDS.ui com **motor próprio**, sem dependência além do `@efds-ui/behavior`: grade de dados para milhares de linhas com virtualização (só as linhas visíveis existem no DOM), cabeçalho e colunas fixos, ordenação múltipla, filtro por coluna e busca, redimensionar, reordenar e ocultar colunas (com preferências opcionais), seleção, edição na célula, exportação (CSV, XLSX, JSON e PDF) e fonte de dados remota no mesmo contrato de URL da Table avançada (`?page=&size=&sort=&q=&filter[campo]=`).

> Licença MIT. Documentação: https://efds-ui.com.br/componentes/datagrid. **Componente experimental:** a API pode mudar numa versão menor (veja as [Políticas](https://efds-ui.com.br/comecar/politicas)). Para tabelas pequenas, com as linhas já no HTML, use a Table do `@efds-ui/core`.

## Acessibilidade

Padrão APG Grid (`role="grid"`, `aria-rowcount`/`aria-rowindex` mesmo com virtualização), um só ponto de tabulação e navegação por célula com setas, Home/End, Ctrl+Home/End e PageUp/PageDown; Enter ou F2 edita, Esc cancela; contagem, ordenação e edição anunciadas numa região de status.

## HTML (PHP, Java, .NET...)

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@efds-ui/core/dist/index.css" />
<div data-eds-datagrid data-eds-label="Fornecedores" data-eds-source="/api/fornecedores"></div>
<script src="https://cdn.jsdelivr.net/npm/@efds-ui/datagrid/dist/eds-datagrid.js" defer></script>
```

Com dados locais, ponha `{ "columns": [...], "rows": [...] }` num `<script type="application/json">` dentro do elemento. O script mescla a API em `window.EDS.datagrid` sem apagar o `@efds-ui/behavior`, em qualquer ordem.

## JavaScript e React

```ts
import { createDataGrid } from '@efds-ui/datagrid';
const grade = createDataGrid(elemento, { label: 'Fornecedores', columns, data });
```

```tsx
import { DataGrid } from '@efds-ui/datagrid/react';
<DataGrid label="Fornecedores" columns={colunas} rows={linhas} />;
```

O CSS (`.eds-datagrid`) vem do `@efds-ui/core`; importe-o uma vez na aplicação.
