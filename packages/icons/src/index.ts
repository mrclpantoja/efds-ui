import { createIcon } from './createIcon';

export type { IconProps, IconComponent } from './createIcon';

/* Traço 2, viewBox 24, um só path por ícone. Um export nomeado por ícone: tree-shakeable. */
export const SearchIcon = /*#__PURE__*/ createIcon(
  'SearchIcon',
  'M11 4a7 7 0 100 14 7 7 0 000-14zm9 16l-4-4',
);
export const FilterIcon = /*#__PURE__*/ createIcon('FilterIcon', 'M3 5h18l-7 8v6l-4 2v-8z');
export const MoreIcon = /*#__PURE__*/ createIcon('MoreIcon', 'M5 12h.01M12 12h.01M19 12h.01');
export const PlusIcon = /*#__PURE__*/ createIcon('PlusIcon', 'M12 5v14M5 12h14');
export const EditIcon = /*#__PURE__*/ createIcon(
  'EditIcon',
  'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
);
export const TrashIcon = /*#__PURE__*/ createIcon(
  'TrashIcon',
  'M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14',
);
export const ChevronDownIcon = /*#__PURE__*/ createIcon('ChevronDownIcon', 'M6 9l6 6 6-6');
export const ChevronUpIcon = /*#__PURE__*/ createIcon('ChevronUpIcon', 'M6 15l6-6 6 6');
export const ChevronLeftIcon = /*#__PURE__*/ createIcon('ChevronLeftIcon', 'M15 6l-6 6 6 6');
export const ChevronRightIcon = /*#__PURE__*/ createIcon('ChevronRightIcon', 'M9 6l6 6-6 6');
export const CloseIcon = /*#__PURE__*/ createIcon('CloseIcon', 'M18 6L6 18M6 6l12 12');
export const CheckIcon = /*#__PURE__*/ createIcon('CheckIcon', 'M5 12.5l4.5 4.5L19 7.5');
export const ArrowUpIcon = /*#__PURE__*/ createIcon('ArrowUpIcon', 'M12 19V5m0 0l-6 6m6-6l6 6');
export const ArrowDownIcon = /*#__PURE__*/ createIcon('ArrowDownIcon', 'M12 5v14m0 0l-6-6m6 6l6-6');
export const MenuIcon = /*#__PURE__*/ createIcon('MenuIcon', 'M4 6h16M4 12h16M4 18h16');
export const BellIcon = /*#__PURE__*/ createIcon(
  'BellIcon',
  'M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8zm4 13h4',
);
export const UserIcon = /*#__PURE__*/ createIcon(
  'UserIcon',
  'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21a8 8 0 0116 0',
);
export const DownloadIcon = /*#__PURE__*/ createIcon(
  'DownloadIcon',
  'M12 3v12m0 0l-4-4m4 4l4-4M5 21h14',
);
export const MoreVerticalIcon = /*#__PURE__*/ createIcon(
  'MoreVerticalIcon',
  'M12 5h.01M12 12h.01M12 19h.01',
);
export const DashboardIcon = /*#__PURE__*/ createIcon(
  'DashboardIcon',
  'M4 3h5a1 1 0 011 1v7a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1zM15 3h5a1 1 0 011 1v3a1 1 0 01-1 1h-5a1 1 0 01-1-1V4a1 1 0 011-1zM15 12h5a1 1 0 011 1v7a1 1 0 01-1 1h-5a1 1 0 01-1-1v-7a1 1 0 011-1zM4 16h5a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3a1 1 0 011-1z',
);
export const UsersIcon = /*#__PURE__*/ createIcon(
  'UsersIcon',
  'M9 4a4 4 0 100 8 4 4 0 000-8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 8M22 21a7 7 0 00-4-6.3',
);
export const UserPlusIcon = /*#__PURE__*/ createIcon(
  'UserPlusIcon',
  'M9 4a4 4 0 100 8 4 4 0 000-8zM2 21a7 7 0 0114 0M19 8v6M16 11h6',
);
export const ArrowLeftIcon = /*#__PURE__*/ createIcon('ArrowLeftIcon', 'M10 19l-7-7 7-7M3 12h18');
export const CopyIcon = /*#__PURE__*/ createIcon(
  'CopyIcon',
  'M11 9h8a2 2 0 012 2v8a2 2 0 01-2 2h-8a2 2 0 01-2-2v-8a2 2 0 012-2zM5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1',
);
export const CalendarIcon = /*#__PURE__*/ createIcon(
  'CalendarIcon',
  'M8 3v4M16 3v4M6 5h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2zM4 11h16',
);
export const ChartIcon = /*#__PURE__*/ createIcon(
  'ChartIcon',
  'M4 4v16h16M8 16v-5M12 16V8M16 16v-3',
);

