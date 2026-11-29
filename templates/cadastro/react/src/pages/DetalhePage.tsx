import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  DescriptionList,
  EmptyState,
  FileViewer,
  Stat,
  StatGrid,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Timeline,
  useDialog,
  useFileViewer,
  useToast,
  type ViewerItem,
} from '@efds-ui/react';
import { BarChart } from '@efds-ui/charts/react';
import { EditIcon, SearchIcon, TrashIcon } from '@efds-ui/icons';
import {
  comprasPorMes,
  dataBr,
  etapasSituacao,
  mesesCompras,
  moeda,
  resumirCompras,
  rotuloDocumento,
  rotuloTipo,
  situacoes,
} from '../data';
import { Shell } from '../Shell';
import { useStore } from '../store';

export function DetalhePage({ id }: { id: string }) {
  const { achar, remover } = useStore();
  const { confirm } = useDialog();
  const { show } = useToast();
  const f = achar(id);
  const viewer = useFileViewer();

  if (!f) {
    return (
      <Shell
        current="lista"
        title="Fornecedor não encontrado"
        breadcrumb={[
          { label: 'Início', href: '#/' },
          { label: 'Fornecedores', href: '#/' },
          { label: 'Não encontrado' },
        ]}
      >
        <EmptyState
          icon={<SearchIcon />}
          headingLevel={2}
          title="Fornecedor não encontrado"
          description="O código informado não existe nesta lista. Ele pode ter sido excluído."
          actions={
            <Button variant="primary" href="#/">
              Voltar para a lista
            </Button>
          }
        />
      </Shell>
    );
  }

  const sit = situacoes[f.situacao];
  const compras = comprasPorMes(f);
  const resumo = resumirCompras(compras);
  const temCompras = resumo.total > 0;
  const variacao =
    resumo.anterior > 0 ? ((resumo.ultimo - resumo.anterior) / resumo.anterior) * 100 : null;
  const percentual = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  // Só os anexos com arquivo no template abrem no visualizador (os enviados no formulário não têm conteúdo).
  const anexos: ViewerItem[] = f.documentos.flatMap((d) =>
    d.url ? [{ src: d.url, name: d.nome, type: d.mime }] : [],
  );

  const excluir = async () => {
    const ok = await confirm(
      `Excluir o fornecedor ${f.razao}? Esta ação não pode ser desfeita.`,
      'Excluir fornecedor',
      'danger',
      { okText: 'Excluir' },
    );
    if (!ok) return;
    remover([f.id]);
    window.location.assign('#/');
    show({ tone: 'success', message: `Fornecedor ${f.razao} excluído (simulação).` });
  };

  return (
    <Shell
      current="lista"
      title={f.razao}
      description={`${f.id} · ${rotuloTipo[f.tipo]}`}
      breadcrumb={[
        { label: 'Início', href: '#/' },
        { label: 'Fornecedores', href: '#/' },
        { label: f.razao },
      ]}
      actions={
        <>
          <Button href={`#/editar/${f.id}`}>
            <EditIcon />
            Editar
          </Button>
          <Button variant="danger" onClick={() => void excluir()}>
            <TrashIcon />
            Excluir
          </Button>
        </>
      }
    >
      <Card aria-labelledby="situacao-t">
        <CardHeader>
          <CardTitle level={2} id="situacao-t">
            Situação do cadastro
          </CardTitle>
        </CardHeader>
        <CardBody>
          <Timeline
            orientation="horizontal"
            aria-label="Etapas do cadastro"
            items={etapasSituacao(f).map((e) => ({
              id: e.titulo,
              state: e.estado,
              title: (
                <>
                  {e.titulo}
                  <span className="eds-visually-hidden">
                    {e.estado === 'done'
                      ? ' (concluída)'
                      : e.estado === 'current'
                        ? ' (etapa atual)'
                        : ' (a fazer)'}
                  </span>
                </>
              ),
              ...(e.data ? { time: dataBr(e.data), dateTime: e.data } : {}),
              text: e.texto,
            }))}
          />
        </CardBody>
      </Card>

      <Card aria-labelledby="compras-t">
        <CardHeader>
          <CardTitle level={2} id="compras-t">
            Resumo de compras
          </CardTitle>
        </CardHeader>
        <CardBody>
          {temCompras ? (
            <div className="eds-stack eds-gap-5">
              <StatGrid>
                <Stat label="Total em 12 meses" value={moeda.format(resumo.total)} />
                <Stat label="Média mensal" value={moeda.format(resumo.media)} />
                <Stat
                  label="Último mês"
                  value={moeda.format(resumo.ultimo)}
                  {...(variacao === null
                    ? {}
                    : {
                        delta: `${percentual.format(Math.abs(variacao))}%`,
                        trend: variacao > 0 ? 'up' : variacao < 0 ? 'down' : 'flat',
                        meta: 'vs. mês anterior',
                      })}
                />
                <Stat
                  label="Maior mês"
                  value={moeda.format(resumo.melhor)}
                  meta={resumo.mesMelhor}
                />
              </StatGrid>
              <BarChart
                title="Compras por mês"
                description="Valor comprado em cada mês, de novembro de 2025 a outubro de 2026 (dados fictícios)."
                categories={mesesCompras}
                series={[{ name: 'Compras', values: compras }]}
                format={{ style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }}
                height={260}
              />
            </div>
          ) : (
            <p className="cad-muted">
              Nenhuma compra registrada: o cadastro ainda está em análise.
            </p>
          )}
        </CardBody>
      </Card>

      <Tabs defaultValue="dados">
        <TabList aria-label="Seções do fornecedor">
          <Tab value="dados">Dados</Tab>
          <Tab value="docs">Documentos</Tab>
          <Tab value="historico">Histórico</Tab>
        </TabList>
        <TabPanel value="dados">
          <DescriptionList
            columns={2}
            items={[
              { label: 'Código', value: f.id },
              { label: 'Situação', value: <Badge tone={sit.badge}>{sit.label}</Badge> },
              { label: rotuloDocumento[f.tipo], value: f.documento },
              ...(f.tipo === 'est' ? [{ label: 'País de origem', value: f.pais }] : []),
              { label: 'Nome fantasia', value: f.tipo !== 'pf' ? f.fantasia : '' },
              { label: 'Categoria', value: f.categoria },
              { label: 'E-mail', value: f.email },
              { label: 'Telefone', value: f.telefone },
              {
                label: 'Endereço',
                value: `${f.logradouro}, ${f.numero}${f.bairro ? ` · ${f.bairro}` : ''} · ${f.cidadeNome}/${f.uf} · CEP ${f.cep}`,
              },
              { label: 'Limite de compra', value: moeda.format(f.limite) },
              { label: 'Início do contrato', value: dataBr(f.contratoEm) },
              { label: 'Motivo da inativação', value: f.motivo },
              { label: 'Observações', value: f.obs },
            ]}
          />
        </TabPanel>
        <TabPanel value="docs">
          {f.documentos.length > 0 ? (
            <ul className="eds-stack eds-gap-3">
              {f.documentos.map((d) => {
                const indice = anexos.findIndex((x) => x.src === d.url);
                return (
                  <li key={d.nome} className="eds-stack eds-stack-row eds-stack-wrap eds-gap-3">
                    <span>
                      {d.nome} <span className="cad-muted">({d.tamanho})</span>
                    </span>
                    {indice >= 0 ? (
                      <Button
                        size="sm"
                        onClick={() => viewer.open(anexos, indice)}
                        aria-label={`Visualizar ${d.nome}`}
                      >
                        Visualizar
                      </Button>
                    ) : (
                      <span className="eds-text-small cad-muted">Sem pré-visualização</span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="cad-muted">Nenhum documento enviado.</p>
          )}
          <FileViewer {...viewer.viewerProps} />
        </TabPanel>
        <TabPanel value="historico">
          <Timeline
            items={f.historico.map((h, i) => ({
              id: `${h.data}-${i}`,
              title: h.titulo,
              time: `${dataBr(h.data)} ${h.hora}`,
              dateTime: `${h.data}T${h.hora}`,
              actor: `por ${h.autor}`,
              tone: h.tom,
            }))}
          />
        </TabPanel>
      </Tabs>
    </Shell>
  );
}
