import type { KanbanCardData, KanbanColumnData } from '@efds-ui/react';

/** Dados fictícios do template (os mesmos da versão HTML). */

export const usuario = {
  nome: 'Ana Exemplo',
  cargo: 'Administradora do sistema',
  email: 'ana.exemplo@exemplo.com.br',
  telefone: '(11) 90000-0000',
  unidade: 'tecnologia',
} as const;

export const unidades = [
  { value: 'tecnologia', label: 'Departamento de Tecnologia' },
  { value: 'financeiro', label: 'Financeiro' },
  { value: 'rh', label: 'Recursos Humanos' },
  { value: 'compras', label: 'Compras' },
  { value: 'planejamento', label: 'Planejamento' },
] as const;

export const indicadores = [
  {
    label: 'Usuários ativos',
    icone:
      'M16 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7M21 20v-1a4 4 0 00-3-3.9M16 4.1a3.5 3.5 0 010 6.8',
    value: '1.284',
    delta: '4,2%',
    trend: 'up',
    tone: 'success',
    meta: 'vs. outubro',
  },
  {
    label: 'Chamados abertos',
    icone: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5',
    value: '37',
    delta: '12%',
    trend: 'down',
    tone: 'success',
    meta: 'vs. outubro',
  },
  {
    label: 'Tempo médio de resposta',
    icone: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
    value: '2 h 14 min',
    delta: '8%',
    trend: 'up',
    tone: 'danger',
    meta: 'vs. outubro',
  },
  {
    label: 'Satisfação',
    icone: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8.5 14a4 4 0 007 0M9 9.5h.01M15 9.5h.01',
    value: '92%',
    delta: '0 ponto',
    trend: 'flat',
    tone: 'neutral',
    meta: 'vs. outubro',
  },
] as const;

export const situacoes = {
  atendimento: { label: 'Em atendimento', badge: 'info' },
  concluido: { label: 'Concluído', badge: 'success' },
  aguardando: { label: 'Aguardando', badge: 'warning' },
  atrasado: { label: 'Atrasado', badge: 'danger' },
} as const;

export const chamados = [
  {
    protocolo: 'CH-2026-0418',
    assunto: 'Acesso ao sistema de protocolo',
    situacao: 'atendimento',
    unidade: 'Financeiro',
    abertura: '20/11/2026',
  },
  {
    protocolo: 'CH-2026-0417',
    assunto: 'Troca de senha de rede',
    situacao: 'concluido',
    unidade: 'Recursos Humanos',
    abertura: '20/11/2026',
  },
  {
    protocolo: 'CH-2026-0415',
    assunto: 'Impressora sem conexão',
    situacao: 'aguardando',
    unidade: 'Almoxarifado',
    abertura: '19/11/2026',
  },
  {
    protocolo: 'CH-2026-0412',
    assunto: 'Falha no envio de relatório',
    situacao: 'atrasado',
    unidade: 'Planejamento',
    abertura: '18/11/2026',
  },
  {
    protocolo: 'CH-2026-0409',
    assunto: 'Novo usuário no módulo de compras',
    situacao: 'concluido',
    unidade: 'Compras',
    abertura: '17/11/2026',
  },
] as const;

export const metas = [
  { id: 'meta-prazo', label: 'Chamados atendidos no prazo', value: 86, tone: 'success' },
  { id: 'meta-cadastros', label: 'Cadastros revisados', value: 64, tone: undefined },
  { id: 'meta-treinamento', label: 'Equipe treinada no novo módulo', value: 41, tone: undefined },
  { id: 'meta-armazenamento', label: 'Armazenamento usado', value: 78, tone: 'warning' },
] as const;

export const acessos = [
  { unidade: 'Departamento de Tecnologia', usuarios: 48, hoje: 312 },
  { unidade: 'Financeiro', usuarios: 126, hoje: 498 },
  { unidade: 'Recursos Humanos', usuarios: 64, hoje: 201 },
  { unidade: 'Compras', usuarios: 39, hoje: 157 },
  { unidade: 'Planejamento', usuarios: 22, hoje: 64 },
] as const;

