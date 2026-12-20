import { Image } from '@efds-ui/react';

export default function Zoom() {
  return (
    <Image
      src="/img/obra-2.svg"
      alt="Paisagem laranja, estrutura em andamento. Abre ampliada."
      ratio="16x9"
      zoomable
      zoomCaption="Estrutura em andamento"
    />
  );
}
