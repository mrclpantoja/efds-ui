import { useState } from 'react';
import { ImageCompare } from '@efds-ui/react';

export default function Posicao() {
  const [valor, setValor] = useState(30);
  return (
    <>
      <ImageCompare
        before="/img/reforma-antes.svg"
        after="/img/reforma-depois.svg"
        beforeAlt="Fachada antes da reforma"
        afterAlt="Fachada depois da reforma"
        label="Comparar antes e depois"
        width={1600}
        height={900}
        value={valor}
        onValueChange={setValor}
      />
      <p className="eds-text-small">
        Antes: {valor}% da imagem. Depois: {100 - valor}%.
      </p>
    </>
  );
}