/* Ações e controles */
export const LinkIcon = /*#__PURE__*/ createIcon(
  'LinkIcon',
  'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
);
export const ExternalLinkIcon = /*#__PURE__*/ createIcon(
  'ExternalLinkIcon',
  'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5',
);
export const UploadIcon = /*#__PURE__*/ createIcon(
  'UploadIcon',
  'M12 15V3m0 0L8 7m4-4l4 4M5 21h14',
);
export const MinusIcon = /*#__PURE__*/ createIcon('MinusIcon', 'M5 12h14');
export const SortIcon = /*#__PURE__*/ createIcon('SortIcon', 'M8 9l4-4 4 4M8 15l4 4 4-4');
export const GripIcon = /*#__PURE__*/ createIcon(
  'GripIcon',
  'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
);
export const UndoIcon = /*#__PURE__*/ createIcon(
  'UndoIcon',
  'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
);
export const RedoIcon = /*#__PURE__*/ createIcon(
  'RedoIcon',
  'M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3',
);
export const RefreshIcon = /*#__PURE__*/ createIcon(
  'RefreshIcon',
  'M20 11a8 8 0 00-14.3-4L3.5 9.5M3.5 4.5v5h5M4 13a8 8 0 0014.3 4l2.2-2.5M20.5 19.5v-5h-5',
);
export const RotateIcon = /*#__PURE__*/ createIcon(
  'RotateIcon',
  'M21 12a9 9 0 11-2.6-6.4L21 8M21 3v5h-5',
);
export const EyeIcon = /*#__PURE__*/ createIcon(
  'EyeIcon',
  'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM15 12a3 3 0 11-6 0 3 3 0 016 0z',
);
export const EyeOffIcon = /*#__PURE__*/ createIcon(
  'EyeOffIcon',
  'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM15 12a3 3 0 11-6 0 3 3 0 016 0zM3 3l18 18',
);
export const ZoomInIcon = /*#__PURE__*/ createIcon(
  'ZoomInIcon',
  'M11 4a7 7 0 100 14 7 7 0 000-14zm9 16l-4-4M11 8v6M8 11h6',
);
export const ZoomOutIcon = /*#__PURE__*/ createIcon(
  'ZoomOutIcon',
  'M11 4a7 7 0 100 14 7 7 0 000-14zm9 16l-4-4M8 11h6',
);
export const FullscreenIcon = /*#__PURE__*/ createIcon(
  'FullscreenIcon',
  'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
);
export const FullscreenExitIcon = /*#__PURE__*/ createIcon(
  'FullscreenExitIcon',
  'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
);
export const PlayIcon = /*#__PURE__*/ createIcon('PlayIcon', 'M7 4l13 8-13 8z');
export const PauseIcon = /*#__PURE__*/ createIcon('PauseIcon', 'M8 5v14M16 5v14');
export const PrintIcon = /*#__PURE__*/ createIcon(
  'PrintIcon',
  'M7 8V3h10v5M7 17H5a2 2 0 01-2-2v-5a2 2 0 012-2h14a2 2 0 012 2v5a2 2 0 01-2 2h-2M7 14h10v7H7z',
);
export const SaveIcon = /*#__PURE__*/ createIcon(
  'SaveIcon',
  'M5 3h11l5 5v11a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM7 3v5h8V3M7 21v-7h10v7',
);
export const ShareIcon = /*#__PURE__*/ createIcon(
  'ShareIcon',
  'M18 2.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM6 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM18 16.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM8.2 10.7l7.6-4.4M8.2 13.3l7.6 4.4',
);
export const ArchiveIcon = /*#__PURE__*/ createIcon(
  'ArchiveIcon',
  'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
);
export const PinIcon = /*#__PURE__*/ createIcon(
  'PinIcon',
  'M9 3h6M10 3v6l-3 4v1h10v-1l-3-4V3M12 14v7',
);
export const BookmarkIcon = /*#__PURE__*/ createIcon(
  'BookmarkIcon',
  'M6 4a1 1 0 011-1h10a1 1 0 011 1v17l-6-4.5L6 21z',
);
export const StarIcon = /*#__PURE__*/ createIcon(
  'StarIcon',
  'M12 2.5L14.4 8.7L21 9.1L15.9 13.3L17.6 19.7L12 16.1L6.4 19.7L8.1 13.3L3 9.1L9.6 8.7z',
);

