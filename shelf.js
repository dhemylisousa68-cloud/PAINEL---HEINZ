// Aba Shelf life do painel Kraft Heinz (só no painel interno): indicadores clicáveis, tabela por produto
// e clientes que já compram cada produto, com filtro por supervisor.
// A página baixa este arquivo na primeira vez que a aba é desenhada (dash.draw('shelf_page')).
// Bases: shelf_life (relatório de validade), vendas_2026 e vendas_2025 (histórico por cliente e produto).
(function () {
  'use strict';
  const { fInt, fBrl, fNum2 } = window.kh;
  // unidade do relatório de validade -> equipes que atendem a unidade
  const UN = {
    Itabuna: ['DIST. SUL - JUNIOR', 'EXTREMO SUL - ANISIO', 'EXPRESS SUL - REINALDO'],
    Barreiras: ['OESTE II - DYOGO', 'OESTE III - JORGE', 'EXPRESS OESTE - MARLISON']
  };
  const UN_DA_EQUIPE = new Map(Object.entries(UN).flatMap(([u, eqs]) => eqs.map((e) => [e, u])));

  const css = `
  .kh-sl-kpis { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
  @container (max-width: 1100px) { .kh-sl-kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @container (max-width: 640px) { .kh-sl-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .kh-sl-k { background: var(--kh-card); border: 0; border-radius: 14px; padding: 12px 16px; display: grid; gap: 2px; text-align: left; font: inherit; min-width: 0;
    box-shadow: 0 1px 2px rgba(16, 24, 40, .05), 0 4px 14px rgba(16, 24, 40, .06); }
  .kh-sl-k span { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--kh-muted); font-weight: 700; }
  .kh-sl-k b { font-family: var(--font-anthropic-serif); font-size: 22px; font-weight: 800; color: var(--kh-fg); font-variant-numeric: tabular-nums; }
  .kh-sl-k small { font-size: 12px; color: var(--kh-muted); }
  .kh-sl-k.urg { box-shadow: inset 4px 0 0 var(--kh-bad), 0 1px 2px rgba(16, 24, 40, .05), 0 4px 14px rgba(16, 24, 40, .06); }
  .kh-sl-k.urg b { color: var(--kh-bad); }
  button.kh-sl-k { cursor: pointer; } button.kh-sl-k:hover { background: #fbfaf8; }
  button.kh-sl-k[aria-pressed="true"] { outline: 2px solid var(--kh-navy); }
  .kh-sl-seg { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: 14px 0 10px; }
  .kh-sl-seg button { border: 1px solid var(--kh-line); background: #fff; border-radius: 999px; padding: 5px 14px; font-size: 12.5px; font-weight: 700; color: var(--kh-muted); cursor: pointer; }
  .kh-sl-seg button[aria-pressed="true"] { background: var(--kh-navy); border-color: var(--kh-navy); color: #fff; }
  .kh-table tr.sl-urg td { background: #fdecee; }
  #tabela-shelf tbody tr[data-k] { cursor: pointer; }
  .kh-sl-prod { display: flex; align-items: center; gap: 10px; }
  .kh-sl-foto { width: 44px; height: 40px; flex: none; object-fit: contain; }
  .kh-sl-foto.vazia { display: inline-block; border-radius: 8px; background: #f1efeb; }
  #tabela-shelf tbody tr.sl-sel td { background: #e3edf9; box-shadow: inset 0 2px 0 var(--kh-navy), inset 0 -2px 0 var(--kh-navy); }
  .kh-sl-limpa { border: 1px solid var(--kh-line); background: #fff; border-radius: 999px; padding: 4px 12px; font: inherit; font-size: 12px; font-weight: 700; color: var(--kh-navy); cursor: pointer; }
  .kh-sl-h { margin: 22px 0 4px; font-size: 15px; font-weight: 800; color: var(--kh-fg); }
  .kh-sl-cli-bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin: 8px 0 10px; }
  .kh-sl-cli-bar label { display: grid; gap: 4px; font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--kh-muted); }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => { if (v == null) return; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else e.setAttribute(k, v); });
    kids.forEach((k) => k != null && e.append(k));
    return e;
  };
  const td = (text, cls, tone) => h('td', { class: cls, text, 'data-tone': tone });
  const fData = (s) => s.split('-').reverse().join('/');
  // foto do produto (mapa window.kh.FOTOS da página); sem foto, um quadro vazio do mesmo tamanho
  const foto = (cod) => { const src = (window.kh.FOTOS || {})[cod];
    return src ? h('img', { class: 'kh-sl-foto', src, alt: '', loading: 'lazy' }) : h('span', { class: 'kh-sl-foto vazia', 'aria-hidden': 'true' }); };
  const dias = (n) => fInt(n) + (n === 1 ? ' dia' : ' dias');
  const soma = (f, arr) => d3.sum(arr, (r) => +r[f] || 0);
  const nomeCurto = (s) => { const n = s.split(' - ').pop().toLowerCase(); return n.charAt(0).toUpperCase() + n.slice(1); };

  // linhas do relatório com dias para vencer (a partir de hoje), situação e cobertura, já com os filtros de unidade, gerência e equipe
  function produtos(shelf, supGer) {
    const { gerente = '', supervisor = '', sl = '' } = dash.params();
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const equipeOk = (e) => (!supervisor || e === supervisor) && (!gerente || supGer.get(e) === gerente);
    return shelf.filter((r) => (!sl || r.unidade === sl) && (UN[r.unidade] || []).some(equipeOk)).map((r) => {
      const d = Math.round((new Date(r.validade + 'T00:00:00') - hoje) / 864e5);
      const av = +r.qtd_a_vencer || 0;
      const media = r.media_venda === '' || r.media_venda == null ? null : +r.media_venda;
      const urgente = r.urgente === '1';
      const tone = d < 0 || urgente ? 'bad' : d <= 90 ? 'warn' : d <= 180 ? 'none' : 'ok';
      const situacao = d < 0 ? 'Vencido' : urgente ? 'Urgente' : d <= 30 ? 'Até 30 dias' : d <= 90 ? '31 a 90 dias' : d <= 180 ? 'Até 180 dias' : 'Acima de 180 dias';
      return { unidade: r.unidade, cod_produto: r.cod_produto, produto: r.produto.replace(/^K\.HEINZ /, ''), validade: r.validade, dias: d, estoque: +r.estoque, qtd_a_vencer: av, media,
        cobertura: media == null ? null : media > 0 ? Math.round(av / media) : -1, perda: r.perda_prevista === '' ? null : +r.perda_prevista, urgente, tone, situacao };
    }).sort((a, b) => (b.urgente - a.urgente) || (a.dias - b.dias));
  }

  window.kh.shelf = function (host) {
    const d = dash.data('shelf_plano'), v26 = dash.data('vendas_2026'), v25 = dash.data('vendas_2025');
    const estados = [d, v26, v25].map((x) => x.status);
    if (estados.some((s) => s !== 'ok')) {
      host.replaceChildren(h('p', { class: 'kh-empty', text: estados.includes('error') ? 'Não foi possível carregar a base de shelf life.' : 'Carregando…' }));
      return;
    }
    const p = dash.params(), sl = p.sl || '', slf = p.slf || '', sls = p.sls || '', slp = p.slp || '';
    const vendas = v26.data.concat(v25.data);
    const supGer = new Map(vendas.map((r) => [r.supervisor, r.gerente]));
    const rows = produtos(d.data, supGer);

    // indicadores: Perda prevista mostra tudo; Urgentes, até 30 e 31 a 90 dias filtram a tabela e a lista de clientes
    const urg = rows.filter((r) => r.urgente), ate30 = rows.filter((r) => r.dias <= 30), de31 = rows.filter((r) => r.dias > 30 && r.dias <= 90);
    const grupos = { urg, d30: ate30, d90: de31 };
    const ver = grupos[slf] || rows;
    const card = (cls, rot, valor, sub, f) => {
      const e = h(f == null ? 'div' : 'button', { class: 'kh-sl-k' + (cls ? ' ' + cls : ''), type: f == null ? null : 'button', 'aria-pressed': f == null ? null : String(slf === f) },
        h('span', { text: rot }), h('b', { text: valor }), h('small', { text: sub }));
      if (f != null) e.onclick = () => dash.setParams({ slf: f && f !== slf ? f : null });
      return e;
    };
    const resumo = (arr) => arr.length + ' produtos · ' + fInt(soma('qtd_a_vencer', arr)) + ' un. a vencer';
    const kpis = h('div', { class: 'kh-sl-kpis' },
      card('', 'Perda prevista', fBrl(soma('perda', rows)), rows.length + ' produtos em acompanhamento', ''),
      card('urg', 'Urgentes', fBrl(soma('perda', urg)), resumo(urg), 'urg'),
      card('', 'Vencem em até 30 dias', fBrl(soma('perda', ate30)), resumo(ate30), 'd30'),
      card('', 'Vencem de 31 a 90 dias', fBrl(soma('perda', de31)), resumo(de31), 'd90'),
      card('', 'Unidades a vencer', fInt(soma('qtd_a_vencer', rows)),
        'Itabuna ' + fInt(soma('qtd_a_vencer', rows.filter((r) => r.unidade === 'Itabuna'))) + ' · Barreiras ' + fInt(soma('qtd_a_vencer', rows.filter((r) => r.unidade === 'Barreiras')))));

    const seg = h('div', { class: 'kh-sl-seg', role: 'group', 'aria-label': 'Unidade' }, ...[['', 'Todas'], ['Itabuna', 'Itabuna'], ['Barreiras', 'Barreiras']].map(([v, t]) => {
      const b = h('button', { type: 'button', 'aria-pressed': String(sl === v), text: t });
      b.onclick = () => dash.setParams({ sl: v || null, sls: null });
      return b;
    }));

    // tabela por produto: clicar numa linha mostra só os clientes daquele produto (clicar de novo volta a todos)
    const chave = (r) => r.unidade + '|' + r.cod_produto;
    const prodSel = ver.some((r) => chave(r) === slp) ? slp : '';
    const cab = ['Unidade', 'Produto', 'Validade', 'Dias p/ vencer', 'Estoque', 'A vencer (un.)', 'Venda/dia', 'Cobertura', 'Perda prevista', 'Situação'];
    const thead = h('thead', null, h('tr', null, ...cab.map((t, i) => h('th', { class: [0, 1, 9].includes(i) ? 'l' : null, text: t }))));
    const tb = h('tbody');
    ver.forEach((r) => {
      const cob = r.cobertura == null ? td('—') : r.cobertura < 0 ? td('sem giro', null, 'bad') : td(dias(r.cobertura), null, r.cobertura > r.dias ? 'bad' : 'ok');
      const tr = h('tr', { class: [r.urgente ? 'sl-urg' : '', chave(r) === prodSel ? 'sl-sel' : ''].join(' ').trim() || null, 'data-k': chave(r), title: 'Clique para ver os clientes que mais compram este produto' },
        td(r.unidade, 'l'), h('td', { class: 'l' }, h('div', { class: 'kh-sl-prod' }, foto(r.cod_produto), h('span', null, h('b', { text: r.cod_produto + ' ' }), r.produto))), td(fData(r.validade)),
        td(r.dias < 0 ? 'vencido' : fInt(r.dias), null, r.tone === 'none' ? null : r.tone), td(fInt(r.estoque)), td(fInt(r.qtd_a_vencer)),
        td(r.media == null ? '—' : fNum2(r.media)), cob, td(r.perda == null ? '—' : fBrl(r.perda)),
        h('td', { class: 'l' }, h('span', { class: 'kh-pill', 'data-tone': r.tone, text: r.situacao })));
      tr.onclick = () => {
        dash.setParams({ slp: chave(r) === prodSel ? null : chave(r) });
        if (chave(r) !== prodSel) setTimeout(() => document.getElementById('sl-clientes')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
      };
      tb.append(tr);
    });
    if (!ver.length) tb.append(h('tr', null, h('td', { class: 'l', colspan: String(cab.length), text: 'Nenhum produto da base de validade para esta seleção.' })));

    // clientes que já compram os produtos da tabela, nas equipes da unidade do produto
    const { gerente = '', supervisor = '' } = p;
    const equipes = Object.entries(UN).filter(([u]) => !sl || u === sl).flatMap(([, eqs]) => eqs)
      .filter((e) => (!supervisor || e === supervisor) && (!gerente || supGer.get(e) === gerente));
    const supSel = equipes.includes(sls) ? sls : '';
    const ordem = new Map(ver.map((r, i) => [r.unidade + '|' + r.cod_produto, i]));
    const info = new Map(ver.map((r) => [r.unidade + '|' + r.cod_produto, r]));
    const cli = new Map();
    vendas.forEach((r) => {
      if (!(+r.qtd > 0) || (r.origem !== 'FATURADO' && r.origem !== 'A_FATURAR')) return;
      if (!equipes.includes(r.supervisor) || (supSel && r.supervisor !== supSel)) return;
      const chaveProd = UN_DA_EQUIPE.get(r.supervisor) + '|' + r.cod_produto;
      if (!ordem.has(chaveProd) || (prodSel && chaveProd !== prodSel)) return;
      const k = chaveProd + '|' + r.cod_cliente;
      let c = cli.get(k);
      if (!c) cli.set(k, c = { chaveProd, cliente: r.cliente, cidade: r.cidade, rca: r.rca, supervisor: r.supervisor, qtd: 0, ultima: '' });
      c.qtd += +r.qtd;
      if (r.data > c.ultima) c.ultima = r.data;
    });
    const clientes = Array.from(cli.values()).sort((a, b) => (ordem.get(a.chaveProd) - ordem.get(b.chaveProd)) || (b.qtd - a.qtd));
    const LIM = 400;

    const selSup = h('select', { class: 'dash-select', 'aria-label': 'Supervisor' },
      h('option', { value: '', text: 'Todos os supervisores' }), ...equipes.map((e) => h('option', { value: e, text: e })));
    selSup.value = supSel;
    selSup.onchange = () => dash.setParams({ sls: selSup.value || null });
    const nProd = new Set(clientes.map((c) => c.chaveProd)).size;
    const barra = h('div', { class: 'kh-sl-cli-bar' }, h('label', null, 'Supervisor', selSup),
      h('p', { class: 'kh-count', text: (prodSel ? fInt(clientes.length) + ' clientes compraram este produto' : fInt(clientes.length) + ' clientes × produto · ' + nProd + ' de ' + ver.length + ' produtos com comprador') + (clientes.length > LIM ? ' · mostrando os ' + LIM + ' primeiros' : '') }));
    const cabC = ['Produto', 'Dias p/ vencer', 'Cliente', 'Cidade', 'RCA', 'Supervisor', 'Unid. compradas', 'Última compra'];
    const theadC = h('thead', null, h('tr', null, ...cabC.map((t, i) => h('th', { class: i === 1 || i >= 6 ? null : 'l', text: t }))));
    const tbC = h('tbody');
    clientes.slice(0, LIM).forEach((c) => {
      const r = info.get(c.chaveProd);
      tbC.append(h('tr', null, h('td', { class: 'l' }, h('b', { text: r.cod_produto + ' ' }), r.produto),
        h('td', null, h('span', { class: 'kh-pill', 'data-tone': r.tone, text: r.dias < 0 ? 'vencido' : dias(r.dias) })),
        td(c.cliente, 'l'), td(c.cidade, 'l'), td(c.rca, 'l'), td(nomeCurto(c.supervisor), 'l'), td(fInt(c.qtd)), td(fData(c.ultima))));
    });
    if (!clientes.length) tbC.append(h('tr', null, h('td', { class: 'l', colspan: String(cabC.length), text: 'Nenhum cliente comprou estes produtos nas equipes selecionadas no período da base.' })));

    const rSel = prodSel ? info.get(prodSel) : null;
    const tituloCli = h('h3', { class: 'kh-sl-h', id: 'sl-clientes' }, 'Clientes que já compram' + (rSel ? ' · ' + rSel.cod_produto + ' ' + rSel.produto + ' (' + rSel.unidade + ')' : ''));
    if (rSel) {
      const limpa = h('button', { type: 'button', class: 'kh-sl-limpa', text: 'Ver todos os produtos' });
      limpa.onclick = () => dash.setParams({ slp: null });
      tituloCli.append(' ', limpa);
    }
    host.replaceChildren(kpis, seg,
      h('div', { class: 'kh-tw kh-scroll' }, h('table', { class: 'kh-table', id: 'tabela-shelf' }, thead, tb)),
      tituloCli,
      h('p', { class: 'kh-note', text: 'Clique num produto da tabela acima para ver só os clientes dele. Sem produto escolhido, aparecem todos, do produto mais urgente para o menos urgente e de quem mais comprou para quem menos comprou (out/2025, nov e dez/2026, nas equipes da unidade). Os cards e os botões de unidade também filtram esta lista.' }),
      barra,
      h('div', { class: 'kh-tw kh-scroll' }, h('table', { class: 'kh-table', id: 'tabela-shelf-clientes' }, theadC, tbC)));
  };
})();
