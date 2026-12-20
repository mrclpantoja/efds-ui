import { useMemo, useState } from 'react';
import {
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableToolbar,
  TableViews,
  filterTableData,
  useTableViews,
} from '@efds-ui/react';

const contratos = [
  { contrato: 'CT-2026-0001', fornecedor: 'Papelaria Exemplo', situacao: 'Vigente' },
  { contrato: 'CT-2026-0002', fornecedor: 'Transportes Modelo', situacao: 'A vencer' },
  { contrato: 'CT-2026-0003', fornecedor: 'Serviços Fictícios', situacao: 'Vigente' },
  { contrato: 'CT-2026-0004', fornecedor: 'Gráfica Amostra', situacao: 'Encerrado' },
];

export default function Visoes() {
  const [busca, setBusca] = useState('');
  const visoes = useTableViews({
    // Sem storageKey nem list, nada é guardado. A busca pode ter dado pessoal: aqui fica de fora.
    storageKey: 'exemplo-visoes-react',
    include: ['filters'],
    presets: [{ name: 'Só vigentes', state: { filters: { situacao: 'Vigente' } } }],
    state: { filters: busca ? { situacao: busca } : {} },
    onApply: (estado) => {
      const filtro = estado?.filters?.situacao;
      setBusca(typeof filtro === 'string' ? filtro : '');
    },
  });
  const linhas = useMemo(
    () => filterTableData(contratos, '', { filters: busca ? { situacao: busca } : {} }),
    [busca],
  );
  return (
    <div className="eds-stack eds-gap-3">
      <TableToolbar>
        <Input
          type="search"
          size="sm"
          aria-label="Filtrar por situação"
          placeholder="Situação"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <TableViews controller={visoes} />
      </TableToolbar>
      <Table caption="Contratos, com visões salvas">
        <TableHead>
          <TableRow>
            <TableHeaderCell>Contrato</TableHeaderCell>
            <TableHeaderCell>Fornecedor</TableHeaderCell>
            <TableHeaderCell>Situação</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {linhas.map((c) => (
            <TableRow key={c.contrato}>
              <TableCell>{c.contrato}</TableCell>
              <TableCell>{c.fornecedor}</TableCell>
              <TableCell>{c.situacao}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