/* Sistema e acesso */
export const ArrowRightIcon = /*#__PURE__*/ createIcon('ArrowRightIcon', 'M14 5l7 7-7 7M21 12H3');
export const HomeIcon = /*#__PURE__*/ createIcon(
  'HomeIcon',
  'M3 11l9-8 9 8M5 9.5V20a1 1 0 001 1h12a1 1 0 001-1V9.5M10 21v-6h4v6',
);
export const SettingsIcon = /*#__PURE__*/ createIcon(
  'SettingsIcon',
  'M10.2 5.3L10.5 2.7L13.5 2.7L13.8 5.3L15.5 6L17.5 4.4L19.6 6.5L18 8.6L18.7 10.2L21.3 10.5L21.3 13.5L18.7 13.8L18 15.4L19.6 17.5L17.5 19.6L15.5 18L13.8 18.7L13.5 21.3L10.5 21.3L10.2 18.7L8.6 18L6.5 19.6L4.4 17.5L6 15.4L5.3 13.8L2.7 13.5L2.7 10.5L5.3 10.2L6 8.6L4.4 6.5L6.5 4.4L8.5 6zM12 9a3 3 0 100 6 3 3 0 000-6z',
);
export const PaletteIcon = /*#__PURE__*/ createIcon(
  'PaletteIcon',
  'M12 3a9 9 0 000 18c1.4 0 2-.9 2-2 0-1.7.6-3 2.5-3H18a3 3 0 003-3c0-5.5-4-10-9-10zM7.5 13h.01M9 8.5h.01M13.5 7h.01M17 10.5h.01',
);
export const LockIcon = /*#__PURE__*/ createIcon(
  'LockIcon',
  'M6 11h12a1 1 0 011 1v8a1 1 0 01-1 1H6a1 1 0 01-1-1v-8a1 1 0 011-1zM8 11V7a4 4 0 018 0v4M12 15v2',
);
export const UnlockIcon = /*#__PURE__*/ createIcon(
  'UnlockIcon',
  'M6 11h12a1 1 0 011 1v8a1 1 0 01-1 1H6a1 1 0 01-1-1v-8a1 1 0 011-1zM8 11V7a4 4 0 017.7-1.5M12 15v2',
);
export const KeyIcon = /*#__PURE__*/ createIcon(
  'KeyIcon',
  'M8 11a4.5 4.5 0 100 9 4.5 4.5 0 000-9zM11.2 12.3L20 3.5M16.5 7l3 3',
);
export const LogInIcon = /*#__PURE__*/ createIcon(
  'LogInIcon',
  'M14 4h5a1 1 0 011 1v14a1 1 0 01-1 1h-5M10 16l4-4-4-4M14 12H3',
);
export const LogOutIcon = /*#__PURE__*/ createIcon(
  'LogOutIcon',
  'M10 4H5a1 1 0 00-1 1v14a1 1 0 001 1h5M17 16l4-4-4-4M21 12H9',
);
export const ShieldIcon = /*#__PURE__*/ createIcon(
  'ShieldIcon',
  'M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z',
);

