/** Textos do editor (pt-BR por padrão). Sem efeitos colaterais: só estado de módulo. */

export interface EditorTexts {
  /** Nome do conteúdo quando o textarea não tem rótulo. */
  contentLabel: string;
  toolbarLabel: string;
  /** Botão que mostra o resto da barra em telas estreitas. */
  toolbarMore: string;
  groupHistory: string;
  groupText: string;
  groupAlign: string;
  groupLists: string;
  groupInsert: string;
  undo: string;
  redo: string;
  blockStyle: string;
  paragraph: string;
  heading2: string;
  heading3: string;
  heading4: string;
  /** Estilo do bloco da edição Completa: parágrafo em letra menor. */
  note: string;
  font: string;
  fontSans: string;
  fontSerif: string;
  fontMono: string;
  bold: string;
  italic: string;
  underline: string;
  strike: string;
  superscript: string;
  subscript: string;
  alignLeft: string;
  alignCenter: string;
  alignRight: string;
  alignJustify: string;
  bulletList: string;
  orderedList: string;
  quote: string;
  termList: string;
  quoteAuthor: string;
  quoteAuthorHint: string;
  rule: string;
  ruleInserted: string;
  /** Início da lista numerada. */
  listStart: string;
  listStartTitle: string;
  listStartLabel: string;
  /** `{n}`: número que continua a lista anterior. */
  listStartHint: string;
  listStartInvalid: string;
  listStartApply: string;
  /** `{n}`. */
  listStartUpdated: string;
  link: string;
  clearFormat: string;
  table: string;
  tableInsert: string;
  /** Diálogo Inserir tabela. */
  tableDialogTitle: string;
  tableRows: string;
  tableRowsHint: string;
  tableCols: string;
  /** `{max}`. */
  tableSizeInvalid: string;
  tableApply: string;
  tableRowBefore: string;
  tableRowAfter: string;
  tableColBefore: string;
  tableColAfter: string;
  tableDeleteRow: string;
  tableDeleteCol: string;
  tableDelete: string;
  /** Anúncios curtos (região `role=status`). */
  tableInserted: string;
  tableDeleted: string;
  rowInserted: string;
  rowDeleted: string;
  colInserted: string;
  colDeleted: string;
  formatCleared: string;
  linkApplied: string;
  linkRemoved: string;
  /** Diálogo do link. */
  linkDialogTitle: string;
  linkAddress: string;
  linkText: string;
  linkNewTab: string;
  linkApply: string;
  linkCancel: string;
  linkRemove: string;
  linkRequired: string;
  linkInvalid: string;
  /** Campo obrigatório vazio no envio. */
  required: string;
  /** Aviso do texto não salvo (`draft`): nome do aviso e texto com `{date}`. */
  draftLabel: string;
  draftFound: string;
  draftRestore: string;
  draftDiscard: string;
  draftRestored: string;
  draftDiscarded: string;
  // ---- Edição Completa ----
  groupTools: string;
  /** Menu "Inserir". */
  insertMenu: string;
  image: string;
  imageEdit: string;
  /** Item do menu Inserir e diálogo do anexo. */
  attachment: string;
  attachmentDialogTitle: string;
  attachmentFile: string;
  attachmentText: string;
  attachmentTextHint: string;
  attachmentApply: string;
  attachmentRequired: string;
  attachmentNotAllowed: string;
  /** `{size}` = limite. */
  attachmentTooBig: string;
  attachmentUploading: string;
  attachmentUploadFailed: string;
  attachmentInserted: string;
  embed: string;
  embedEdit: string;
  codeBlock: string;
  columns2: string;
  columns3: string;
  columnsRemove: string;
  specialChars: string;
  templates: string;
  find: string;
  source: string;
  markdown: string;
  fullscreen: string;
  tableMerge: string;
  tableSplit: string;
  tableHeaderRow: string;
  tableHeaderCol: string;
  tableAlignLeft: string;
  tableAlignCenter: string;
  tableAlignRight: string;
  tableCaption: string;
  imageInserted: string;
  imageUpdated: string;
  embedInserted: string;
  embedUpdated: string;
  codeBlockOn: string;
  codeBlockOff: string;
  columnsInserted: string;
  columnsRemoved: string;
  /** `{name}` = nome do caractere. */
  charInserted: string;
  /** `{title}` = título do modelo. */
  templateInserted: string;
  cellsMerged: string;
  cellSplit: string;
  headerToggled: string;
  headerColToggled: string;
  captionUpdated: string;
  sourceApplied: string;
  markdownApplied: string;
  fullscreenOn: string;
  fullscreenOff: string;
  dialogClose: string;
  dialogCancel: string;
  /** Diálogo da imagem. */
  imageDialogTitle: string;
  imageUrl: string;
  imageFile: string;
  imageCrop: string;
  imageAlt: string;
  imageDecorative: string;
  imageCaption: string;
  imageSize: string;
  imageSizeHint: string;
  imageSizeFull: string;
  imageSizeMd: string;
  imageSizeSm: string;
  imagePosition: string;
  imagePositionCenter: string;
  imagePositionLeft: string;
  imagePositionRight: string;
  imageAdvanced: string;
  imageSrcset: string;
  imageSizes: string;
  imageApply: string;
  imageSourceRequired: string;
  imageSourceInvalid: string;
  imageAltRequired: string;
  imageNotAllowed: string;
  /** `{size}` = limite. */
  imageTooBig: string;
  imageUploading: string;
  imageUploadFailed: string;
  /** Cortador. */
  cropTitle: string;
  cropAspect: string;
  cropAspectOriginal: string;
  cropArea: string;
  cropHint: string;
  cropZoom: string;
  cropZoomIn: string;
  cropZoomOut: string;
  cropRotate: string;
  cropReset: string;
  cropApply: string;
  cropFailed: string;
  /** `{percent}`. */
  cropZoomStatus: string;
  /** `{degrees}`. */
  cropRotated: string;
  cropRestored: string;
  /** Mover a imagem (alternativa ao arraste) e os quatro sentidos. */
  cropPan: string;
  cropPanLeft: string;
  cropPanUp: string;
  cropPanDown: string;
  cropPanRight: string;
  /** Mídia incorporada. */
  embedDialogTitle: string;
  embedUrl: string;
  embedTitle: string;
  embedRatio: string;
  /** `{names}`. */
  embedProviders: string;
  embedUrlRequired: string;
  /** `{names}`. */
  embedNotAllowed: string;
  embedTitleRequired: string;
  embedApply: string;
  /** `{title}`: texto do espaço reservado no editor (o iframe só carrega no conteúdo salvo). */
  embedPlaceholder: string;
  /** Código-fonte, Markdown e legenda da tabela. */
  sourceTitle: string;
  sourceLabel: string;
  sourceNote: string;
  sourceApply: string;
  markdownTitle: string;
  markdownLabel: string;
  markdownNote: string;
  markdownUse: string;
  markdownDownload: string;
  markdownOpen: string;
  tableCaptionTitle: string;
  tableCaptionLabel: string;
  tableCaptionApply: string;
  /** Caracteres especiais. */
  charsTitle: string;
  charsGrid: string;
  charsHint: string;
  /** Busca e troca. */
  findPanel: string;
  findLabel: string;
  replaceLabel: string;
  findPrev: string;
  findNext: string;
  findReplace: string;
  findReplaceAll: string;
  findCase: string;
  findClose: string;
  findNone: string;
  /** `{current}` e `{total}`. */
  findCount: string;
  findTotalOne: string;
  /** `{n}`. */
  findTotalMany: string;
  findReplaced: string;
  findReplacedOne: string;
  /** `{n}`. */
  findReplacedMany: string;
  /** Contador. */
  counterLabel: string;
  counterWordsOne: string;
  /** `{n}`. */
  counterWordsMany: string;
  counterCharsOne: string;
  /** `{n}`. */
  counterCharsMany: string;
}

