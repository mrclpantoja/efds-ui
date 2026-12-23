import {
  Accordion,
  AccordionItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@efds-ui/react';
import { indicadores } from '../dados';
import { Painel } from '../partes';
import { Shell } from '../Shell';

export function Metodologia() {
  return (
    <Shell
      rota="metodologia"
      titulo="Metodologia"
      descricao="O que cada indicador mede, como as médias são feitas e como ler o mapa."
    >
      <Painel id="ob-ind-t" titulo="Indicadores">
        <Table caption="O que cada indicador mede" wrapClassName="eds-table-stack">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Indicador</TableHeaderCell>
              <TableHeaderCell>Tema</TableHeaderCell>
              <TableHeaderCell>O que mede</TableHeaderCell>
              <TableHeaderCell>Unidade</TableHeaderCell>
              <TableHeaderCell>Melhor resultado</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {indicadores.map((ind) => (
              <TableRow key={ind.id}>
                <TableHeaderCell scope="row" data-label="Indicador">
                  {ind.nome}
                </TableHeaderCell>
                <TableCell data-label="Tema">{ind.tema}</TableCell>
                <TableCell data-label="O que mede" className="eds-table-wrap-text">
                  {ind.descricao}
                </TableCell>
                <TableCell data-label="Unidade" className="eds-table-wrap-text">
                  {ind.unidade}
                </TableCell>
                <TableCell data-label="Melhor resultado">
                  {ind.melhor === 'maior' ? 'Maior valor' : 'Menor valor'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Painel>
      <Stack as="section" gap={3} aria-labelledby="ob-duvidas-t">
        <h2 className="eds-text-h3" id="ob-duvidas-t">
          Como os números são feitos
        </h2>
        <Accordion>
          <AccordionItem title="De onde vêm os dados" defaultOpen>
            <p>
              {' '}
              Nesta demonstração, de um sorteio. Os nomes dos estados são reais, mas nenhum número
              é. Num sistema em uso, esta parte informa a fonte, a data da coleta e a data da
              próxima atualização.{' '}
            </p>
          </AccordionItem>
          <AccordionItem title="Médias da região e do Brasil">
            <p>
              {' '}
              São médias ponderadas pela população: um estado mais populoso pesa mais. Estado sem
              dado fica fora da conta. A população usada é um valor aproximado, só para o
              cálculo.{' '}
            </p>
          </AccordionItem>
          <AccordionItem title="Posição do estado">
            <p>
              {' '}
              O 1º lugar é sempre o melhor resultado. No abandono escolar e na desocupação, o melhor
              é o menor valor. Estados com o mesmo valor dividem a posição.{' '}
            </p>
          </AccordionItem>
          <AccordionItem title="Cores do mapa">
            <p>
              {' '}
              Quanto mais forte a cor, maior o valor, mesmo quando o maior valor não é o melhor
              resultado.{' '}
            </p>{' '}
            <ul>
              {' '}
              <li>
                {' '}
                <strong>Faixas iguais</strong> divide a distância entre o menor e o maior valor em
                cinco partes. Mostra o tamanho das diferenças.{' '}
              </li>{' '}
              <li>
                {' '}
                <strong>Grupos iguais</strong> põe o mesmo número de estados em cada cor. Ajuda
                quando um estado é muito diferente dos outros.{' '}
              </li>{' '}
            </ul>{' '}
            <p>Estado hachurado está sem dado.</p>
          </AccordionItem>
          <AccordionItem title="Pontos fortes e fracos">
            <p>
              {' '}
              O gráfico do perfil põe indicadores de unidades diferentes na mesma régua: 0 é o pior
              resultado entre os estados e 100 é o melhor. Ele mostra a posição relativa, não se o
              resultado é bom.{' '}
            </p>
          </AccordionItem>
          <AccordionItem title="Cuidados na leitura">
            <ul>
              {' '}
              <li>
                {' '}
                O mapa dá mais destaque a estados grandes em área, não em população. Confira também
                a lista.{' '}
              </li>{' '}
              <li>
                {' '}
                Uma variação pequena entre dois anos pode ser oscilação, não tendência.{' '}
              </li>{' '}
              <li>
                {' '}
                O desenho dos estados é simplificado e não serve para questões de limite
                territorial.{' '}
              </li>{' '}
            </ul>
          </AccordionItem>
        </Accordion>
      </Stack>
    </Shell>
  );
}
