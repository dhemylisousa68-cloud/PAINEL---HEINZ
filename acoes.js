// Aba Ações · Oeste do painel Kraft Heinz (só no painel interno): ações e campanhas ativas com o estoque
// disponível de cada item na filial e o que já foi vendido no mês nas equipes da região.
// A página baixa este arquivo na primeira vez que a aba é desenhada (dash.draw('acoes_page')).
// Bases: acoes (itens e preços de cada ação), estoque (posição por filial) e base26 (vendas do botão com / sem integração).
(function () {
  'use strict';
  const { fInt, fBrl, fBrl2 } = window.kh;
  const ALERTA = 30; // caixas: abaixo disso o item fica em alerta
  const EQUIPES = { 9: ['OESTE II - DYOGO', 'OESTE III - JORGE', 'EXPRESS OESTE - MARLISON'], 11: ['DIST. SUL - JUNIOR', 'EXTREMO SUL - ANISIO', 'EXPRESS SUL - REINALDO'] };
  const NOME_FIL = { 9: 'Oeste · Barreiras', 11: 'Sul e Extremo Sul · Itabuna' };
  const COR = { amarelo: ['#ffd21f', '#1d2433', '#fff8dc'], laranja: ['#e8a21a', '#fff', '#fdf1dc'], verde: ['#2f6b2f', '#fff', '#e6f0e2'], azul: ['#1f2a44', '#fff', '#e7ecf5'] };

  const css = `
  .kh-ac-kpis { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; margin-bottom: 18px; }
  @container (max-width: 900px) { .kh-ac-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .kh-ac-k { background: var(--kh-card); border-radius: 14px; padding: 12px 16px; display: grid; gap: 2px; box-shadow: 0 1px 2px rgba(16, 24, 40, .05), 0 4px 14px rgba(16, 24, 40, .06); }
  .kh-ac-k span { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--kh-muted); font-weight: 700; }
  .kh-ac-k b { font-family: var(--font-anthropic-serif); font-size: 22px; font-weight: 800; color: var(--kh-fg); font-variant-numeric: tabular-nums; }
  .kh-ac-k.mau b { color: var(--kh-bad); }
  .kh-ac-sec { margin: 0 0 22px; border-radius: 14px; overflow: hidden; background: var(--kh-card); box-shadow: 0 1px 2px rgba(16, 24, 40, .05), 0 4px 14px rgba(16, 24, 40, .06); }
  .kh-ac-sec > h3 { margin: 0; padding: 10px 16px; font-size: 14px; font-weight: 800; letter-spacing: .02em; text-transform: uppercase; display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; }
  .kh-ac-sec > h3 small { font-size: 12px; font-weight: 700; text-transform: none; letter-spacing: 0; opacity: .85; }
  .kh-ac-wrap { overflow-x: auto; }
  .kh-ac-t { width: 100%; border-collapse: collapse; font-size: 13px; }
  .kh-ac-t th { font-size: 11.5px; font-weight: 800; color: var(--kh-fg); text-align: center; padding: 8px 8px; white-space: nowrap; }
  .kh-ac-t td { padding: 6px 8px; border-top: 1px solid var(--kh-line); text-align: center; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .kh-ac-t td.l, .kh-ac-t th.l { text-align: left; }
  .kh-ac-t td.cod { color: var(--kh-muted); }
  .kh-ac-t td.desc { font-weight: 800; white-space: normal; min-width: 220px; }
  .kh-ac-t td.foto img { width: 46px; height: 46px; object-fit: contain; display: block; margin: 0 auto; }
  .kh-ac-t td.cx { font-weight: 800; min-width: 90px; }
  .kh-ac-t td.sis { color: var(--kh-muted); }
  .kh-ac-t td.fx { color: #2346c7; font-weight: 700; }
  .kh-ac-t td.top { background: #fdecee; color: #c8102e; font-weight: 800; }
  .kh-ac-t td.st { font-weight: 800; min-width: 80px; }
  .kh-ac-t td.st.ok { background: #e6f0e2; color: #2f6b2f; }
  .kh-ac-t td.st.baixo { background: #fff4c7; color: #7a5b00; }
  .kh-ac-t td.st.critico { background: #fdecee; color: #c8102e; }
  .kh-ac-t td.vd { font-weight: 700; }
  .kh-ac-t td.vd.zero { color: var(--kh-muted); font-weight: 400; }
  .kh-ac-fil { display: flex; gap: 6px; margin: 0 0 14px; flex-wrap: wrap; }
  .kh-ac-fil button { border: 1px solid var(--kh-line); background: #fff; border-radius: 999px; padding: 5px 14px; font-size: 12.5px; font-weight: 700; color: var(--kh-muted); cursor: pointer; }
  .kh-ac-fil button[aria-pressed="true"] { background: var(--kh-navy); border-color: var(--kh-navy); color: #fff; }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const num = (v) => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
  const preco = (v) => (v === '' || v == null || !isFinite(parseFloat(v)) ? '—' : fBrl2(+v));
  const dataBr = (s) => (/^\d{4}-\d{2}-\d{2}/.test(s || '') ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(2, 4)}` : '—');
  const status = (cx) => (cx <= 0 ? ['Crítico', 'critico'] : cx < ALERTA ? ['Baixo', 'baixo'] : ['OK', 'ok']);
  let filSel = null;

  window.kh.acoes = (host) => {
    const acoes = (dash.data('acoes').data || []).filter((r) => r.cod_produto);
    const est = dash.data('estoque').data || [], vendas = dash.data('base26').data || [];
    if (!acoes.length) { host.replaceChildren(el('p', 'kh-empty', 'Nenhuma ação cadastrada.')); return; }
    const filiais = [...new Set(acoes.map((r) => +r.filial))];
    if (!filiais.includes(filSel)) filSel = filiais[0];
    const meus = acoes.filter((r) => +r.filial === filSel);
    const estMap = new Map(est.filter((r) => +r.filial === filSel).map((r) => [String(r.cod_produto), r]));
    // vendas do mês escolhido nas equipes da região (segue o botão com / sem integração)
    const mes = window.kh.mesSel(vendas), eqs = new Set(EQUIPES[filSel] || []), cods = new Set(meus.map((r) => String(r.cod_produto)));
    const vend = new Map();
    vendas.forEach((v) => {
      if (!eqs.has(v.supervisor) || !cods.has(String(v.cod_produto)) || String(v.data).slice(0, 7) !== mes) return;
      const k = String(v.cod_produto), o = vend.get(k) || { valor: 0, un: 0, cli: new Set() };
      o.valor += num(v.valor_real); o.un += num(v.qtd); if (num(v.valor_real) > 0) o.cli.add(v.cod_cliente); vend.set(k, o);
    });

    const linhas = meus.map((a) => {
      const e = estMap.get(String(a.cod_produto)) || {}, cx = num(e.caixas), v = vend.get(String(a.cod_produto)) || { valor: 0, un: 0, cli: new Set() };
      return { a, e, cx, un: num(e.unidades), v, st: status(cx) };
    });
    const out = [];
    if (filiais.length > 1) {
      const fb = el('div', 'kh-ac-fil');
      filiais.forEach((f) => { const b = el('button', null, NOME_FIL[f] || 'Filial ' + f); b.type = 'button'; b.setAttribute('aria-pressed', String(f === filSel)); b.onclick = () => { filSel = f; window.kh.acoes(host); }; fb.appendChild(b); });
      out.push(fb);
    }
    const kp = el('div', 'kh-ac-kpis');
    const unicos = new Map(linhas.map((l) => [String(l.a.cod_produto), l]));
    const alerta = [...unicos.values()].filter((l) => l.cx < ALERTA).length;
    [['SKUs monitorados', fInt(unicos.size)], ['Estoque total (CX)', fInt([...unicos.values()].reduce((s, l) => s + l.cx, 0))],
      ['Estoque total (un)', fInt([...unicos.values()].reduce((s, l) => s + l.un, 0))], ['SKUs em alerta', fInt(alerta), alerta ? 'mau' : ''],
      ['Vendido no mês', fBrl([...unicos.values()].reduce((s, l) => s + l.v.valor, 0))]]
      .forEach(([t, v, c]) => { const k = el('div', 'kh-ac-k' + (c ? ' ' + c : '')); k.append(el('span', null, t), el('b', null, v)); kp.appendChild(k); });
    out.push(kp);

    const FOTOS = window.kh.FOTOS || {};
    const grupos = [...new Set(linhas.map((l) => l.a.acao))];
    grupos.forEach((g) => {
      const ls = linhas.filter((l) => l.a.acao === g), tipo = ls[0].a.tipo, cor = COR[ls[0].a.cor] || COR.azul;
      const sec = el('section', 'kh-ac-sec'), h = el('h3', null, g);
      h.style.background = cor[0]; h.style.color = cor[1];
      const cxAlerta = ls.filter((l) => l.cx < ALERTA).length;
      h.appendChild(el('small', null, `${ls.length} ${ls.length > 1 ? 'itens' : 'item'}${cxAlerta ? ` · ${cxAlerta} em alerta` : ''}`));
      sec.appendChild(h);
      const t = el('table', 'kh-ac-t'), th = el('thead'), trh = el('tr'); trh.style.background = cor[2];
      const cab = ['Cód.', 'Foto', 'Descrição', 'Embalagem', 'Classe', 'Últ. entrada', 'Estoque (un)', 'Estoque (CX)', 'Preço sistema']
        .concat(tipo === 'preco' ? ['Por (R$)'] : ['1 a 5 CX', '5 a 30 CX', '31 a 300 CX ★'], ['Vendido no mês', 'Clientes', 'Status']);
      cab.forEach((c, i) => trh.appendChild(el('th', i === 2 ? 'l' : null, c)));
      th.appendChild(trh); t.appendChild(th);
      const tb = el('tbody');
      ls.forEach((l) => {
        const tr = el('tr'), cp = String(l.a.cod_produto);
        tr.appendChild(el('td', 'cod', cp));
        const tf = el('td', 'foto'); if (FOTOS[cp]) { const im = el('img'); im.src = FOTOS[cp]; im.alt = ''; im.loading = 'lazy'; tf.appendChild(im); } else tf.textContent = '—'; tr.appendChild(tf);
        tr.appendChild(el('td', 'l desc', l.e.produto || l.a.produto));
        tr.appendChild(el('td', null, l.e.embalagem || '—'));
        tr.appendChild(el('td', null, l.e.classe || ''));
        tr.appendChild(el('td', null, dataBr(l.e.ult_entrada)));
        tr.appendChild(el('td', null, l.e.cod_produto ? fInt(l.un) : '—'));
        tr.appendChild(el('td', 'cx', l.cx > 0 ? fInt(l.cx) : '-'));
        tr.appendChild(el('td', 'sis', l.e.preco ? preco(l.e.preco) : '—'));
        if (tipo === 'preco') {
          tr.appendChild(el('td', 'top', preco(l.a.por)));

        } else {
          tr.appendChild(el('td', l.a.f1_5 ? 'fx' : null, preco(l.a.f1_5)));
          tr.appendChild(el('td', l.a.f5_30 ? 'fx' : null, preco(l.a.f5_30)));
          tr.appendChild(el('td', l.a.f31_300 ? 'top' : null, preco(l.a.f31_300)));
        }
        tr.appendChild(el('td', 'vd' + (l.v.valor > 0 ? '' : ' zero'), l.v.valor > 0 ? fBrl(l.v.valor) : '—'));
        tr.appendChild(el('td', 'vd' + (l.v.cli.size ? '' : ' zero'), l.v.cli.size ? fInt(l.v.cli.size) : '—'));
        tr.appendChild(el('td', 'st ' + l.st[1], l.st[0]));
        tb.appendChild(tr);
      });
      t.appendChild(tb);
      const w = el('div', 'kh-ac-wrap'); w.appendChild(t); sec.appendChild(w);
      out.push(sec);
    });
    out.push(el('p', 'kh-note', 'Estoque: planilha de estoque da filial (pasta HEINZ). Alerta abaixo de 30 caixas; Crítico = sem caixa fechada. Vendido no mês e Clientes: equipes da região (Oeste II, Oeste III e Express Oeste) no mês escolhido, conforme o botão com / sem integração.'));
    host.replaceChildren(...out);
  };
})();
