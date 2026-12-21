/*
 * Runtime mínimo para rodar o painel fora do Claude (GitHub Pages).
 * Implementa a mesma API usada pela página: dash.calc, dash.draw, dash.data,
 * dash.params, dash.setParams, dash.onData e dash.setLink.
 * Os dados vêm dos CSVs da pasta dados/ (células como texto, igual ao artifact).
 */
(function () {
  'use strict';

  var DATASETS = {
    vendas_2026: 'dados/vendas_2026.csv',
    vendas_2025: 'dados/vendas_2025.csv',
    metas_rca: 'dados/metas_rca.csv',
    devolucoes: 'dados/devolucoes.csv',
    mix_obrigatorio: 'dados/mix_obrigatorio.csv',
    top_contas: 'dados/top_contas.csv',
    mix_inno_rca: 'dados/mix_inno_rca.csv',
    mix_inno_sup: 'dados/mix_inno_sup.csv',
    estoque: 'dados/estoque.csv',
    mix_obrig_rca: 'dados/mix_obrig_rca.csv',
    mix_obrig_sup: 'dados/mix_obrig_sup.csv',
    pex_rca: 'dados/pex_rca.csv',
    vendas_2026_sem: 'dados/vendas_2026_sem.csv',
    produtos: 'dados/produtos.csv',
    historico_2026: 'dados/historico_2026.csv',
    shelf_life: 'dados/shelf_life.csv',
    cidades_heinz: 'dados/cidades_heinz.csv',
    base_8339: 'dados/base_8339.csv',
    hist_sem: 'dados/hist_sem.csv',
    clientes_retirados: 'dados/clientes_retirados.csv',
    acoes: 'dados/acoes.csv'
  };
  // o link do executivo pode apontar algumas bases para outra pasta (dados/executivo), definida antes deste script
  if (window.KH_DADOS) Object.keys(window.KH_DADOS).forEach(function (k) { DATASETS[k] = window.KH_DADOS[k]; });

  var calcs = {};
  var draws = {};
  var results = {};
  var dataCallbacks = [];
  var params = readParams();

  function readParams() {
    var out = {};
    new URLSearchParams(location.search).forEach(function (v, k) { out[k] = v; });
    return out;
  }

  function writeParams() {
    var q = new URLSearchParams(params).toString();
    history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
  }

  var dash = {
    calc: function (name, spec) { calcs[name] = spec; },
    draw: function (name, fn) { draws[name] = fn; },
    data: function (name) { return results[name] || { status: 'loading', data: [] }; },
    params: function () { return Object.assign({}, params); },
    setParams: function (obj) {
      Object.keys(obj || {}).forEach(function (k) {
        var v = obj[k];
        if (v === null || v === undefined || v === '') delete params[k];
        else params[k] = String(v);
      });
      writeParams();
      recompute();
    },
    onData: function (cb) { dataCallbacks.push(cb); },
    setLink: function (id) {
      history.replaceState(null, '', location.pathname + location.search + (id ? '#' + id : ''));
    }
  };
  window.dash = dash;

  // Calcula tudo na ordem das dependências (um cálculo pode usar outro, como o calendário).
  function recompute() {
    var order = [];
    var seen = {};
    function visit(name) {
      if (seen[name] || !calcs[name]) return;
      seen[name] = true;
      (calcs[name].inputs || []).forEach(visit);
      order.push(name);
    }
    Object.keys(calcs).forEach(visit);

    order.forEach(function (name) {
      var spec = calcs[name];
      var inputs = (spec.inputs || []).map(function (n) { return dash.data(n); });
      if (inputs.some(function (r) { return r.status === 'error'; })) { results[name] = { status: 'error', data: [] }; return; }
      if (inputs.some(function (r) { return r.status !== 'ok'; })) { results[name] = { status: 'loading', data: [] }; return; }
      try {
        var out = spec.fn.apply(null, inputs.map(function (r) { return r.data; }));
        results[name] = { status: 'ok', data: Array.isArray(out) ? out : [] };
      } catch (e) {
        console.error('Erro no cálculo ' + name, e);
        results[name] = { status: 'error', data: [] };
      }
    });

    redrawVisible();
    dataCallbacks.forEach(function (cb) { try { cb(); } catch (e) { console.error(e); } });
  }

  function isVisible(el) { return !el.closest('[hidden]'); }

  function drawEl(el) {
    var fn = draws[el.getAttribute('data-draw')];
    if (!fn) return;
    el.removeAttribute('data-stale');
    try { fn(el); } catch (e) { console.error('Erro no desenho ' + el.getAttribute('data-draw'), e); }
  }

  // Desenha só o que está visível; o resto é desenhado quando a aba abre (com a largura certa).
  function redrawVisible() {
    document.querySelectorAll('[data-draw]').forEach(function (el) {
      if (isVisible(el)) drawEl(el);
      else el.setAttribute('data-stale', '1');
    });
  }

  function loadDatasets() {
    // carrega só as bases que a página usa (cálculos e data-source); o link do executivo não busca a base sem integração
    var usados = {};
    Object.keys(calcs).forEach(function (c) { (calcs[c].inputs || []).forEach(function (n) { usados[n] = true; }); });
    document.querySelectorAll('[data-source]').forEach(function (el) { usados[el.getAttribute('data-source')] = true; });
    var nomes = Object.keys(DATASETS).filter(function (n) { return usados[n]; });
    nomes.forEach(function (name) { results[name] = { status: 'loading', data: [] }; });
    recompute();
    nomes.forEach(function (name) {
      fetch(DATASETS[name], { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error(r.status + ' ' + DATASETS[name]); return r.text(); })
        .then(function (txt) {
          var rows = d3.csvParse(txt.replace(/^﻿/, ''));
          results[name] = { status: 'ok', data: Array.prototype.slice.call(rows) };
        })
        .catch(function (e) {
          console.error('Falha ao carregar ' + name, e);
          results[name] = { status: 'error', data: [] };
        })
        .then(recompute);
    });
  }

  function boot() {
    // quando uma aba escondida aparece, desenha o que ficou pendente
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.attributeName !== 'hidden' || m.target.hidden) return;
        m.target.querySelectorAll('[data-draw][data-stale]').forEach(function (el) { if (isVisible(el)) drawEl(el); });
      });
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });

    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(redrawVisible, 150); });

    loadDatasets();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
