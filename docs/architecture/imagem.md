# Imagem: carrossel, galeria e visualização (1.6.0)

Estende Image, Gallery e Lightbox. Tudo funciona sem JS no que for possível; galeria, carrossel e comparação ficam só no
IIFE completo. Componentes novos são experimentais.

## 1. Carrossel (`.eds-carousel`)

Lista com `scroll-snap`: sem JS, rola com o dedo, com a roda e com o teclado. O JS acrescenta botões, indicadores e fala.

```html
<section class="eds-carousel" data-eds-carousel aria-label="Obras em andamento">
  <ul class="eds-carousel-track" tabindex="0">
    <li class="eds-carousel-slide">…qualquer conteúdo…</li>
  </ul>
</section>
```

O behavior cria `.eds-carousel-controls`: anterior, indicadores, próximo e, com avanço automático, o botão Pausar, **antes** da faixa na
ordem do DOM (padrão APG) e abaixo dela na tela.

| HTML                                               | React        | Efeito                                                              |
| -------------------------------------------------- | ------------ | ------------------------------------------------------------------- |
| `.eds-carousel-2`, `-3`, `-4`                      | `perView`    | Itens por vista no contêiner largo; 1 no estreito (container query) |
| `.eds-carousel-peek`                               | `peek`       | Mostra a ponta do próximo item                                      |
| `data-eds-carousel-loop`                           | `loop`       | Da última volta à primeira (sem clonar itens)                       |
| `data-eds-carousel-autoplay="6000"`                | `autoplay`   | Avanço automático em ms, mínimo 5000                                |
| `data-eds-carousel-indicators="dots\|count\|none"` | `indicators` | `dots` até 8 páginas; acima disso vira `count` ("3 de 12")          |

- Semântica: `section` com `aria-roledescription="carrossel"`; cada item com `role="group"`, `aria-roledescription="slide"` e
  `aria-label="3 de 12"`, que preserva um nome dado pelo autor. Itens fora da vista ficam `inert`, e o foco nunca se perde dentro
  deles.
- Avanço automático **desligado por padrão**. Para com foco, hover, toque, aba oculta e para sempre em `prefers-reduced-motion`; o botão
  Pausar é o primeiro controle (2.2.2). Enquanto avança sozinho, nada é falado; parado, a troca é falada ("Slide 3 de 12").
- Indicadores são botões com `aria-current="true"` e alvo de 24 px no mínimo. Nas pontas, sem `loop`, o botão fica `aria-disabled` e guarda
  o foco.
- Carrossel que estava oculto (aba ou sanfona fechada) rola até o item atual quando aparece.
- Evento `eds:carousel-change` `{ index, total, reason: 'user' | 'autoplay' | 'api' }`. API `EDS.carousel(el)`:
  `goTo`, `next`, `prev`, `play`, `pause`, `index`. React: `Carousel` (`label` obrigatório, `index`/`defaultIndex`/`onIndexChange`) e `CarouselSlide`.

## 2. Galeria

| HTML                         | React             | Efeito                                                                                     |
| ---------------------------- | ----------------- | ------------------------------------------------------------------------------------------ |
| `.eds-gallery-mosaic`        | `layout="mosaic"` | Linhas de altura igual com larguras pela proporção; ordem do DOM = ordem visual            |
| `.eds-gallery-captions`      | `captions`        | Legenda visível sob a miniatura (`.eds-gallery-caption`)                                   |
| `.eds-gallery-sm`, `-lg`     | `size`            | Tamanho mínimo da miniatura                                                                |
| `data-eds-gallery-limit="8"` | `limit`           | Mostra N miniaturas; a última leva "+12" e abre o visualizador nela. Sem JS aparecem todas |

Masonry fica fora: quebra a ordem de leitura.

## 3. Visualizador da galeria (lightbox)

- **Zoom**: botões Aumentar, Diminuir e Ajustar, duplo clique ou duplo toque, pinça e roda com Ctrl. Teclas `+`, `-` e `0`. De 1× a 4×. Ampliada, as setas
  deslocam a imagem, e PageUp/PageDown trocam de imagem; o deslizar só troca com a imagem ajustada. Reaproveita a lógica de
  `core/viewer-logic.ts`. Toda ação por gesto tem botão (2.5.1, 2.5.7).
- **Tira de miniaturas** (`data-eds-gallery-thumbs`, `thumbs`): lista de botões com `aria-current`, uma parada de Tab com setas; some abaixo de 40rem de
  altura ou largura.
- **Baixar** (`data-eds-gallery-download`, `downloadable`): opcional e desligado; usa `safeUrl`. Imagem de outra origem abre em nova aba (`target="_blank"`), porque o navegador ignora `download` nesse caso.
- **Tela cheia** não entra: o diálogo já ocupa a janela.
- A fala de zoom é "Zoom de 200%", com espera de 300 ms.

## 4. Comparação antes e depois (`.eds-image-compare`)

```html
<div class="eds-image-compare" data-eds-image-compare>
  <img src="antes.jpg" alt="Fachada antes da reforma" />
  <img src="depois.jpg" alt="Fachada depois da reforma" />
  <input
    type="range"
    class="eds-image-compare-range"
    min="0"
    max="100"
    value="50"
    aria-label="Comparar antes e depois"
  />
</div>
```

`input type="range"` nativo sobre a imagem; o JS só copia o valor para `--_compare` e escreve `aria-valuetext` ("Antes 60%, depois 40%"). O "antes" fica do lado do início; o valor é a posição da alça. Rótulos "Antes" e "Depois"
por `data-eds-before`/`data-eds-after`. Sem JS, as duas imagens aparecem lado a lado. Funciona por arrasto, clique e setas. React:
`ImageCompare` (`before`, `after`, `label`, `value`/`defaultValue`/`onValueChange`).

## 5. Image

`Image` ganha `zoomable` (React) e `a.eds-image[data-eds-image-zoom]` (HTML): abre a imagem no mesmo visualizador, sozinha, sem navegação.
O React marca o link com `data-zoomable`, e não com o atributo do behavior, para que os dois na mesma página não abram dois visualizadores.

## 6. Fora

Vídeo no carrossel com reprodução automática, efeitos de transição (cubo, dissolver), pontos clicáveis sobre a imagem, masonry.
