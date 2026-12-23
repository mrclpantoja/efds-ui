/*
 * Observatório regional (HTML): cálculos e telas a partir de window.OBSERVATORIO (assets/dados.js).
 * Os gráficos vêm do @efds-ui/charts; tabela, seleção múltipla e exportação, do @efds-ui/behavior.
 *
 * Carregado com defer ANTES do behavior: monta a tabela e as opções que ele vai ligar. Os gráficos são
 * criados no DOMContentLoaded, quando todos os scripts já carregaram.
 * As mesmas regras estão na versão React, em src/calculos.ts.
 */
(function () {
  'use strict';

  const D = window.OBSERVATORIO;
  const ULTIMO = D.anos.length - 1;
  const parametros = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);

  // ---------- Cálculos ----------

  const FORMATOS = {
    percentual: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 },
    decimal: { minimumFractionDigits: 1, maximumFractionDigits: 1 },
    moeda: { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 },
  };
  const umaCasa = new Intl.NumberFormat('pt-BR', FORMATOS.decimal);

  const escrever = (ind, v) =>
    v === null ? 'Sem dado' : new Intl.NumberFormat('pt-BR', FORMATOS[ind.tipo]).format(v);
  const valor = (ind, uf, i) => D.valores[ind.id][uf][i];
  const daRegiao = (regiao) => D.estados.filter((e) => e.regiao === regiao);

  /** Média ponderada pela população; estados sem dado ficam fora da conta. */
  function media(ind, estados, i) {
    let soma = 0;
    let pesos = 0;
    estados.forEach((e) => {
      const v = valor(ind, e.uf, i);
      if (v === null) return;
      soma += v * e.peso;
      pesos += e.peso;
    });
    return pesos === 0 ? null : soma / pesos;
  }

  const serieDoEstado = (ind, uf) => D.valores[ind.id][uf];
  const serieDaMedia = (ind, estados) => D.anos.map((_, i) => media(ind, estados, i));

  /** Estados com dado, do melhor para o pior resultado; empate divide a mesma posição. */
  function classificar(ind, i) {
    const sinal = ind.melhor === 'maior' ? -1 : 1;
    const lista = D.estados
      .map((e) => ({ estado: e, valor: valor(ind, e.uf, i) }))
      .filter((l) => l.valor !== null)
      .sort((a, b) => sinal * (a.valor - b.valor));
    return lista.map((l) => ({
      ...l,
      posicao: lista.findIndex((o) => o.valor === l.valor) + 1,
    }));
  }

  function posicao(ind, uf, i) {
    const lista = classificar(ind, i);
    const achado = lista.find((l) => l.estado.uf === uf);
    return achado ? achado.posicao + 'º de ' + lista.length : 'Sem dado';
  }

  /** Diferença entre dois valores: pontos percentuais nos percentuais, variação relativa nos demais. */
  function variacao(ind, antes, depois) {
    if (antes === null || depois === null || antes === undefined) return null;
    const percentual = ind.tipo === 'percentual';
    const bruto = percentual ? (depois - antes) * 100 : (depois / antes - 1) * 100;
    const n = Math.round(bruto * 10) / 10;
    const bom = ind.melhor === 'maior' ? n > 0 : n < 0;
    return {
      texto: umaCasa.format(Math.abs(n)) + (percentual ? ' p.p.' : '%'),
      sentido: n === 0 ? 'flat' : n > 0 ? 'up' : 'down',
      tom: n === 0 ? 'neutral' : bom ? 'success' : 'danger',
    };
  }

  const PREFIXO = { up: 'Aumento de', down: 'Queda de', flat: 'Sem variação,' };
  const falar = (v) =>
    v === null
      ? 'Sem dado'
      : v.sentido === 'flat'
        ? 'Sem variação'
        : PREFIXO[v.sentido] + ' ' + v.texto;

  // ---------- Apoio às telas ----------

  function opcoes(select, itens, atual) {
    itens.forEach(([valorOpcao, rotulo]) => {
      select.add(new Option(rotulo, valorOpcao, valorOpcao === atual, valorOpcao === atual));
    });
  }

  const indicadorPor = (id) => D.indicadores.find((ind) => ind.id === id) || D.indicadores[0];
  const opcoesDeIndicador = D.indicadores.map((ind) => [ind.id, ind.nome]);
  const opcoesDeEstado = D.estados
    .slice()
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((e) => [e.uf, e.nome]);
  const opcoesDeAno = D.anos.map((ano) => [String(ano), String(ano)]).reverse();

  function anoInicial() {
    const i = D.anos.indexOf(Number(parametros.get('ano')));
    return i === -1 ? ULTIMO : i;
  }

  /** O endereço acompanha os filtros: dá para copiar o link e abrir a mesma visão. */
  function guardarNoEndereco(valores) {
    const p = new URLSearchParams(valores);
    try {
      history.replaceState(null, '', '?' + p.toString());
    } catch {
      // Página aberta direto do disco em navegador que não permite: os filtros seguem valendo.
    }
  }

  /** Cria o gráfico na primeira vez e redesenha nas seguintes. */
  function desenhar(el, opcoesDoGrafico) {
    const { getChart, createChart } = window.EDS.charts;
    const atual = getChart(el);
    if (atual) atual.update(opcoesDoGrafico.data, opcoesDoGrafico);
    else createChart(el, opcoesDoGrafico);
  }

  /** Preenche um cartão de indicador a partir do <template id="ob-stat"> da página. */
  function cartao({ rotulo, valor: texto, delta, meta, serie }) {
    const el = $('ob-stat').content.firstElementChild.cloneNode(true);
    el.querySelector('.eds-stat-label').textContent = rotulo;
    el.querySelector('.eds-stat-value').textContent = texto;
    const linha = el.querySelector('.eds-stat-delta');
    if (delta) {
      linha.setAttribute('data-trend', delta.sentido);
      if (delta.tom !== 'neutral') linha.classList.add('eds-stat-delta-' + delta.tom);
      linha.querySelector('[data-ob="prefixo"]').textContent = PREFIXO[delta.sentido];
      linha.querySelector('[data-ob="delta"]').textContent = delta.texto;
      linha.querySelector('.eds-stat-meta').textContent = meta;
    } else linha.remove();
    const figura = el.querySelector('.eds-stat-chart');
    if (serie && serie.values.some((v) => v !== null)) {
      desenhar(figura, {
        type: 'sparkline',
        title: rotulo + ', ' + D.anos[0] + ' a ' + D.anos[ULTIMO],
        format: serie.format,
        data: { categories: D.anos.map(String), series: [{ name: rotulo, values: serie.values }] },
      });
    } else figura.remove();
    return el;
  }

  function celula(tag, texto, numerica) {
    const el = document.createElement(tag);
    if (tag === 'th') el.scope = 'row';
    if (numerica) el.className = 'eds-table-num';
    el.textContent = texto;
    return el;
  }

  // ---------- Panorama ----------

  function panorama() {
    const form = $('ob-filtros');
    const { indicador, ano, cores } = form.elements;
    const destaque = $('ob-estado');
    opcoes(indicador, opcoesDeIndicador, indicadorPor(parametros.get('indicador')).id);
    opcoes(ano, opcoesDeAno, String(D.anos[anoInicial()]));
    if (parametros.get('cores') === 'grupos') cores.value = 'grupos';
    const pedido = parametros.get('uf');
    opcoes(destaque, opcoesDeEstado, D.estados.some((e) => e.uf === pedido) ? pedido : 'BA');

    const estado = () => D.estados.find((e) => e.uf === destaque.value);

    function painel() {
      const ind = indicadorPor(indicador.value);
      const i = D.anos.indexOf(Number(ano.value));
      const e = estado();
      const v = valor(ind, e.uf, i);
      $('ob-destaque-t').textContent = e.nome;
      $('ob-destaque-regiao').textContent = 'Região ' + e.regiao;
      $('ob-destaque-rotulo').textContent = ind.nome + ', ' + ano.value;
      $('ob-destaque-valor').textContent = escrever(ind, v);
      $('ob-destaque-posicao').textContent = posicao(ind, e.uf, i);
      $('ob-destaque-variacao').textContent =
        i === 0 ? 'Primeiro ano da série' : falar(variacao(ind, valor(ind, e.uf, i - 1), v));
      $('ob-destaque-media-regiao').textContent = escrever(ind, media(ind, daRegiao(e.regiao), i));
      $('ob-destaque-brasil').textContent = escrever(ind, media(ind, D.estados, i));
      $('ob-destaque-perfil').href = 'estado.html?uf=' + e.uf;
      guardarNoEndereco({
        indicador: ind.id,
        ano: ano.value,
        cores: cores.value,
        uf: e.uf,
      });
    }

    function tudo() {
      const ind = indicadorPor(indicador.value);
      const i = D.anos.indexOf(Number(ano.value));
      const format = FORMATOS[ind.tipo];
      const brasil = media(ind, D.estados, i);
      const lista = classificar(ind, i);
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      const melhores = lista.filter((l) =>
        ind.melhor === 'maior' ? l.valor > brasil : l.valor < brasil,
      ).length;

      $('ob-indicadores').replaceChildren(
        cartao({
          rotulo: 'Média do Brasil',
          valor: escrever(ind, brasil),
          delta: i > 0 ? variacao(ind, media(ind, D.estados, i - 1), brasil) : null,
          meta: 'vs. ' + D.anos[i - 1],
          serie: { values: serieDaMedia(ind, D.estados), format },
        }),
        cartao({
          rotulo: 'Melhor resultado: ' + primeiro.estado.nome,
          valor: escrever(ind, primeiro.valor),
          serie: { values: serieDoEstado(ind, primeiro.estado.uf), format },
        }),
        cartao({
          rotulo: 'Pior resultado: ' + ultimo.estado.nome,
          valor: escrever(ind, ultimo.valor),
          serie: { values: serieDoEstado(ind, ultimo.estado.uf), format },
        }),
        cartao({
          rotulo: 'Estados melhores que a média',
          valor: melhores + ' de ' + lista.length,
        }),
      );

      $('ob-sobre').textContent =
        ind.descricao +
        (ind.melhor === 'menor' ? ' Neste indicador, o menor valor é o melhor resultado.' : '');

      desenhar($('ob-mapa'), {
        type: 'map',
        map: 'br',
        title: ind.nome + ' por estado, ' + ano.value,
        description: 'Em ' + ind.unidade + '. Quanto mais forte a cor, maior o valor.',
        scale: cores.value === 'grupos' ? 'quantile' : 'linear',
        selectable: true,
        format,
        data: {
          categories: D.estados.map((e) => e.uf),
          series: [{ name: ind.nome, values: D.estados.map((e) => valor(ind, e.uf, i)) }],
        },
      });
      desenhar($('ob-regioes'), {
        type: 'bar',
        orientation: 'horizontal',
        title: ind.nome + ' por região, ' + ano.value,
        description: 'Em ' + ind.unidade + '. Média ponderada pela população.',
        valueLabels: true,
        format,
        data: {
          categories: [...D.regioes, 'Brasil'],
          series: [
            {
              name: ind.nome,
              values: [...D.regioes.map((r) => media(ind, daRegiao(r), i)), brasil],
            },
          ],
        },
      });
      desenhar($('ob-evolucao'), {
        type: 'line',
        title: ind.nome + ' por região, ' + D.anos[0] + ' a ' + D.anos[ULTIMO],
        description: 'Em ' + ind.unidade + '.',
        format,
        data: {
          categories: D.anos.map(String),
          series: D.regioes.map((r) => ({ name: r, values: serieDaMedia(ind, daRegiao(r)) })),
        },
      });
      painel();
    }

    form.addEventListener('submit', (evento) => evento.preventDefault());
    form.addEventListener('change', tudo);
    destaque.addEventListener('change', painel);
    $('ob-mapa').addEventListener('eds:chart-select', (evento) => {
      destaque.value = evento.detail.category;
      painel();
      // O mapa não diz o que o clique causou: quem anuncia é a página.
      $('ob-status').textContent =
        'Em destaque: ' +
        estado().nome +
        ', ' +
        $('ob-destaque-valor').textContent +
        ', ' +
        $('ob-destaque-posicao').textContent +
        '.';
    });
    tudo();
  }

  // ---------- Perfil do estado ----------

  /** 0 = pior resultado entre os estados, 100 = melhor. Põe indicadores de unidades diferentes na mesma régua. */
  function indice(ind, v, i) {
    if (v === null) return null;
    const lista = classificar(ind, i);
    const melhor = lista[0].valor;
    const pior = lista[lista.length - 1].valor;
    return melhor === pior ? 100 : Math.round(((v - pior) / (melhor - pior)) * 100);
  }

  function perfil() {
    const uf = (parametros.get('uf') || 'BA').toUpperCase();
    const estado = D.estados.find((e) => e.uf === uf);
    if (!estado) opcoes($('ob-uf'), [['', 'Escolha um estado']], '');
    opcoes($('ob-uf'), opcoesDeEstado, uf);
    $('ob-uf').addEventListener('change', () => $('ob-trocar').requestSubmit());
    $('ob-nao-encontrado').hidden = Boolean(estado);
    $('ob-perfil').hidden = !estado;
    if (!estado) return;

    const regiao = daRegiao(estado.regiao);
    const nomeDaRegiao = 'Região ' + estado.regiao;
    document.title = estado.nome + ' · Observatório regional';
    $('ob-titulo').textContent = estado.nome;
    $('ob-trilha').textContent = estado.nome;
    $('ob-descricao').textContent =
      nomeDaRegiao + '. Indicadores de ' + D.anos[ULTIMO] + ', dados fictícios.';

    $('ob-indicadores').replaceChildren(
      ...D.indicadores.map((ind) => {
        const serie = serieDoEstado(ind, uf);
        return cartao({
          rotulo: ind.nome,
          valor: escrever(ind, serie[ULTIMO]),
          delta: variacao(ind, serie[ULTIMO - 1], serie[ULTIMO]),
          meta: 'vs. ' + D.anos[ULTIMO - 1],
          serie: { values: serie, format: FORMATOS[ind.tipo] },
        });
      }),
    );

    const indicador = $('ob-indicador');
    opcoes(indicador, opcoesDeIndicador, D.indicadores[0].id);
    const evolucao = () => {
      const ind = indicadorPor(indicador.value);
      desenhar($('ob-evolucao'), {
        type: 'line',
        title: ind.nome + ' em ' + estado.nome + ', ' + D.anos[0] + ' a ' + D.anos[ULTIMO],
        description: 'Em ' + ind.unidade + '.',
        format: FORMATOS[ind.tipo],
        data: {
          categories: D.anos.map(String),
          series: [
            { name: estado.nome, values: serieDoEstado(ind, uf) },
            { name: nomeDaRegiao, values: serieDaMedia(ind, regiao) },
            { name: 'Brasil', values: serieDaMedia(ind, D.estados) },
          ],
        },
      });
    };
    indicador.addEventListener('change', evolucao);
    evolucao();

    desenhar($('ob-radar'), {
      type: 'radar',
      title: 'Situação de ' + estado.nome + ' em cada indicador, ' + D.anos[ULTIMO],
      description: 'De 0 (pior resultado entre os estados) a 100 (melhor resultado).',
      min: 0,
      max: 100,
      format: { maximumFractionDigits: 0 },
      data: {
        categories: D.indicadores.map((ind) => ind.nome),
        series: [
          {
            name: estado.nome,
            values: D.indicadores.map((ind) => indice(ind, valor(ind, uf, ULTIMO), ULTIMO)),
          },
          {
            name: nomeDaRegiao,
            values: D.indicadores.map((ind) => indice(ind, media(ind, regiao, ULTIMO), ULTIMO)),
          },
        ],
      },
    });

    $('ob-coluna-estado').textContent = estado.nome;
    $('ob-coluna-regiao').textContent = nomeDaRegiao;
    $('ob-comparacao').replaceChildren(
      ...D.indicadores.map((ind) => {
        const linha = document.createElement('tr');
        linha.append(
          celula('th', ind.nome),
          celula('td', escrever(ind, valor(ind, uf, ULTIMO)), true),
          celula('td', escrever(ind, media(ind, regiao, ULTIMO)), true),
          celula('td', escrever(ind, media(ind, D.estados, ULTIMO)), true),
          celula('td', posicao(ind, uf, ULTIMO), true),
        );
        return linha;
      }),
    );
  }

  // ---------- Comparar estados ----------

  /** Antes do behavior: as opções da seleção múltipla, com as escolhidas já marcadas. */
  function prepararComparar() {
    const pedidos = (parametros.get('ufs') ?? 'BA,GO,PR').toUpperCase().split(',').slice(0, 4);
    const modelo = $('ob-opcao').content.firstElementChild;
    opcoesDeEstado.forEach(([uf, nome]) => {
      const opcao = modelo.cloneNode(true);
      opcao.id = 'ob-estados-' + uf;
      opcao.setAttribute('data-value', uf);
      opcao.setAttribute('aria-selected', String(pedidos.includes(uf)));
      opcao.textContent = nome;
      $('ob-estados-lista').append(opcao);
    });
    opcoes($('ob-indicador'), opcoesDeIndicador, indicadorPor(parametros.get('indicador')).id);
    // Na ordem das opções, a mesma das etiquetas.
    return opcoesDeEstado.map(([uf]) => uf).filter((uf) => pedidos.includes(uf));
  }

  function comparar(inicial) {
    let ufs = inicial;
    const indicador = $('ob-indicador');

    function tudo() {
      const ind = indicadorPor(indicador.value);
      const vazio = ufs.length === 0;
      $('ob-vazio').hidden = !vazio;
      $('ob-resultado').hidden = vazio;
      guardarNoEndereco({ indicador: ind.id, ufs: ufs.join(',') });
      if (vazio) return;
      const estados = ufs.map((uf) => D.estados.find((e) => e.uf === uf));
      desenhar($('ob-evolucao'), {
        type: 'line',
        title: ind.nome + ', ' + D.anos[0] + ' a ' + D.anos[ULTIMO],
        description:
          'Em ' + ind.unidade + '. A linha do Brasil é a média ponderada pela população.',
        format: FORMATOS[ind.tipo],
        data: {
          categories: D.anos.map(String),
          series: estados
            .map((e) => ({ name: e.nome, values: serieDoEstado(ind, e.uf) }))
            .concat({ name: 'Brasil', values: serieDaMedia(ind, D.estados) }),
        },
      });
      $('ob-linhas').replaceChildren(
        ...estados.map((e) => {
          const serie = serieDoEstado(ind, e.uf);
          const linha = document.createElement('tr');
          const nome = celula('th', '');
          const link = document.createElement('a');
          link.href = 'estado.html?uf=' + e.uf;
          link.textContent = e.nome;
          nome.append(link);
          linha.append(
            nome,
            celula('td', e.regiao),
            celula('td', escrever(ind, serie[0]), true),
            celula('td', escrever(ind, serie[ULTIMO]), true),
            celula('td', falar(variacao(ind, serie[0], serie[ULTIMO]))),
            celula('td', posicao(ind, e.uf, ULTIMO), true),
          );
          return linha;
        }),
      );
    }

    indicador.addEventListener('change', tudo);
    $('ob-estados').addEventListener('eds:combobox-change', (evento) => {
      ufs = evento.detail.values;
      tudo();
    });
    tudo();
  }

  // ---------- Tabela de dados ----------

  /** Antes do behavior: ele liga a busca, a ordenação, a mescla e a exportação sobre as linhas prontas. */
  function tabela() {
    const i = anoInicial();
    opcoes($('ob-ano'), opcoesDeAno, String(D.anos[i]));
    $('ob-ano').addEventListener('change', () => $('ob-trocar').requestSubmit());
    $('ob-legenda').textContent =
      'Indicadores por estado em ' + D.anos[i] + ', com os estados agrupados por região';
    document.querySelectorAll('[data-eds-export]').forEach((botao) => {
      botao.setAttribute('data-eds-export-filename', 'indicadores-' + D.anos[i]);
      botao.setAttribute('data-eds-export-title', 'Indicadores por estado, ' + D.anos[i]);
    });
    D.regioes.forEach((regiao) => {
      daRegiao(regiao).forEach((e) => {
        const linha = document.createElement('tr');
        linha.append(celula('td', regiao), celula('th', e.nome));
        D.indicadores.forEach((ind) => {
          const v = valor(ind, e.uf, i);
          const td = celula('td', escrever(ind, v), true);
          // A exportação recebe percentual em pontos: 0.724 vai como 72.4.
          if (v !== null) {
            td.setAttribute(
              'data-value',
              ind.tipo === 'percentual' ? (v * 100).toFixed(1) : String(v),
            );
          }
          linha.append(td);
        });
        $('ob-linhas').append(linha);
      });
    });
  }

  // ---------- Início ----------

  function modoEscuro() {
    const botao = $('ob-modo');
    const html = document.documentElement;
    const marcar = () =>
      botao.setAttribute('aria-pressed', String(html.getAttribute('data-mode') === 'dark'));
    botao.addEventListener('click', () => {
      const modo = html.getAttribute('data-mode') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-mode', modo);
      marcar();
      try {
        localStorage.setItem('observatorio-modo', modo);
      } catch {
        // Sem armazenamento: a escolha vale só nesta página.
      }
    });
    marcar();
  }

  const tela = document.body.getAttribute('data-ob-tela');
  modoEscuro();
  if (tela === 'dados') tabela();
  const escolhidos = tela === 'comparar' ? prepararComparar() : [];

  document.addEventListener('DOMContentLoaded', () => {
    if (tela === 'panorama') panorama();
    if (tela === 'estado') perfil();
    if (tela === 'comparar') comparar(escolhidos);
  });
})();