export const atividades = [
  {
    id: 'a1',
    title: 'Permissão concedida',
    text: 'Perfil "Gestor" atribuído a Bruno Exemplo.',
    actor: 'por Ana Exemplo',
    time: '22/11/2026 09:40',
    dateTime: '2026-11-22T09:40',
    tone: 'success',
  },
  {
    id: 'a2',
    title: 'Tentativas de acesso bloqueadas',
    text: 'Cinco tentativas seguidas com senha incorreta na conta carla.exemplo.',
    actor: 'por Sistema',
    time: '22/11/2026 08:15',
    dateTime: '2026-11-22T08:15',
    tone: 'warning',
  },
  {
    id: 'a3',
    title: 'Relatório mensal gerado',
    actor: 'por Sistema',
    time: '21/11/2026 18:00',
    dateTime: '2026-11-21T18:00',
    tone: undefined,
  },
  {
    id: 'a4',
    title: 'Unidade cadastrada',
    text: 'Almoxarifado passou a ter painel próprio.',
    actor: 'por Diego Exemplo',
    time: '21/11/2026 11:20',
    dateTime: '2026-11-21T11:20',
    tone: undefined,
  },
] as const;

export interface Notificacao {
  id: string;
  title: string;
  text?: string;
  time: string;
  dateTime: string;
  unread: boolean;
  /** Tom e traçado (viewBox 24) do disco de ícone: decorativo, o título diz o que houve. */
  tom: 'accent' | 'neutral' | 'info' | 'success' | 'warning';
  icone: string;
}

export const notificacoesIniciais: Notificacao[] = [
  {
    id: 'n1',
    tom: 'info',
    icone: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5',
    title: 'Chamado CH-2026-0418 atribuído a você',
    text: 'Acesso ao sistema de protocolo, unidade Financeiro.',
    time: 'há 10 minutos',
    dateTime: '2026-11-22T09:50',
    unread: true,
  },
  {
    id: 'n2',
    tom: 'accent',
    icone: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6',
    title: 'Relatório mensal de acessos disponível',
    text: 'O arquivo fica disponível por 7 dias.',
    time: 'há 1 hora',
    dateTime: '2026-11-22T09:00',
    unread: true,
  },
  {
    id: 'n3',
    tom: 'warning',
    icone: 'M12 3l10 18H2zM12 10v5M12 18h.01',
    title: 'Manutenção programada no sábado',
    text: 'O sistema ficará indisponível das 22h às 23h.',
    time: 'há 3 horas',
    dateTime: '2026-11-22T07:00',
    unread: true,
  },
  {
    id: 'n4',
    tom: 'neutral',
    icone: 'M6 11h12v10H6zM8 11V8a4 4 0 018 0v3',
    title: 'Senha alterada',
    text: 'Se não foi você, avise a equipe de suporte.',
    time: 'ontem',
    dateTime: '2026-11-21T16:30',
    unread: false,
  },
  {
    id: 'n5',
    tom: 'success',
    icone:
      'M15 20v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M8.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7M19 8v6M16 11h6',
    title: 'Novo usuário cadastrado: Bruno Exemplo',
    text: 'Unidade Compras.',
    time: '20/11/2026',
    dateTime: '2026-11-20T10:05',
    unread: false,
  },
  {
    id: 'n6',
    tom: 'success',
    icone: 'M5 12l5 5 9-10',
    title: 'Cópia de segurança semanal concluída',
    time: '19/11/2026',
    dateTime: '2026-11-19T03:00',
    unread: false,
  },
];

export const ultimoAcesso = [
  { label: 'Último acesso', value: '22/11/2026 08:12' },
  { label: 'Perfil de acesso', value: 'Administrador' },
  { label: 'Unidade', value: 'Departamento de Tecnologia' },
  { label: 'Conta criada em', value: '03/02/2025' },
] as const;

