import { useState } from 'react';
import { BellIcon, DashboardIcon, EditIcon, UsersIcon } from '@efds-ui/icons';
import {
  Sidebar,
  SidebarGroup,
  SidebarItem,
  SidebarSection,
  SidebarSwitcher,
} from '@efds-ui/react';

const modulos = [
  {
    value: 'pessoal',
    label: 'Pessoal',
    description: 'Folha e cadastro funcional',
    icon: <UsersIcon />,
  },
  {
    value: 'financeiro',
    label: 'Financeiro',
    description: 'Contas a pagar e a receber',
    icon: <EditIcon />,
  },
];

export default function Grupos() {
  const [modulo, setModulo] = useState('pessoal');
  return (
    <Sidebar
      aria-label="Menu com grupos (React)"
      brandIcon={<DashboardIcon />}
      brandLabel="Gestão Exemplo"
      texts={{ collapse: 'Recolher menu', expand: 'Expandir menu' }}
      switcher={
        <SidebarSwitcher
          label="Módulo"
          items={modulos}
          value={modulo}
          onValueChange={(value) => setModulo(value)}
        />
      }
    >
      <SidebarSection>
        <SidebarItem href="#/componentes/sidebar" icon={<DashboardIcon />}>
          Painel
        </SidebarItem>
        {/* Aberto ao montar porque contém a página atual. */}
        <SidebarGroup label="Folha" icon={<EditIcon />} defaultOpen>
          <SidebarItem href="#/componentes/sidebar" current>
            Cálculo mensal
          </SidebarItem>
          <SidebarItem href="#/componentes/sidebar">Rubricas</SidebarItem>
        </SidebarGroup>
        <SidebarGroup label="Avisos" icon={<BellIcon />} badge={4} badgeLabel="não lidos">
          <SidebarItem href="#/componentes/sidebar">Recebidos</SidebarItem>
          <SidebarItem href="#/componentes/sidebar">Enviados</SidebarItem>
        </SidebarGroup>
      </SidebarSection>
    </Sidebar>
  );
}
