import { useMemo, useState } from 'react';
import { DataGrid } from '@efds-ui/datagrid/react';
import { Card, CardBody, CardHeader, CardTitle } from '@efds-ui/react';
import { colunasAcessos, gerarAcessos, TOTAL_REGISTROS } from '../relatorio';
import { caminhos, Shell, type ShellBaseProps } from '../Shell';

const numero = new Intl.NumberFormat('pt-BR');

export function Relatorios(props: ShellBaseProps) {
  const linhas = useMemo(() => gerarAcessos(), []);
  const [selecionados, setSelecionados] = useState<string[]>([]);

  return (
    <Shell
      {...props}
      rota="relatorios"
      titulo="Relatórios"
      descricao={`Registros de acesso: ${numero.format(TOTAL_REGISTROS)} linhas dos últimos 83 dias. Dados fictícios.`}
      trilha={[{ label: 'Início', href: caminhos.inicio }, { label: 'Relatórios' }]}
    >
      <Card role="region" aria-labelledby="rel-acessos-t">
        <CardHeader>
          <CardTitle level={2} id="rel-acessos-t">
            Registros de acesso
          </CardTitle>
        </CardHeader>
        <CardBody className="eds-stack eds-gap-3">
          <DataGrid
            label="Registros de acesso"
            columns={colunasAcessos}
            rows={linhas}
            rowId="id"
            selectable
            exportFormats={['csv', 'xlsx', 'pdf']}
            exportOptions={{
              filename: 'registros-de-acesso',
              title: 'Registros de acesso (dados fictícios)',
            }}
            onSelectedIdsChange={setSelecionados}
          />
          <p className="eds-text-small pn-muted">
            {selecionados.length === 0
              ? 'Nenhum registro selecionado.'
              : `${numero.format(selecionados.length)} ${selecionados.length === 1 ? 'registro selecionado' : 'registros selecionados'}.`}
          </p>
        </CardBody>
      </Card>
    </Shell>
  );
}
