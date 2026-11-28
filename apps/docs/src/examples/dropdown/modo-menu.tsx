import { useState } from 'react';
import { Button, Dropdown, DropdownGroup, DropdownItem, DropdownSeparator } from '@efds-ui/react';

export default function ModoMenu() {
  const [ordem, setOrdem] = useState('Nome');
  const [totais, setTotais] = useState(true);
  const [cancelados, setCancelados] = useState(false);

  return (
    <Dropdown menu trigger={<Button>Exibir</Button>}>
      <DropdownGroup label="Ordenar por">
        {['Nome', 'Data', 'Valor'].map((opcao) => (
          <DropdownItem
            key={opcao}
            kind="radio"
            checked={ordem === opcao}
            onCheckedChange={() => setOrdem(opcao)}
          >
            {opcao}
          </DropdownItem>
        ))}
      </DropdownGroup>
      <DropdownSeparator />
      <DropdownItem kind="checkbox" checked={totais} onCheckedChange={setTotais}>
        Mostrar totais
      </DropdownItem>
      <DropdownItem kind="checkbox" checked={cancelados} onCheckedChange={setCancelados}>
        Mostrar cancelados
      </DropdownItem>
      <DropdownSeparator />
      <DropdownItem disabled>Exportar (indisponível)</DropdownItem>
      <DropdownItem
        onClick={() => {
          setOrdem('Nome');
          setTotais(true);
          setCancelados(false);
        }}
      >
        Restaurar padrão
      </DropdownItem>
    </Dropdown>
  );
}
