/**
 * Registro único dos atributos `data-eds-*` conhecidos: nome, componente, valores aceitos e
 * descrição curta. Alimenta o modo de diagnóstico (`@efds-ui/behavior/debug`) e os dados de
 * autocomplete da IDE (`pnpm ide:data`).
 *
 * Sem imports de propósito: o script de geração roda no Node sem compilar. O teste
 * `registry.test.ts` varre os fontes e falha se o código usar um atributo que não está aqui
 * (ou se o registro listar um que o código não usa mais), e confere as listas de nomes
 * (validadores, formatos, máscaras) contra as do código.
 */

export interface AttributeSpec {
  /** Nome completo do atributo, ex.: `data-eds-table-filter`. */
  name: string;
  /** Componente (ou componentes) que lê o atributo. */
  component: string;
  /** Uma linha, em pt-BR. */
  description: string;
  /** Conjunto fechado de valores aceitos (itens, se `list`). */
  values?: readonly string[];
  /** O valor é uma lista (separada por vírgula ou espaço) de itens de `values`. */
  list?: boolean;
  /** Booleano por presença: ausente = desligado, presente ou `="true"` liga, `="false"` desliga. */
  boolean?: boolean;
  /** O valor é o `id` de outro elemento do documento (`selector`: um seletor CSS). */
  ref?: 'id' | 'selector';
  /** Para `ref`: o que o alvo deve ser (ou conter): um seletor CSS, ex.: `table`, `dialog`. */
  refTag?: string;
  /**
   * Significados que dependem do elemento: o primeiro `when` (seletor CSS) que casa com o
   * elemento troca as regras de valor (`values`, `ref`... do contexto; as do topo deixam de valer).
   */
  contexts?: readonly { when: string; rules: ValueRules }[];
  /** O valor deve ser um número. */
  number?: boolean;
  /** O valor deve ser JSON válido. */
  json?: boolean;
  /** Escrito pelo próprio JS (ou lido só de dentro): o autor não precisa escrevê-lo. */
  internal?: boolean;
  /** Nome montado em tempo de execução: o teste não o procura literalmente nos fontes. */
  dynamic?: boolean;
}

/** Regras de valor que um contexto pode trocar. */
export type ValueRules = Partial<
  Pick<AttributeSpec, 'values' | 'list' | 'boolean' | 'ref' | 'refTag' | 'number' | 'json'>
>;

type Extra = Partial<
  Pick<
    AttributeSpec,
    | 'values'
    | 'list'
    | 'boolean'
    | 'ref'
    | 'refTag'
    | 'number'
    | 'json'
    | 'internal'
    | 'dynamic'
    | 'contexts'
  >
>;

const PLACEMENTS = ['top', 'bottom', 'start', 'end'] as const;
const TONES = ['info', 'success', 'warning', 'danger', 'question'] as const;
const LOADER_MODES = ['auto', 'manual', 'off'] as const;
const EXPORT_FORMATS = ['csv', 'json', 'xlsx', 'pdf'] as const;
/** Mesma lista de `EDITOR_CONTROLS` (packages/editor/src/toolbar.ts; conferida em teste). */
const EDITOR_CONTROLS = [
  'history',
  'style',
  'font',
  'bold',
  'italic',
  'underline',
  'strike',
  'superscript',
  'subscript',
  'align',
  'bulletList',
  'orderedList',
  'termList',
  'quote',
  'link',
  'insert',
  'image',
  'embed',
  'attachment',
  'rule',
  'quoteAuthor',
  'listStart',
  'codeBlock',
  'columns',
  'chars',
  'table',
  'templates',
  'clearFormat',
  'find',
  'source',
  'markdown',
  'fullscreen',
] as const;
/** Mesma lista de `VALIDATOR_NAMES` (core/validate.ts; conferida em teste). */
const VALIDATORS = [
  'cpf',
  'cnpj',
  'cpf-cnpj',
  'cep',
  'telefone',
  'email',
  'pis',
  'titulo',
  'placa',
  'data',
] as const;
/** Mesma lista de `FORMAT_NAMES` (core/format.ts; conferida em teste). */
const FORMATS = [
  'currency',
  'number',
  'date',
  'datetime',
  'relative',
  'cpf',
  'cnpj',
  'cpf-cnpj',
  'phone',
  'cep',
  'cpf-mask',
] as const;
/** Apelidos em português aceitos por `data-eds-edit-format` (table-edit.ts). */
const EDIT_FORMAT_ALIASES = ['moeda', 'numero', 'data', 'telefone'] as const;

const spec = (name: string, component: string, description: string, extra: Extra = {}) =>
  ({ name: `data-eds-${name}`, component, description, ...extra }) satisfies AttributeSpec;

