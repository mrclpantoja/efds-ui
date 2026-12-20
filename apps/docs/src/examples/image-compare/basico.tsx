import { ImageCompare } from '@efds-ui/react';

export default function Basico() {
  return (
    <ImageCompare
      before="/img/reforma-antes.svg"
      after="/img/reforma-depois.svg"
      beforeAlt="Fachada antes da reforma: pintura gasta e janelas escuras"
      afterAlt="Fachada depois da reforma: pintura nova e telhado azul"
      label="Comparar antes e depois da reforma"
      width={1600}
      height={900}
    />
  );
}
