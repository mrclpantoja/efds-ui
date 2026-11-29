# @efds-ui/vue

> **Experimental.** A API pode mudar em versão menor até o pacote sair desse estado.

Componentes Vue 3 finos do [efDS.ui](https://efds-ui.com.br). Cada componente monta o mesmo markup
do `@efds-ui/core` (classes `.eds-*`, atributos HTML e ARIA) e liga o `@efds-ui/behavior` no próprio
elemento. Nenhum tem identidade visual própria, e o comportamento não é reescrito em Vue.

```bash
pnpm add @efds-ui/core @efds-ui/themes @efds-ui/behavior @efds-ui/vue vue
```

```ts
import '@efds-ui/core/index.css';
import '@efds-ui/themes/index.css';
```

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Button, Field, Input, Modal } from '@efds-ui/vue';

const nome = ref('');
const aberto = ref(false);
</script>

<template>
  <Field label="Nome"><Input v-model="nome" /></Field>
  <Button variant="primary" @click="aberto = true">Abrir</Button>
  <Modal v-model:open="aberto" title="Confirmar"
    ><p>Salvar {{ nome }}?</p></Modal
  >
</template>
```

## O que há

Button, Field, Fieldset, Input (com `mask`), Textarea, Select, Checkbox, Radio, Switch, Combobox,
DatePicker, FileUpload, Alert, Badge, Tag, Card, Modal, Drawer, Tabs, Dropdown, Tooltip, Popover,
Accordion, Table (`TableSortHeader`, `TableFilter`), Pagination, Breadcrumb, AppShell, Sidebar,
`useToast()`, `useDialog()` e `useEdsBehavior()`.

- `v-model` segue o valor do controle (hidden nos campos compostos); `v-model:open` segue o
  `<dialog>`, o popover ou o `<details>`.
- Props pequenas e iguais às do React (`variant`, `tone`, `size`, `texts`).
- Combobox e DatePicker recriam o campo quando o `modelValue` muda por código.
- Com dados reativos na `Table`, cancele o evento `sort` e ordene o array (o behavior ordena no DOM).

Guia completo: <https://efds-ui.com.br/comecar/uso-com-vue>.

Licença MIT.
