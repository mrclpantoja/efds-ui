/**
 * Registro único de rotas do site. Para adicionar uma página:
 *
 *  1. crie `src/pages/<secao>/<Nome>.tsx` com `export default function Nome() { ... }`
 *     (copie `pages/componentes/Button.tsx` como molde; o h1, o título da aba e o foco
 *     vêm do Layout, a partir do `title` abaixo — a página só escreve o corpo);
 *  2. importe a página aqui e preencha o campo `page` da entrada correspondente
 *     (as entradas de todas as páginas já existem: sem `page`, a rota mostra "Em breve").
 *
 * Exemplos vivos ficam em `src/examples/<componente>/` (ver `components/Example.tsx`).
 */
import type { ComponentType } from 'react';
import ButtonPage from './pages/componentes/Button';
import TabsPage from './pages/componentes/Tabs';
import EditorPage from './pages/componentes/Editor';
import TemplatesPage from './pages/templates/Templates';
import QuemUsaPage from './pages/comecar/QuemUsa';
import PoliticasPage from './pages/comecar/Politicas';
import LicencaTemplatesPage from './pages/templates/Licenca';
import AcessibilidadePage from './pages/comecar/Acessibilidade';
import EventosPage from './pages/comecar/Eventos';
import ExportacaoPage from './pages/comecar/Exportacao';
import MascaraPage from './pages/comecar/Mascara';
import FormatadoresPage from './pages/comecar/Formatadores';
import AccordionPage from './pages/componentes/Accordion';
import FilterBarPage from './pages/componentes/FilterBar';
import PageHeaderPage from './pages/componentes/PageHeader';
import PopoverPage from './pages/componentes/Popover';
import StatPage from './pages/componentes/Stat';
import StepperPage from './pages/componentes/Stepper';
import TooltipPage from './pages/componentes/Tooltip';
import Comportamento from './pages/comecar/Comportamento';
import Instalacao from './pages/comecar/Instalacao';
import Introducao from './pages/comecar/Introducao';
import UsoComHtml from './pages/comecar/UsoComHtml';
import UsoComReact from './pages/comecar/UsoComReact';
import TemasEEixos from './pages/fundamentos/TemasEEixos';
import Tokens from './pages/fundamentos/Tokens';
import Tipografia from './pages/fundamentos/Tipografia';
import LayoutPage from './pages/fundamentos/Layout';
import Icones from './pages/fundamentos/Icones';
import AlertPage from './pages/componentes/Alert';
import AppShellPage from './pages/componentes/AppShell';
import BadgePage from './pages/componentes/Badge';
import BreadcrumbPage from './pages/componentes/Breadcrumb';
import ComboboxPage from './pages/componentes/Combobox';
import DateInputPage from './pages/componentes/DateInput';
import DatePickerPage from './pages/componentes/DatePicker';
import DateRangePickerPage from './pages/componentes/DateRangePicker';
import DialogsPage from './pages/componentes/Dialogs';
import FileInputPage from './pages/componentes/FileInput';
import FileUploadPage from './pages/componentes/FileUpload';
import MultiSelectPage from './pages/componentes/MultiSelect';
import PageLoaderPage from './pages/componentes/PageLoader';
import ButtonGroupPage from './pages/componentes/ButtonGroup';
import CardPage from './pages/componentes/Card';
import CheckboxPage from './pages/componentes/Checkbox';
import DrawerPage from './pages/componentes/Drawer';
import DropdownPage from './pages/componentes/Dropdown';
import EmptyStatePage from './pages/componentes/EmptyState';
import FieldPage from './pages/componentes/Field';
import FieldsetPage from './pages/componentes/Fieldset';
import InputPage from './pages/componentes/Input';
import ModalPage from './pages/componentes/Modal';
import NavbarPage from './pages/componentes/Navbar';
import PaginationPage from './pages/componentes/Pagination';
import RadioPage from './pages/componentes/Radio';
import SelectPage from './pages/componentes/Select';
import SidebarPage from './pages/componentes/Sidebar';
import SortablePage from './pages/componentes/Sortable';
import TableAvancadaPage from './pages/componentes/TableAvancada';
import KanbanPage from './pages/componentes/Kanban';
import DataGridPage from './pages/componentes/DataGrid';
import ChartsPage from './pages/componentes/Charts';
import UsoComVuePage from './pages/comecar/UsoComVue';
import SkeletonPage from './pages/componentes/Skeleton';
import SpinnerPage from './pages/componentes/Spinner';
import SwitchPage from './pages/componentes/Switch';
import TablePage from './pages/componentes/Table';
import TextareaPage from './pages/componentes/Textarea';
import ToastPage from './pages/componentes/Toast';
import TreePage from './pages/componentes/Tree';
// Campos, feedback e comportamentos de página
import ProgressPage from './pages/componentes/Progress';
import ErrorStatePage from './pages/componentes/ErrorState';
import ErrorSummaryPage from './pages/componentes/ErrorSummary';
import FormSubmitPage from './pages/componentes/FormSubmit';
import ValidacaoPage from './pages/comecar/Validacao';
import ReceitasPage from './pages/comecar/Receitas';
import FerramentasPage from './pages/comecar/Ferramentas';
import ServidorArquivosPage from './pages/comecar/ServidorArquivos';
import GuiaReactPage from './pages/guias/React';
import GuiaLaravelPage from './pages/guias/Laravel';
import GuiaSpringPage from './pages/guias/Spring';
import GuiaAspNetPage from './pages/guias/AspNet';
import GuiaBootstrapPage from './pages/guias/Bootstrap';
import GuiaSemBuildPage from './pages/guias/SemBuild';
import GuiaAngularPage from './pages/guias/Angular';
import GuiaTanStackQueryPage from './pages/guias/TanStackQuery';
import PersonalizacaoPage from './pages/fundamentos/Personalizacao';
import CopyPage from './pages/componentes/Copy';
import TimelinePage from './pages/componentes/Timeline';
import NotificationsPage from './pages/componentes/Notifications';
import DirtyGuardPage from './pages/componentes/DirtyGuard';
import FileViewerPage from './pages/componentes/FileViewer';
import FileManagerPage from './pages/componentes/FileManager';
import SessionTimeoutPage from './pages/componentes/SessionTimeout';
import ConditionalPage from './pages/componentes/Conditional';
import CepPage from './pages/componentes/Cep';
import InputGroupPage from './pages/componentes/InputGroup';
import LookupPage from './pages/componentes/Lookup';
import OptionCardPage from './pages/componentes/OptionCard';
import IconDiscPage from './pages/componentes/IconDisc';
import OtpPage from './pages/componentes/Otp';
import PasswordPage from './pages/componentes/Password';
// Avatar, busca, agenda, imagem e avisos
import AgendaPage from './pages/componentes/Agenda';
import AvatarPage from './pages/componentes/Avatar';
import BannerPage from './pages/componentes/Banner';
import CommandPage from './pages/componentes/Command';
import DescriptionListPage from './pages/componentes/DescriptionList';
import DividerPage from './pages/componentes/Divider';
import SegmentedPage from './pages/componentes/Segmented';
import TagPage from './pages/componentes/Tag';
import TimePickerPage from './pages/componentes/TimePicker';
import IdiomasPage from './pages/comecar/Idiomas';
import ImportacaoSeletivaPage from './pages/comecar/ImportacaoSeletiva';
import NovidadesPage from './pages/comecar/Novidades';
import GuiaTailwindPage from './pages/guias/Tailwind';
// Imagem
import CarouselPage from './pages/componentes/Carousel';
import GalleryPage from './pages/componentes/Gallery';
import ImageComparePage from './pages/componentes/ImageCompare';
import ImagePage from './pages/componentes/Image';
import ImageCropperPage from './pages/componentes/ImageCropper';

