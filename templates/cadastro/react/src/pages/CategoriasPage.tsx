import { Card, CardBody, CardHeader, CardTitle, Tree } from '@efds-ui/react';
import { Shell } from '../Shell';
import { useStore } from '../store';

/** Categorias de compra em árvore editável: renomear, adicionar, mover, excluir (com "Desfazer"). */
export function CategoriasPage() {
  const { arvore, setArvore } = useStore();

  return (
    <Shell
      current="categorias"
      title="Categorias"
      description="Organize as categorias de compra e suas subcategorias."
      breadcrumb={[
        { label: 'Início', href: '#/' },
        { label: 'Fornecedores', href: '#/' },
        { label: 'Categorias' },
      ]}
    >
      <Card aria-labelledby="arvore-t">
        <CardHeader>
          <CardTitle level={2} id="arvore-t">
            Árvore de categorias
          </CardTitle>
        </CardHeader>
        <CardBody>
          <p className="cad-muted" id="arvore-ajuda">
            Selecione um item e use F2 para renomear, Insert para adicionar uma subcategoria e
            Delete para excluir (a exclusão pode ser desfeita por alguns segundos, também com
            Ctrl+Z). Para mover, arraste o item ou use Alt com as setas. O menu do item abre com
            Shift+F10.
          </p>
          <Tree
            label="Categorias de compra"
            aria-describedby="arvore-ajuda"
            editable
            items={arvore}
            defaultExpanded="all"
            onChange={(itens) => setArvore(itens)}
          />
        </CardBody>
      </Card>
    </Shell>
  );
}
