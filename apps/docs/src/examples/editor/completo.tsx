import { useState } from 'react';
import { Editor } from '@efds-ui/editor/react';

const inicial =
  '<h2>Comunicado</h2><p>Escreva aqui. Use o menu <strong>Inserir</strong> para imagens, mídia, código e colunas.</p>';

// Nos exemplos o "servidor" é de mentira: devolve uma imagem do próprio site, sem enviar nada.
const imagens = {
  async upload() {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return { src: '/img/obra-1.svg', srcset: '/img/obra-1.svg 480w, /img/obra-1.svg 960w' };
  },
  // Em produção: uploadUrl: '/api/imagens', headers: { 'X-CSRF-Token': token }
};

const modelos = [
  {
    title: 'Aviso de manutenção',
    html: '<h3>Aviso de manutenção</h3><p>O sistema ficará indisponível no dia <strong>00/00</strong>, das 22h às 23h.</p>',
  },
  {
    title: 'Duas colunas: prós e contras',
    html: '<div class="eds-prose-columns"><div class="eds-prose-column"><h3>Vantagens</h3><ul><li>Item</li></ul></div><div class="eds-prose-column"><h3>Pontos de atenção</h3><ul><li>Item</li></ul></div></div>',
  },
];

export default function Completo() {
  const [html, setHtml] = useState(inicial);
  return (
    <Editor
      label="Conteúdo da página"
      name="conteudo"
      preset="full"
      rows={10}
      images={imagens}
      embeds={{ providers: ['youtube', 'vimeo'] }}
      templates={modelos}
      value={html}
      onValueChange={setHtml}
    />
  );
}