/** Tendência de cada indicador (sparkline): os 6 últimos meses, de junho a novembro de 2026. */
export interface Tendencia {
  titulo: string;
  nome: string;
  valores: number[];
  formato?: Intl.NumberFormatOptions;
}

export const mesesTendencia: string[] = ['Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov'];

export const tendencias: Record<string, Tendencia> = {
  'Usuários ativos': {
    titulo: 'Usuários ativos por mês',
    nome: 'Usuários',
    valores: [1102, 1135, 1168, 1190, 1232, 1284],
  },
  'Chamados abertos': {
    titulo: 'Chamados abertos por mês',
    nome: 'Chamados',
    valores: [52, 47, 49, 44, 42, 37],
  },
  'Tempo médio de resposta': {
    titulo: 'Tempo médio de resposta por mês',
    nome: 'Minutos',
    valores: [118, 122, 120, 126, 124, 134],
    formato: { style: 'unit', unit: 'minute' },
  },
  Satisfação: {
    titulo: 'Satisfação por mês',
    nome: 'Satisfação',
    valores: [0.9, 0.91, 0.92, 0.91, 0.92, 0.92],
    formato: { style: 'percent', maximumFractionDigits: 0 },
  },
};

/** Chamados por dia, de 24/10 a 22/11/2026 (30 dias); rótulos curtos (dia/mês) para o eixo não se sobrepor. */
export const chamadosPorDia = {
  categorias: [
    '24/10',
    '25/10',
    '26/10',
    '27/10',
    '28/10',
    '29/10',
    '30/10',
    '31/10',
    '01/11',
    '02/11',
    '03/11',
    '04/11',
    '05/11',
    '06/11',
    '07/11',
    '08/11',
    '09/11',
    '10/11',
    '11/11',
    '12/11',
    '13/11',
    '14/11',
    '15/11',
    '16/11',
    '17/11',
    '18/11',
    '19/11',
    '20/11',
    '21/11',
    '22/11',
  ],
  series: [
    {
      name: 'Abertos',
      values: [
        4, 6, 14, 18, 16, 13, 17, 4, 3, 18, 15, 17, 14, 18, 5, 2, 17, 15, 14, 18, 15, 7, 4, 19, 17,
        14, 18, 16, 4, 8,
      ],
    },
    {
      name: 'Concluídos',
      values: [
        4, 2, 16, 14, 12, 15, 17, 2, 3, 16, 15, 13, 16, 14, 1, 4, 17, 13, 14, 16, 15, 2, 5, 14, 12,
        15, 17, 13, 3, 5,
      ],
    },
  ],
};

/** Chamados abertos nos mesmos 30 dias, por categoria (soma 370, o total de "Abertos" acima). */
export const chamadosPorCategoria = {
  categorias: [
    'Acesso e senhas',
    'Sistemas e módulos',
    'Equipamentos',
    'Rede e internet',
    'Outros',
  ],
  valores: [118, 96, 74, 52, 30],
};

export type Prioridade = 'alta' | 'media' | 'baixa';

export const prioridades: Record<
  Prioridade,
  { label: string; tone: 'danger' | 'warning' | 'neutral' }
> = {
  alta: { label: 'Prioridade alta', tone: 'danger' },
  media: { label: 'Prioridade média', tone: 'warning' },
  baixa: { label: 'Prioridade baixa', tone: 'neutral' },
};

export interface ChamadoCartao extends KanbanCardData {
  id: string;
  protocolo: string;
  /** Assunto: o nome do cartão (falado nos anúncios do arrasto). */
  label: string;
  unidade: string;
  prioridade: Prioridade;
  responsavel: string;
  /** Prazo (ou, em "Concluído", a data da conclusão), ISO. */
  data: string;
  /** Prazo já vencido e ainda não concluído. */
  vencido?: boolean;
}

export type ChamadoColuna = KanbanColumnData<ChamadoCartao>;

