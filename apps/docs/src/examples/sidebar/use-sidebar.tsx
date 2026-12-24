import { Avatar, Sidebar, SidebarItem, useSidebar } from '@efds-ui/react';

/** Conteúdo próprio que se adapta: na compacta (à mão ou pela largura) só o avatar. */
function Pessoa() {
  const { compact } = useSidebar();
  return (
    <div className="eds-stack eds-stack-row eds-stack-align-center eds-gap-2">
      <Avatar name="Ana Exemplo" size="sm" />
      {compact ? null : <span className="eds-text-small">Ana Exemplo</span>}
    </div>
  );
}

export default function MenuComPessoa() {
  return (
    <Sidebar brandLabel="Gestão Exemplo" footer={<Pessoa />}>
      <SidebarItem href="/painel">Painel</SidebarItem>
    </Sidebar>
  );
}
