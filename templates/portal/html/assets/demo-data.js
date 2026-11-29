/*
 * Dados fictícios do template (protocolos de exemplo). Em produção, substitua a consulta por uma
 * chamada ao seu servidor e remova este arquivo.
 */
window.PORTAL_DEMO = {
  protocols: [
    {
      number: '0004821-37.2026.1.01.0001',
      service: 'Alvará de funcionamento',
      opened: '20/11/2026',
      status: ['info', 'Em análise'],
      forecast: '11/12/2026',
      documents: [
        {
          name: 'Requerimento de alvará',
          file: 'assets/docs/requerimento-alvara.pdf',
          type: 'application/pdf',
          size: 1009,
        },
        {
          name: 'Comprovante de endereço',
          file: 'assets/docs/comprovante-endereco.png',
          type: 'image/png',
          size: 1354,
        },
      ],
      events: [
        {
          id: 'e3',
          title: 'Encaminhada para análise técnica',
          dateTime: '2026-11-23T10:05',
          time: '23/11/2026 10:05',
          text: 'A solicitação aguarda a vistoria da Secretaria de Desenvolvimento Econômico.',
          tone: 'info',
        },
        {
          id: 'e2',
          title: 'Documentos conferidos',
          dateTime: '2026-11-20T14:40',
          time: '20/11/2026 14:40',
          text: 'Todos os documentos obrigatórios foram aceitos.',
          tone: 'success',
        },
        {
          id: 'e1',
          title: 'Solicitação recebida',
          dateTime: '2026-11-20T09:12',
          time: '20/11/2026 09:12',
        },
      ],
    },
    {
      number: '0004102-15.2026.1.01.0001',
      service: 'Poda ou remoção de árvore',
      opened: '03/11/2026',
      status: ['success', 'Concluída'],
      forecast: null,
      documents: [
        {
          name: 'Laudo de vistoria',
          file: 'assets/docs/laudo-vistoria.pdf',
          type: 'application/pdf',
          size: 935,
        },
        {
          name: 'Foto da árvore',
          file: 'assets/docs/foto-arvore.png',
          type: 'image/png',
          size: 2513,
        },
      ],
      events: [
        {
          id: 'e3',
          title: 'Serviço executado',
          dateTime: '2026-11-14T16:30',
          time: '14/11/2026 16:30',
          text: 'Poda realizada pela equipe de arborização.',
          tone: 'success',
        },
        {
          id: 'e2',
          title: 'Vistoria realizada',
          dateTime: '2026-11-09T11:00',
          time: '09/11/2026 11:00',
          text: 'A vistoria recomendou a poda de galhos sobre a rede elétrica.',
          tone: 'info',
        },
        {
          id: 'e1',
          title: 'Solicitação recebida',
          dateTime: '2026-11-03T08:47',
          time: '03/11/2026 08:47',
        },
      ],
    },
    {
      number: '0003955-82.2026.1.01.0001',
      service: 'Cartão municipal de saúde',
      opened: '28/10/2026',
      status: ['warning', 'Pendência de documento'],
      forecast: null,
      documents: [
        {
          name: 'Documento de identificação',
          file: 'assets/docs/documento-identidade.png',
          type: 'image/png',
          size: 1569,
        },
      ],
      events: [
        {
          id: 'e2',
          title: 'Pendência de documento',
          dateTime: '2026-11-02T15:20',
          time: '02/11/2026 15:20',
          text: 'Envie um comprovante de residência atualizado para continuar.',
          tone: 'warning',
        },
        {
          id: 'e1',
          title: 'Solicitação recebida',
          dateTime: '2026-10-28T10:03',
          time: '28/10/2026 10:03',
        },
      ],
    },
    {
      number: '0000500-00.2026.1.01.0001',
      service: 'Matrícula na rede municipal',
      opened: '10/11/2026',
      status: ['success', 'Vaga confirmada'],
      forecast: null,
      documents: [
        {
          name: 'Comprovante de vaga',
          file: 'assets/docs/comprovante-vaga.pdf',
          type: 'application/pdf',
          size: 923,
        },
      ],
      events: [
        {
          id: 'e2',
          title: 'Vaga confirmada',
          dateTime: '2026-11-16T09:00',
          time: '16/11/2026 09:00',
          text: 'A vaga foi confirmada na escola mais próxima da residência.',
          tone: 'success',
        },
        {
          id: 'e1',
          title: 'Solicitação recebida',
          dateTime: '2026-11-10T13:25',
          time: '10/11/2026 13:25',
        },
      ],
    },
  ],
  failingProtocol: '0000500-00.2026.1.01.0001',
};

/* Agendamento de atendimento (fictício): unidades, turnos e feriados locais. */
window.PORTAL_DEMO.booking = {
  units: [
    { id: 'central', name: 'Central de Atendimento', address: 'Praça da Fonte, 100, Centro' },
    { id: 'norte', name: 'Posto Norte', address: 'Av. das Araras, 450, Bairro Norte' },
    { id: 'rural', name: 'Posto do Distrito Rural', address: 'Estrada do Ipê, km 4' },
  ],
  morning: ['08:00', '09:00', '10:00', '11:00'],
  afternoon: ['13:00', '14:00', '15:00', '16:00'],
  holidays: ['2026-12-08', '2026-12-25', '2027-01-01'],
};