/** Quadro de chamados (os protocolos seguem os da tabela da Visão geral). */
export const quadroInicial: ChamadoColuna[] = [
  {
    id: 'aberto',
    title: 'Aberto',
    cards: [
      {
        id: 'CH-2026-0421',
        protocolo: 'CH-2026-0421',
        label: 'Solicitação de acesso ao módulo de compras',
        unidade: 'Compras',
        prioridade: 'media',
        responsavel: 'Bruno Exemplo',
        data: '2026-11-25',
      },
      {
        id: 'CH-2026-0420',
        protocolo: 'CH-2026-0420',
        label: 'Monitor sem imagem na recepção',
        unidade: 'Almoxarifado',
        prioridade: 'baixa',
        responsavel: 'Carla Exemplo',
        data: '2026-11-27',
      },
      {
        id: 'CH-2026-0419',
        protocolo: 'CH-2026-0419',
        label: 'Lentidão no sistema de protocolo',
        unidade: 'Financeiro',
        prioridade: 'alta',
        responsavel: 'Diego Exemplo',
        data: '2026-11-23',
      },
    ],
  },
  {
    id: 'andamento',
    title: 'Em andamento',
    limit: 4,
    cards: [
      {
        id: 'CH-2026-0418',
        protocolo: 'CH-2026-0418',
        label: 'Acesso ao sistema de protocolo',
        unidade: 'Financeiro',
        prioridade: 'alta',
        responsavel: 'Ana Exemplo',
        data: '2026-11-23',
      },
      {
        id: 'CH-2026-0412',
        protocolo: 'CH-2026-0412',
        label: 'Falha no envio de relatório',
        unidade: 'Planejamento',
        prioridade: 'alta',
        responsavel: 'Ana Exemplo',
        data: '2026-11-20',
        vencido: true,
      },
      {
        id: 'CH-2026-0411',
        protocolo: 'CH-2026-0411',
        label: 'Instalação de certificado digital',
        unidade: 'Recursos Humanos',
        prioridade: 'media',
        responsavel: 'Bruno Exemplo',
        data: '2026-11-24',
      },
      {
        id: 'CH-2026-0414',
        protocolo: 'CH-2026-0414',
        label: 'Atualização do cadastro de unidades',
        unidade: 'Planejamento',
        prioridade: 'media',
        responsavel: 'Diego Exemplo',
        data: '2026-11-26',
      },
    ],
  },
  {
    id: 'aguardando',
    title: 'Aguardando',
    cards: [
      {
        id: 'CH-2026-0415',
        protocolo: 'CH-2026-0415',
        label: 'Impressora sem conexão',
        unidade: 'Almoxarifado',
        prioridade: 'media',
        responsavel: 'Carla Exemplo',
        data: '2026-11-24',
      },
      {
        id: 'CH-2026-0408',
        protocolo: 'CH-2026-0408',
        label: 'Migração de caixa de e-mail',
        unidade: 'Recursos Humanos',
        prioridade: 'baixa',
        responsavel: 'Carla Exemplo',
        data: '2026-11-30',
      },
    ],
  },
  {
    id: 'concluido',
    title: 'Concluído',
    cards: [
      {
        id: 'CH-2026-0417',
        protocolo: 'CH-2026-0417',
        label: 'Troca de senha de rede',
        unidade: 'Recursos Humanos',
        prioridade: 'baixa',
        responsavel: 'Bruno Exemplo',
        data: '2026-11-21',
      },
      {
        id: 'CH-2026-0409',
        protocolo: 'CH-2026-0409',
        label: 'Novo usuário no módulo de compras',
        unidade: 'Compras',
        prioridade: 'media',
        responsavel: 'Ana Exemplo',
        data: '2026-11-20',
      },
      {
        id: 'CH-2026-0405',
        protocolo: 'CH-2026-0405',
        label: 'Revisão de permissões do perfil Gestor',
        unidade: 'Tecnologia',
        prioridade: 'alta',
        responsavel: 'Diego Exemplo',
        data: '2026-11-19',
      },
    ],
  },
];