/* Situação e avisos */
export const InfoIcon = /*#__PURE__*/ createIcon(
  'InfoIcon',
  'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5.5M12 7.5v.01',
);
export const AlertIcon = /*#__PURE__*/ createIcon(
  'AlertIcon',
  'M12 3a9 9 0 100 18 9 9 0 000-18zm0 5v5m0 3.5v.01',
);
export const WarningIcon = /*#__PURE__*/ createIcon(
  'WarningIcon',
  'M12 4L2.5 20h19zM12 10v4.5M12 17v.01',
);
export const QuestionIcon = /*#__PURE__*/ createIcon(
  'QuestionIcon',
  'M12 3a9 9 0 100 18 9 9 0 000-18zM9.5 9.5a2.5 2.5 0 113.6 2.2c-.7.4-1.1.9-1.1 1.8M12 16.8v.01',
);
export const CheckCircleIcon = /*#__PURE__*/ createIcon(
  'CheckCircleIcon',
  'M12 3a9 9 0 100 18 9 9 0 000-18zM8 12.5l3 3 5-6',
);
export const ErrorCircleIcon = /*#__PURE__*/ createIcon(
  'ErrorCircleIcon',
  'M12 3a9 9 0 100 18 9 9 0 000-18zM9 9l6 6M15 9l-6 6',
);
export const ClockIcon = /*#__PURE__*/ createIcon(
  'ClockIcon',
  'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
);
export const HourglassIcon = /*#__PURE__*/ createIcon(
  'HourglassIcon',
  'M6 3h12M6 21h12M7 3v4l5 5-5 5v4M17 3v4l-5 5 5 5v4',
);
export const FlagIcon = /*#__PURE__*/ createIcon('FlagIcon', 'M5 21V4M5 4h14l-3 4.5 3 4.5H5');

/* Arquivos e mídia */
export const FileIcon = /*#__PURE__*/ createIcon(
  'FileIcon',
  'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5',
);
export const FileTextIcon = /*#__PURE__*/ createIcon(
  'FileTextIcon',
  'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 13h6M9 17h6',
);
export const FileCheckIcon = /*#__PURE__*/ createIcon(
  'FileCheckIcon',
  'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 14.5l2 2 4-4',
);
export const FolderIcon = /*#__PURE__*/ createIcon(
  'FolderIcon',
  'M3 6a1 1 0 011-1h5l2 3h9a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1z',
);
export const FolderOpenIcon = /*#__PURE__*/ createIcon(
  'FolderOpenIcon',
  'M4 20a1 1 0 01-1-1V6a1 1 0 011-1h5l2 3h7a1 1 0 011 1v2M4 20l3-9h15l-3 9z',
);
export const PaperclipIcon = /*#__PURE__*/ createIcon(
  'PaperclipIcon',
  'M20 11.5l-8 8a5 5 0 01-7-7L13.5 4a3.3 3.3 0 014.7 4.7l-8.5 8.5a1.6 1.6 0 01-2.3-2.3L15 7.3',
);
export const CloudIcon = /*#__PURE__*/ createIcon(
  'CloudIcon',
  'M7 19a4.5 4.5 0 01-.7-8.9 6 6 0 0111.6-.5A4.8 4.8 0 0117 19z',
);
export const ImageIcon = /*#__PURE__*/ createIcon(
  'ImageIcon',
  'M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM3 16l5-5 4 4 3-3 6 6M9 9h.01',
);
export const VideoIcon = /*#__PURE__*/ createIcon(
  'VideoIcon',
  'M4 6h10a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1zM15 11l6-4v10l-6-4',
);

/* Comunicação */
export const MailIcon = /*#__PURE__*/ createIcon(
  'MailIcon',
  'M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zM3.5 6.5L12 13l8.5-6.5',
);
export const InboxIcon = /*#__PURE__*/ createIcon(
  'InboxIcon',
  'M3 13l3-8h12l3 8v6a1 1 0 01-1 1H4a1 1 0 01-1-1zM3 13h5l1.5 3h5l1.5-3h5',
);
export const SendIcon = /*#__PURE__*/ createIcon(
  'SendIcon',
  'M21 3L3 10.5l7.5 3L13.5 21zM21 3L10.5 13.5',
);
export const MessageIcon = /*#__PURE__*/ createIcon(
  'MessageIcon',
  'M5 4h14a2 2 0 012 2v9a2 2 0 01-2 2h-8l-5 4v-4H5a2 2 0 01-2-2V6a2 2 0 012-2zM8 9h8M8 12.5h5',
);
export const PhoneIcon = /*#__PURE__*/ createIcon(
  'PhoneIcon',
  'M5 3h4l2 5-2.5 2a12 12 0 005.5 5.5l2-2.5 5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z',
);
export const MegaphoneIcon = /*#__PURE__*/ createIcon(
  'MegaphoneIcon',
  'M4 10v4a1 1 0 001 1h3l10 5V4L8 9H5a1 1 0 00-1 1zM8 15l1 6h3l-1-4.5M21.5 10v4',
);
export const GlobeIcon = /*#__PURE__*/ createIcon(
  'GlobeIcon',
  'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 2.5 4 5.5 4 9s-1 6.5-4 9M12 3c-3 2.5-4 5.5-4 9s1 6.5 4 9',
);

