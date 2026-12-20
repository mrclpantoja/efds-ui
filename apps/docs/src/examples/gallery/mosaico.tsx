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
  {
    src: '/img/obra-5.svg',
    thumb: '/img/obra-5.svg',
    alt: 'Paisagem laranja em pé, cobertura',
    caption: 'Cobertura',
    width: 900,
    height: 1200,
  },
  {
    src: '/img/obra-6.svg',
    thumb: '/img/obra-6.svg',
    alt: 'Paisagem verde quadrada, paisagismo',
    caption: 'Paisagismo',
    width: 1200,
    height: 1200,
  },
];

export default function Mosaico() {
  return <Gallery label="Mosaico da obra (imagens fictícias)" items={items} layout="mosaic" />;
}