export type SectionId =
  | 'comecar'
  | 'guias'
  | 'fundamentos'
  | 'templates'
  | 'acoes'
  | 'formularios'
  | 'datas'
  | 'navegacao'
  | 'superficies'
  | 'feedback'
  | 'dados'
  | 'midia'
  | 'pagina'
  | 'componentes';

export interface DocRoute {
  /** Caminho do hash, com barra inicial (`/componentes/button`). */
  path: string;
  /** Texto do menu, do h1, do breadcrumb e do `document.title`. */
  title: string;
  section: SectionId;
  /** Corpo da página. Ausente: a rota mostra a página "Em breve". */
  page?: ComponentType;
  /**
   * Só nas páginas de componente: `stable` segue o SemVer; `experimental` pode mudar a API numa
   * versão menor; `deprecated` sai na próxima versão maior (ver a página Políticas). Preenchido
   * por `experimentalComponents` e `deprecatedComponents` abaixo.
   */
  stability?: 'stable' | 'experimental' | 'deprecated';
  /** Só com `stability: 'deprecated'`: versão da depreciação e o caminho do substituto. */
  deprecation?: { since: string; replacement?: string };
}

export const sections: readonly { id: SectionId; title: string }[] = [
  { id: 'comecar', title: 'Começar' },
  { id: 'guias', title: 'Guias por stack' },
  { id: 'fundamentos', title: 'Fundamentos' },
  { id: 'templates', title: 'Templates' },
  { id: 'acoes', title: 'Ações' },
  { id: 'formularios', title: 'Formulários' },
  { id: 'datas', title: 'Datas e horários' },
  { id: 'navegacao', title: 'Navegação e estrutura' },
  { id: 'superficies', title: 'Superfícies e camadas' },
  { id: 'feedback', title: 'Feedback' },
  { id: 'dados', title: 'Dados e exibição' },
  { id: 'midia', title: 'Imagem' },
  { id: 'pagina', title: 'Recursos de página' },
];

