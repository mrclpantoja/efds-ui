import { Gallery, type GalleryItem } from '@efds-ui/react';

const items: GalleryItem[] = [
  {
    src: '/img/obra-1.svg',
    thumb: '/img/obra-1.svg',
    alt: 'Paisagem azul, fundação concluída',
    caption: 'Fundação concluída',
    width: 1600,
    height: 900,
  },
  {
    src: '/img/obra-2.svg',
    thumb: '/img/obra-2.svg',
    alt: 'Paisagem laranja, estrutura em andamento',
    caption: 'Estrutura em andamento',
    width: 1600,
    height: 900,
  },
  {
    src: '/img/obra-3.svg',
    thumb: '/img/obra-3.svg',
    alt: 'Paisagem verde, área externa',
    caption: 'Área externa',
    width: 1600,
    height: 900,
  },
  {
    src: '/img/obra-4.svg',
    thumb: '/img/obra-4.svg',
    alt: 'Paisagem roxa, acabamento final',
    caption: 'Acabamento final',
    width: 1600,
    height: 900,
  },
];

export default function Legendas() {
  return (
    <Gallery
      label="Etapas da obra (imagens fictícias)"
      items={items}
      ratio="4x3"
      captions
      size="sm"
    />
  );
}
