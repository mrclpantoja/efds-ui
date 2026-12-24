// @efds-ui/vue (experimental): componentes Vue 3 finos sobre o @efds-ui/core e o @efds-ui/behavior.
// Nenhum componente tem identidade visual própria: só monta classes `.eds-*` e atributos HTML/ARIA.

// Ações
export { Button } from './components/Button';
export type { ButtonSize, ButtonVariant } from './components/Button';

// Formulários
export { Field } from './components/Field';
export { Fieldset } from './components/Fieldset';
export { Input } from './components/Input';
export type { InputMaskName, InputSize } from './components/Input';
export { Textarea } from './components/Textarea';
export type { TextareaSize } from './components/Textarea';
export { Select } from './components/Select';
export type { SelectSize } from './components/Select';
export { Checkbox } from './components/Checkbox';
export type { CheckboxSize } from './components/Checkbox';
export { Radio } from './components/Radio';
export type { RadioSize } from './components/Radio';
export { Switch } from './components/Switch';
export type { SwitchSize } from './components/Switch';
export { Combobox } from './components/Combobox';
export type { ComboboxOption, ComboboxTexts } from './components/Combobox';
export { DatePicker } from './components/DatePicker';
export type { DatePickerTexts } from './components/DatePicker';
export { FileUpload } from './components/FileUpload';
export type { FileUploadTexts } from './components/FileUpload';

// Feedback e superfícies
export { Alert } from './components/Alert';
export type { AlertTexts, AlertTone } from './components/Alert';
export { Badge } from './components/Badge';
export type { BadgeSize, BadgeTone } from './components/Badge';
export { Tag } from './components/Tag';
export type { TagTexts, TagTone } from './components/Tag';
export {
  Card,
  CardActions,
  CardBody,
  CardFooter,
  CardHeader,
  CardLink,
  CardTitle,
} from './components/Card';
export type { CardVariant } from './components/Card';
export { Drawer, Modal } from './components/Dialogs';
export type { DialogShellTexts } from './components/Dialogs';

// Navegação e disclosure
export { Tab, TabList, TabPanel, Tabs } from './components/Tabs';
export { Dropdown, DropdownItem, DropdownSeparator } from './components/Dropdown';
export { Tooltip } from './components/Tooltip';
export type { Placement } from './components/Tooltip';
export { Popover } from './components/Popover';
export { Accordion, AccordionItem } from './components/Accordion';
export {
  Breadcrumb,
  BreadcrumbItem,
  Pagination,
  getPaginationSlots,
} from './components/Navigation';
export type { BreadcrumbTexts, PaginationTexts } from './components/Navigation';
export {
  AppShell,
  AppShellHeader,
  AppShellNavToggle,
  Sidebar,
  SidebarGroup,
  SidebarItem,
  SidebarSection,
} from './components/AppShell';
export type { AppShellTexts, SidebarTexts } from './components/AppShell';

// Dados
export { Table, TableFilter, TableSortHeader } from './components/Table';
export type { TableSort, TableSortDetail } from './components/Table';

// Composables
export { useEdsBehavior } from './composables/useEdsBehavior';
export type {
  BehaviorInit,
  EdsEventHandler,
  UseEdsBehaviorOptions,
} from './composables/useEdsBehavior';
export { useToast } from './composables/useToast';
export type { ToastApi, ToastOptions } from './composables/useToast';
export { useDialog } from './composables/useDialog';
export type { DialogApi, DialogOptions, DialogTone } from './composables/useDialog';
