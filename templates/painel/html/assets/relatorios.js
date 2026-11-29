/*
 * Relatórios (HTML) — monta a grade de dados (@efds-ui/datagrid) com 10.000 registros de acesso
 * fictícios. Os registros vêm de um gerador determinístico (semente fixa): a mesma lista, na mesma
 * ordem, em toda execução e na versão React (react/src/relatorio.ts). Nenhum dado real: nomes
 * inventados e endereços de documentação (192.0.2.0/24, RFC 5737).
 */
(function () {
  'use strict';

  var TOTAL = 10000;
  var NOMES = [
    'Ana',
    'Bruno',
    'Carla',
    'Diego',
    'Elisa',
    'Fábio',
    'Gabriela',
    'Hugo',
    'Iara',
    'João',
    'Lia',
    'Marcos',
  ];
  var SOBRENOMES = [
    'Exemplo',
    'Modelo',
    'Teste',
    'Amostra',
    'Ficção',
    'Demonstração',
    'Simulado',
    'Fictício',
  ];
  var UNIDADES = [
    'Departamento de Tecnologia',
    'Financeiro',
    'Recursos Humanos',
    'Compras',
    'Planejamento',
  ];
  var MODULOS = [
    'Protocolo',
    'Compras',
    'Financeiro',
    'Cadastro de unidades',
    'Relatórios',
    'Usuários e perfis',
  ];
  var ACOES = ['Entrada', 'Consulta', 'Edição', 'Exportação', 'Saída'];

  var COLUNAS = [
    { key: 'id', label: 'Registro', width: 130, pin: 'start' },
    { key: 'data', label: 'Data', type: 'date', width: 120 },
    { key: 'hora', label: 'Hora', width: 110 },
    { key: 'usuario', label: 'Usuário', width: 180 },
    { key: 'unidade', label: 'Unidade', width: 230 },
    { key: 'modulo', label: 'Módulo', width: 180 },
    { key: 'acao', label: 'Ação', width: 120 },
    { key: 'resultado', label: 'Resultado', width: 120 },
    { key: 'duracao', label: 'Duração (s)', type: 'number', width: 120 },
    { key: 'ip', label: 'Endereço IP', width: 130 },
  ];

  /** Gerador pseudoaleatório com semente (mulberry32). */
  function semente(inicial) {
    var a = inicial;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dois(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /** Registros de acesso dos 83 dias até 22/11/2026, do mais recente ao mais antigo. */
  function gerarAcessos(quantidade) {
    var aleatorio = semente(2026);
    var fim = Date.UTC(2026, 10, 22);
    var linhas = [];
    for (var i = 0; i < quantidade; i += 1) {
      var dia = Math.floor((i * 83) / quantidade);
      var data = new Date(fim - dia * 86400000).toISOString().slice(0, 10);
      var hora = dois(7 + Math.floor(aleatorio() * 12)) + ':' + dois(Math.floor(aleatorio() * 60));
      var usuario =
        NOMES[Math.floor(aleatorio() * NOMES.length)] +
        ' ' +
        SOBRENOMES[Math.floor(aleatorio() * SOBRENOMES.length)];
      var unidade = UNIDADES[Math.floor(aleatorio() * UNIDADES.length)];
      var modulo = MODULOS[Math.floor(aleatorio() * MODULOS.length)];
      var acao = ACOES[Math.floor(aleatorio() * ACOES.length)];
      var sorteio = aleatorio();
      var resultado = sorteio < 0.92 ? 'Sucesso' : sorteio < 0.97 ? 'Falha' : 'Bloqueado';
      var x = aleatorio();
      var duracao = 1 + Math.floor(x * x * 180);
      var ip = '192.0.2.' + (1 + Math.floor(aleatorio() * 254));
      linhas.push({
        id: 'ACS-' + String(i + 1).padStart(5, '0'),
        data: data,
        hora: hora,
        usuario: usuario,
        unidade: unidade,
        modulo: modulo,
        acao: acao,
        resultado: resultado,
        duracao: duracao,
        ip: ip,
      });
    }
    return linhas;
  }

  function iniciar() {
    var host = document.getElementById('rel-grade');
    var status = document.getElementById('rel-selecao');
    if (!host || !window.EDS || !window.EDS.datagrid) return;
    var numero = new Intl.NumberFormat('pt-BR');

    window.EDS.datagrid.createDataGrid(host, {
      label: 'Registros de acesso',
      columns: COLUNAS,
      data: gerarAcessos(TOTAL),
      rowId: 'id',
      selectable: true,
      exportFormats: ['csv', 'xlsx', 'pdf'],
      exportOptions: {
        filename: 'registros-de-acesso',
        title: 'Registros de acesso (dados fictícios)',
      },
    });

    host.addEventListener('eds:datagrid-select-change', function (evento) {
      var n = evento.detail.selected.length;
      if (!status) return;
      status.textContent =
        n === 0
          ? 'Nenhum registro selecionado.'
          : numero.format(n) + (n === 1 ? ' registro selecionado.' : ' registros selecionados.');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