/* Financeiro e comércio */
export const MoneyIcon = /*#__PURE__*/ createIcon(
  'MoneyIcon',
  'M3 6h18v12H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM6.5 12h.01M17.5 12h.01',
);
export const WalletIcon = /*#__PURE__*/ createIcon(
  'WalletIcon',
  'M18 9V5H5a2 2 0 000 4h15a1 1 0 011 1v9a1 1 0 01-1 1H5a2 2 0 01-2-2V7M16.5 14.5h.01',
);
export const CreditCardIcon = /*#__PURE__*/ createIcon(
  'CreditCardIcon',
  'M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zM3 10h18M7 15h3',
);
export const BankIcon = /*#__PURE__*/ createIcon(
  'BankIcon',
  'M3 9.5L12 3l9 6.5zM6 9.5V17M10 9.5V17M14 9.5V17M18 9.5V17M3 20.5h18',
);
export const PayableIcon = /*#__PURE__*/ createIcon(
  'PayableIcon',
  'M14 21H6V3h12v8M9 7h6M9 11h3M18 21v-7m0 0l-3 3m3-3l3 3',
);
export const ReceivableIcon = /*#__PURE__*/ createIcon(
  'ReceivableIcon',
  'M14 21H6V3h12v8M9 7h6M9 11h3M18 14v7m0 0l-3-3m3 3l3-3',
);
export const ReceiptIcon = /*#__PURE__*/ createIcon(
  'ReceiptIcon',
  'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
);
export const PercentIcon = /*#__PURE__*/ createIcon(
  'PercentIcon',
  'M19 5L5 19M7.5 5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM16.5 14a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
);
export const CalculatorIcon = /*#__PURE__*/ createIcon(
  'CalculatorIcon',
  'M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16.5h.01M12 16.5h.01M15 16.5h.01',
);
export const CartIcon = /*#__PURE__*/ createIcon(
  'CartIcon',
  'M2 4h3l2.5 11h11L21 7H5.7M9 19a1 1 0 100 2 1 1 0 000-2zM17 19a1 1 0 100 2 1 1 0 000-2z',
);
export const StoreIcon = /*#__PURE__*/ createIcon(
  'StoreIcon',
  'M4.5 4h15L21 9a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0zM5 12v8h14v-8M10 20v-4h4v4',
);
export const PackageIcon = /*#__PURE__*/ createIcon(
  'PackageIcon',
  'M12 3l8.5 4.5v9L12 21l-8.5-4.5v-9zM3.5 7.5L12 12l8.5-4.5M12 12v9',
);
export const TruckIcon = /*#__PURE__*/ createIcon(
  'TruckIcon',
  'M4 17H2V6h12v11H8M14 10h4.5L22 13.5V17h-2.5M14 17h1.5M6 15a2 2 0 100 4 2 2 0 000-4zM17.5 15a2 2 0 100 4 2 2 0 000-4z',
);
export const TagIcon = /*#__PURE__*/ createIcon('TagIcon', 'M3 4h9l9 9-8 8L3 11zM7.5 8.5h.01');
export const BarcodeIcon = /*#__PURE__*/ createIcon(
  'BarcodeIcon',
  'M4 6v12M8.5 6v12M12 6v12M16.5 6v12M20 6v12',
);
export const QrCodeIcon = /*#__PURE__*/ createIcon(
  'QrCodeIcon',
  'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3M20.5 14v3M14 20.5v.01M17.5 20.5h3',
);
export const BriefcaseIcon = /*#__PURE__*/ createIcon(
  'BriefcaseIcon',
  'M4 8h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1zM9 8V5a1 1 0 011-1h4a1 1 0 011 1v3M3 13h18',
);
export const BuildingIcon = /*#__PURE__*/ createIcon(
  'BuildingIcon',
  'M6 21V4a1 1 0 011-1h10a1 1 0 011 1v17M3 21h18M10 7h.01M14 7h.01M10 11h.01M14 11h.01M10 21v-5h4v5',
);

