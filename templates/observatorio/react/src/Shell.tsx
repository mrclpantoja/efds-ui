import { useEffect, useState, type ReactNode } from 'react';
import {
  AppShell,
  AppShellHeader,
  AppShellNavToggle,
  Banner,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Container,
  NavbarActions,
  Page,
  PageHeader,
  Sidebar,
  SidebarItem,
  SidebarSection,
  useAppShell,
} from '@efds-ui/react';
import { ChartLineIcon, GlobeIcon, InfoIcon, MapIcon, MapPinIcon, TableIcon } from '@efds-ui/icons';
import { LuaIcon } from './icones';
import { aplicarModo, modoEscuro } from './modo';
import { caminhos, type Rota } from './rotas';

const navegacao = [
  { rota: 'panorama', label: 'Panorama', icon: <MapIcon /> },
  { rota: 'estado', label: 'Perfil do estado', icon: <MapPinIcon /> },
  { rota: 'comparar', label: 'Comparar estados', icon: <ChartLineIcon /> },
  { rota: 'dados', label: 'Tabela de dados', icon: <TableIcon /> },
  { rota: 'metodologia', label: 'Metodologia', icon: <InfoIcon /> },
] as const;

/** Sobrevive à troca de tela (cada tela monta o próprio shell). */
export const estadoShell = { navegou: false, recolhida: false };

/** Depois de navegar, leva o foco ao h1 da nova tela: o leitor de tela percebe a troca. */
function FocoAoNavegar() {
  const { mainId } = useAppShell();
  useEffect(() => {
    if (!estadoShell.navegou) return;
    estadoShell.navegou = false;
    const h1 = document.getElementById(mainId)?.querySelector<HTMLElement>('h1');
    if (h1) {
      h1.tabIndex = -1;
      h1.focus();
    }
  }, [mainId]);
  return null;
}

function BotaoModo() {
  const [escuro, setEscuro] = useState(modoEscuro);
  return (
    <Button
      variant="ghost"
      aria-pressed={escuro}
      onClick={() => {
        aplicarModo(!escuro);
        setEscuro(!escuro);
      }}
    >
      <LuaIcon />
      <span className="ob-wide-only">Modo escuro</span>
    </Button>
  );
}

interface ShellProps {
  rota?: Rota;
  titulo: string;
  descricao?: string;
  /** Mostra a trilha "Panorama / título". */
  trilha?: boolean;
  acoes?: ReactNode;
  children: ReactNode;
}

export function Shell({ rota, titulo, descricao, trilha = false, acoes, children }: ShellProps) {
  useEffect(() => {
    document.title = `${titulo} · Observatório regional`;
  }, [titulo]);

  return (
    <AppShell
      mainId="conteudo"
      mainClassName="ob-main"
      banner={
        <Banner tone="warning" aria-label="Aviso sobre os dados">
          <strong>Demonstração:</strong> todos os números são fictícios e não representam a situação
          real dos estados.
        </Banner>
      }
      sidebar={
        <Sidebar
          brandIcon={<GlobeIcon />}
          brandLabel="Observatório"
          aria-label="Principal"
          defaultCollapsed={estadoShell.recolhida}
          onCollapsedChange={(recolhida) => {
            estadoShell.recolhida = recolhida;
          }}
        >
          <SidebarSection title="Indicadores">
            {navegacao.map((item) => (
              <SidebarItem
                key={item.rota}
                href={caminhos[item.rota]}
                icon={item.icon}
                current={rota === item.rota}
              >
                {item.label}
              </SidebarItem>
            ))}
          </SidebarSection>
        </Sidebar>
      }
      header={
        <AppShellHeader>
          <AppShellNavToggle />
          <NavbarActions>
            <BotaoModo />
          </NavbarActions>
        </AppShellHeader>
      }
    >
      <FocoAoNavegar />
      <Container>
        <Page>
          <PageHeader
            breadcrumb={
              trilha ? (
                <Breadcrumb>
                  <BreadcrumbItem href={caminhos.panorama}>Panorama</BreadcrumbItem>
                  <BreadcrumbItem current>{titulo}</BreadcrumbItem>
                </Breadcrumb>
              ) : undefined
            }
            title={titulo}
            description={descricao}
            actions={acoes}
          />
          {children}
        </Page>
      </Container>
    </AppShell>
  );
}
