import { Gallery, type GalleryItem } from '@efds-ui/react';

const items: GalleryItem[] = [
  {
    src: '/img/obra-1.svg',
    thumb: '/img/obra-1.svg',
    alt: 'Paisagem azul, fundação concluída (1)',
    caption: 'Fundação concluída (1)',
    width: 1600,
    height: 900,
  },
  {
    src: '/img/obra-2.svg',
    thumb: '/img/obra-2.svg',
    alt: 'Paisagem laranja, estrutura em andamento (2)',
    caption: 'Estrutura em andamento (2)',
    width: 1600,
    height: 900,
  },
  {
    src: '/img/obra-3.svg',
    thumb: '/img/obra-3.svg',
    alt: 'Paisagem verde, área externa (3)',
    caption: 'Área externa (3)',
    width: 1600,
    height: 900,
  },
  {
    src: '/img/obra-4.svg',
    thumb: '/img/obra-4.svg',
    alt: 'Paisagem roxa, acabamento final (4)',
    caption: 'Acabamento final (4)',
    width: 1600,
    height: 900,
  },
  {
    src: '/img/obra-5.svg',
    thumb: '/img/obra-5.svg',
    alt: 'Paisagem laranja em pé, cobertura (5)',
    caption: 'Cobertura (5)',
    width: 900,
    height: 1200,
  },
  {
    src: '/img/obra-6.svg',
    thumb: '/img/obra-6.svg',
    alt: 'Paisagem verde quadrada, paisagismo (6)',
    caption: 'Paisagismo (6)',
    width: 1200,
    height: 1200,
  },
  {
    src: '/img/obra-1.svg',
    thumb: '/img/obra-1.svg',
    alt: 'Paisagem azul, fundação concluída (7)',
    caption: 'Fundação concluída (7)',
    width: 1600,
    height: 900,
  },
  {
    src: '/img/obra-2.svg',
    thumb: '/img/obra-2.svg',
    alt: 'Paisagem laranja, estrutura em andamento (8)',
    caption: 'Estrutura em andamento (8)',
    width: 1600,
    height: 900,
  },
  {
    src: '/img/obra-3.svg',
    thumb: '/img/obra-3.svg',
    alt: 'Paisagem verde, área externa (9)',
    caption: 'Área externa (9)',
    width: 1600,
    height: 900,
  },
  {
    src: '/img/obra-4.svg',
    thumb: '/img/obra-4.svg',
    alt: 'Paisagem roxa, acabamento final (10)',
    caption: 'Acabamento final (10)',
    width: 1600,
    height: 900,
  },
];

export default function Limite() {
  return (
    <Gallery
      label="Fotos da obra (imagens fictícias)"
      items={items}
      limit={6}
      thumbs
      downloadable
    />
  );
}