export const defaultMessages: EditorTexts = {
  contentLabel: 'Conteúdo',
  toolbarLabel: 'Formatação',
  toolbarMore: 'Mais opções',
  groupHistory: 'Desfazer',
  groupText: 'Estilo do texto',
  groupAlign: 'Alinhamento',
  groupLists: 'Listas',
  groupInsert: 'Inserção',
  undo: 'Desfazer',
  redo: 'Refazer',
  blockStyle: 'Estilo do bloco',
  paragraph: 'Parágrafo',
  heading2: 'Título 2',
  heading3: 'Título 3',
  heading4: 'Título 4',
  note: 'Nota (letra menor)',
  font: 'Fonte',
  fontSans: 'Sem serifa',
  fontSerif: 'Com serifa',
  fontMono: 'Monoespaçada',
  bold: 'Negrito',
  italic: 'Itálico',
  underline: 'Sublinhado',
  strike: 'Tachado',
  superscript: 'Sobrescrito',
  subscript: 'Subscrito',
  alignLeft: 'Alinhar à esquerda',
  alignCenter: 'Centralizar',
  alignRight: 'Alinhar à direita',
  alignJustify: 'Justificar',
  bulletList: 'Lista com marcadores',
  orderedList: 'Lista numerada',
  quote: 'Citação',
  termList: 'Lista de termos',
  quoteAuthor: 'Autor da citação',
  quoteAuthorHint: 'Linha do autor. Digite o nome; Enter sai da citação.',
  rule: 'Linha divisória',
  ruleInserted: 'Linha divisória inserida.',
  listStart: 'Início da numeração…',
  listStartTitle: 'Início da numeração',
  listStartLabel: 'Número do primeiro item',
  listStartHint: 'Para continuar a lista anterior, use {n}.',
  listStartInvalid: 'Informe um número inteiro, de 0 a 9999.',
  listStartApply: 'Aplicar',
  listStartUpdated: 'A lista começa em {n}.',
  link: 'Link',
  clearFormat: 'Limpar formatação',
  table: 'Tabela',
  tableInsert: 'Inserir tabela…',
  tableDialogTitle: 'Inserir tabela',
  tableRows: 'Linhas',
  tableRowsHint: 'Conta a linha de cabeçalho.',
  tableCols: 'Colunas',
  tableSizeInvalid: 'Informe um número de 1 a {max}.',
  tableApply: 'Inserir',
  tableRowBefore: 'Inserir linha acima',
  tableRowAfter: 'Inserir linha abaixo',
  tableColBefore: 'Inserir coluna à esquerda',
  tableColAfter: 'Inserir coluna à direita',
  tableDeleteRow: 'Excluir linha',
  tableDeleteCol: 'Excluir coluna',
  tableDelete: 'Excluir tabela',
  tableInserted: 'Tabela inserida.',
  tableDeleted: 'Tabela excluída.',
  rowInserted: 'Linha inserida.',
  rowDeleted: 'Linha removida.',
  colInserted: 'Coluna inserida.',
  colDeleted: 'Coluna removida.',
  formatCleared: 'Formatação removida.',
  linkApplied: 'Link aplicado.',
  linkRemoved: 'Link removido.',
  linkDialogTitle: 'Link',
  linkAddress: 'Endereço',
  linkText: 'Texto',
  linkNewTab: 'Abrir em nova aba',
  linkApply: 'Aplicar',
  linkCancel: 'Cancelar',
  linkRemove: 'Remover link',
  linkRequired: 'Informe o endereço do link.',
  linkInvalid: 'Endereço inválido. Use http, https, mailto, tel ou um caminho do próprio site.',
  required: 'Preencha o conteúdo.',
  draftLabel: 'Texto não salvo',
  draftFound: 'Há um texto não salvo neste navegador, de {date}.',
  draftRestore: 'Recuperar',
  draftDiscard: 'Descartar',
  draftRestored: 'Texto recuperado. Ctrl+Z desfaz.',
  draftDiscarded: 'Texto não salvo descartado.',
  groupTools: 'Ferramentas',
  insertMenu: 'Inserir',
  image: 'Imagem…',
  imageEdit: 'Propriedades da imagem…',
  attachment: 'Anexar arquivo…',
  attachmentDialogTitle: 'Anexar arquivo',
  attachmentFile: 'Arquivo',
  attachmentText: 'Texto do link',
  attachmentTextHint: 'O tipo e o tamanho do arquivo vão ao final do texto.',
  attachmentApply: 'Inserir',
  attachmentRequired: 'Escolha um arquivo.',
  attachmentNotAllowed: 'Tipo de arquivo não aceito.',
  attachmentTooBig: 'O arquivo passa do limite de {size}.',
  attachmentUploading: 'Enviando arquivo…',
  attachmentUploadFailed: 'Não foi possível enviar o arquivo. Tente de novo.',
  attachmentInserted: 'Arquivo anexado.',
  embed: 'Mídia incorporada…',
  embedEdit: 'Propriedades da mídia…',
  codeBlock: 'Bloco de código',
  columns2: 'Duas colunas',
  columns3: 'Três colunas',
  columnsRemove: 'Desfazer colunas',
  specialChars: 'Caracteres especiais…',
  templates: 'Modelos',
  find: 'Buscar e substituir',
  source: 'Código-fonte',
  markdown: 'Markdown',
  fullscreen: 'Tela cheia',
  tableMerge: 'Mesclar células',
  tableSplit: 'Dividir célula',
  tableHeaderRow: 'Alternar linha de cabeçalho',
  tableHeaderCol: 'Alternar coluna de cabeçalho',
  tableAlignLeft: 'Alinhar célula à esquerda',
  tableAlignCenter: 'Centralizar célula',
  tableAlignRight: 'Alinhar célula à direita',
  tableCaption: 'Legenda da tabela…',
  imageInserted: 'Imagem inserida.',
  imageUpdated: 'Imagem atualizada.',
  embedInserted: 'Mídia inserida.',
  embedUpdated: 'Mídia atualizada.',
  codeBlockOn: 'Bloco de código.',
  codeBlockOff: 'Parágrafo.',
  columnsInserted: 'Colunas inseridas.',
  columnsRemoved: 'Colunas desfeitas.',
  charInserted: 'Inserido: {name}.',
  templateInserted: 'Modelo inserido: {title}.',
  cellsMerged: 'Células mescladas.',
  cellSplit: 'Célula dividida.',
  headerToggled: 'Linha de cabeçalho alternada.',
  headerColToggled: 'Coluna de cabeçalho alternada.',
  captionUpdated: 'Legenda da tabela atualizada.',
  sourceApplied: 'Código-fonte aplicado.',
  markdownApplied: 'Markdown aplicado ao conteúdo.',
  fullscreenOn: 'Tela cheia. Esc para sair.',
  fullscreenOff: 'Tela cheia desativada.',
  dialogClose: 'Fechar',
  dialogCancel: 'Cancelar',
  imageDialogTitle: 'Imagem',
  imageUrl: 'Endereço da imagem',
  imageFile: 'Enviar arquivo',
  imageCrop: 'Cortar…',
  imageAlt: 'Texto alternativo',
  imageDecorative: 'Imagem decorativa (sem descrição)',
  imageCaption: 'Legenda (opcional)',
  imageSize: 'Tamanho',
  imageSizeHint: 'Em tela estreita, a imagem ocupa sempre a largura total.',
  imageSizeFull: 'Largura total',
  imageSizeMd: 'Média (metade)',
  imageSizeSm: 'Pequena (um terço)',
  imagePosition: 'Posição',
  imagePositionCenter: 'Ao centro',
  imagePositionLeft: 'À esquerda, com o texto ao lado',
  imagePositionRight: 'À direita, com o texto ao lado',
  imageAdvanced: 'Avançado',
  imageSrcset: 'Variantes responsivas (srcset)',
  imageSizes: 'Tamanhos (sizes)',
  imageApply: 'Aplicar',
  imageSourceRequired: 'Informe o endereço da imagem ou escolha um arquivo.',
  imageSourceInvalid: 'Endereço inválido. Use http, https ou um caminho do próprio site.',
  imageAltRequired: 'Descreva a imagem ou marque-a como decorativa.',
  imageNotAllowed: 'Arquivo não aceito. Use uma imagem JPEG, PNG, WebP ou GIF.',
  imageTooBig: 'O arquivo passa do limite de {size}.',
  imageUploading: 'Enviando imagem…',
  imageUploadFailed: 'Não foi possível enviar a imagem. Tente de novo.',
  cropTitle: 'Cortar imagem',
  cropAspect: 'Proporção',
  cropAspectOriginal: 'Original',
  cropArea: 'Área de corte',
  cropHint: 'Arraste a imagem ou use as setas para enquadrar; + e − ampliam.',
  cropZoom: 'Zoom',
  cropZoomIn: 'Ampliar',
  cropZoomOut: 'Reduzir',
  cropRotate: 'Girar 90°',
  cropReset: 'Restaurar',
  cropApply: 'Aplicar corte',
  cropFailed: 'Não foi possível cortar a imagem.',
  cropZoomStatus: 'Zoom {percent}%.',
  cropRotated: 'Girada {degrees}°.',
  cropRestored: 'Restaurado.',
  cropPan: 'Mover imagem',
  cropPanLeft: 'Mover para a esquerda',
  cropPanUp: 'Mover para cima',
  cropPanDown: 'Mover para baixo',
  cropPanRight: 'Mover para a direita',
  embedDialogTitle: 'Mídia incorporada',
  embedUrl: 'Endereço da mídia',
  embedTitle: 'Título (descreve o conteúdo)',
  embedRatio: 'Proporção',
  embedProviders: 'Provedores permitidos: {names}.',
  embedUrlRequired: 'Informe o endereço da mídia.',
  embedNotAllowed: 'Endereço não permitido. Provedores aceitos: {names}.',
  embedTitleRequired: 'Informe o título da mídia.',
  embedApply: 'Aplicar',
  embedPlaceholder: 'Mídia: {title}',
  sourceTitle: 'Código-fonte',
  sourceLabel: 'HTML do conteúdo',
  sourceNote: 'Ao aplicar, o HTML passa pelo esquema do editor: o que ele não conhece é removido.',
  sourceApply: 'Aplicar',
  markdownTitle: 'Markdown',
  markdownLabel: 'Texto em Markdown',
  markdownNote:
    'Ao usar como conteúdo, o texto substitui o documento (Ctrl+Z desfaz). Sublinhado, alinhamento, colunas, letra menor, sobrescrito e subscrito não existem em Markdown.',
  markdownUse: 'Usar como conteúdo',
  markdownDownload: 'Baixar .md',
  markdownOpen: 'Abrir arquivo .md',
  tableCaptionTitle: 'Legenda da tabela',
  tableCaptionLabel: 'Legenda',
  tableCaptionApply: 'Aplicar',
  charsTitle: 'Caracteres especiais',
  charsGrid: 'Caracteres',
  charsHint: 'Use as setas para escolher e Enter para inserir.',
  findPanel: 'Buscar e substituir',
  findLabel: 'Buscar',
  replaceLabel: 'Substituir por',
  findPrev: 'Anterior',
  findNext: 'Próxima',
  findReplace: 'Substituir',
  findReplaceAll: 'Substituir tudo',
  findCase: 'Diferenciar maiúsculas',
  findClose: 'Fechar busca',
  findNone: 'Nenhum resultado.',
  findCount: 'Resultado {current} de {total}.',
  findTotalOne: '1 resultado.',
  findTotalMany: '{n} resultados.',
  findReplaced: 'Substituído.',
  findReplacedOne: '1 substituição.',
  findReplacedMany: '{n} substituições.',
  counterLabel: 'Contagem',
  counterWordsOne: '{n} palavra',
  counterWordsMany: '{n} palavras',
  counterCharsOne: '{n} caractere',
  counterCharsMany: '{n} caracteres',
};

let current: EditorTexts = { ...defaultMessages };

/** Troca textos de forma global (vale para os editores criados depois). */
export function configure(options: { messages?: Partial<EditorTexts> }): void {
  if (options.messages) current = { ...current, ...definedOnly(options.messages) };
}

export function resetMessages(): void {
  current = { ...defaultMessages };
}

export function getMessages(extra?: Partial<EditorTexts>): EditorTexts {
  return extra ? { ...current, ...definedOnly(extra) } : current;
}

function definedOnly(messages: Partial<EditorTexts>): Partial<EditorTexts> {
  const out: Partial<EditorTexts> = {};
  for (const key of Object.keys(messages) as (keyof EditorTexts)[]) {
    const value = messages[key];
    if (typeof value === 'string') out[key] = value;
  }
  return out;
}

/** Troca `{nome}` pelos valores dados. */
export function fmt(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
}
