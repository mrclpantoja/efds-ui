import { Carousel, CarouselSlide, Figure, Image } from '@efds-ui/react';

const obras = [
  {
    src: '/img/obra-1.svg',
    caption: 'Fundação concluída',
    alt: 'Paisagem azul, fundação concluída',
  },
  {
    src: '/img/obra-2.svg',
    caption: 'Estrutura em andamento',
    alt: 'Paisagem laranja, estrutura em andamento',
  },
  { src: '/img/obra-3.svg', caption: 'Área externa', alt: 'Paisagem verde, área externa' },
  { src: '/img/obra-4.svg', caption: 'Acabamento final', alt: 'Paisagem roxa, acabamento final' },
  { src: '/img/obra-5.svg', caption: 'Cobertura', alt: 'Paisagem laranja em pé, cobertura' },
  { src: '/img/obra-6.svg', caption: 'Paisagismo', alt: 'Paisagem verde quadrada, paisagismo' },
];

export default function Automatico() {
  return (
    <Carousel label="Destaques (imagens fictícias)" autoplay={6000} indicators="count">
      {obras.slice(0, 4).map((obra) => (
        <CarouselSlide key={obra.src}>
          <Figure caption={obra.caption}>
            <Image src={obra.src} alt={obra.alt} ratio="16x9" />
          </Figure>
        </CarouselSlide>
      ))}
    </Carousel>
  );
}