/** Todos os atributos `data-eds-*` que o código do efDS.ui lê ou escreve. */
export const ATTRIBUTES: readonly AttributeSpec[] = [
  // ---- Página, script e configuração global -----------------------------------------------
  spec('manual', 'script', 'Na tag <script>: não liga os componentes sozinho; chame EDS.init().', {
    boolean: true,
  }),
  spec('native-alert', 'script', 'Na tag <script>: troca window.alert pelo diálogo do efDS.ui.', {
    boolean: true,
  }),
  spec(
    'debug',
    'debug',
    'Na tag <script> do diagnóstico: watch varre de novo a cada mudança no DOM.',
    {
      values: ['', 'watch'],
    },
  ),
  spec(
    'loader',
    'loader',
    'PageLoader: auto liga na tela/envio, manual só por código, off desliga.',
    {
      values: LOADER_MODES,
    },
  ),
  spec('loader-mode', 'script', 'Na tag <script>: modo do PageLoader (auto, manual ou off).', {
    values: LOADER_MODES,
  }),
  spec(
    'loader-trigger',
    'script',
    'Na tag <script>: all conta tudo; user só o que nasce de uma ação.',
    {
      values: ['all', 'user'],
    },
  ),
  spec(
    'loader-slow-after',
    'script',
    'Na tag <script>: segundos até o aviso de demora do PageLoader.',
    {
      number: true,
    },
  ),
  spec('loader-title', 'loader', 'Título do PageLoader (no script, em um botão ou formulário).'),
  spec('loader-text', 'loader', 'Texto do PageLoader (no script, em um botão ou formulário).'),
  spec('loader-actions', 'loader', 'Linha de ações do aviso de demora do PageLoader.', {
    internal: true,
  }),
  spec('page-loader', 'loader', 'Marca o <dialog> próprio do PageLoader.'),
  spec('page-status', 'status', 'Região de status criada pelo JS para os anúncios da página.', {
    internal: true,
  }),
  spec(
    'source',
    'combobox, lookup, command, tree, agenda, datagrid',
    'URL que devolve os dados (JSON) da lista.',
  ),
  spec('created', 'kanban', 'Marca o que o JS criou, para limpar ao desligar.', { internal: true }),

  // ---- Diálogos, popovers e confirmação ---------------------------------------------------
  spec('open', 'modal, drawer', 'Botão que abre o <dialog> cujo id é o valor.', {
    ref: 'id',
    refTag: 'dialog',
  }),
  spec(
    'close',
    'modal, drawer, alert, banner',
    'Botão que fecha o diálogo/alerta; o valor vira o returnValue.',
  ),
  spec('backdrop', 'modal, drawer', 'static: clicar fora não fecha o diálogo.', {
    values: ['static'],
  }),
  spec('popover', 'popover', 'Posiciona o balão junto ao gatilho; o valor é o lado preferido.', {
    values: ['', ...PLACEMENTS],
  }),
  spec('tooltip', 'tooltip', 'Gatilho do tooltip; o valor é o lado preferido ou o id do balão.'),
  spec('menu', 'dropdown', 'Liga o modo menu (role="menu") do Dropdown.', { boolean: true }),
  spec('confirm', 'confirm', 'Pergunta antes de prosseguir; o valor é o texto da pergunta.'),
  spec('confirm-title', 'confirm', 'Título do diálogo de confirmação.'),
  spec('confirm-tone', 'confirm', 'Tom do diálogo de confirmação.', { values: TONES }),
  spec('confirm-ok', 'confirm', 'Texto do botão principal do diálogo de confirmação.'),
  spec('sidebar-collapse', 'sidebar', 'Botão que recolhe/expande a Sidebar.'),
  spec('dismissible', 'banner', 'Cria o botão de fechar do Banner.', { boolean: true }),
  spec('banner', 'banner', 'Banner dispensável; o valor é o id usado para lembrar o fechamento.'),
  spec('banner-remember', 'banner', 'Lembra (no navegador) que o Banner foi fechado.', {
    boolean: true,
  }),
  spec('session-timeout', 'session', 'Segundos de inatividade até a sessão expirar.', {
    number: true,
  }),
  spec('session-warn', 'session', 'Segundos de aviso antes da sessão expirar.', { number: true }),
  spec(
    'session-keepalive-url',
    'session',
    'URL chamada para manter a sessão ao continuar conectado.',
  ),
  spec('session-logout-url', 'session', 'URL para onde ir quando a sessão expira.'),
  spec('session-countdown', 'session', 'Contagem regressiva do aviso de sessão.', {
    internal: true,
  }),
  spec(
    'session-remaining',
    'session',
    'Elemento que recebe "Sessão expira em N min" (sem aria-live; no máximo uma vez por minuto).',
  ),
  spec(
    'session-extend',
    'session',
    'Botão, em qualquer lugar da página, que renova a sessão (continuar conectado).',
  ),
  spec(
    'session-expired-dialog',
    'session',
    'No elemento do timeout: "false" desliga o diálogo "Sessão expirada".',
    { boolean: true },
  ),
  spec('unsaved', 'session, dirty-guard', 'Marca em <html> (React) que há alterações não salvas.', {
    internal: true,
  }),
  spec('leaving', 'session, dirty-guard', 'Marca em <html> a saída por sessão expirada.', {
    internal: true,
  }),
  spec('dirty-guard', 'dirty-guard', 'Avisa sobre alterações não salvas ao sair do formulário.'),
  spec('dirty-ignore', 'dirty-guard', 'Campo que não conta como alteração do formulário.'),
  spec('dirty-message', 'dirty-guard', 'Texto do aviso de alterações não salvas.'),

  // ---- Formulário: validação, envio e erros ------------------------------------------------
  spec('validate', 'form-validation', 'Validador brasileiro do campo.', { values: VALIDATORS }),
  spec(
    'validate-form',
    'form-validation',
    'Valida o formulário inteiro e mostra o resumo de erros.',
  ),
  spec(
    'validate-phone-type',
    'form-validation',
    'Tipo de telefone aceito por data-eds-validate="telefone".',
    {
      values: ['landline', 'mobile'],
    },
  ),
  spec(
    'error-message',
    'form-validation',
    'Texto de erro que substitui a mensagem padrão do campo.',
  ),
  spec(
    'error-summary',
    'error-summary',
    'Resumo de erros; o valor (opcional) é o id do formulário.',
    {
      ref: 'id',
      refTag: 'form',
    },
  ),
  spec('submit', 'form-submit', 'Estado de envio: native (padrão), manual ou fetch.', {
    values: ['', 'native', 'manual', 'fetch'],
  }),
  spec('submit-timeout', 'form-submit', 'Milissegundos até liberar o botão de um envio nativo.', {
    number: true,
  }),
  spec('submit-feedback', 'form-submit', 'Milissegundos que o botão mostra o resultado do envio.', {
    number: true,
  }),
  spec('submit-success-text', 'form-submit', 'Texto do botão/aviso quando o envio dá certo.', {
    dynamic: true,
  }),
  spec('submit-error-text', 'form-submit', 'Texto do botão/aviso quando o envio falha.', {
    dynamic: true,
  }),
  spec('show-if', 'conditional', 'Mostra o campo só quando a condição vale (campo=valor).'),
  spec('require-if', 'conditional', 'Torna o campo obrigatório quando a condição vale.'),
  spec('show-if-announce', 'conditional', 'Texto anunciado quando o campo condicional aparece.'),
  spec('wizard', 'wizard', 'Formulário em etapas.'),
  spec('wizard-step', 'wizard', 'Painel de uma etapa do Wizard; o valor (opcional) é o nome.'),
  spec('wizard-title', 'wizard', 'Título da etapa (senão, o primeiro cabeçalho do painel).'),
  spec('wizard-prev', 'wizard', 'Botão que volta uma etapa.'),
  spec('wizard-next', 'wizard', 'Botão que avança uma etapa.'),
  spec('wizard-finish', 'wizard', 'Botão que conclui o Wizard na última etapa.'),
  spec('wizard-status', 'wizard', 'Região de status do Wizard.', { internal: true }),
  spec('wizard-stepper', 'wizard', 'Id do Stepper que acompanha o Wizard.', { ref: 'id' }),
  spec('stepper-sections', 'stepper', 'Stepper como indicador de seções da página.'),
  spec('section-title', 'stepper', 'Marca o título de uma seção para o indicador de seções.'),

  // ---- Campos ------------------------------------------------------------------------------
  spec(
    'mask',
    'mask',
    'Máscara de entrada: nome pronto (telefone, cpf, cnpj...) ou padrão próprio.',
  ),
  spec('mask-decimals', 'mask', 'Casas decimais das máscaras moeda e numero.', { number: true }),
  spec('mask-prefix', 'mask', 'Texto antes do valor (ex.: R$ ).'),
  spec('mask-negative', 'mask', 'Aceita valor negativo nas máscaras moeda e numero.', {
    boolean: true,
  }),
  spec('mask-unmask', 'mask', 'Cria um campo hidden com o valor sem máscara.', { boolean: true }),
  spec('mask-validate', 'mask', 'Valida o intervalo da máscara (hora, competência...).', {
    boolean: true,
  }),
  spec('format', 'format', 'Formata o texto do elemento (moeda, data, CPF...).', {
    values: FORMATS,
  }),
  spec('format-decimals', 'format', 'Casas decimais do formatador.', { number: true }),
  spec('format-style', 'format', 'Estilo de data do formatador.', {
    values: ['short', 'medium', 'long'],
  }),
  spec('format-locale', 'format', 'Idioma do formatador (ex.: pt-BR).'),
  spec('format-currency', 'format', 'Código da moeda (ex.: BRL).'),
  spec('cep', 'cep', 'Campo de CEP que consulta o endereço ao ficar completo.'),
  spec('cep-fill', 'cep', 'Campos a preencher: campo:#seletor, separados por vírgula.'),
  spec('cep-url', 'cep', 'URL do serviço de CEP, com {cep} no lugar dos dígitos.'),
  spec('multiple', 'combobox, tree', 'Permite escolher vários itens.', { boolean: true }),
  spec('free-text', 'combobox', 'Aceita texto que não está na lista.', { boolean: true }),
  spec('max-selected', 'combobox', 'Máximo de itens escolhidos (seleção múltipla).', {
    number: true,
  }),
  spec('min-chars', 'combobox, lookup, command', 'Mínimo de caracteres antes de buscar.', {
    number: true,
  }),
  spec(
    'name',
    'combobox, sortable, tree',
    'Nome do campo hidden que leva o valor escolhido ao envio.',
  ),
  spec('datepicker', 'datepicker', 'Campo de data com calendário.'),
  spec('daterange', 'datepicker', 'Campo de período (início e fim) com calendário.'),
  spec('timepicker', 'timepicker', 'Campo de hora com lista de horários.'),
  spec(
    'min',
    'datepicker, timepicker, number',
    'Valor mínimo (data aaaa-mm-dd, hora HH:MM ou número).',
  ),
  spec(
    'max',
    'datepicker, timepicker, number',
    'Valor máximo (data aaaa-mm-dd, hora HH:MM ou número).',
  ),
  spec('step', 'timepicker, number', 'Passo: minutos entre horários ou incremento do número.', {
    number: true,
  }),
  spec('max-days', 'daterange', 'Máximo de dias do período.', { number: true }),
  spec('disabled-dates', 'datepicker', 'Datas indisponíveis (aaaa-mm-dd, separadas por vírgula).'),
  spec('disable-weekends', 'datepicker', 'Desabilita sábados e domingos.', { boolean: true }),
  spec('months', 'datepicker', 'Meses visíveis no calendário.', { values: ['1', '2'] }),
  spec('number', 'number', 'Campo numérico com botões de mais e menos.'),
  spec('number-dec', 'number', 'Botão que diminui o valor.'),
  spec('number-inc', 'number', 'Botão que aumenta o valor.'),
  spec('number-decimals', 'number', 'Casas decimais do campo numérico.', { number: true }),
  spec('number-unmask', 'number', 'Cria um campo hidden com o número sem máscara.', {
    boolean: true,
  }),
  spec('otp', 'otp', 'Campo de código de uma vez (OTP).'),
  spec('otp-length', 'otp', 'Quantidade de células do código.', { number: true }),
  spec('otp-name', 'otp', 'Nome do campo que leva o código ao envio.'),
  spec('otp-type', 'otp', 'Tipo de caractere aceito no código.', {
    values: ['numeric', 'alphanumeric'],
  }),
  spec('password', 'password', 'Campo de senha com mostrar/ocultar e regras.'),
  spec('password-toggle', 'password', 'Botão de mostrar/ocultar a senha.'),
  spec('password-strength', 'password', 'Mostra o medidor de força da senha.', { boolean: true }),
  spec('password-min', 'password', 'Tamanho mínimo da senha.', { number: true }),
  spec('lookup', 'lookup', 'Campo de código com descrição e busca em diálogo.'),
  spec('lookup-open', 'lookup', 'Botão que abre a busca do Lookup.'),
  spec('lookup-dialog', 'lookup', 'Id do <dialog> de busca do Lookup.', {
    ref: 'id',
    refTag: 'dialog',
  }),
  spec('lookup-title', 'lookup', 'Título do diálogo de busca do Lookup.'),
  spec('lookup-columns', 'lookup', 'Colunas do resultado: JSON [{key,label}].', { json: true }),
  spec('lookup-resolve', 'lookup', 'URL que devolve a descrição de um código.'),
  spec('lookup-items', 'lookup', 'Marca o <script type="application/json"> com os itens locais.'),
  spec('lookup-autocomplete', 'lookup', 'Autocompletar ao digitar (ligado por padrão).', {
    boolean: true,
  }),
  spec('lookup-create', 'lookup', 'Texto da opção "Cadastrar novo".'),
  spec('lookup-create-always', 'lookup', 'Mostra "Cadastrar novo" mesmo quando há resultados.', {
    boolean: true,
  }),
  spec('lookup-search', 'lookup', 'Campo de busca do diálogo.', { internal: true }),
  spec('lookup-results', 'lookup', 'Lista de resultados do diálogo.', { internal: true }),
  spec('lookup-error', 'lookup', 'Caixa de erro do diálogo.', { internal: true }),
  spec('lookup-error-text', 'lookup', 'Texto da caixa de erro do diálogo.', { internal: true }),
  spec('upload', 'upload', 'Área de envio de arquivos (arrastar e soltar).'),
  spec(
    'upload-url',
    'upload',
    'URL do envio imediato; sem ela, os arquivos vão junto com o formulário.',
  ),
  spec('upload-field', 'upload', 'Nome do campo do arquivo no envio imediato.'),
  spec(
    'upload-headers',
    'upload',
    'Cabeçalhos do envio imediato, em JSON (ex.: X-XSRF-TOKEN). Só vão para URL de mesma origem.',
    { json: true },
  ),
  spec('max-size', 'upload', 'Tamanho máximo por arquivo, em bytes.', { number: true }),
  spec('max-files', 'upload', 'Quantidade máxima de arquivos.', { number: true }),
  spec('cropper', 'cropper', 'Corte de imagem ao escolher um arquivo.'),
  spec('cropper-aspect', 'cropper', 'Proporção do corte (largura/altura).', { number: true }),
  spec('cropper-size', 'cropper', 'Tamanho em pixels do lado maior do arquivo final.', {
    number: true,
  }),
  spec('cropper-shape', 'cropper', 'Formato do quadro de corte.', { values: ['rect', 'circle'] }),
  spec('cropper-format', 'cropper', 'Tipo MIME do arquivo final (padrão image/webp).'),
  spec('cropper-quality', 'cropper', 'Qualidade do arquivo final, de 0 a 1.', { number: true }),
  spec('cropper-preview', 'cropper', 'Seletor da <img> da prévia, ou de quem a contém.', {
    ref: 'selector',
  }),
  spec('cropper-action', 'cropper', 'Botão do cortador (apply, cancel, zoom...).', {
    internal: true,
  }),
  spec('copy', 'copy', 'Botão que copia o conteúdo do elemento do seletor.', { ref: 'selector' }),
  spec('copy-text', 'copy', 'Botão que copia este texto literal.'),
  spec('copy-label', 'copy', 'Parte do texto do botão que muda ao copiar.'),
  spec('copy-done-text', 'copy', 'Texto do botão depois de copiar.'),
  spec('theme-color', 'theme', 'Campo de cor que gera um tema com contraste AA.'),
  spec('theme-demo', 'theme', 'Escopo onde o tema por cor é aplicado.'),
  spec('theme-report', 'theme', 'Elemento que mostra os contrastes calculados.'),
  spec(
    'editor',
    'editor, table',
    'No textarea: preset do editor de conteúdo (basic ou full). No th: id do <template> do editor da coluna.',
    {
      values: ['', 'basic', 'full'],
      contexts: [{ when: 'th', rules: { ref: 'id', refTag: 'template' } }],
    },
  ),
  spec('editor-upload-url', 'editor', 'URL de envio das imagens do editor.'),
  spec('editor-upload-field', 'editor', 'Nome do campo da imagem no envio.'),
  spec(
    'editor-upload-headers',
    'editor',
    'Cabeçalhos do envio de imagens e anexos, em JSON (ex.: X-CSRF-TOKEN). Só vão para URL de mesma origem.',
    { json: true },
  ),
  spec('editor-max-width', 'editor', 'Largura máxima, em pixels, das imagens enviadas.', {
    number: true,
  }),
  spec('editor-max-bytes', 'editor', 'Tamanho máximo, em bytes, das imagens enviadas.', {
    number: true,
  }),
  spec('editor-file-upload-url', 'editor', 'URL de envio dos arquivos anexados (edição full).'),
  spec(
    'editor-file-accept',
    'editor',
    'Tipos aceitos no anexo, como no accept do input (padrão application/pdf).',
  ),
  spec('editor-file-max-size', 'editor', 'Tamanho máximo, em bytes, do arquivo anexado.', {
    number: true,
  }),
  spec(
    'editor-embeds',
    'editor',
    'Provedores de mídia permitidos (youtube, vimeo...), separados por vírgula.',
  ),
  spec('editor-templates', 'editor', 'Id do <script type="application/json"> com os modelos.', {
    ref: 'id',
  }),
  spec('editor-counter', 'editor', 'Contador de palavras: off ou live (anunciado ao digitar).', {
    values: ['off', 'live'],
  }),
  spec(
    'editor-hide',
    'editor',
    'Controles que não aparecem na barra do editor, separados por vírgula.',
    { values: EDITOR_CONTROLS, list: true },
  ),
  spec(
    'editor-draft',
    'editor',
    'Chave da cópia do texto não salvo, guardada no navegador e oferecida ao reabrir.',
  ),
  spec('editor-fullscreen', 'editor', 'Marca o <html> enquanto o editor está em tela cheia.', {
    internal: true,
  }),

  // ---- Notificações, comando, agenda ------------------------------------------------------
  spec('notifications', 'notifications', 'Lista de notificações dentro do Popover.'),
  spec('notifications-read-all', 'notifications', 'Botão "marcar todas como lidas".'),
  spec('command', 'command', 'Paleta de comandos (<dialog>).'),
  spec('command-items', 'command', 'Marca o <script type="application/json"> com os itens locais.'),
  spec('command-recent', 'command', 'Quantos itens recentes lembrar (número) ou false.'),
  spec('command-shortcut', 'command', 'Atalho que abre a paleta (padrão mod+k) ou false.'),
  spec(
    'command-remember',
    'command',
    'Guarda também rótulo, descrição e destino dos recentes (não use com dados pessoais).',
    { boolean: true },
  ),
  spec(
    'command-over-dialogs',
    'command',
    'O atalho abre a paleta por cima de um Modal ou Drawer aberto.',
    { boolean: true },
  ),
  spec('command-storage', 'command', 'Chave do localStorage dos itens recentes.'),
  spec('agenda', 'agenda', 'Agenda mensal.'),
  spec('agenda-events', 'agenda', 'Marca o <script type="application/json"> com os eventos.'),
  spec('agenda-month', 'agenda', 'Mês inicial (aaaa-mm).'),
  spec('agenda-today', 'agenda', 'Botão "Hoje" da agenda.', { internal: true }),
  spec('agenda-prev', 'agenda', 'Botão do mês anterior.', { internal: true }),
  spec('agenda-next', 'agenda', 'Botão do mês seguinte.', { internal: true }),
  spec('week-start', 'agenda, datepicker', 'Dia em que a semana começa (0 = domingo).', {
    number: true,
  }),
  spec('max-events', 'agenda', 'Eventos por dia antes do "+N mais".', { number: true }),
  spec('tone', 'avatar', 'Indica que o autor já escolheu o tom do Avatar (o JS não sorteia um).'),
  spec('filter-bar', 'filter-bar', 'Barra de filtros (formulário GET) com chips do aplicado.'),
  spec('filter-label-text', 'filter-bar', 'Rótulo do filtro usado no chip.'),
  spec('filter-status', 'filter-bar', 'Região de status da barra de filtros.'),
  spec('filter-remove', 'filter-bar', 'Botão do chip que remove um filtro.', { internal: true }),
  spec('filter-value', 'filter-bar', 'Valor do filtro removido pelo chip.', { internal: true }),
  spec('gallery', 'gallery', 'Galeria de imagens com visualizador.'),
  spec('caption', 'gallery', 'Legenda da imagem na galeria.'),
  spec('gallery-limit', 'gallery', 'Quantas miniaturas mostrar; a última leva "+N" e abre nela.', {
    number: true,
  }),
  spec('gallery-thumbs', 'gallery', 'Tira de miniaturas no visualizador.', { boolean: true }),
  spec('gallery-download', 'gallery', 'Botão "Baixar imagem" no visualizador.', { boolean: true }),
  spec('gallery-more', 'gallery', 'Marca o "+N" criado pelo limite da galeria.', {
    internal: true,
  }),
  spec('image-zoom', 'image', 'No link .eds-image: abre a imagem ampliada no visualizador.', {
    boolean: true,
  }),
  spec('carousel', 'carousel', 'Carrossel de itens com rolagem e controles.'),
  spec('tabs-hash', 'tabs', 'A aba acompanha o # do endereço (id do painel).', { boolean: true }),
  spec('carousel-loop', 'carousel', 'Da última volta à primeira.', { boolean: true }),
  spec(
    'carousel-autoplay',
    'carousel',
    'Avanço automático em ms (mínimo 5000); desligado por padrão.',
    {
      number: true,
    },
  ),
  spec(
    'carousel-indicators',
    'carousel',
    'Indicadores: pontos (até 8 páginas), contagem ou nenhum.',
    {
      values: ['dots', 'count', 'none'],
    },
  ),
  spec('image-compare', 'image-compare', 'Comparação antes e depois com controle deslizante.'),
  spec('before', 'image-compare', 'Rótulo do lado "antes" (texto no canto).'),
  spec('after', 'image-compare', 'Rótulo do lado "depois" (texto no canto).'),

  // ---- Tabela ------------------------------------------------------------------------------
  spec('select-all', 'table', 'Caixa que marca todas as linhas da tabela.'),
  spec('select-row', 'table', 'Caixa que marca uma linha da tabela.'),
  spec(
    'row-id',
    'table, datagrid',
    'Identificador da linha (na linha) ou da coluna de id (no DataGrid).',
  ),
  spec('row-label', 'table', 'Nome da linha falado em edição e ações.'),
  spec(
    'sort-multi',
    'table',
    'Ordenação por várias colunas: shift (com Shift) ou add (sempre soma).',
    {
      values: ['', 'shift', 'add'],
    },
  ),
  spec(
    'table-merge',
    'table',
    'Mescla células do corpo: vazio respeita rowspan/colspan; com colunas, junta também valores iguais.',
  ),
  spec('sort-max', 'table', 'Máximo de colunas na ordenação múltipla.', { number: true }),
  spec('sort-clear', 'table', 'Botão que limpa toda a ordenação.'),
  spec('table-filter', 'table', 'Campo de busca local; o valor é o id da tabela.', {
    ref: 'id',
    refTag: 'table',
  }),
  spec('filter-columns', 'table', 'Colunas (índices) consideradas pela busca local.'),
  spec('filter-ignore', 'table', 'Célula ignorada pela busca local.'),
  spec('filter-empty', 'table', 'Linha criada pelo JS para "nenhum resultado".', {
    internal: true,
  }),
  spec('status', 'table', 'Id da região role="status" da tabela.', { ref: 'id' }),
  spec('size', 'table', 'Tamanho de página inicial da tabela remota.', { number: true }),
  spec(
    'table-remote',
    'table',
    'Tabela remota: navigate (padrão) navega por URL; event usa eds:table-query.',
    {
      values: ['', 'navigate', 'event'],
    },
  ),
  spec(
    'table-params',
    'table',
    'Nomes dos parâmetros da URL (JSON: page, size, sort, q, filter).',
    { json: true },
  ),
  spec(
    'table-array-format',
    'table',
    'Filtro de seleção múltipla na URL: repeat (filter[x]=a&filter[x]=b) ou brackets (filter[x][]=a).',
    { values: ['repeat', 'brackets'] },
  ),
  spec('table-anchor', 'table', 'Âncora (#id) mantida na URL ao paginar.'),
  spec('table-pagination', 'table', 'Navegação de páginas; o valor é o id da tabela.', {
    ref: 'id',
    refTag: 'table',
  }),
  spec('table-size', 'table', 'Select do tamanho de página; o valor é o id da tabela.', {
    ref: 'id',
    refTag: 'table',
  }),
  spec('page', 'table', 'Número da página de um link da paginação.', { number: true }),
  spec('focus-current', 'table', 'Leva o foco ao item atual da paginação.'),
  spec('table-bulk', 'table', 'Barra de ações em lote; o valor é o id da tabela.', {
    ref: 'id',
    refTag: 'table',
  }),
  spec('bulk-action', 'table', 'Botão de uma ação em lote; o valor é o nome da ação.'),
  spec('bulk-clear', 'table', 'Botão que limpa a seleção.'),
  spec('bulk-count', 'table', 'Elemento que mostra a contagem de selecionadas.'),
  spec('bulk-total', 'table', 'Elemento que mostra o total de resultados.'),
  spec('bulk-all-results', 'table', 'Botão "selecionar todos os N resultados".'),
  spec('column-filter', 'table', 'Formulário de filtro de uma coluna; o valor é o tipo.', {
    values: ['', 'text', 'select', 'number', 'date'],
  }),
  spec('filter-clear', 'table', 'Botão que limpa o filtro da coluna.'),
  spec('table-chips', 'table', 'Lista de chips dos filtros; o valor é o id da tabela.', {
    ref: 'id',
    refTag: 'table',
  }),
  spec('chip-remove', 'table', 'Botão do chip que remove um filtro da coluna.', { internal: true }),
  spec('col', 'table', 'Identificador da coluna (no th).'),
  spec('col-id', 'table', 'Identificador da coluna no painel de colunas.', { internal: true }),
  spec('col-locked', 'table', 'Coluna que não pode ser movida nem ocultada.'),
  spec('pin', 'table', 'Fixa a coluna no início ou no fim.', { values: ['start', 'end'] }),
  spec('min-width', 'table', 'Largura mínima da coluna, em pixels.', { number: true }),
  spec('max-width', 'table', 'Largura máxima da coluna, em pixels.', { number: true }),
  spec('table-resize', 'table', 'Permite redimensionar as colunas.', { boolean: true }),
  spec('table-reorder', 'table', 'Permite reordenar as colunas.', { boolean: true }),
  spec('table-columns', 'table', 'Liga o painel de colunas na tabela.'),
  spec('columns-for', 'table', 'Botão do painel de colunas; o valor é o id da tabela.', {
    ref: 'id',
    refTag: 'table',
  }),
  spec('columns-list', 'table', 'Lista do painel de colunas.'),
  spec(
    'columns-reset',
    'table',
    'Botão que restaura as colunas; o valor (opcional) é o id da tabela.',
    {
      ref: 'id',
      refTag: 'table',
    },
  ),
  spec(
    'table-views',
    'table',
    'Liga as visões salvas da tabela; o valor é a chave no localStorage (desligadas sem ela).',
  ),
  spec('views-for', 'table', 'Botão do painel de visões; o valor é o id da tabela.', {
    ref: 'id',
    refTag: 'table',
  }),
  spec(
    'views-include',
    'table, datagrid',
    'Partes que a visão guarda: search, filters, sort, group e/ou columns.',
  ),
  spec('views-initial', 'table, datagrid', 'Nome da visão aplicada ao iniciar.'),
  spec('views-presets', 'table', 'JSON das visões fixas dentro do painel de visões.'),
  spec(
    'table-prefs',
    'table',
    'Guarda as preferências da tabela; o valor é a chave no localStorage.',
  ),
  spec('table-prefs-save', 'table', 'O que guardar: order, hidden, widths e/ou sort.', {
    values: ['order', 'hidden', 'widths', 'sort'],
    list: true,
  }),
  spec('editable', 'table, tree', 'Célula editável (td) ou árvore editável (tree).', {
    boolean: true,
  }),
  spec(
    'edit-advance',
    'table',
    'Modo planilha: Enter confirma e abre a mesma coluna na linha de baixo; Tab segue a linha.',
    { values: ['down'] },
  ),
  spec('edit-field', 'table', 'Nome do campo editado (senão, o data-eds-col da coluna).'),
  spec('edit-format', 'table', 'Formatação do valor ao editar a célula.', {
    values: [...FORMATS, ...EDIT_FORMAT_ALIASES],
  }),
  spec(
    'export',
    'table, datagrid',
    'Botão de exportação (um formato) ou, no DataGrid, a lista de formatos.',
    {
      values: EXPORT_FORMATS,
      list: true,
    },
  ),
  spec('export-target', 'table', 'Id da tabela a exportar.', { ref: 'id', refTag: 'table' }),
  spec('export-filename', 'table', 'Nome do arquivo exportado (sem extensão).'),
  spec('export-title', 'table', 'Título do arquivo exportado.'),
  spec('export-subtitle', 'table', 'Subtítulo do arquivo exportado.'),
  spec('export-scope', 'table', 'Linhas exportadas.', {
    values: ['auto', 'visible', 'selected', 'all'],
  }),
  spec('export-hidden-columns', 'table', 'Inclui as colunas ocultas na exportação.', {
    boolean: true,
  }),
  spec('export-ignore', 'table', 'Coluna ou célula fora da exportação.'),

  // ---- Listas, árvore, Kanban e arquivos ------------------------------------------------------
  spec('sortable', 'sortable', 'Lista, grade ou coluna reordenável por arrastar e teclado.'),
  spec('sortable-input', 'sortable', 'Campo hidden com a ordem, criado pelo JS.', {
    internal: true,
  }),
  spec('orientation', 'sortable', 'Direção da lista.', {
    values: ['vertical', 'horizontal', 'grid'],
  }),
  spec('group', 'sortable', 'Listas do mesmo grupo trocam itens entre si.'),
  spec('disabled', 'sortable', 'Lista ou item que não pode ser movido.', { boolean: true }),
  spec('label', 'sortable, datagrid', 'Nome do item (Sortable) ou do DataGrid, falado ao mover.'),
  spec('help', 'sortable', 'Id do texto de ajuda do teclado (criado se faltar).'),
  spec('kanban', 'kanban', 'Quadro Kanban sobre o Sortable.'),
  spec('kanban-move-to', 'kanban', 'Item de menu "Mover para…"; o valor é o id da coluna.'),
  spec('empty', 'sortable, kanban', 'Texto da dica de lista vazia (lido só pelo CSS, via attr()).'),
  spec('limit', 'kanban', 'Limite de cartões da coluna.', { number: true }),
  spec('limit-block', 'kanban', 'Recusa soltar numa coluna cheia.', { boolean: true }),
  spec('tree', 'tree', 'Árvore (APG TreeView).'),
  spec('tree-items', 'tree', 'Marca o <script type="application/json"> com os nós.'),
  spec('tree-input', 'tree', 'Campo hidden com o JSON da árvore, criado pelo JS.', {
    internal: true,
  }),
  spec('children-url', 'tree', 'URL dos filhos de um nó, com {id}.'),
  spec('viewer', 'viewer', 'Gatilho do visualizador de arquivos.'),
  spec('viewer-src', 'viewer', 'URL do arquivo (senão, o href do link).'),
  spec('viewer-name', 'viewer', 'Nome do arquivo mostrado.'),
  spec('viewer-kind', 'viewer', 'Força o tipo do arquivo.', {
    values: ['pdf', 'image', 'video', 'audio', 'text', 'other'],
  }),
  spec('viewer-type', 'viewer', 'Tipo MIME do arquivo.'),
  spec('viewer-download', 'viewer', 'URL de download (senão, a do arquivo).'),
  spec('viewer-poster', 'viewer', 'Imagem de capa do vídeo.'),
  spec('viewer-size', 'viewer', 'Tamanho do arquivo em bytes.', { number: true }),
  spec('viewer-group', 'viewer', 'Arquivos do mesmo grupo navegam juntos.'),
  spec('viewer-tool', 'viewer', 'Botão da barra do visualizador.', { internal: true }),
  spec('files', 'files', 'Gerenciador de arquivos.'),
  spec('files-api', 'files', 'URL base da API HTTP do servidor de arquivos.'),
  spec('files-path', 'files', 'Pasta inicial.'),
  spec('files-view', 'files', 'Modo de exibição inicial.', { values: ['list', 'grid'] }),
  spec('files-readonly', 'files', 'Só leitura: sem enviar, mover, renomear ou excluir.', {
    boolean: true,
  }),
  spec('files-root-label', 'files', 'Nome da raiz no caminho.'),

  // ---- Gráficos e DataGrid ---------------------------------------------------------------------
  spec('chart', 'charts', 'Gráfico SVG; o valor é o tipo.', {
    values: [
      'bar',
      'line',
      'area',
      'donut',
      'sparkline',
      'pie',
      'combo',
      'scatter',
      'radar',
      'gauge',
      'funnel',
      'waterfall',
      'heatmap',
      'treemap',
      'map',
    ],
  }),
  spec('chart-data', 'charts', 'Marca o <script type="application/json"> com os dados.'),
  spec('chart-title', 'charts', 'Título do gráfico.', { dynamic: true }),
  spec('chart-description', 'charts', 'Descrição longa do gráfico.', { dynamic: true }),
  spec('chart-currency', 'charts', 'Código da moeda dos valores (ex.: BRL).', { dynamic: true }),
  spec('chart-unit', 'charts', 'Unidade dos valores (ex.: kilometer).', { dynamic: true }),
  spec('chart-decimals', 'charts', 'Casas decimais dos valores.', { dynamic: true, number: true }),
  spec('chart-percent', 'charts', 'Valores em porcentagem.', { dynamic: true, boolean: true }),
  spec('chart-orientation', 'charts', 'Direção das barras.', {
    dynamic: true,
    values: ['vertical', 'horizontal'],
  }),
  spec('chart-stacked', 'charts', 'Séries empilhadas; percent empilha até 100%.', {
    dynamic: true,
    values: ['', 'true', 'false', 'percent'],
  }),
  spec('chart-locale', 'charts', 'Idioma dos números e datas (ex.: pt-BR).', { dynamic: true }),
  spec('chart-category', 'charts', 'Formato das categorias.', {
    dynamic: true,
    values: ['text', 'date', 'month'],
  }),
  spec('chart-height', 'charts', 'Altura do gráfico em pixels.', { dynamic: true, number: true }),
  spec('chart-width', 'charts', 'Largura do gráfico em pixels.', { dynamic: true, number: true }),
  spec('chart-table', 'charts', 'Tabela alternativa dos dados.', {
    dynamic: true,
    values: ['button', 'hidden', 'none'],
  }),
  spec('chart-labels', 'charts', 'Mostra o valor sobre cada barra/ponto.', {
    dynamic: true,
    boolean: true,
  }),
  spec('chart-patterns', 'charts', 'Padrões além da cor para distinguir séries.', {
    dynamic: true,
    boolean: true,
  }),
  spec('chart-min', 'charts', 'Valor mínimo do eixo.', { dynamic: true, number: true }),
  spec('chart-max', 'charts', 'Valor máximo do eixo.', { dynamic: true, number: true }),
  spec('chart-target', 'charts', 'Gauge: meta, no mesmo eixo do valor.', {
    dynamic: true,
    number: true,
  }),
  spec('chart-x-label', 'charts', 'Dispersão: nome do eixo x.', { dynamic: true }),
  spec('chart-y-label', 'charts', 'Dispersão: nome do eixo y.', { dynamic: true }),
  spec('chart-x-currency', 'charts', 'Dispersão: moeda do eixo x (ex.: BRL).', { dynamic: true }),
  spec('chart-x-unit', 'charts', 'Dispersão: unidade do eixo x.', { dynamic: true }),
  spec('chart-x-decimals', 'charts', 'Dispersão: casas decimais do eixo x.', {
    dynamic: true,
    number: true,
  }),
  spec('chart-x-percent', 'charts', 'Dispersão: eixo x em porcentagem.', {
    dynamic: true,
    boolean: true,
  }),
  spec('chart-selectable', 'charts', 'Clique, Enter ou Espaço numa marca emite eds:chart-select.', {
    dynamic: true,
    boolean: true,
  }),
  spec('chart-map', 'charts', 'Mapa: nome do desenho já carregado (padrão: br).', {
    dynamic: true,
  }),
  spec(
    'chart-scale',
    'charts',
    'Mapa: faixas iguais de valor ou grupos com o mesmo número de áreas.',
    {
      dynamic: true,
      values: ['linear', 'quantile'],
    },
  ),
  spec('chart-list', 'charts', 'Mapa: false tira a lista de áreas ao lado.', {
    dynamic: true,
    boolean: true,
  }),
  spec('kind', 'charts', 'No th da tabela de um combo: como a série é desenhada.', {
    values: ['bar', 'line'],
  }),
  spec('total', 'charts', 'No tr da tabela de uma cascata: a linha é saldo, não variação.', {
    boolean: true,
  }),
  spec('datagrid', 'datagrid', 'DataGrid (grade de dados virtualizada).'),
  spec('datagrid-ready', 'datagrid', 'Marca o DataGrid já ligado.', { internal: true }),
  spec('page-size', 'datagrid', 'Linhas por página.', { number: true }),
  spec('selectable', 'datagrid', 'Coluna de seleção de linhas.', { boolean: true }),
  spec('toolbar', 'datagrid', 'Barra de ferramentas (ligada por padrão).', { boolean: true }),
  spec('add-row', 'datagrid', 'Botão "Nova linha" e inclusão pela própria grade.', {
    boolean: true,
  }),
  spec('row-height', 'datagrid', 'Altura das linhas: auto deixa a linha crescer com o conteúdo.', {
    values: ['auto'],
  }),
  spec(
    'virtual-columns',
    'datagrid',
    'Desenha só as colunas da janela horizontal (liga sozinha acima de 30 colunas).',
    { boolean: true },
  ),
  spec('views', 'datagrid', 'Visões salvas do DataGrid; o valor é a chave no localStorage.'),
  spec('preferences', 'datagrid', 'Chave do localStorage das preferências das colunas.'),
  spec('group-by', 'datagrid', 'Colunas de agrupamento (até 3), separadas por vírgula.'),
  spec('groups-collapsed', 'datagrid', 'Começa com os grupos fechados.', { boolean: true }),
  spec('groupable', 'datagrid', 'Botão "Agrupar" na barra (ligado por padrão).', {
    boolean: true,
  }),
  spec('totals', 'datagrid', 'Linha de total geral (ligada se houver coluna com aggregate).', {
    boolean: true,
  }),
  spec('export-totals', 'datagrid', 'Linha de total nas exportações (ligada por padrão).', {
    boolean: true,
  }),
  spec('filter-chips', 'datagrid', 'Chips dos filtros ativos (ligados por padrão).', {
    boolean: true,
  }),
  spec(
    'edit-mode',
    'datagrid',
    'Edição: cell (uma célula por vez, padrão) ou row (a linha toda).',
    {
      values: ['cell', 'row'],
    },
  ),
  spec(
    'select-all-results',
    'datagrid',
    'Oferece "Selecionar todos os N" (remoto com total; ligado se houver ações em lote).',
    { boolean: true },
  ),
];

/** Índice por nome. */
export const ATTRIBUTE_MAP: ReadonlyMap<string, AttributeSpec> = new Map(
  ATTRIBUTES.map((a) => [a.name, a]),
);

/** Lista com as constantes que o teste confere contra o código. */
export const ENUMS = { VALIDATORS, FORMATS, EDIT_FORMAT_ALIASES, EXPORT_FORMATS } as const;