/** Categoria de cada página de componente (o caminho continua em /componentes/...). */
const componentCategory: Record<string, SectionId> = {
  ...Object.fromEntries(['button', 'button-group', 'dropdown', 'copy'].map((s) => [s, 'acoes'])),
  ...Object.fromEntries(
    [
      'field',
      'fieldset',
      'error-summary',
      'input',
      'textarea',
      'select',
      'checkbox',
      'radio',
      'switch',
      'segmented',
      'input-group',
      'password',
      'otp',
      'combobox',
      'multi-select',
      'lookup',
      'option-card',
      'cep',
      'file-input',
      'file-upload',
      'editor',
    ].map((s) => [s, 'formularios']),
  ),
  ...Object.fromEntries(
    ['date-input', 'date-picker', 'date-range-picker', 'time-picker', 'agenda'].map((s) => [
      s,
      'datas',
    ]),
  ),
  ...Object.fromEntries(
    [
      'app-shell',
      'sidebar',
      'navbar',
      'page-header',
      'breadcrumb',
      'tabs',
      'pagination',
      'stepper',
      'command',
    ].map((s) => [s, 'navegacao']),
  ),
  ...Object.fromEntries(
    ['card', 'accordion', 'divider', 'modal', 'drawer', 'popover', 'tooltip'].map((s) => [
      s,
      'superficies',
    ]),
  ),
  ...Object.fromEntries(
    [
      'alert',
      'banner',
      'toast',
      'dialogos',
      'page-loader',
      'spinner',
      'skeleton',
      'progress',
      'empty-state',
      'error-state',
      'notifications',
    ].map((s) => [s, 'feedback']),
  ),
  ...Object.fromEntries(
    [
      'table',
      'table-avancada',
      'datagrid',
      'graficos',
      'filter-bar',
      'stat',
      'description-list',
      'timeline',
      'icon-disc',
      'badge',
      'tag',
      'avatar',
      'tree',
      'sortable',
      'kanban',
    ].map((s) => [s, 'dados']),
  ),
  ...Object.fromEntries(
    ['image', 'gallery', 'image-cropper', 'carousel', 'image-compare'].map((s) => [s, 'midia']),
  ),
  ...Object.fromEntries(
    ['dirty-guard', 'session-timeout', 'conditional', 'form-submit', 'file-viewer', 'files'].map(
      (s) => [s, 'pagina'],
    ),
  ),
};

/** Componentes (pelo fim do caminho) cuja API ainda pode mudar numa versão menor. */
const experimentalComponents: ReadonlySet<string> = new Set([
  'editor',
  'agenda',
  'command',
  'gallery',
  'carousel',
  'image-compare',
  'image-cropper',
  'tree',
  'sortable',
  'lookup',
  'table-avancada',
  'datagrid',
  'graficos',
  'kanban',
  'file-viewer',
  'files',
]);