/* Dados */
export const ChartLineIcon = /*#__PURE__*/ createIcon(
  'ChartLineIcon',
  'M4 4v16h16M7 15l4-5 3 3 5-7',
);
export const ChartPieIcon = /*#__PURE__*/ createIcon(
  'ChartPieIcon',
  'M12 3a9 9 0 109 9h-9zM15.5 3.6a9 9 0 014.9 4.9h-4.9z',
);
export const TrendUpIcon = /*#__PURE__*/ createIcon('TrendUpIcon', 'M3 17l6-6 4 4 8-8M15 7h6v6');
export const TrendDownIcon = /*#__PURE__*/ createIcon(
  'TrendDownIcon',
  'M3 7l6 6 4-4 8 8M15 17h6v-6',
);
export const TargetIcon = /*#__PURE__*/ createIcon(
  'TargetIcon',
  'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.5a4.5 4.5 0 100 9 4.5 4.5 0 000-9zM12 12h.01',
);
export const DatabaseIcon = /*#__PURE__*/ createIcon(
  'DatabaseIcon',
  'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
);
export const TableIcon = /*#__PURE__*/ createIcon('TableIcon', 'M4 5h16v14H4zM4 10h16M10 5v14');
export const GridIcon = /*#__PURE__*/ createIcon(
  'GridIcon',
  'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
);
export const ListIcon = /*#__PURE__*/ createIcon(
  'ListIcon',
  'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
);
export const KanbanIcon = /*#__PURE__*/ createIcon(
  'KanbanIcon',
  'M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM8 7.5v9M12 7.5v4M16 7.5v6.5',
);
export const MapIcon = /*#__PURE__*/ createIcon(
  'MapIcon',
  'M9 4L3 6.5v14L9 18l6 2.5 6-2.5V4l-6 2.5zM9 4v14M15 6.5v14',
);
export const MapPinIcon = /*#__PURE__*/ createIcon(
  'MapPinIcon',
  'M12 21.5s-7-6.5-7-11.5a7 7 0 0114 0c0 5-7 11.5-7 11.5zM12 7.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
);

/* Setor público e serviços */
export const PublicBuildingIcon = /*#__PURE__*/ createIcon(
  'PublicBuildingIcon',
  'M3 21h18M5 21v-9h14v9M7 12a5 5 0 0110 0M12 7V3h4M9.5 21v-5h5v5',
);
export const ContractIcon = /*#__PURE__*/ createIcon(
  'ContractIcon',
  'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 12.5h6M8.5 17.5c1-2 2-2 2.5-.5s1.5 1 4-.5',
);
export const SignatureIcon = /*#__PURE__*/ createIcon(
  'SignatureIcon',
  'M3 20h18M4 15c3-1 7-6 7-9.5C11 3.5 8.5 3.5 8 6c-.7 4 .5 9 3 9 1.5 0 2-2.5 3-2.5s.5 2.5 2 2.5 2-1 4-1',
);
export const StampIcon = /*#__PURE__*/ createIcon(
  'StampIcon',
  'M5 21h14M5 17v-2a2 2 0 012-2h3.5c0-2-2-3.5-2-6a3.5 3.5 0 017 0c0 2.5-2 4-2 6H17a2 2 0 012 2v2z',
);
export const IdCardIcon = /*#__PURE__*/ createIcon(
  'IdCardIcon',
  'M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zM8.5 8.5a2 2 0 100 4 2 2 0 000-4zM5.5 16a3.2 3.2 0 016 0M15 10h3M15 14h3',
);
export const GavelIcon = /*#__PURE__*/ createIcon(
  'GavelIcon',
  'M14 3l7 7-4.5 4.5-7-7zM13 11l-9 9M13 21h8',
);
export const ScaleIcon = /*#__PURE__*/ createIcon(
  'ScaleIcon',
  'M12 3v18M8 21h8M5 6.5h14M5 6.5l-3 7a3 3 0 006 0zM19 6.5l-3 7a3 3 0 006 0z',
);
export const SchoolIcon = /*#__PURE__*/ createIcon(
  'SchoolIcon',
  'M2 9.5L12 5l10 4.5L12 14zM6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9.5V15',
);
export const HealthIcon = /*#__PURE__*/ createIcon(
  'HealthIcon',
  'M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM12 7.5v9M7.5 12h9',
);
