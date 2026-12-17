// Clientes a positivar (só no painel interno): base de cada vendedor (rotina 8339) x clientes que ele atendeu
// nos últimos 6 meses, sem integração (rotina 8404). A página baixa este arquivo na primeira vez que o bloco é desenhado.
// Bases: base_8339 (carteira por RCA), hist_sem (8404 de meses antigos, por mês, RCA e cliente), vendas_2026_sem (8404 dos meses no painel),
// vendas_2026 (só para saber o mês escolhido) e metas_rca (equipe e gerência de cada RCA).
(function () {
  'use strict';
  const { fInt, fBrl } = window.kh;
  const css = `
  .kh-bv { display: grid; gap: 12px; }
  .kh-bv-t { margin: 0; font-family: var(--font-anthropic-serif); font-size: 20px; font-weight: 800; color: var(--kh-fg); }
  .kh-bv-d { margin: 0; font-size: 13px; color: var(--kh-muted); }
  .kh-bv-k { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
  @container (max-width: 900px) { .kh-bv-k { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .kh-bv-k > div { background: var(--kh-card); border-radius: 14px; padding: 12px 16px; display: grid; gap: 2px; box-shadow: 0 1px 2px rgba(16, 24, 40, .05), 0 4px 14px rgba(16, 24, 40, .06); }
  .kh-bv-k span { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--kh-muted); font-weight: 700; }
  .kh-bv-k b { font-family: var(--font-anthropic-serif); font-size: 22px; font-weight: 800; color: var(--kh-fg); font-variant-numeric: tabular-nums; }
  .kh-bv-k small { font-size: 12px; color: var(--kh-muted); }
  .kh-bv table tbody tr.rca { cursor: pointer; }
  .kh-bv table tbody tr.rca.sel td { background: #fff4d6; }
  .kh-bv-chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .kh-bv-chips button { border: 1px solid var(--kh-line); background: var(--kh-card); border-radius: 999px; padding: 4px 12px; font: inherit; font-size: 12px; font-weight: 700; color: var(--kh-fg); cursor: pointer; }
  .kh-bv-chips button[aria-pressed="true"] { background: #163a63; border-color: #163a63; color: #fff; }
  .kh-bv-chips label { margin-left: auto; font-size: 12px; color: var(--kh-muted); display: flex; gap: 6px; align-items: center; }
  .kh-bv-chips button.mes { border-style: dashed; }
  .kh-bv-chips button.mes[aria-pressed="true"] { background: #b42318; border-color: #b42318; border-style: solid; }
  .kh-bv table tbody tr.cli { cursor: pointer; }
  .kh-bv table tbody tr.cli:hover td { background: #f3f6fa; }
  .kh-bv-lat-fundo { position: fixed; inset: 0; background: rgba(16, 24, 40, .28); z-index: 900; }
  .kh-bv-lat { position: fixed; top: 0; right: 0; bottom: 0; width: min(520px, 100vw); background: var(--kh-card, #fff); z-index: 901; box-shadow: -8px 0 28px rgba(16, 24, 40, .18); display: flex; flex-direction: column; }
  .kh-bv-lat header { padding: 16px 18px 12px; border-bottom: 1px solid var(--kh-line); display: grid; gap: 4px; position: relative; }
  .kh-bv-lat header h4 { margin: 0; padding-right: 36px; font-family: var(--font-anthropic-serif); font-size: 18px; font-weight: 800; color: var(--kh-fg); }
  .kh-bv-lat header small { font-size: 12px; color: var(--kh-muted); }
  .kh-bv-lat header button { position: absolute; top: 12px; right: 12px; border: 0; background: transparent; font-size: 22px; line-height: 1; cursor: pointer; color: var(--kh-muted); padding: 4px 8px; border-radius: 8px; }
  .kh-bv-lat header button:hover { background: #f0f2f5; }
  .kh-bv-lat .corpo { overflow: auto; padding: 14px 18px 24px; display: grid; gap: 16px; align-content: start; }
  .kh-bv-lat h5 { margin: 0 0 6px; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: var(--kh-muted); font-weight: 800; }
  .kh-bv-lat .dados { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .kh-bv-lat .dados div { background: #f6f8fb; border-radius: 10px; padding: 8px 10px; display: grid; gap: 2px; }
  .kh-bv-lat .dados span { font-size: 11px; color: var(--kh-muted); font-weight: 700; }
  .kh-bv-lat .dados b { font-size: 15px; color: var(--kh-fg); font-variant-numeric: tabular-nums; }
  .kh-bv-lat .barras { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; align-items: end; height: 96px; }
  .kh-bv-lat .barras div { display: grid; gap: 3px; justify-items: center; align-content: end; height: 100%; font-size: 11px; color: var(--kh-muted); }
  .kh-bv-lat .barras i { display: block; width: 100%; background: #163a63; border-radius: 4px 4px 0 0; min-height: 2px; }
  .kh-bv-lat .barras div.atual i { background: #e0a100; }
  .kh-bv-lat .barras b { font-size: 11px; color: var(--kh-fg); font-weight: 700; }
  .kh-bv-lat table { width: 100%; border-collapse: collapse; font-size: 12px; }
  .kh-bv-lat th { text-align: right; font-size: 11px; color: var(--kh-muted); font-weight: 700; padding: 4px 6px; border-bottom: 1px solid var(--kh-line); }
  .kh-bv-lat td { text-align: right; padding: 5px 6px; border-bottom: 1px solid #eef1f5; font-variant-numeric: tabular-nums; }
  .kh-bv-lat th.l, .kh-bv-lat td.l { text-align: left; }
  .kh-bv-lat td small { color: var(--kh-muted); }
  .kh-bv-lat .tag { display: inline-block; font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 999px; margin-left: 4px; background: #e8eef6; color: #163a63; }
  .kh-bv-lat .tag.ob { background: #fde8e7; color: #b42318; }
  .kh-bv-lat .tag.in { background: #fff4d6; color: #8a5a00; }
  .kh-bv-lat .tag.op { background: #fff4d6; color: #8a5a00; margin: 0; }
  .kh-bv-lat tr.opo td { background: #fffbef; }
  .kh-bv-lat tr.grp td { background: #eef2f7; font-size: 11px; font-weight: 800; letter-spacing: .05em; color: #163a63; padding: 4px 6px; }
  .kh-bv-lat .kh-bv-chips { margin: 6px 0; }
  .kh-bv-lat .kh-bv-chips select { border: 1px solid var(--kh-line); border-radius: 999px; padding: 4px 10px; font: inherit; font-size: 12px; font-weight: 700; color: var(--kh-fg); background: var(--kh-card); }
  .kh-bv-lat .corpo { padding-bottom: 76px; }
  .kh-bv-fab { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 8px; border: 0; border-radius: 999px; padding: 11px 20px; background: #163a63; color: #fff; font: inherit; font-size: 13px; font-weight: 800; cursor: pointer; box-shadow: 0 8px 22px rgba(22, 58, 99, .35); white-space: nowrap; }
  .kh-bv-fab[hidden] { display: none; }
  .kh-bv-vit.lado { right: calc(min(520px, 100vw) + 16px); left: 16px; top: 16px; bottom: 16px; }
  .kh-bv-fab:hover { background: #1f4d82; }
  .kh-bv-fab .ic { font-size: 16px; line-height: 1; }
  .kh-bv-vit-fundo { position: fixed; inset: 0; background: rgba(16, 24, 40, .45); z-index: 902; }
  .kh-bv-vit { position: fixed; inset: 4vh 4vw; z-index: 903; background: var(--kh-card, #fff); border-radius: 16px; box-shadow: 0 20px 50px rgba(16, 24, 40, .3); display: flex; flex-direction: column; gap: 10px; padding: 16px 20px; overflow: hidden; }
  .kh-bv-vit header { display: grid; gap: 2px; position: relative; padding-right: 40px; }
  .kh-bv-vit header h4 { margin: 0; font-family: var(--font-anthropic-serif); font-size: 18px; font-weight: 800; color: var(--kh-fg); }
  .kh-bv-vit header small { font-size: 12px; color: var(--kh-muted); }
  .kh-bv-vit header .fx { position: absolute; top: -4px; right: -6px; border: 0; background: transparent; font-size: 24px; line-height: 1; cursor: pointer; color: var(--kh-muted); padding: 4px 8px; border-radius: 8px; }
  .kh-bv-vit header .fx:hover { background: #f0f2f5; }
  .kh-bv-vit .cats { flex-wrap: nowrap; overflow: hidden; gap: 3px; }
  .kh-bv-vit .cats button { flex: 0 1 auto; min-width: 0; display: inline-flex; align-items: center; gap: 3px; padding: 3px 8px; font-size: 11px; font-weight: 700; white-space: nowrap; }
  .kh-bv-vit .lins button[data-lin] { border-color: var(--lc); background: var(--lb); color: var(--lc); }
  .kh-bv-vit .lins button[data-lin][aria-pressed="true"] { background: var(--lc); border-color: var(--lc); color: #fff; }
  .kh-bv-vit .lins button[data-lin="HEINZ"] { --lc: #c0392b; --lb: #fdecee; }
  .kh-bv-vit .lins button[data-lin="QUERO"] { --lc: #1b7f3e; --lb: #e6f4ea; }
  .kh-bv-vit .lins button[data-lin="CONDIMENTOS"] { --lc: #c25e00; --lb: #fff0e0; }
  .kh-bv-vit .lins button[data-lin="INNO"] { --lc: #9a6b00; --lb: #fff6d6; }
  .kh-bv-vit .lins button[data-lin="HEMMER"] { --lc: #1f4d82; --lb: #e7eef8; }  .kh-bv-vit .lins button { display: inline-flex; align-items: center; gap: 6px; }
  .kh-bv-vit .lins button img { height: 16px; width: auto; max-width: 54px; object-fit: contain; }
  .kh-bv-vit .lins button[aria-pressed="true"] img { filter: brightness(0) invert(1); }
  .kh-bv-vit .cats button span { overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  .kh-bv-vit .cats button small { flex: none; font-size: 9px; opacity: .7; font-weight: 800; }
  .kh-bv-vit .cats[hidden] { display: none; }
  .kh-bv-vit .grade { flex: 1; min-height: 0; overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 8px; align-content: start; padding: 2px 2px 8px; }
  .kh-bv-vit .card { border: 1px solid var(--kh-line); border-radius: 10px; padding: 7px 8px; display: grid; gap: 3px; align-content: start; background: #fff; }
  .kh-bv-vit .card.opo { background: #fffbef; border-color: #f3dfa6; }
  .kh-bv-vit .foto { height: 76px; display: grid; place-items: center; }
  .kh-bv-vit .foto img { max-height: 72px; max-width: 100%; object-fit: contain; }
  .kh-bv-vit .foto img.logo { max-height: 24px; opacity: .55; }
  .kh-bv-vit .foto .sem { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #a0a8b6; border: 1px dashed #c9d1dc; border-radius: 8px; padding: 10px 8px; }
  .kh-bv-vit .tags { min-height: 16px; display: flex; flex-wrap: wrap; gap: 4px; }
  .kh-bv-vit .tag { display: inline-block; font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 999px; background: #e8eef6; color: #163a63; }
  .kh-bv-vit .tag.ob { background: #fde8e7; color: #b42318; } .kh-bv-vit .tag.in, .kh-bv-vit .tag.op { background: #fff4d6; color: #8a5a00; }
  .kh-bv-vit .nome { font-size: 11px; line-height: 1.25; color: var(--kh-fg); }
  .kh-bv-vit .cod { font-size: 10px; color: var(--kh-muted); }
  .kh-bv-vit .num { display: grid; grid-template-columns: repeat(auto-fit, minmax(50px, 1fr)); gap: 2px 4px; margin-top: 2px; border-top: 1px solid #eef1f5; padding-top: 4px; }
  .kh-bv-vit .num div { display: grid; }
  .kh-bv-vit .num span { font-size: 9px; color: var(--kh-muted); font-weight: 700; }
  .kh-bv-vit .num b { font-size: 12px; color: var(--kh-fg); font-variant-numeric: tabular-nums; }
  .kh-bv-vit .vazio { color: var(--kh-muted); font-size: 13px; }
  .kh-bv-lat p { margin: 0; font-size: 12px; color: var(--kh-muted); }
  .kh-bv-ret summary { cursor: pointer; font-size: 13px; font-weight: 700; color: var(--kh-muted); padding: 4px 0; }
  .kh-bv-ret[open] summary { margin-bottom: 8px; }
  .kh-bv-chips button.img { background: #163a63; border-color: #163a63; color: #fff; }
  .kh-bv-chips button.img:disabled { opacity: .45; cursor: not-allowed; }
  .kh-bv-im { position: fixed; inset: 0; z-index: 9999; background: rgba(10, 20, 35, .72); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 12px; }
  .kh-bv-im canvas { max-width: min(96vw, 900px); max-height: calc(100vh - 80px); width: auto; height: auto; border-radius: 10px; box-shadow: 0 12px 40px rgba(0,0,0,.45); background: #fff; }
  .kh-bv-im .bar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; justify-content: center; }
  .kh-bv-im .bar button { border: 0; border-radius: 999px; padding: 8px 16px; font: inherit; font-size: 13px; font-weight: 800; cursor: pointer; background: #fff; color: #163a63; }
  .kh-bv-im .bar button.pri { background: #c8102e; color: #fff; }
  .kh-bv-im .bar button:disabled { opacity: .4; cursor: default; }
  .kh-bv-im .bar span { color: #fff; font-size: 13px; font-weight: 700; }
  .kh-bv-chips input[type="search"] { border: 1px solid var(--kh-line); border-radius: 8px; padding: 4px 8px; font: inherit; font-size: 12px; min-width: 200px; }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const MES_N = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const nomeMes = (m) => MES_N[+m.slice(5, 7) - 1] + '/' + m.slice(2, 4);
  // valor curto para caber na tabela: 33,4 mil / 850 / —
  const fK = (v) => (!v ? '—' : Math.abs(v) >= 1000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : String(Math.round(v)));
  // data curta: 2026-11-13 -> 13/11/26; 2026-08 (só o mês) -> ago/26; vazio -> —
  const fData = (d) => (!d ? '—' : d.length === 7 ? nomeMes(d) : d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4));
  const mesAntes = (m, n) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 - n, 1)); return d.toISOString().slice(0, 7); };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const td = (t, cls, tone) => { const c = el('td', cls, t); if (tone) c.setAttribute('data-tone', tone); return c; };
  const pill = (t, tone) => { const c = el('td', 'l'); const s = el('span', 'kh-pill', t); s.setAttribute('data-tone', tone); c.appendChild(s); return c; };
  const SIT = { base_ok: ['Comprou no mês', 'ok'], base_6m: ['Comprou em 6 meses · falta no mês', 'warn'], base_sem: ['Sem compra em 6 meses', 'bad'], fora_outro: ['Fora da base · base de outro', 'warn'], fora_sem: ['Fora da base · sem dono', 'warn'] };
  let estado = { rca: '', sit: '', q: '' };

  function calcula() {
    const base = dash.data('base_8339'), hist = dash.data('hist_sem'), sem = dash.data('vendas_2026_sem'), com = dash.data('vendas_2026'), metas = dash.data('metas_rca');
    const prods = dash.data('produtos'), est = dash.data('estoque'), ret = dash.data('clientes_retirados');
    const todos = [base, hist, sem, com, metas, prods, est, ret];
    if (todos.some((d) => d.status === 'error')) return { erro: 'Não foi possível carregar a base 8339 ou o histórico sem integração.' };
    if (todos.some((d) => d.status !== 'ok')) return null;
    const mes = window.kh.mesSel(com.data);
    const janela = [6, 5, 4, 3, 2, 1].map((n) => mesAntes(mes, n));
    const { gerente = '', supervisor = '' } = dash.params();
    const time = new Map();
    // só vendedores com meta Heinz no mês escolhido (ou no último mês com metas)
    const mesesMeta = metas.data.map((r) => r.mes).filter(Boolean).sort(), mm = mesesMeta.includes(mes) ? mes : mesesMeta[mesesMeta.length - 1];
    metas.data.forEach((r) => { if (r.mes === mm && +r.meta_heinz > 0) time.set(r.cod_rca, { rca: r.rca, supervisor: r.supervisor, gerente: r.gerente }); });
    const passa = (cod) => { const t = time.get(cod); return t && (!gerente || t.gerente === gerente) && (!supervisor || t.supervisor === supervisor); };
    // vendas por RCA + cliente nos 6 meses (hist_sem para meses fora do painel; vendas_2026_sem para os que estão nele) e no mês escolhido
    const noPainel = new Set(sem.data.map((r) => String(r.data || '').slice(0, 7)));
    const vend = new Map(), info = new Map();
    // produtos por cliente (todos os RCAs): cliente -> produto -> { v6, vMes, q, meses, ult }
    const prodCli = new Map(), nomeProd = new Map();
    const soma = (rca, cli, m, v, nome, cid, cp, q) => {
      const k = rca + '|' + cli; let x = vend.get(k);
      if (!x) { x = { rca, cli, v6: 0, meses: new Set(), vMes: 0, pm: {} }; vend.set(k, x); }
      if (m === mes) x.vMes += v; else { x.v6 += v; x.pm[m] = (x.pm[m] || 0) + v; if (v > 0) x.meses.add(m); }
      if (!info.has(cli) && nome) info.set(cli, { cliente: nome, cidade: cid });
      if (!cp) return;
      if (!prodCli.has(cli)) prodCli.set(cli, new Map());
      const pc = prodCli.get(cli); let p = pc.get(cp);
      if (!p) { p = { cp, v6: 0, vMes: 0, q: 0, meses: new Set(), ult: '' }; pc.set(cp, p); }
      if (m === mes) p.vMes += v; else p.v6 += v;
      p.q += q || 0; if (v > 0) { p.meses.add(m); if (m > p.ult) p.ult = m; }
    };
    hist.data.forEach((r) => { if (janela.includes(r.mes) && !noPainel.has(r.mes)) soma(r.cod_rca, r.cod_cliente, r.mes, +r.valor_real || 0, r.cliente, r.cidade, r.cod_produto, +r.qtd); });
    sem.data.forEach((r) => {
      const m = String(r.data || '').slice(0, 7);
      if (r.filtro_gerencia === '1' && (m === mes || janela.includes(m))) { soma(r.cod_rca, r.cod_cliente, m, +r.valor_real || 0, r.cliente, r.cidade, r.cod_produto, +r.qtd); if (r.produto) nomeProd.set(r.cod_produto, r.produto); }
    });
    // catálogo e estoque (caixas somando as filiais)
    const cat = new Map(); prods.data.forEach((p) => { cat.set(p.cod_produto, p); if (p.produto) nomeProd.set(p.cod_produto, p.produto); });
    const estq = new Map(); est.data.forEach((e) => { estq.set(e.cod_produto, (estq.get(e.cod_produto) || 0) + (+e.caixas || 0)); if (e.produto && !nomeProd.has(e.cod_produto)) nomeProd.set(e.cod_produto, e.produto); });
    // quantos clientes compraram cada produto (popularidade)
    // última compra Heinz de cada cliente (qualquer RCA): data exata da 8404/8401 do painel; mês do histórico (jun a out)
    const ultH = new Map(), maisNova = (c, d) => { if (d && (!ultH.has(c) || d > ultH.get(c))) ultH.set(c, d); };
    hist.data.forEach((r) => { if (+r.valor_real > 0) maisNova(r.cod_cliente, r.mes); });
    sem.data.forEach((r) => { if (+r.valor_real > 0) maisNova(r.cod_cliente, String(r.data || '').slice(0, 10)); });
    com.data.forEach((r) => { if (+r.valor_real > 0) maisNova(r.cod_cliente, String(r.data || '').slice(0, 10)); });
    const pop = new Map(); prodCli.forEach((pc) => pc.forEach((p) => { if (p.v6 + p.vMes > 0) pop.set(p.cp, (pop.get(p.cp) || 0) + 1); }));
    // base: RCA -> clientes; cliente -> RCAs que o têm na base
    const baseRca = new Map(), donos = new Map(), fant = new Map(), ultG = new Map();
    base.data.forEach((r) => {
      if (!baseRca.has(r.cod_rca)) baseRca.set(r.cod_rca, new Map());
      baseRca.get(r.cod_rca).set(r.cod_cliente, r);
      if (!donos.has(r.cod_cliente)) donos.set(r.cod_cliente, []);
      donos.get(r.cod_cliente).push(r.cod_rca);
      if (!info.has(r.cod_cliente)) info.set(r.cod_cliente, { cliente: r.cliente, cidade: r.cidade });
      if (r.fantasia && !fant.has(r.cod_cliente)) fant.set(r.cod_cliente, r.fantasia);
      if (r.ult_compra && r.ult_compra > (ultG.get(r.cod_cliente) || '')) ultG.set(r.cod_cliente, r.ult_compra);
    });
    const nomeRca = (cod) => (time.get(cod) || {}).rca || cod;
    // clientes retirados da relação (planilha dados/clientes_retirados.csv)
    const fora = new Set(ret.data.map((x) => String(x.cod_cliente || '').trim()).filter(Boolean));
    const linhas = [], resumo = [];
    const rcas = new Set([...baseRca.keys(), ...[...vend.values()].map((x) => x.rca)]);
    rcas.forEach((cod) => {
      if (!passa(cod)) return;
      const t = time.get(cod), carteira = baseRca.get(cod) || new Map();
      const s = { cod, rca: t.rca, supervisor: t.supervisor, base: [...carteira.keys()].filter((c) => !fora.has(c)).length, ativos: 0, base_ok: 0, base_sem: 0, fora: 0, mes: 0, v6: 0 };
      carteira.forEach((b, cli) => {
        if (fora.has(cli)) return;
        const x = vend.get(cod + '|' + cli), ok6 = x && (x.v6 > 0 || x.vMes > 0), noMes = x && x.vMes > 0;
        if (b.bloqueado !== '1') s.ativos++;
        if (ok6) s.base_ok++; else s.base_sem++;
        if (x && x.vMes > 0) s.mes++;
        linhas.push({ cod, cli, sit: noMes ? 'base_ok' : ok6 ? 'base_6m' : 'base_sem', v6: x ? x.v6 : 0, meses: x ? x.meses.size : 0, vMes: x ? x.vMes : 0, pm: x ? x.pm : {}, bloq: b.bloqueado === '1', ult: b.ult_compra || '', outro: '' });
      });
      vend.forEach((x) => {
        if (x.rca !== cod || carteira.has(x.cli) || fora.has(x.cli) || !(x.v6 > 0 || x.vMes > 0)) return;
        const d = (donos.get(x.cli) || []).filter((c) => c !== cod);
        s.fora++; if (x.vMes > 0) s.mes++;
        linhas.push({ cod, cli: x.cli, sit: d.length ? 'fora_outro' : 'fora_sem', v6: x.v6, meses: x.meses.size, vMes: x.vMes, pm: x.pm, bloq: false, ult: '', outro: d.map(nomeRca).join(', ') });
      });
      s.v6 = d3.sum(linhas.filter((l) => l.cod === cod), (l) => l.v6);
      if (s.base || s.fora) resumo.push(s);
    });
    resumo.sort((a, b) => a.supervisor.localeCompare(b.supervisor) || b.base_sem - a.base_sem);
    linhas.forEach((l) => { const i = info.get(l.cli) || {}; l.cliente = i.cliente || l.cli; l.cidade = i.cidade || ''; l.fantasia = fant.get(l.cli) || ''; l.rca = nomeRca(l.cod); l.ultG = ultG.get(l.cli) || ''; l.ultH = ultH.get(l.cli) || ''; });
    return { mes, janela, resumo, linhas, prodCli, nomeProd, cat, estq, pop, retirados: ret.data };
  }

  // lateral do cliente: dados, mês a mês, produtos comprados e SKUs de oportunidade (com estoque) que ele não compra
  let latAberta = null;
  function fechaLateral() { if (!latAberta) return; latAberta.forEach((n) => n.remove()); latAberta = null; document.removeEventListener('keydown', escLateral); }
  function escLateral(e) { if (e.key !== 'Escape') return; const v = document.querySelector('.kh-bv-vit'); if (v && v._fecha) v._fecha(); else fechaLateral(); }
  function lateral(l, r) {
    fechaLateral();
    const fundo = el('div', 'kh-bv-lat-fundo'), lat = el('aside', 'kh-bv-lat');
    lat.setAttribute('role', 'dialog'); lat.setAttribute('aria-label', 'Cliente ' + l.cliente);
    const hd = el('header');
    hd.appendChild(el('h4', null, l.cliente));
    hd.appendChild(el('small', null, [l.cli, l.fantasia, l.cidade].filter(Boolean).join(' · ')));
    hd.appendChild(el('small', null, `RCA ${l.cod} · ${l.rca} · ${SIT[l.sit][0]}${l.outro ? ' (base de ' + l.outro + ')' : ''}`));
    const fx = el('button', null, '×'); fx.type = 'button'; fx.title = 'Fechar (Esc)'; fx.setAttribute('aria-label', 'Fechar'); fx.addEventListener('click', fechaLateral);
    hd.appendChild(fx); lat.appendChild(hd);
    const corpo = el('div', 'corpo'); lat.appendChild(corpo);
    const sec = (t) => { const s = el('section'); s.appendChild(el('h5', null, t)); corpo.appendChild(s); return s; };
    // números
    const dd = el('div', 'dados');
    const dado = (t, v) => { const c = el('div'); c.append(el('span', null, t), el('b', null, v)); dd.appendChild(c); };
    const ultC = fData(l.ultG), ultHz = fData(l.ultH) === '—' ? 'antes de ' + nomeMes(r.janela[0]) : fData(l.ultH);
    dado('Média/mês (6m)', fK(l.v6 / 6)); dado(nomeMes(r.mes) + ' (mês)', fK(l.vMes)); dado('Meses com compra', `${l.meses} de 6`);
    dado('Total 6 meses', fK(l.v6)); dado('Última compra geral', ultC); dado('Última compra Heinz', ultHz);
    sec('Resumo').appendChild(dd);
    // mês a mês
    const ms = r.janela.concat([r.mes]), vals = ms.map((m) => (m === r.mes ? l.vMes : l.pm[m] || 0)), mx = Math.max(1, ...vals);
    const br = el('div', 'barras');
    ms.forEach((m, i) => { const c = el('div', m === r.mes ? 'atual' : ''); const b = el('i'); b.style.height = Math.max(2, Math.round(60 * Math.max(0, vals[i]) / mx)) + 'px'; c.append(el('b', null, fK(vals[i])), b, el('span', null, nomeMes(m))); br.appendChild(c); });
    sec('Mês a mês (R$, sem integração)').appendChild(br);
    // relação de SKUs pelo estoque: tudo que tem estoque + o que o cliente compra, misturado por categoria
    const tag = (p) => { const f = el('span'); const c = r.cat.get(p); if (!c) return f; if (c.obrigatorio === '1') f.appendChild(el('span', 'tag ob', 'Obrig.')); if (c.inno === '1') f.appendChild(el('span', 'tag in', 'INNO')); return f; };
    const nm = (cp) => r.nomeProd.get(cp) || cp;
    const comp = new Map([...(r.prodCli.get(l.cli) || new Map()).values()].filter((p) => p.v6 + p.vMes > 0).map((p) => [p.cp, p]));
    const cods = new Set([...comp.keys(), ...[...r.estq.keys()].filter((cp) => r.estq.get(cp) > 0 && r.cat.has(cp))]);
    const skus = [...cods].map((cp) => { const c = r.cat.get(cp) || {}; return { cp, p: comp.get(cp), cat: c.categoria || 'OUTROS', lin: c.unificado || '', e: r.estq.get(cp) || 0 }; })
      .sort((a, b) => a.cat.localeCompare(b.cat) || b.e - a.e);
    const nComp = skus.filter((s) => s.p).length, nOpo = skus.length - nComp;
    const s1 = sec(`Relação de SKUs pelo estoque (${skus.length})`);
    s1.appendChild(el('p', null, `${nComp} que o cliente compra e ${nOpo} com estoque que ele não compra (oportunidade). Por categoria, do maior estoque para o menor.`));
    // filtro compartilhado entre a lista e a vitrine: compra / não compra e categoria
    const filtro = { modo: '', cat: '', lin: '' };
    const passaF = (s) => (filtro.modo === 'c' ? s.p : filtro.modo === 'o' ? !s.p : true) && (!filtro.cat || s.cat === filtro.cat) && (!filtro.lin || s.lin === filtro.lin);
    const cats = [...new Set(skus.map((s) => s.cat))];
    const LINHAS = [['HEINZ', 'Heinz'], ['QUERO', 'Quero'], ['CONDIMENTOS', 'Condimentos'], ['INNO', 'INNO'], ['HEMMER', 'Hemmer']].filter(([v]) => skus.some((s) => s.lin === v));
    const passaModo = (s) => (filtro.modo === 'c' ? s.p : filtro.modo === 'o' ? !s.p : true);
    const modos = [['', 'Todos', skus.length], ['c', 'Compra', nComp], ['o', 'Não compra', nOpo]];
    const fl = el('div', 'kh-bv-chips'); s1.appendChild(fl);
    const t = el('table'), h = el('tr');
    [['Produto', 'l'], ['Meses', ''], ['Média/mês', ''], [nomeMes(r.mes), ''], ['Estoque cx', '']].forEach(([x, c]) => h.appendChild(el('th', c, x)));
    t.appendChild(el('thead')).appendChild(h);
    const tb = el('tbody'); t.appendChild(tb); s1.appendChild(t);
    const lista = () => {
      tb.replaceChildren(); let ult = '';
      const vis = skus.filter(passaF);
      if (!vis.length) { const tr = el('tr'); const c = el('td', 'l', 'Nenhum produto para o filtro.'); c.colSpan = 5; tr.appendChild(c); tb.appendChild(tr); }
      vis.forEach((s) => {
        if (s.cat !== ult) { ult = s.cat; const g = el('tr', 'grp'); const c = el('td', 'l', s.cat); c.colSpan = 5; g.appendChild(c); tb.appendChild(g); }
        const p = s.p, tr = el('tr', p ? '' : 'opo'), c = el('td', 'l');
        c.append(el('span', null, nm(s.cp)), tag(s.cp)); c.appendChild(el('br'));
        c.appendChild(el('small', null, s.cp + (p ? (p.ult ? ' · última em ' + nomeMes(p.ult) : '') : ' · ' + fInt(r.pop.get(s.cp) || 0) + ' clientes do time compram')));
        if (p) {
          const vm = td(p.vMes > 0 ? fK(p.vMes) : 'não comprou'); if (!(p.vMes > 0)) vm.style.color = '#b42318';
          tr.append(c, td(String([...p.meses].filter((m) => m !== r.mes).length)), td(fK(p.v6 / 6)), vm, td(fInt(s.e), '', s.e > 0 ? '' : 'bad'));
        } else {
          const op = el('td', null); op.appendChild(el('span', 'tag op', 'oportunidade')); op.colSpan = 3;
          tr.append(c, op, td(fInt(s.e)));
        }
        tb.appendChild(tr);
      });
    };
    const barraLista = () => {
      fl.replaceChildren();
      modos.forEach(([v, txt, n]) => { const b = el('button', null, `${txt} (${n})`); b.type = 'button'; b.setAttribute('aria-pressed', String(filtro.modo === v)); b.addEventListener('click', () => { filtro.modo = v; barraLista(); lista(); if (atualizaV) atualizaV(); }); fl.appendChild(b); });
      const sc = el('select'); sc.setAttribute('aria-label', 'Categoria');
      [['', 'Todas as categorias']].concat(cats.map((c) => [c, c])).forEach(([v, x]) => { const o = el('option', null, x); o.value = v; o.selected = filtro.cat === v; sc.appendChild(o); });
      sc.addEventListener('change', () => { filtro.cat = sc.value; lista(); if (atualizaV) atualizaV(); }); fl.appendChild(sc);
      const sl = el('select'); sl.setAttribute('aria-label', 'Linha');
      [['', 'Todas as linhas']].concat(LINHAS).forEach(([v, x]) => { const o = el('option', null, x); o.value = v; o.selected = filtro.lin === v; sl.appendChild(o); });
      sl.addEventListener('change', () => { filtro.lin = sl.value; lista(); if (atualizaV) atualizaV(); }); fl.insertBefore(sl, sc);
    };
    barraLista(); lista();
    // a relação de SKUs saiu da lateral (pedido do usuário): os produtos ficam só na vitrine com fotos
    s1.remove();
    // botão flutuante: vitrine com foto de cada produto
    const fab = el('button', 'kh-bv-fab'); fab.type = 'button';
    fab.append(el('span', 'ic', '▦'), el('span', null, 'Ver produtos com foto'));
    fab.addEventListener('click', () => vitrine(false));
    let atualizaV = null;
    lat.appendChild(fab);
    // vitrine: em tela larga abre sozinha ao lado da lateral; em tela estreita, pelo botão, por cima
    const vitrine = (lado) => {
      const FOTOS = window.kh.FOTOS || {}, LOGOS = window.kh.LOGOS || {};
      const vf = el('div', 'kh-bv-vit-fundo'), vt = el('div', 'kh-bv-vit' + (lado ? ' lado' : '')); vt.setAttribute('role', 'dialog'); vt.setAttribute('aria-label', 'Produtos de ' + l.cliente);
      const hd2 = el('header'); hd2.appendChild(el('h4', null, 'Produtos · ' + l.cliente)); hd2.appendChild(el('small', null, `${nComp} que compra · ${nOpo} oportunidades com estoque`));
      const fx2 = el('button', 'fx', '×'); fx2.type = 'button'; fx2.title = 'Fechar (Esc)'; fx2.setAttribute('aria-label', 'Fechar'); hd2.appendChild(fx2);
      const fm = el('div', 'kh-bv-chips'), fli = el('div', 'kh-bv-chips lins'), fc = el('div', 'kh-bv-chips cats'), gr = el('div', 'grade');
      vt.append(hd2, fm, fli, fc, gr);
      const fecha = () => { vf.remove(); vt.remove(); atualizaV = null; fab.hidden = false; latAberta = latAberta && latAberta.filter((n) => n !== vf && n !== vt); };
      fx2.addEventListener('click', fecha); vf.addEventListener('click', fecha); vt._fecha = fecha;
      const desenhaV = () => {
        fm.replaceChildren(); fli.replaceChildren(); fc.replaceChildren(); gr.replaceChildren();
        [['', 'Todas as linhas']].concat(LINHAS).forEach(([v, x]) => {
          const n = skus.filter((s) => (!v || s.lin === v) && passaModo(s)).length;
          const b = el('button'); b.type = 'button'; if (v) b.setAttribute('data-lin', v);
          // logo da linha antes do nome (Condimentos e INNO usam a logo Heinz)
          const lg = v && LOGOS[{ HEINZ: 'HEINZ', QUERO: 'QUERO', HEMMER: 'HEMMER', CONDIMENTOS: 'HEINZ', INNO: 'HEINZ' }[v]];
          if (lg) { const im = el('img'); im.src = lg; im.alt = ''; b.appendChild(im); }
          b.appendChild(el('span', null, `${x} (${n})`));
          b.setAttribute('aria-pressed', String(filtro.lin === v)); b.addEventListener('click', () => { filtro.lin = v; filtro.cat = ''; desenhaV(); barraLista(); lista(); }); fli.appendChild(b);
        });
        modos.forEach(([v, txt, n]) => { const b = el('button', null, `${txt} (${n})`); b.type = 'button'; b.setAttribute('aria-pressed', String(filtro.modo === v)); b.addEventListener('click', () => { filtro.modo = v; desenhaV(); barraLista(); lista(); }); fm.appendChild(b); });
        // categorias só aparecem depois de escolher uma linha
        fc.hidden = !filtro.lin;
        if (filtro.lin) [['', 'Todas']].concat(cats.map((c) => [c, c])).forEach(([v, x]) => {
          const n = skus.filter((s) => (!v || s.cat === v) && passaModo(s) && (!filtro.lin || s.lin === filtro.lin)).length;
          if (v && !n && filtro.cat !== v) return;
          const b = el('button'); b.type = 'button'; b.title = `${x} (${n})`;
          b.append(el('span', null, v ? x.charAt(0) + x.slice(1).toLowerCase() : x), el('small', null, String(n)));
          b.setAttribute('aria-pressed', String(filtro.cat === v)); b.addEventListener('click', () => { filtro.cat = v; desenhaV(); barraLista(); lista(); }); fc.appendChild(b);
        });
        const vis = skus.filter(passaF);
        if (!vis.length) gr.appendChild(el('p', 'vazio', 'Nenhum produto para o filtro.'));
        vis.forEach((s) => {
          const p = s.p, c = r.cat.get(s.cp) || {}, card = el('div', 'card' + (p ? '' : ' opo'));
          const fo = el('div', 'foto'); const im = el('img'); im.alt = nm(s.cp); im.loading = 'lazy';
          if (FOTOS[s.cp]) im.src = FOTOS[s.cp]; else if (LOGOS[c.marca]) { im.src = LOGOS[c.marca]; im.className = 'logo'; }
          if (im.src) fo.appendChild(im); else fo.appendChild(el('span', 'sem', 'sem foto'));
          card.appendChild(fo);
          const tg = tag(s.cp); tg.className = 'tags'; if (!p) tg.prepend(el('span', 'tag op', 'oportunidade')); card.appendChild(tg);
          card.appendChild(el('b', 'nome', nm(s.cp)));
          card.appendChild(el('small', 'cod', [s.cp, c.marca, s.cat].filter(Boolean).join(' · ')));
          const ln = el('div', 'num');
          const kv = (k, v, tone) => { const d = el('div'); d.append(el('span', null, k), el('b', null, v)); if (tone) d.querySelector('b').style.color = tone; ln.appendChild(d); };
          if (p) { kv('Média/mês', fK(p.v6 / 6)); kv(nomeMes(r.mes), p.vMes > 0 ? fK(p.vMes) : 'não comprou', p.vMes > 0 ? '' : '#b42318'); }
          else kv('Clientes', fInt(r.pop.get(s.cp) || 0));
          kv('Estoque cx', fInt(s.e), s.e > 0 ? '' : '#b42318');
          card.appendChild(ln); gr.appendChild(card);
        });
      };
      desenhaV();
      atualizaV = desenhaV; fab.hidden = true;
      if (lado) { document.body.append(vt); latAberta.push(vt); } else { document.body.append(vf, vt); latAberta.push(vf, vt); fx2.focus(); }
    };
    fundo.addEventListener('click', fechaLateral);
    document.addEventListener('keydown', escLateral);
    document.body.append(fundo, lat);
    latAberta = [fundo, lat];
    fx.focus();
    if (window.innerWidth >= 1000) vitrine(true);
  }

  // imagem da relação para mandar ao RCA (print / copiar / baixar): páginas de 20 clientes, agrupados por cidade
  const SIT_CURTO = { base_sem: ['Sem compra 6m', '#b42318', '#fdecee'], base_6m: ['Falta no mês', '#9a6b00', '#fff6d6'], base_ok: ['Comprou no mês', '#1b7f3e', '#e6f4ea'], fora_outro: ['Fora da base', '#475467', '#eef1f5'], fora_sem: ['Fora da base', '#475467', '#eef1f5'] };
  function imagemRca(sel, lista, r, sitTxt) {
    const POR = 20, W = 1080, ESC = 2, cidN = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim(), linhas = lista.slice().sort((a, b) => cidN(a.cidade).localeCompare(cidN(b.cidade)) || a.cliente.localeCompare(b.cliente));
    const pags = Math.max(1, Math.ceil(linhas.length / POR)); let pg = 0;
    const hoje = new Date().toLocaleDateString('pt-BR');
    const fundo = el('div', 'kh-bv-im'), cv = el('canvas'), bar = el('div', 'bar');
    const corta = (ctx, s, w) => { s = String(s || ''); if (ctx.measureText(s).width <= w) return s; while (s.length > 1 && ctx.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; };
    const F = (peso, tam) => `${peso} ${tam}px "Segoe UI", Arial, sans-serif`;
    function pinta() {
      const parte = linhas.slice(pg * POR, pg * POR + POR), RH = 62, TOPO = 250, H = TOPO + 44 + Math.max(1, parte.length) * RH + 70;
      cv.width = W * ESC; cv.height = H * ESC; const c = cv.getContext('2d'); c.scale(ESC, ESC);
      c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#163a63'; c.fillRect(0, 0, W, 150); c.fillStyle = '#c8102e'; c.fillRect(0, 150, W, 6);
      c.fillStyle = '#fff'; c.font = F(800, 20); c.fillText('CABRAL & SOUSA  ·  KRAFT HEINZ', 40, 48);
      c.font = F(800, 38); c.fillText('Clientes para visitar', 40, 100);
      c.font = F(600, 18); c.fillStyle = '#c9d6e6'; c.fillText(`Atualizado em ${hoje}  ·  base sem integração (8404)`, 40, 132);
      c.textAlign = 'right'; c.fillStyle = '#fff'; c.font = F(800, 22); c.fillText(pags > 1 ? `Página ${pg + 1} de ${pags}` : '', W - 40, 48); c.textAlign = 'left';
      c.fillStyle = '#101828'; c.font = F(800, 28); c.fillText(corta(c, `RCA ${sel.cod} · ${sel.rca}`, W - 80), 40, 200);
      c.fillStyle = '#475467'; c.font = F(600, 19); c.fillText(`${sitTxt}  ·  ${fInt(linhas.length)} cliente${linhas.length === 1 ? '' : 's'}`, 40, 232);
      const X = { cod: 40, cli: 140, cid: 540, sit: 735, ult: 910 }, y0 = TOPO + 10;
      c.fillStyle = '#f2f4f7'; c.fillRect(24, y0, W - 48, 40); c.fillStyle = '#475467'; c.font = F(800, 15);
      [['CÓDIGO', X.cod], ['CLIENTE / FANTASIA', X.cli], ['CIDADE', X.cid], ['SITUAÇÃO', X.sit], ['ÚLT. HEINZ', X.ult]].forEach(([t, x]) => c.fillText(t, x, y0 + 26));
      let y = y0 + 40;
      if (!parte.length) { c.fillStyle = '#667085'; c.font = F(600, 20); c.fillText('Nenhum cliente para o filtro escolhido.', X.cod, y + 40); }
      parte.forEach((l, i) => {
        if (i % 2) { c.fillStyle = '#fafbfc'; c.fillRect(24, y, W - 48, RH); }
        c.strokeStyle = '#eaecf0'; c.beginPath(); c.moveTo(24, y + RH); c.lineTo(W - 24, y + RH); c.stroke();
        c.fillStyle = '#101828'; c.font = F(800, 18); c.fillText(l.cli, X.cod, y + 37);
        c.font = F(700, 18); c.fillText(corta(c, l.cliente, X.cid - X.cli - 16), X.cli, l.fantasia ? y + 27 : y + 37);
        if (l.fantasia) { c.fillStyle = '#667085'; c.font = F(600, 15); c.fillText(corta(c, l.fantasia, X.cid - X.cli - 16), X.cli, y + 49); }
        c.fillStyle = '#344054'; c.font = F(600, 16); c.fillText(corta(c, cidN(l.cidade), X.sit - X.cid - 12), X.cid, y + 37);
        const s = SIT_CURTO[l.sit] || ['', '#475467', '#eef1f5']; c.font = F(800, 14); const tw = c.measureText(s[0]).width + 20;
        c.fillStyle = s[2]; c.beginPath(); c.roundRect ? c.roundRect(X.sit, y + 18, tw, 26, 13) : c.rect(X.sit, y + 18, tw, 26); c.fill(); c.fillStyle = s[1]; c.fillText(s[0], X.sit + 10, y + 36);
        c.fillStyle = '#101828'; c.font = F(700, 17); c.fillText(l.ultH ? fData(l.ultH) : 'antes de ' + nomeMes(r.janela[0]), X.ult, y + 37);
        y += RH;
      });
      c.fillStyle = '#98a2b3'; c.font = F(600, 14); c.fillText('Últ. Heinz = última compra de produtos Kraft Heinz pela C&S (qualquer vendedor).', 40, H - 30);
      ant.disabled = pg === 0; prox.disabled = pg >= pags - 1; info.textContent = pags > 1 ? `Página ${pg + 1} de ${pags}` : '';
    }
    const btn = (t, cls, fn) => { const b = el('button', cls, t); b.type = 'button'; b.addEventListener('click', fn); bar.appendChild(b); return b; };
    const ant = btn('◀', null, () => { pg--; pinta(); }), info = el('span'); bar.appendChild(info);
    const prox = btn('▶', null, () => { pg++; pinta(); });
    const copiar = btn('Copiar imagem', 'pri', () => cv.toBlob(async (b) => {
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); copiar.textContent = 'Copiada! Cole no WhatsApp'; }
      catch (e) { copiar.textContent = 'Não deu para copiar: use Baixar ou print'; }
      setTimeout(() => { copiar.textContent = 'Copiar imagem'; }, 2500);
    }, 'image/png'));
    btn('Baixar', null, () => { const a = el('a'); a.href = cv.toDataURL('image/png'); a.download = `clientes-rca-${sel.cod}${pags > 1 ? '-p' + (pg + 1) : ''}.png`; document.body.appendChild(a); a.click(); a.remove(); });
    const fecha = () => { fundo.remove(); document.removeEventListener('keydown', tecla, true); };
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fecha(); } else if (e.key === 'ArrowRight' && pg < pags - 1) { pg++; pinta(); } else if (e.key === 'ArrowLeft' && pg > 0) { pg--; pinta(); } };
    btn('Fechar', null, fecha);
    fundo.addEventListener('click', (e) => { if (e.target === fundo) fecha(); });
    document.addEventListener('keydown', tecla, true);
    fundo.append(cv, bar); document.body.appendChild(fundo); pinta();
  }

  function desenha(host) {
    const r = calcula();
    host.replaceChildren();
    const wrap = el('div', 'kh-bv');
    wrap.appendChild(el('h3', 'kh-bv-t', 'Base do vendedor × clientes atendidos'));
    if (!r) { wrap.appendChild(el('p', 'kh-empty', 'Carregando…')); host.appendChild(wrap); return; }
    if (r.erro) { wrap.appendChild(el('p', 'kh-empty', r.erro)); host.appendChild(wrap); return; }
    wrap.appendChild(el('p', 'kh-bv-d', `Sem integração (8404). Para cada vendedor, os clientes da base dele (8339) e os que ele atendeu de ${nomeMes(r.janela[0])} a ${nomeMes(r.janela[5])}, dentro ou fora da base. "Comprou no mês" = ${nomeMes(r.mes)}. Valores arredondados (mil = milhares de reais); "Média/mês" = total dos 6 meses ÷ 6. Só vendedores com meta Heinz. Clique num vendedor para ver os clientes e num cliente para ver os produtos dele.`));
    const tot = (k) => d3.sum(r.resumo, (s) => s[k]);
    const k = el('div', 'kh-bv-k');
    const card = (t, v, sub) => { const c = el('div'); c.append(el('span', null, t), el('b', null, v), el('small', null, sub)); k.appendChild(c); };
    const base = tot('base'), ok = tot('base_ok');
    card('Clientes na base', fInt(base), fInt(tot('ativos')) + ' sem bloqueio');
    card('Base atendida em 6 meses', fInt(ok), (base ? Math.round(100 * ok / base) : 0) + '% da base');
    card('Sem compra em 6 meses', fInt(tot('base_sem')), 'clientes da base a conquistar');
    card('Atendidos fora da base', fInt(tot('fora')), 'de outro vendedor ou sem dono');
    wrap.appendChild(k);
    // resumo por vendedor
    const tw = el('div', 'kh-tw kh-scroll'), t = el('table', 'kh-table');
    const hr = el('tr');
    [['Vendedor', 'l'], ['Supervisão', 'l'], ['Base', ''], ['Sem bloqueio', ''], ['Atendidos na base', ''], ['% base', ''], ['Sem compra 6 meses', ''], ['Fora da base', ''], ['Comprou no mês', ''], ['Sell-out 6 meses', '']].forEach(([x, c]) => hr.appendChild(el('th', c, x)));
    const th = el('thead'); th.appendChild(hr); t.appendChild(th);
    const tb = el('tbody');
    r.resumo.forEach((s) => {
      const tr = el('tr', 'rca' + (estado.rca === s.cod ? ' sel' : '')); tr.setAttribute('data-key', s.cod);
      const pc = s.base ? s.base_ok / s.base : null;
      tr.append(td(s.rca, 'l'), td(s.supervisor, 'l'), td(fInt(s.base)), td(fInt(s.ativos)), td(fInt(s.base_ok)), td(pc == null ? '—' : Math.round(pc * 100) + '%', '', pc == null ? '' : pc >= 0.5 ? 'ok' : pc >= 0.25 ? 'warn' : 'bad'), td(fInt(s.base_sem), '', s.base_sem ? 'bad' : ''), td(fInt(s.fora), '', s.fora ? 'warn' : ''), td(fInt(s.mes)), td(fBrl(s.v6)));
      tr.addEventListener('click', () => { estado.rca = estado.rca === s.cod ? '' : s.cod; desenha(host); });
      tb.appendChild(tr);
    });
    t.appendChild(tb); tw.appendChild(t); wrap.appendChild(tw);
    // clientes
    const lin = r.linhas.filter((l) => (!estado.rca || l.cod === estado.rca));
    const chips = el('div', 'kh-bv-chips');
    const sel = r.resumo.find((s) => s.cod === estado.rca);
    chips.appendChild(el('b', null, sel ? 'Clientes de ' + sel.rca + ':' : 'Clientes de todos os vendedores:'));
    [['', 'Todos'], ['base_sem', 'Sem compra em 6 meses'], ['base_6m', 'Comprou em 6 meses · falta no mês'], ['base_ok', 'Comprou no mês'], ['fora', 'Fora da base']].forEach(([v, txt]) => {
      const n = v === '' ? lin.length : lin.filter((l) => (v === 'fora' ? l.sit.startsWith('fora') : l.sit === v)).length;
      const b = el('button', null, `${txt} (${fInt(n)})`); b.type = 'button'; b.setAttribute('aria-pressed', String(estado.sit === v));
      b.addEventListener('click', () => { estado.sit = v; desenha(host); }); chips.appendChild(b);
    });
    const lb = el('label', null, 'Buscar'); const inp = el('input'); inp.type = 'search'; inp.placeholder = 'Código, cliente ou fantasia'; inp.value = estado.q;
    inp.addEventListener('input', () => { estado.q = inp.value; clearTimeout(inp._t); inp._t = setTimeout(() => { desenha(host); const n = host.querySelector('.kh-bv-chips input'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); });
    lb.appendChild(inp); chips.appendChild(lb);
    wrap.appendChild(chips);
    const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const q = norm(estado.q.trim());
    const ordem = { base_sem: 0, base_6m: 1, fora_outro: 2, fora_sem: 2, base_ok: 3 };
    const vis = lin.filter((l) => (!estado.sit || (estado.sit === 'fora' ? l.sit.startsWith('fora') : l.sit === estado.sit)) && (!q || norm(l.cliente).includes(q) || l.cli.includes(q) || norm(l.fantasia).includes(q)))
      .sort((a, b) => (estado.sit ? 0 : ordem[a.sit] - ordem[b.sit]) || a.bloq - b.bloq || (b.ult || '').localeCompare(a.ult || '') || b.v6 - a.v6 || a.cliente.localeCompare(b.cliente));
    const bi = el('button', 'img', '🖼 Imagem para o RCA'); bi.type = 'button';
    bi.disabled = !sel; bi.title = sel ? 'Gera uma imagem da lista abaixo para tirar print ou mandar ao vendedor' : 'Clique num vendedor na tabela acima para gerar a imagem dele';
    const sitNome = { '': 'Todos os clientes da base', base_sem: 'Sem compra em 6 meses', base_6m: 'Comprou em 6 meses · falta no mês', base_ok: 'Comprou no mês', fora: 'Fora da base' }[estado.sit];
    bi.addEventListener('click', () => imagemRca(sel, vis, r, sitNome));
    chips.insertBefore(bi, lb);
    const tw2 = el('div', 'kh-tw kh-scroll'), t2 = el('table', 'kh-table'); t2.setAttribute('data-row-key', 'cod_cliente');
    const h2 = el('tr');
    [['Código', ''], ['Cliente', 'l'], ['RCA', ''], ['Situação', 'l']].concat(r.janela.map((m) => [nomeMes(m), '']), [['Média/mês', ''], [nomeMes(r.mes) + ' (mês)', ''], ['Últ. compra geral', ''], ['Últ. compra Heinz', '']]).forEach(([x, c]) => h2.appendChild(el('th', c, x)));
    const th2 = el('thead'); th2.appendChild(h2); t2.appendChild(th2);
    const tb2 = el('tbody');
    vis.slice(0, 500).forEach((l) => {
      const tr = el('tr', 'cli'); tr.setAttribute('data-key', l.cli); tr.title = 'Clique para ver os produtos do cliente';
      tr.addEventListener('click', () => lateral(l, r));
      const s = SIT[l.sit]; const p = pill(s[0], s[1]); if (l.outro) p.title = 'Na base de: ' + l.outro;
      const c = el('td', 'l'); c.appendChild(el('span', null, l.cliente)); if (l.fantasia) { c.appendChild(el('br')); c.appendChild(el('small', 'kh-bv-d', l.fantasia)); }
      const rc = td(l.cod); rc.title = l.rca;
      tr.append(td(l.cli), c, rc, p, ...r.janela.map((m) => td(fK(l.pm[m]), '', l.pm[m] < 0 ? 'bad' : '')), td(fK(l.v6 / 6), '', l.v6 > 0 ? 'ok' : ''), td(fK(l.vMes)), td(fData(l.ultG)), td(fData(l.ultH)));
      tb2.appendChild(tr);
    });
    if (!vis.length) { const tr = el('tr'); const c = td('Nenhum cliente para o filtro escolhido.', 'l kh-empty'); c.colSpan = 14; tr.appendChild(c); tb2.appendChild(tr); }
    t2.appendChild(tb2); tw2.appendChild(t2); wrap.appendChild(tw2);
    if (vis.length > 500) wrap.appendChild(el('p', 'kh-bv-d', `Mostrando 500 de ${fInt(vis.length)} clientes. Use a busca, os botões acima ou clique num vendedor para ver os demais.`));
    // clientes retirados da relação: ficam numa planilha à parte (dados/clientes_retirados.csv)
    if (r.retirados.length) {
      const dt = el('details', 'kh-bv-ret'); dt.appendChild(el('summary', null, `Clientes retirados da relação (${r.retirados.length})`));
      const tw3 = el('div', 'kh-tw kh-scroll'), t3 = el('table', 'kh-table'), h3 = el('tr');
      [['Código', ''], ['Cliente', 'l'], ['Cidade', 'l'], ['Motivo', 'l'], ['RCA', ''], ['Últ. atend.', ''], ['Ramo', 'l'], ['Retirado em', '']].forEach(([x, c]) => h3.appendChild(el('th', c, x)));
      t3.appendChild(el('thead')).appendChild(h3);
      const tb3 = el('tbody');
      r.retirados.forEach((x) => {
        const tr = el('tr'), c = el('td', 'l'); c.appendChild(el('span', null, x.cliente || '')); if (x.fantasia) { c.appendChild(el('br')); c.appendChild(el('small', 'kh-bv-d', x.fantasia)); }
        tr.append(td(x.cod_cliente), c, td(x.cidade || '', 'l'), td(x.motivo || '', 'l'), td(x.cod_rca || '—'), td(x.ult_atend || '—'), td(x.ramo || '', 'l'), td(x.retirado_em ? x.retirado_em.split('-').reverse().join('/') : '—'));
        tb3.appendChild(tr);
      });
      t3.appendChild(tb3); tw3.appendChild(t3); dt.appendChild(tw3); wrap.appendChild(dt);
    }    host.appendChild(wrap);
  }
  window.kh.baseVendedor = desenha;
})();
