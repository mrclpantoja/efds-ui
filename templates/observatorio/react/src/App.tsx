import { useEffect, useState } from 'react';
import { Button, EmptyState } from '@efds-ui/react';
import { caminhos, lerRota } from './rotas';
import { estadoShell, Shell } from './Shell';
import { Comparar } from './telas/Comparar';
import { Dados } from './telas/Dados';
import { Metodologia } from './telas/Metodologia';
import { Panorama } from './telas/Panorama';
import { Perfil } from './telas/Perfil';

export function App() {
  const [visita, setVisita] = useState(() => ({ hash: location.hash, numero: 0 }));

  useEffect(() => {
    const aoNavegar = () => {
      estadoShell.navegou = true;
      setVisita((atual) => ({ hash: location.hash, numero: atual.numero + 1 }));
    };
    window.addEventListener('hashchange', aoNavegar);
    return () => window.removeEventListener('hashchange', aoNavegar);
  }, []);

  // Cada navegação monta a tela de novo com os valores do endereço, mesmo que a rota não mude.
  const chave = visita.numero;
  const { rota, parametros } = lerRota(visita.hash);
  switch (rota) {
    case 'panorama':
      return <Panorama key={chave} parametros={parametros} />;
    case 'estado':
      return <Perfil key={chave} parametros={parametros} />;
    case 'comparar':
      return <Comparar key={chave} parametros={parametros} />;
    case 'dados':
      return <Dados key={chave} parametros={parametros} />;
    case 'metodologia':
      return <Metodologia key={chave} />;
    default:
      return (
        <Shell titulo="Página não encontrada">
          <EmptyState
            headingLevel={2}
            title="Este endereço não existe"
            description="Confira o endereço ou volte ao mapa."
            actions={
              <Button href={caminhos.panorama} variant="primary">
                Voltar ao panorama
              </Button>
            }
          />
        </Shell>
      );
  }
}