/**
 * Componentes depreciados (pelo fim do caminho): versão da depreciação e caminho do substituto.
 * Vazio desde a 1.0.0. Na versão maior seguinte, a página sai e o caminho entra no guia de migração.
 */
const deprecatedComponents: ReadonlyMap<string, { since: string; replacement?: string }> =
  new Map();

const allRoutes: readonly DocRoute[] = [
  // Começar
  { path: '/', title: 'Introdução', section: 'comecar', page: Introducao },
  { path: '/comecar/instalacao', title: 'Instalação', section: 'comecar', page: Instalacao },
  {
    path: '/comecar/importacao-seletiva',
    title: 'Importação seletiva',
    section: 'comecar',
    page: ImportacaoSeletivaPage,
  },
  { path: '/comecar/uso-com-html', title: 'Uso com HTML', section: 'comecar', page: UsoComHtml },
  { path: '/comecar/uso-com-react', title: 'Uso com React', section: 'comecar', page: UsoComReact },
  {
    path: '/comecar/uso-com-vue',
    title: 'Uso com Vue',
    section: 'comecar',
    page: UsoComVuePage,
  },
  {
    path: '/comecar/comportamento',
    title: 'Comportamento (JS)',
    section: 'comecar',
    page: Comportamento,
  },
  {
    path: '/comecar/eventos',
    title: 'Referência de eventos',
    section: 'comecar',
    page: EventosPage,
  },
  { path: '/comecar/mascara', title: 'Máscara de entrada', section: 'comecar', page: MascaraPage },
  {
    path: '/comecar/validacao',
    title: 'Validação de formulários',
    section: 'comecar',
    page: ValidacaoPage,
  },
  {
    path: '/comecar/ferramentas-de-desenvolvimento',
    title: 'Ferramentas de desenvolvimento',
    section: 'comecar',
    page: FerramentasPage,
  },
  {
    path: '/comecar/receitas-formulario',
    title: 'Receitas de formulário',
    section: 'comecar',
    page: ReceitasPage,
  },
  {
    path: '/comecar/servidor-arquivos',
    title: 'Servidor de arquivos',
    section: 'comecar',
    page: ServidorArquivosPage,
  },
  {
    path: '/comecar/formatadores',
    title: 'Formatadores',
    section: 'comecar',
    page: FormatadoresPage,
  },
  {
    path: '/comecar/exportacao',
    title: 'Exportação de tabelas',
    section: 'comecar',
    page: ExportacaoPage,
  },
  { path: '/comecar/idiomas', title: 'Idiomas e textos', section: 'comecar', page: IdiomasPage },
  {
    path: '/comecar/acessibilidade',
    title: 'Acessibilidade',
    section: 'comecar',
    page: AcessibilidadePage,
  },
  { path: '/comecar/novidades', title: 'Novidades', section: 'comecar', page: NovidadesPage },
  { path: '/comecar/politicas', title: 'Políticas', section: 'comecar', page: PoliticasPage },
  { path: '/comecar/quem-usa', title: 'Quem usa', section: 'comecar', page: QuemUsaPage },

  // Guias por stack
  { path: '/guias/sem-build', title: 'HTML sem build', section: 'guias', page: GuiaSemBuildPage },
  { path: '/guias/react', title: 'React e Next.js', section: 'guias', page: GuiaReactPage },
  {
    path: '/guias/tanstack-query',
    title: 'TanStack Query',
    section: 'guias',
    page: GuiaTanStackQueryPage,
  },
  {
    path: '/guias/tailwind',
    title: 'Uso com Tailwind e shadcn/ui',
    section: 'guias',
    page: GuiaTailwindPage,
  },
  { path: '/guias/angular', title: 'Angular', section: 'guias', page: GuiaAngularPage },
  { path: '/guias/laravel', title: 'Laravel', section: 'guias', page: GuiaLaravelPage },
  { path: '/guias/spring-boot', title: 'Spring Boot', section: 'guias', page: GuiaSpringPage },
  { path: '/guias/aspnet-core', title: 'ASP.NET Core', section: 'guias', page: GuiaAspNetPage },
  {
    path: '/guias/vindo-do-bootstrap',
    title: 'Vindo do Bootstrap',
    section: 'guias',
    page: GuiaBootstrapPage,
  },

  // Fundamentos
  { path: '/fundamentos/tokens', title: 'Tokens', section: 'fundamentos', page: Tokens },
  {
    path: '/fundamentos/temas-e-eixos',
    title: 'Temas e eixos',
    section: 'fundamentos',
    page: TemasEEixos,
  },
  {
    path: '/fundamentos/personalizacao',
    title: 'Personalização',
    section: 'fundamentos',
    page: PersonalizacaoPage,
  },
  {
    path: '/fundamentos/tipografia',
    title: 'Tipografia',
    section: 'fundamentos',
    page: Tipografia,
  },
  { path: '/fundamentos/layout', title: 'Layout', section: 'fundamentos', page: LayoutPage },
  { path: '/fundamentos/icones', title: 'Ícones', section: 'fundamentos', page: Icones },

  // Componentes (ordem alfabética; Pagination e Empty State são partes do Table)
  {
    path: '/componentes/accordion',
    title: 'Accordion',
    section: 'componentes',
    page: AccordionPage,
  },
  { path: '/componentes/alert', title: 'Alert', section: 'componentes', page: AlertPage },
  {
    path: '/componentes/app-shell',
    title: 'App Shell',
    section: 'componentes',
    page: AppShellPage,
  },
  {
    path: '/componentes/sortable',
    title: 'Arrastar e soltar (Sortable)',
    section: 'componentes',
    page: SortablePage,
  },
  {
    path: '/componentes/tree',
    title: 'Árvore (Tree)',
    section: 'componentes',
    page: TreePage,
  },
  {
    path: '/componentes/filter-bar',
    title: 'Barra de filtros',
    section: 'componentes',
    page: FilterBarPage,
  },
  { path: '/componentes/badge', title: 'Badge', section: 'componentes', page: BadgePage },
  {
    path: '/componentes/breadcrumb',
    title: 'Breadcrumb',
    section: 'componentes',
    page: BreadcrumbPage,
  },
  { path: '/componentes/button', title: 'Button', section: 'componentes', page: ButtonPage },
  {
    path: '/componentes/button-group',
    title: 'Button Group',
    section: 'componentes',
    page: ButtonGroupPage,
  },
  { path: '/componentes/card', title: 'Card', section: 'componentes', page: CardPage },
  {
    path: '/componentes/page-header',
    title: 'Cabeçalho de página',
    section: 'componentes',
    page: PageHeaderPage,
  },
  {
    path: '/componentes/cep',
    title: 'CEP (consulta de endereço)',
    section: 'componentes',
    page: CepPage,
  },
  { path: '/componentes/checkbox', title: 'Checkbox', section: 'componentes', page: CheckboxPage },
  {
    path: '/componentes/otp',
    title: 'Código de verificação (OTP)',
    section: 'componentes',
    page: OtpPage,
  },
  {
    path: '/componentes/combobox',
    title: 'Combobox (autocomplete)',
    section: 'componentes',
    page: ComboboxPage,
  },
  {
    path: '/componentes/date-input',
    title: 'Date Input',
    section: 'componentes',
    page: DateInputPage,
  },
  {
    path: '/componentes/date-picker',
    title: 'Date Picker',
    section: 'componentes',
    page: DatePickerPage,
  },
  {
    path: '/componentes/date-range-picker',
    title: 'Date Range Picker',
    section: 'componentes',
    page: DateRangePickerPage,
  },
  {
    path: '/componentes/dialogos',
    title: 'Diálogos (alert, confirm, prompt)',
    section: 'componentes',
    page: DialogsPage,
  },
  { path: '/componentes/drawer', title: 'Drawer', section: 'componentes', page: DrawerPage },
  { path: '/componentes/dropdown', title: 'Dropdown', section: 'componentes', page: DropdownPage },
  { path: '/componentes/field', title: 'Field', section: 'componentes', page: FieldPage },
  { path: '/componentes/fieldset', title: 'Fieldset', section: 'componentes', page: FieldsetPage },
  {
    path: '/componentes/file-input',
    title: 'File Input',
    section: 'componentes',
    page: FileInputPage,
  },
  {
    path: '/componentes/file-upload',
    title: 'File Upload',
    section: 'componentes',
    page: FileUploadPage,
  },
  {
    path: '/componentes/input-group',
    title: 'Grupo de campo e número',
    section: 'componentes',
    page: InputGroupPage,
  },
  { path: '/componentes/stat', title: 'Indicador (Stat)', section: 'componentes', page: StatPage },
  { path: '/componentes/input', title: 'Input', section: 'componentes', page: InputPage },
  {
    path: '/componentes/option-card',
    title: 'Cartão de opção',
    section: 'componentes',
    page: OptionCardPage,
  },
  {
    path: '/componentes/icon-disc',
    title: 'Disco de ícone',
    section: 'componentes',
    page: IconDiscPage,
  },
  {
    path: '/componentes/lookup',
    title: 'Lookup (busca por código)',
    section: 'componentes',
    page: LookupPage,
  },
  { path: '/componentes/modal', title: 'Modal', section: 'componentes', page: ModalPage },
  {
    path: '/componentes/multi-select',
    title: 'Multi Select',
    section: 'componentes',
    page: MultiSelectPage,
  },
  { path: '/componentes/navbar', title: 'Navbar', section: 'componentes', page: NavbarPage },
  {
    path: '/componentes/page-loader',
    title: 'Page Loader',
    section: 'componentes',
    page: PageLoaderPage,
  },
  { path: '/componentes/popover', title: 'Popover', section: 'componentes', page: PopoverPage },
  { path: '/componentes/radio', title: 'Radio', section: 'componentes', page: RadioPage },
  { path: '/componentes/password', title: 'Senha', section: 'componentes', page: PasswordPage },
  { path: '/componentes/select', title: 'Select', section: 'componentes', page: SelectPage },
  { path: '/componentes/sidebar', title: 'Sidebar', section: 'componentes', page: SidebarPage },
  { path: '/componentes/skeleton', title: 'Skeleton', section: 'componentes', page: SkeletonPage },
  { path: '/componentes/spinner', title: 'Spinner', section: 'componentes', page: SpinnerPage },
  { path: '/componentes/switch', title: 'Switch', section: 'componentes', page: SwitchPage },
  { path: '/componentes/table', title: 'Table', section: 'componentes', page: TablePage },
  { path: '/componentes/kanban', title: 'Kanban', section: 'componentes', page: KanbanPage },
  {
    path: '/componentes/datagrid',
    title: 'DataGrid',
    section: 'componentes',
    page: DataGridPage,
  },
  {
    path: '/componentes/graficos',
    title: 'Gráficos',
    section: 'componentes',
    page: ChartsPage,
  },
  {
    path: '/componentes/table-avancada',
    title: 'Table avançada',
    section: 'componentes',
    page: TableAvancadaPage,
  },
  {
    path: '/componentes/pagination',
    title: 'Pagination',
    section: 'componentes',
    page: PaginationPage,
  },
  {
    path: '/componentes/empty-state',
    title: 'Empty State',
    section: 'componentes',
    page: EmptyStatePage,
  },
  {
    path: '/componentes/stepper',
    title: 'Stepper e Wizard',
    section: 'componentes',
    page: StepperPage,
  },
  { path: '/componentes/progress', title: 'Progress', section: 'componentes', page: ProgressPage },
  {
    path: '/componentes/error-state',
    title: 'Estado de erro',
    section: 'componentes',
    page: ErrorStatePage,
  },
  {
    path: '/componentes/error-summary',
    title: 'Resumo de erros',
    section: 'componentes',
    page: ErrorSummaryPage,
  },
  {
    path: '/componentes/form-submit',
    title: 'Envio de formulário',
    section: 'componentes',
    page: FormSubmitPage,
  },
  { path: '/componentes/copy', title: 'Copiar e segredo', section: 'componentes', page: CopyPage },
  { path: '/componentes/timeline', title: 'Timeline', section: 'componentes', page: TimelinePage },
  {
    path: '/componentes/notifications',
    title: 'Notificações',
    section: 'componentes',
    page: NotificationsPage,
  },
  {
    path: '/componentes/dirty-guard',
    title: 'Alterações não salvas',
    section: 'componentes',
    page: DirtyGuardPage,
  },
  {
    path: '/componentes/file-viewer',
    title: 'Visualizador de arquivos',
    section: 'componentes',
    page: FileViewerPage,
  },
  {
    path: '/componentes/files',
    title: 'Gerenciador de arquivos',
    section: 'componentes',
    page: FileManagerPage,
  },
  {
    path: '/componentes/session-timeout',
    title: 'Sessão por inatividade',
    section: 'componentes',
    page: SessionTimeoutPage,
  },
  {
    path: '/componentes/conditional',
    title: 'Campos condicionais',
    section: 'componentes',
    page: ConditionalPage,
  },
  // Avatar, tag, busca, agenda, imagem e avisos
  { path: '/componentes/avatar', title: 'Avatar', section: 'componentes', page: AvatarPage },
  { path: '/componentes/tag', title: 'Tag', section: 'componentes', page: TagPage },
  { path: '/componentes/divider', title: 'Divider', section: 'componentes', page: DividerPage },
  {
    path: '/componentes/command',
    title: 'Paleta de comandos',
    section: 'componentes',
    page: CommandPage,
  },
  { path: '/componentes/agenda', title: 'Agenda', section: 'componentes', page: AgendaPage },
  {
    path: '/componentes/time-picker',
    title: 'Time Picker',
    section: 'componentes',
    page: TimePickerPage,
  },
  {
    path: '/componentes/segmented',
    title: 'Controle segmentado',
    section: 'componentes',
    page: SegmentedPage,
  },
  {
    path: '/componentes/description-list',
    title: 'Lista de descrição',
    section: 'componentes',
    page: DescriptionListPage,
  },
  { path: '/componentes/banner', title: 'Banner', section: 'componentes', page: BannerPage },
  // Imagem
  { path: '/componentes/image', title: 'Imagem', section: 'componentes', page: ImagePage },
  { path: '/componentes/gallery', title: 'Galeria', section: 'componentes', page: GalleryPage },
  { path: '/componentes/carousel', title: 'Carrossel', section: 'componentes', page: CarouselPage },
  {
    path: '/componentes/image-compare',
    title: 'Comparação de imagens',
    section: 'componentes',
    page: ImageComparePage,
  },
  {
    path: '/componentes/image-cropper',
    title: 'Corte de imagem',
    section: 'componentes',
    page: ImageCropperPage,
  },
  {
    path: '/componentes/editor',
    title: 'Editor de conteúdo',
    section: 'componentes',
    page: EditorPage,
  },
  { path: '/componentes/tabs', title: 'Tabs', section: 'componentes', page: TabsPage },
  { path: '/componentes/textarea', title: 'Textarea', section: 'componentes', page: TextareaPage },
  { path: '/componentes/tooltip', title: 'Tooltip', section: 'componentes', page: TooltipPage },
  { path: '/componentes/toast', title: 'Toast', section: 'componentes', page: ToastPage },
  // Templates
  { path: '/templates', title: 'Templates', section: 'templates', page: TemplatesPage },
  {
    path: '/templates/licenca',
    title: 'Licença dos templates',
    section: 'templates',
    page: LicencaTemplatesPage,
  },
];

const collator = new Intl.Collator('pt-BR');

/** Componentes vão para a sua categoria, em ordem alfabética dentro dela. */
export const routes: readonly DocRoute[] = allRoutes
  .map((r): DocRoute => {
    if (!r.path.startsWith('/componentes/')) return r;
    const slug = r.path.slice('/componentes/'.length);
    const deprecation = deprecatedComponents.get(slug);
    return {
      ...r,
      section: componentCategory[slug] ?? r.section,
      stability: deprecation
        ? 'deprecated'
        : experimentalComponents.has(slug)
          ? 'experimental'
          : 'stable',
      ...(deprecation ? { deprecation } : {}),
    };
  })
  .sort((a, b) => {
    const sa = sections.findIndex((s) => s.id === a.section);
    const sb = sections.findIndex((s) => s.id === b.section);
    if (sa !== sb) return sa - sb;
    return a.section === 'comecar' ||
      a.section === 'guias' ||
      a.section === 'fundamentos' ||
      a.section === 'templates'
      ? 0
      : collator.compare(a.title, b.title);
  });

export function findRoute(path: string): DocRoute | undefined {
  return routes.find((route) => route.path === path);
}
