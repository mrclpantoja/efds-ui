import type { Messages } from '../core/config';
import { filesTextsPtPT } from '../files/texts-pt-PT';

/**
 * Português europeu (pt-PT). EXPERIMENTAL: REVISÃO POR FALANTE NATIVO PENDENTE.
 *
 * Só as chaves que diferem do pt-BR (padrão do pacote); as demais seguem em pt-BR, que já serve
 * ao registo europeu (por exemplo, "Mês anterior", "Aplicar", "Limpar"). Uso no HTML:
 *
 *   EDS.configure({ locale: LOCALE_PT_PT, messages: messagesPtPT });
 *
 * O locale `pt-PT` também troca a moeda padrão dos formatadores e da exportação para o euro.
 * Os validadores (CPF, CNPJ, CEP, telefone com DDD) continuam sendo os brasileiros: só a redação
 * das mensagens muda.
 */
export const LOCALE_PT_PT = 'pt-PT';

export const messagesPtPT: Partial<Messages> = {
  // Validadores e restrições nativas
  validateCpf: 'Indique um CPF válido.',
  validateCnpj: 'Indique um CNPJ válido.',
  validateCpfCnpj: 'Indique um CPF ou CNPJ válido.',
  validateCep: 'Indique um CEP válido, com 8 dígitos.',
  validatePhone: 'Indique um telefone válido, com indicativo (DDD).',
  validateEmail: 'Indique um e-mail válido, como nome@exemplo.pt.',
  validatePis: 'Indique um PIS/PASEP/NIS válido.',
  validateVoterId: 'Indique um título de eleitor válido.',
  validatePlate: 'Indique uma matrícula válida, como ABC-1234 ou ABC1D23.',
  validateDate: 'Indique uma data válida, como 31/12/2026.',
  validateDateMin: 'Indique uma data a partir de {min}.',
  validateDateMax: 'Indique uma data até {max}.',
  validateDateRange: 'Indique uma data entre {min} e {max}.',
  validateRequiredCheck: 'Assinale esta opção para continuar.',
  validateTooShort: 'Use pelo menos {min} carateres.',
  validateTooLong: 'Use no máximo {max} carateres.',
  validateRangeUnderflow: 'Indique um valor a partir de {min}.',
  validateRangeOverflow: 'Indique um valor até {max}.',

  // PageLoader e Combobox
  loaderTitle: 'A carregar…',
  loaderSlowText: 'Está a demorar mais do que o esperado.',
  loaderContinue: 'Continuar a aguardar',
  comboboxLoading: 'A carregar…',

  // FileUpload
  uploadAddedMany: '{count} ficheiros adicionados.',
  uploadSent: '{name} carregado.',
  uploadMaxFilesMany: 'Limite de {max} ficheiros atingido.',
  uploadMaxFilesOne: 'Limite de 1 ficheiro atingido.',
  uploadTooLarge: 'Ficheiro maior do que {size}',
  uploadFailed: 'Falha no carregamento',
  uploadSending: 'A carregar {percent}%',
  uploadDone: 'Carregado',
  uploadRetry: 'Tentar novamente',
  uploadRetryLabel: 'Tentar novamente {name}',
  uploadNotAddedOne: '1 ficheiro não adicionado.',
  uploadNotAddedMany: '{count} ficheiros não adicionados.',
  uploadSingleOnly: 'Só é aceite um ficheiro.',
  uploadFailedPending: 'Há ficheiros com falha no carregamento. Tente novamente ou remova-os.',
  uploadSendingLabel: 'A carregar {name}',
  uploadBusy: 'Aguarde o carregamento dos ficheiros.',
  uploadRequired: 'Carregue pelo menos um ficheiro.',

  // DatePicker e DateRangePicker
  dateNextMonth: 'Mês seguinte',
  daterangeNeedStart: 'Indique também a data inicial.',
  daterangeNeedEnd: 'Indique também a data final.',

  // Sortable e Kanban
  sortableHelp:
    'A barra de espaço agarra o item; as setas movem-no; a barra de espaço larga-o; Esc cancela.',
  sortableGrabbed:
    '{label} agarrado. Posição {pos} de {total} em {list}. Use as setas para mover, a barra de espaço para largar e Esc para cancelar.',
  sortableDropped: '{label} largado na posição {pos} de {total} em {list}.',
  kanbanDropped: '{label} largado em {list}, posição {pos} de {total}.',

  // Tree
  treeLoading: 'A carregar…',
  treeNodeLoadError:
    'Não foi possível carregar os itens de {label}. Prima → para tentar novamente.',
  treeNodeLoadErrorInline: 'Não foi possível carregar. → tenta novamente.',
  treeDeleteTitle: 'Eliminar',
  treeDeleteConfirmOne: 'Eliminar "{label}" e 1 subitem?',
  treeDeleteConfirmMany: 'Eliminar "{label}" e {count} subitens?',
  treeDeleted: 'Item eliminado: {label}.',
  treeDeletedChildrenOne: 'Item eliminado: {label} e 1 subitem.',
  treeDeletedChildrenMany: 'Item eliminado: {label} e {count} subitens.',
  treeDropInvalid: 'Não é possível largar um item dentro de si próprio ou de um subitem.',
  treeMenuDelete: 'Eliminar',

  // Exportação
  exportNoRows: 'Nenhum registo.',
  exportDoneMany: 'Ficheiro {name} gerado ({count} linhas).',
  exportDoneOne: 'Ficheiro {name} gerado (1 linha).',
  exportFailed: 'Não foi possível gerar o ficheiro.',

  // Senha, código, busca e CEP
  passwordShow: 'Mostrar palavra-passe',
  passwordStrengthAnnounce: 'Força da palavra-passe: {level}.',
  passwordRuleMet: 'Cumprida: ',
  otpCellChar: 'Carater {n} de {total}',
  lookupSearch: 'Pesquisar',
  lookupLoading: 'A pesquisar…',
  lookupError: 'Não foi possível pesquisar. Tente novamente.',
  lookupRetry: 'Tentar novamente',
  lookupTitle: 'Pesquisar',
  lookupCreate: 'Registar novo…',
  stepperSectionDone: 'Secção {label} concluída.',
  stepperSectionSummary: 'Secção {current} de {total}',
  maskInvalidProcess: 'Número de processo inválido. Verifique o número e o dígito de controlo.',
  cepLoading: 'A pesquisar CEP…',
  cepRetry: 'Tentar novamente',
  cepFilled: 'Morada preenchida.',

  // Página e feedback
  dirtyTitle: 'Alterações por guardar',
  dirtyMessage: 'Há alterações que ainda não foram guardadas. Se sair agora, serão perdidas.',
  dirtyLeave: 'Sair sem guardar',
  dirtyStay: 'Continuar a editar',
  sessionTitle: 'A sua sessão vai expirar',
  sessionBody:
    'Por inatividade, a sua sessão será terminada em {time}. As alterações não guardadas serão perdidas.',
  sessionContinue: 'Manter sessão iniciada',
  sessionExpired: 'Sessão terminada por inatividade.',
  commandSearch: 'Pesquisar comandos e páginas',
  commandLoading: 'A pesquisar…',
  commandHintOne: 'Escreva para pesquisar.',
  commandHintMany: 'Escreva pelo menos {count} caracteres para pesquisar.',

  // TimePicker (hora, não "horário")
  timeChoose: 'Escolher hora',
  timeList: 'Horas',
  timeSelected: 'Hora selecionada: {time}.',
  timeBetween: 'Escolha uma hora entre {min} e {max}.',
  timeFrom: 'Escolha uma hora a partir de {min}.',
  timeUntil: 'Escolha uma hora até {max}.',
  timeEmpty: 'Nenhuma hora disponível.',

  // Cortador de imagem
  cropperTitle: 'Ajustar fotografia',
  cropperHint:
    'Arraste a imagem para a posicionar. Com o teclado: as setas movem, + e - ampliam, R roda, 0 repõe.',
  cropperControls: 'Controlos da imagem',
  cropperRotate: 'Rodar 90 graus',
  cropperReset: 'Repor',
  cropperRestored: 'Reposto.',
  cropperRotated: 'Rodada {degrees} graus',
  cropperNotImage: 'Escolha um ficheiro de imagem.',
  cropperLoadError: 'Não foi possível abrir a imagem. Tente outro ficheiro.',
  cropperFailed: 'Não foi possível ajustar a imagem. Tente novamente.',
  cropperApplied: 'Fotografia ajustada.',
  cropperSmall:
    'A imagem é mais pequena do que o tamanho final ({size} px): a fotografia pode ficar com pouca nitidez.',

  // Visualizador de ficheiros
  viewerNext: 'Seguinte',
  viewerChange: 'Ficheiro {current} de {total}: {name}.',
  viewerSingle: 'Ficheiro: {name}.',
  viewerTools: 'Ferramentas do ficheiro',
  viewerDownload: 'Descarregar',
  viewerOpenNewTab: 'Abrir num novo separador',
  viewerFullscreen: 'Ecrã inteiro',
  viewerExitFullscreen: 'Sair do ecrã inteiro',
  viewerFit: 'Ajustar ao ecrã',
  viewerRotate: 'Rodar 90 graus',
  viewerFitStatus: 'Imagem ajustada ao ecrã.',
  viewerRotated: 'Rodada {degrees} graus.',
  viewerLoading: 'A carregar {name}.',
  viewerErrorTitle: 'Não foi possível abrir o ficheiro',
  viewerErrorText: 'Verifique a ligação e tente novamente, ou descarregue o ficheiro.',
  viewerErrorTimeout:
    'A abertura demorou mais do que o esperado. Tente novamente ou descarregue o ficheiro.',
  viewerErrorTooLarge:
    'O ficheiro é demasiado grande para ser visto aqui (limite de {size}). Descarregue-o para o abrir.',
  viewerRetry: 'Tentar novamente',
  viewerUnsupportedText:
    'Este tipo de ficheiro não pode ser visto aqui. Descarregue-o ou abra-o num novo separador.',
  viewerPdfLinkText:
    'O leitor de PDF não está disponível neste dispositivo. Abra num novo separador ou descarregue.',

  // Envio de formulário
  submitBusy: 'A enviar…',
  submitSuccess: 'Guardado',
  submitError: 'Não foi possível guardar',

  // Table avançada
  tableColumnsRestore: 'Repor predefinição',
  tableColumnsRestored: 'Colunas repostas.',
  tableColumnHandleHelp:
    'A barra de espaço agarra a coluna; as setas movem; Shift e setas redimensionam; a barra de espaço larga; Esc cancela.',
  tableColumnGrab: '{column} agarrada.',
  tableColumnResized: 'Largura de {column}: {width} píxeis.',
  tableColumnDrop: '{column} largada na posição {pos} de {total}.',
  tableLoading: 'A carregar',
  tableEditSaving: 'A guardar.',

  // Gestor de ficheiros
  ...filesTextsPtPT,
};
