// Exportar a aba aberta do painel Kraft Heinz: Excel (ExcelJS) e PDF (html2canvas + jsPDF).
// Baixado pela página no primeiro clique em Excel ou PDF (no Claude, como arquivo do painel; no GitHub, export.js).
  // Exportar a aba aberta: Excel (dados da aba, completos) e PDF (a aba como está na tela).
  // As bibliotecas só são baixadas no primeiro clique.
  (function () {
    const LIBS = {
      xlsx: ['https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js'],
      pdf: ['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js']
    };
    const carregadas = {};
    const script = (src) => carregadas[src] || (carregadas[src] = new Promise((ok, erro) => {
      const s = document.createElement('script'); s.src = src; s.onload = ok;
      s.onerror = () => { delete carregadas[src]; erro(new Error('Falha ao baixar ' + src)); };
      document.head.appendChild(s);
    }));
    const libs = (k) => LIBS[k].reduce((p, src) => p.then(() => script(src)), Promise.resolve());

    const abaAberta = () => document.querySelector('.kh-page:not([hidden])');
    const txt = (n) => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
    const nomeAba = (sec) => txt(sec && sec.querySelector('.kh-page-t')) || 'Painel';
    const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const arquivo = (sec, ext) => ('Painel Kraft Heinz - ' + nomeAba(sec) + ' - ' + hoje()).replace(/[\\/:*?"<>|]+/g, '-') + '.' + ext;
    const cabecalho = (sec) => {
      const strip = Array.from(document.querySelectorAll('.kh-strip > span')).slice(1).map(txt).filter(Boolean);
      return [['Painel gerencial Kraft Heinz — ' + nomeAba(sec)], [strip.join(' · ')], ['Gerado em ' + new Date().toLocaleString('pt-BR')], []];
    };

    // ---------- Excel ----------
    const Z = { brl: '"R$" #,##0.00', pct: '0.0%', int: '#,##0', num: '#,##0.00' };
    const C = (key, label, fmt) => ({ key, label, fmt: fmt || 'txt' });
    // abas cujo conteúdo é gráfico/cartão (ou tabela cortada na tela): exportam os dados do cálculo
    const PILARES = [C('nome', 'Pilar'), C('meta', 'Meta sell-out', 'brl'), C('real', 'Realizado', 'brl'), C('gap', 'Gap', 'brl'), C('pct', '% meta', 'pct'), C('tend_pct', 'Tendência', 'pct'), C('cob_meta', 'Meta cobertura', 'int'), C('cob', 'Cobertura', 'int'), C('cob_gap', 'Gap cobertura', 'int'), C('cob_pct', '% cobertura', 'pct')];
    const DADOS = {
      'visao-geral': () => [
        ['Pilares', 'pilares', PILARES],
        ['Marcas', 'marcas', [C('marca', 'Marca'), C('meta', 'Meta', 'brl'), C('real', 'Realizado', 'brl'), C('pct', '% meta', 'pct'), C('tendencia', 'Tendência', 'brl'), C('cob_meta', 'Meta cobertura', 'int'), C('cob', 'Cobertura', 'int'), C('cob_pct', '% cobertura', 'pct')]],
        ['Vs ano anterior', 'categorias_ano', [C('categoria', 'Categoria'), C('real_2025', 'Sell-out ano anterior', 'brl'), C('real_2026', 'Sell-out atual', 'brl'), C('cresc', 'Crescimento', 'pct'), C('pos_2025', 'Positivação ano anterior', 'int'), C('pos_2026', 'Positivação atual', 'int'), C('pos_cresc', 'Cresc. positivação', 'pct'), C('cx_2025', 'Caixas ano anterior', 'int'), C('cx_2026', 'Caixas atual', 'int'), C('cx_cresc', 'Cresc. caixas', 'pct')]],
        ['Ranking supervisão', 'ranking_sup', [C('supervisor', 'Supervisão'), C('sellout_meta', 'Sell-out meta', 'brl'), C('sellout_real', 'Sell-out real', 'brl'), C('heinz_meta', 'Heinz meta', 'brl'), C('heinz_real', 'Heinz real', 'brl'), C('cob_meta', 'Cobertura meta', 'int'), C('cob_real', 'Cobertura real', 'int'), C('cond_meta', 'Condimentos meta', 'int'), C('cond_real', 'Condimentos real', 'int'), C('inno_meta', 'INNO meta', 'int'), C('inno_real', 'INNO real', 'int'), C('mix_meta', 'Mix meta', 'num'), C('mix_real', 'Mix real', 'num')]]
      ],
      'ranking-pex': () => [['Ranking PEX', 'pex', [C('posicao', 'Posição', 'int'), C('cod_rca', 'Cód. RCA'), C('vendedor', 'Vendedor'), C('equipe', 'Equipe'), C('meta', 'Meta sell-out', 'brl'), C('real', 'Sell-out', 'brl'), C('pct_sell', '% sell-out', 'pct'), C('meta_pos', 'Meta positivação', 'int'), C('pos', 'Positivados', 'int'), C('pct_pos', '% positivação', 'pct'), C('aprov', '% aproveitamento', 'pct')]]],
      'mix-obrigatorio': () => [['Mix obrigatório', 'mix', [C('supervisor', 'Supervisão'), C('carteira', 'Carteira', 'int'), C('mix_kraft', 'Mix + Kraft', 'int'), C('apenas_kraft', 'Apenas Kraft', 'int'), C('apenas_obgt', 'Apenas OBGT', 'int'), C('a_positivar', 'A positivar', 'int'), C('pct_com_obrigatorio', '% com obrigatório', 'pct')]]],
      'msl-cliente': () => {
        const m = window.kh.mslExport ? window.kh.mslExport() : { rows: [], skus: [] };
        const cols = [C('cod_cliente', 'Cód. cliente'), C('cliente', 'Cliente'), C('cnpj', 'CNPJ'), C('cidade', 'Cidade'), C('endereco', 'Endereço'), C('ramo', 'Ramo'), C('cod_rca', 'Cód. RCA'), C('rca', 'RCA'), C('supervisor', 'Supervisão'), C('gerente', 'Gerência')]
          .concat(m.skus.map(([cod, nome]) => C('s_' + cod, cod + ' ' + nome, 'int')))
          .concat([C('total_obgt', 'Total obrigatórios', 'int'), C('mix', 'Mix (SKUs no mês)', 'int'), C('status', 'Status')]);
        return [['Dados completos', m.rows, cols]];
      },
      'msl-inno': () => {
        const m = window.kh.mslInnoExport ? window.kh.mslInnoExport() : { rows: [], skus: [] };
        const cols = [C('cod_cliente', 'Cód. cliente'), C('cliente', 'Cliente'), C('cnpj', 'CNPJ'), C('cidade', 'Cidade'), C('endereco', 'Endereço'), C('ramo', 'Ramo'), C('cod_rca', 'Cód. RCA'), C('rca', 'RCA'), C('supervisor', 'Supervisão'), C('gerente', 'Gerência')]
          .concat(m.skus.map(([cod, nome]) => C('s_' + cod, cod + ' ' + nome, 'int')))
          .concat([C('total_obgt', 'Total INNO', 'int'), C('mix', 'Mix (SKUs no mês)', 'int'), C('status', 'Status')]);
        return [['Dados completos', m.rows, cols]];
      },
      'msl-top': () => {
        const m = window.kh.mslTopExport ? window.kh.mslTopExport() : { rows: [], skus: [] };
        const cols = [C('cod_cliente', 'Cód. cliente'), C('cliente', 'Cliente'), C('cnpj', 'CNPJ'), C('cidade', 'Cidade'), C('endereco', 'Endereço'), C('ramo', 'Ramo'), C('cod_rca', 'Cód. RCA'), C('rca', 'RCA'), C('supervisor', 'Supervisão'), C('gerente', 'Gerência')]
          .concat(m.skus.map(([cod, nome]) => C('s_' + cod, cod + ' ' + nome, 'int')))
          .concat([C('total_obgt', 'Total OBGT', 'int'), C('mix', 'Mix (SKUs no mês)', 'int'), C('status', 'Status')]);
        return [['Dados completos', m.rows, cols]];
      }
    };
    const dataBr = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : s);

    // Excel com a cara do painel (ExcelJS): cores, fontes, células mescladas, logos e fotos da tela.
    const NAVY = 'FF1F3B6E';
    const argb = (css) => {
      const m = css && css.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
      const a = p.length > 3 ? p[3] : 1;
      if (!(a > 0.02)) return null;
      const mix = (v) => Math.round(v * a + 255 * (1 - a));
      return 'FF' + [0, 1, 2].map((i) => mix(p[i]).toString(16).padStart(2, '0')).join('').toUpperCase();
    };
    const fonte = (el) => {
      const s = getComputedStyle(el);
      return { name: 'Calibri', size: Math.max(7, Math.round(parseFloat(s.fontSize) * 0.7 * 2) / 2), bold: (+s.fontWeight || 400) >= 600, color: { argb: argb(s.color) || 'FF1D2433' } };
    };
    // fundo da célula: a própria célula, a linha, a tabela… ou um bloco colorido que cubra a célula
    function fundo(cell, tabela) {
      const cr = cell.getBoundingClientRect(), area = cr.width * cr.height;
      for (const e of cell.querySelectorAll('*')) {
        const b = e.getBoundingClientRect();
        if (b.width * b.height >= area * 0.7) { const c = argb(getComputedStyle(e).backgroundColor); if (c) return c; }
      }
      for (let n = cell; n && n !== document.body; n = n.parentElement) { const c = argb(getComputedStyle(n).backgroundColor); if (c) return c; if (n.classList && n.classList.contains('kh-card')) break; }
      return 'FFFFFFFF';
    }
    // cor do fundo do quadro onde a tabela está (azul nos quadros do dashboard; branco nos demais)
    const corQuadro = (el) => { for (let n = el && el.parentElement; n && n !== document.body; n = n.parentElement) { const c = argb(getComputedStyle(n).backgroundColor); if (c) return c; if (n.classList && n.classList.contains('kh-card')) break; } return 'FFFFFFFF'; };
    // textos visíveis da célula, na ordem, com posição e estilo de cada um
    function trechos(cell) {
      const w = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() && n.parentElement.getClientRects().length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
      const out = []; let n;
      while ((n = w.nextNode())) {
        const r = document.createRange(); r.selectNodeContents(n);
        const b = r.getBoundingClientRect();
        const tt = getComputedStyle(n.parentElement).textTransform;
        let text = n.textContent.replace(/\s+/g, ' ').trim();
        if (tt === 'uppercase') text = text.toUpperCase(); else if (tt === 'lowercase') text = text.toLowerCase();
        out.push({ text, top: b.top, bottom: b.bottom, el: n.parentElement });
      }
      return out;
    }
    // texto em partes (richText); com imagem, linhas em branco deixam o espaço da foto como na tela
    function textoCelula(cell, comImagem) {
      const t = trechos(cell);
      const cr = cell.getBoundingClientRect();
      const lh = (x) => parseFloat(getComputedStyle(x.el).fontSize) * 1.3;
      const runs = []; let prev = null;
      t.forEach((x, i) => {
        let sep = '';
        if (!prev) {
          if (comImagem) {
            // texto que fica abaixo de uma imagem (ex.: legenda do logo): arredonda para cima, para não encostar nela
            const abaixo = Array.from(cell.querySelectorAll('img')).some((im) => im.getBoundingClientRect().bottom <= x.top + 1);
            sep = '\n'.repeat(Math.max(0, (abaixo ? Math.ceil : Math.round)((x.top - cr.top - 6) / lh(x))));
          }
        }
        else if (x.top >= prev.bottom - 3) sep = '\n' + (comImagem ? '\n'.repeat(Math.max(0, Math.round((x.top - prev.bottom) / lh(x)))) : '');
        else sep = ' ';
        runs.push({ text: sep + x.text, font: fonte(x.el) });
        prev = x;
      });
      return { runs, plain: t.map((x) => x.text).join(' '), unico: t.length === 1 ? t[0] : null };
    }
    // tabela da tela -> números (R$ 1.234 -> 1234; 45% -> 0,45), com o formato que aparece na tela
    function numeroBr(s) {
      const t = s.replace(/[  ]/g, ' ').replace(/−/g, '-').trim();
      let m;
      if ((m = t.match(/^([+-]?)\s*R\$\s*([+-]?)\s*(\d{1,3}(?:\.\d{3})*|\d+)(,\d+)?$/))) return { v: +((m[1] || m[2]) + m[3].replace(/\./g, '') + (m[4] || '').replace(',', '.')), z: m[4] ? '"R$" #,##0.00' : '"R$" #,##0' };
      if ((m = t.match(/^([+-]?)(\d{1,3}(?:\.\d{3})*|\d+)(,\d+)?\s*%$/))) return { v: +(m[1] + m[2].replace(/\./g, '') + (m[3] || '').replace(',', '.')) / 100, z: m[3] ? '0.' + '0'.repeat(m[3].length - 1) + '%' : '0%' };
      if ((m = t.match(/^([+-]?)(\d{1,3}(?:\.\d{3})+|\d+)(,\d+)?$/)) && !/^0\d/.test(m[2]) && (m[2].includes('.') || m[2].length < 7)) return { v: +(m[1] + m[2].replace(/\./g, '') + (m[3] || '').replace(',', '.')), z: m[3] ? '#,##0.' + '0'.repeat(m[3].length - 1) : '#,##0' };
      return null;
    }
    const imgCache = new Map();
    function imagemPng(wb, img, w, h) {
      const k = img.currentSrc + '|' + Math.round(w) + 'x' + Math.round(h);
      if (!imgCache.has(k)) {
        let id = null;
        try {
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * 2)); c.height = Math.max(1, Math.round(h * 2));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          id = wb.addImage({ base64: c.toDataURL('image/png'), extension: 'png' });
        } catch (e) { console.warn('imagem fora do Excel', img.currentSrc, e); }
        imgCache.set(k, id);
      }
      return imgCache.get(k);
    }
    const EMU = 9525; // 1 px
    // cabeçalho da planilha (título, mês e seleção, data)
    function topoPlanilha(wb, ws, sec, ncols) {
      const linhas = cabecalho(sec);
      ws.getRow(1).height = 30; ws.getRow(2).height = 16; ws.getRow(3).height = 15; ws.getRow(4).height = 8;
      const c1 = ws.getCell(1, 1); c1.value = linhas[0][0]; c1.font = { name: 'Calibri', size: 15, bold: true, color: { argb: NAVY } }; c1.alignment = { vertical: 'middle' };
      const c2 = ws.getCell(2, 1); c2.value = linhas[1][0]; c2.font = { name: 'Calibri', size: 10, color: { argb: 'FF475467' } };
      const c3 = ws.getCell(3, 1); c3.value = linhas[2][0]; c3.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF667085' } };
      return 4;
    }
    const ajustePagina = (ws, ySplit) => {
      ws.views = [{ state: 'frozen', ySplit, xSplit: 0, showGridLines: false }];
      ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } };
    };

    // soCab: só o cabeçalho da tabela (as linhas vêm dos dados, ex.: MSL com todos os clientes); devolve a 1ª linha livre
    function folhaTabela(wb, ws, sec, tabela, soCab, inicio) {
      const OFF = inicio ? inicio - 1 : topoPlanilha(wb, ws, sec);
      const nCab = tabela.tHead ? tabela.tHead.rows.length : 1;
      const linhas = Array.from(tabela.rows).slice(0, soCab ? nCab : undefined).filter((tr) => tr.getClientRects().length && !tr.classList.contains('kh-nexp')); // linhas fechadas e linha de filtros (ex.: produtos de categoria recolhida) ficam fora
      // grade com rowspan/colspan
      const occ = [], lay = [];
      linhas.forEach((tr, ri) => {
        occ[ri] = occ[ri] || [];
        let ci = 0;
        Array.from(tr.cells).filter((cell) => cell.getClientRects().length).forEach((cell) => { // colunas escondidas (ex.: dias do PBP) ficam fora
          while (occ[ri][ci]) ci++;
          const rs = Math.max(1, cell.rowSpan || 1), cs = Math.max(1, cell.colSpan || 1);
          for (let a = 0; a < rs; a++) { occ[ri + a] = occ[ri + a] || []; for (let b = 0; b < cs; b++) occ[ri + a][ci + b] = 1; }
          lay.push({ cell, ri, ci, rs, cs });
          ci += cs;
        });
      });
      const ncol = Math.max(...occ.map((r) => r.length), 1);
      // larguras e alturas iguais às da tela
      const colPx = new Array(ncol).fill(0);
      lay.filter((l) => l.cs === 1).forEach((l) => { colPx[l.ci] = Math.max(colPx[l.ci], l.cell.getBoundingClientRect().width); });
      lay.filter((l) => l.cs > 1).forEach((l) => {
        const falta = []; let tem = 0;
        for (let i = l.ci; i < l.ci + l.cs; i++) { if (colPx[i]) tem += colPx[i]; else falta.push(i); }
        const w = l.cell.getBoundingClientRect().width;
        falta.forEach((i) => { colPx[i] = Math.max(30, (w - tem) / falta.length); });
      });
      colPx.forEach((px, i) => { const col = ws.getColumn(i + 1), w = Math.max(3, (px || 80) / 7 + 1); col.width = inicio && col.width ? Math.max(col.width, w) : w; });
      const rowPx = linhas.map((tr) => Math.max(12, tr.getBoundingClientRect().height));
      rowPx.forEach((px, ri) => { ws.getRow(OFF + ri + 1).height = px * 0.75; });
      const xOff = (dx) => { let i = 0; while (i < ncol - 1 && dx >= colPx[i]) { dx -= colPx[i]; i++; } return { nativeCol: i, nativeColOff: Math.round(Math.max(0, dx) * EMU) }; };
      const yOff = (dy) => { let i = 0; while (i < rowPx.length - 1 && dy >= rowPx[i]) { dy -= rowPx[i]; i++; } return { nativeRow: OFF + i, nativeRowOff: Math.round(Math.max(0, dy) * EMU) }; };
      const tr0 = tabela.getBoundingClientRect();
      const lado = (s, l) => { const w = parseFloat(s['border' + l + 'Width']); const c = argb(s['border' + l + 'Color']); return w > 0 && c ? { style: w >= 2 ? 'medium' : 'thin', color: { argb: c } } : undefined; };
      const quadro = corQuadro(tabela), vao = parseFloat((getComputedStyle(tabela).borderSpacing || '0').split(' ')[0]) || 0;
      const sep = vao > 2 && quadro !== 'FFFFFFFF' ? { style: 'thick', color: { argb: quadro } } : null;

      lay.forEach(({ cell, ri, ci, rs, cs }) => {
        const r = OFF + ri + 1, c = ci + 1;
        if (rs > 1 || cs > 1) ws.mergeCells(r, c, r + rs - 1, c + cs - 1);
        const xc = ws.getCell(r, c);
        const imgs = Array.from(cell.querySelectorAll('img')).filter((i) => i.complete && i.naturalWidth && i.getClientRects().length);
        const tx = textoCelula(cell, imgs.length > 0);
        const num = !imgs.length && tx.unico ? numeroBr(tx.plain) : null;
        if (num) { xc.value = num.v; xc.numFmt = num.z; xc.font = fonte(tx.unico.el); }
        else if (tx.runs.length > 1 || (imgs.length && tx.runs.length)) xc.value = { richText: tx.runs };
        else if (tx.runs.length) { xc.value = tx.runs[0].text; xc.font = tx.runs[0].font; }
        const s = getComputedStyle(cell);
        const ha = /center/.test(s.textAlign) ? 'center' : /right|end/.test(s.textAlign) ? 'right' : 'left';
        // foto ao lado do texto (ex.: produtos do PBP): o texto começa depois da foto
        let recuo = 0, aoLado = false;
        if (imgs.length && tx.runs.length) {
          const t0 = trechos(cell)[0], cr = cell.getBoundingClientRect(), ib = imgs[0].getBoundingClientRect();
          if (t0 && ib.right <= t0.el.getBoundingClientRect().left + 2) { aoLado = true; recuo = Math.max(1, Math.round((t0.el.getBoundingClientRect().left - cr.left) / 9)); }
        }
        if (aoLado) xc.value = { richText: tx.runs.map((r, i) => ({ text: i === 0 ? r.text.replace(/^\n+/, '') : r.text, font: r.font })) };
        const fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fundo(cell, tabela) } };
        const border = { top: lado(s, 'Top'), left: sep || lado(s, 'Left'), bottom: lado(s, 'Bottom'), right: sep || lado(s, 'Right') };
        for (let a = 0; a < rs; a++) for (let b = 0; b < cs; b++) {
          const k = ws.getCell(r + a, c + b);
          k.fill = fill; k.border = border;
          k.alignment = { horizontal: ha, vertical: imgs.length && !aoLado ? 'top' : 'middle', wrapText: true, indent: ha === 'left' ? (recuo || 1) : 0 };
        }
        imgs.forEach((img) => {
          const b = img.getBoundingClientRect();
          const id = imagemPng(wb, img, b.width, b.height);
          if (id == null) return;
          const x = xOff(b.left - tr0.left), y = yOff(b.top - tr0.top);
          ws.addImage(id, { tl: { ...x, ...y }, ext: { width: b.width, height: b.height }, editAs: 'oneCell' });
        });
      });
      if (!inicio) ajustePagina(ws, OFF + nCab);
      return { linha: OFF + linhas.length + 1, ncol };
    }

    // MSL por cliente: cabeçalho igual à tela e uma linha por cliente do filtro (todos, não só os 200 da tela)
    function folhaMsl(wb, ws, sec, exp) {
      const tabela = sec.querySelector('table.kh-msl');
      const m = exp ? exp() : { rows: [], skus: [] };
      if (!tabela || !m.rows.length) return false;
      const { linha } = folhaTabela(wb, ws, sec, tabela, true);
      // estilos lidos da própria tela: uma linha de amostra com todos os casos (comprou / não comprou, cada status)
      const tb = tabela.tBodies[0] || tabela.appendChild(document.createElement('tbody'));
      const amostra = document.createElement('tr');
      amostra.innerHTML = '<td class="l cli"><b>A</b><small>a</small></td><td class="l rca">A<small>a</small></td><td class="ok"><i>✓</i><sup>2</sup></td><td class="no"><i>✕</i></td><td class="n tot">1</td><td class="n">1</td>'
        + ['s-mix', 's-kraft', 's-obgt', 's-pos'].map((c) => '<td><span class="kh-pill ' + c + '">X</span></td>').join('');
      tb.insertBefore(amostra, tb.firstChild);
      const [cCli, cRca, cOk, cNo, cTot, cN, ...cSt] = Array.from(amostra.cells);
      const lado = (s) => { const w = parseFloat(s.borderBottomWidth), c = argb(s.borderBottomColor); return w > 0 && c ? { bottom: { style: 'thin', color: { argb: c } } } : {}; };
      const est = (td, sel) => ({ font: fonte(sel ? td.querySelector(sel) : td), fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: fundo(td, tabela) } }, border: lado(getComputedStyle(td)) });
      const S = {
        cliB: fonte(cCli.querySelector('b')), cliS: fonte(cCli.querySelector('small')), rcaB: fonte(cRca), rcaS: fonte(cRca.querySelector('small')),
        cli: est(cCli), ok: est(cOk, 'i'), okSup: fonte(cOk.querySelector('sup')), no: est(cNo, 'i'), tot: est(cTot), n: est(cN),
        st: Object.fromEntries(['MIX + KRAFT', 'APENAS KRAFT', 'APENAS OBGT', 'A POSITIVAR'].map((nome, i) => {
          const p = cSt[i].querySelector('.kh-pill'), ps = getComputedStyle(p);
          return [nome, { font: Object.assign(fonte(p), { bold: true }), fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(ps.backgroundColor) || 'FFFFFFFF' } } }];
        }))
      };
      S.st['APENAS INNO'] = S.st['APENAS OBGT'];
      const altura = (tb.rows[1] ? tb.rows[1].getBoundingClientRect().height : 40) * 0.75;
      amostra.remove();
      const branco = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
      const al = (h) => ({ horizontal: h, vertical: 'middle', wrapText: true, indent: h === 'left' ? 1 : 0 });
      m.rows.forEach((r, i) => {
        const row = ws.getRow(linha + i); row.height = altura;
        let c = 1;
        const put = (valor, e, h, extra) => { const k = row.getCell(c++); k.value = valor; if (e.font) k.font = e.font; k.fill = e.fill || branco; k.border = S.cli.border; k.alignment = al(h); if (extra) Object.assign(k, extra); return k; };
        put({ richText: [{ text: r.cliente, font: S.cliB }, { text: '\n' + [r.cod_cliente, r.cidade, r.ramo].filter(Boolean).join(' · '), font: S.cliS }] }, { fill: S.cli.fill }, 'left');
        put({ richText: [{ text: r.rca, font: S.rcaB }, { text: '\n' + r.cod_rca + ' · ' + r.supervisor, font: S.rcaS }] }, { fill: S.cli.fill }, 'left');
        m.skus.forEach(([cod]) => {
          const x = +r['s_' + cod] || 0;
          if (x > 0) put(x > 1 ? { richText: [{ text: '✓', font: S.ok.font }, { text: ' ' + x, font: S.okSup }] } : '✓', S.ok, 'center');
          else put('✕', S.no, 'center');
        });
        put(+r.total_obgt || 0, S.tot, 'center', { numFmt: '#,##0' });
        put(+r.mix || 0, S.n, 'center', { numFmt: '#,##0' });
        put(r.status, S.st[r.status] || S.st['A POSITIVAR'], 'center');
      });
      ws.autoFilter = { from: { row: linha - 1, column: 1 }, to: { row: linha - 1 + m.rows.length, column: 2 + m.skus.length + 3 } };
      return true;
    }

    function folhaDados(wb, ws, sec, rows, cols) {
      const OFF = topoPlanilha(wb, ws, sec);
      const hr = ws.getRow(OFF + 1); hr.height = 30;
      cols.forEach((c, i) => {
        const k = hr.getCell(i + 1); k.value = c.label;
        k.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        k.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
        k.alignment = { horizontal: c.fmt === 'txt' ? 'left' : 'center', vertical: 'middle', wrapText: true, indent: c.fmt === 'txt' ? 1 : 0 };
        ws.getColumn(i + 1).width = c.fmt === 'txt' ? Math.min(42, Math.max(10, c.label.length + 2, ...rows.slice(0, 300).map((r) => String(r[c.key] || '').length + 2))) : Math.max(12, Math.min(22, c.label.length + 2));
      });
      const linha = { style: 'thin', color: { argb: 'FFE6E3DE' } };
      rows.forEach((r, ri) => {
        const row = ws.getRow(OFF + 2 + ri);
        cols.forEach((c, i) => {
          const k = row.getCell(i + 1), v = r[c.key];
          if (c.fmt === 'txt') k.value = v == null ? '' : dataBr(String(v));
          else { const n = +v; k.value = Number.isFinite(n) ? n : null; k.numFmt = Z[c.fmt]; }
          k.font = { name: 'Calibri', size: 10, color: { argb: 'FF1D2433' } };
          k.border = { bottom: linha };
          if (ri % 2) k.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F6F3' } };
          k.alignment = { vertical: 'middle', horizontal: c.fmt === 'txt' ? 'left' : 'right', indent: c.fmt === 'txt' ? 1 : 0 };
        });
      });
      ws.autoFilter = { from: { row: OFF + 1, column: 1 }, to: { row: OFF + 1, column: cols.length } };
      ajustePagina(ws, OFF + 1);
    }

    // Visão geral no formato da planilha antiga: cabeçalho, cartões em células (números editáveis) e gráficos como imagem
    async function folhaVisaoGeral(wb, ws, sec) {
      const N = 30, CW = 40, RH = 20, pt = (px) => px * 0.75;
      for (let i = 1; i <= N; i++) ws.getColumn(i).width = CW / 7;
      ws.properties.defaultRowHeight = pt(RH);
      const solido = (c) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: c } });
      const F = (size, bold, color, extra) => Object.assign({ name: 'Calibri', size, bold: !!bold, color: { argb: color || 'FF1D2433' } }, extra || {});
      const corDe = (el, prop) => (el && argb(getComputedStyle(el)[prop || 'color'])) || null;
      const celula = (r, c1, c2, valor, font, fill, align) => {
        if (c2 > c1) ws.mergeCells(r, c1, r, c2);
        const k = ws.getCell(r, c1);
        const n = typeof valor === 'string' ? numeroBr(valor) : null;
        if (n) { k.value = n.v; k.numFmt = n.z; } else k.value = valor;
        if (font) k.font = font;
        for (let c = c1; c <= c2; c++) { const x = ws.getCell(r, c); if (fill) x.fill = fill; x.alignment = Object.assign({ vertical: 'middle', horizontal: 'left', indent: 1 }, align || {}); }
        return k;
      };
      // logo da tela -> png, com o filtro do CSS (logos brancos no cabeçalho)
      const logo = (img) => {
        if (!img || !img.naturalWidth) return null;
        const b = img.getBoundingClientRect(), c = document.createElement('canvas');
        c.width = Math.round(b.width * 3); c.height = Math.round(b.height * 3);
        const g = c.getContext('2d'); const f = getComputedStyle(img).filter; if (f && f !== 'none') g.filter = f;
        g.drawImage(img, 0, 0, c.width, c.height);
        return { id: wb.addImage({ base64: c.toDataURL('image/png'), extension: 'png' }), w: b.width, h: b.height };
      };
      // gráfico (svg) -> png pelo próprio navegador, com os estilos da tela e sem cortar rótulos que passam da borda
      const PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'letter-spacing', 'paint-order', 'visibility'];
      const grafico = (svg) => new Promise((ok) => {
        const r = svg.getBoundingClientRect();
        const vb0 = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : { x: 0, y: 0, width: r.width, height: r.height };
        const k = r.width / vb0.width;
        let bb; try { bb = svg.getBBox(); } catch (e) { bb = vb0; }
        const x0 = Math.min(vb0.x, bb.x - 3), y0 = Math.min(vb0.y, bb.y - 3), x1 = Math.max(vb0.x + vb0.width, bb.x + bb.width + 3), y1 = Math.max(vb0.y + vb0.height, bb.y + bb.height + 3);
        const cl = svg.cloneNode(true);
        const a = [svg, ...svg.querySelectorAll('*')], b = [cl, ...cl.querySelectorAll('*')];
        a.forEach((e, i) => { const cs = getComputedStyle(e); b[i].setAttribute('style', PROPS.map((p) => p + ':' + cs.getPropertyValue(p)).join(';') + (cs.display === 'none' ? ';display:none' : '')); });
        const W = (x1 - x0) * k, H = (y1 - y0) * k;
        cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.setAttribute('viewBox', [x0, y0, x1 - x0, y1 - y0].join(' ')); cl.setAttribute('width', W); cl.setAttribute('height', H);
        cl.style.fontFamily = getComputedStyle(svg).fontFamily;
        const im = new Image();
        im.onload = () => { const c = document.createElement('canvas'); c.width = Math.round(W * 2); c.height = Math.round(H * 2); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); ok({ id: wb.addImage({ base64: c.toDataURL('image/png'), extension: 'png' }), w: W, h: H }); };
        im.onerror = () => ok(null);
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(cl));
      });
      // legenda (Meta, Realizado, Tendência…) em texto colorido
      const legenda = (ul) => {
        const runs = [];
        (ul ? Array.from(ul.querySelectorAll('li')) : []).forEach((li) => {
          const sw = li.querySelector('.kh-sw'); const cs = sw ? getComputedStyle(sw) : null;
          const pontilhado = !!cs && /dotted|dashed/.test(cs.borderTopStyle) && !argb(cs.backgroundColor);
          const cor = cs ? (argb(pontilhado ? cs.borderTopColor : cs.backgroundColor) || 'FF667085') : 'FF667085';
          runs.push({ text: (pontilhado ? '••• ' : '■ '), font: F(10, true, cor) }, { text: txt(li) + '     ', font: F(9, false, 'FF475467') });
        });
        return runs.length ? { richText: runs } : null;
      };
      const poe = (img, c0, ncols, r0, margem) => {
        const m = margem || 0, w = ncols * CW - 2 * m, h = img.h * w / img.w;
        ws.addImage(img.id, { tl: { nativeCol: c0 - 1, nativeColOff: m * EMU, nativeRow: r0 - 1, nativeRowOff: m * EMU }, ext: { width: w, height: h }, editAs: 'oneCell' });
        return Math.ceil((h + 2 * m) / RH);
      };
      const faixa = (r, texto) => { ws.getRow(r).height = pt(26); celula(r, 1, N, texto, F(12, true, 'FFFFFFFF'), solido('FF163A63'), { horizontal: 'center', indent: 0 }); };

      // cabeçalho do painel (logos, faturado e real, mês e seleção), igual à tela
      let row = 1;
      {
        const AZ = 'FF163A63';
        ws.getRow(1).height = pt(30); ws.getRow(2).height = pt(30);
        for (let r = 1; r <= 2; r++) for (let c = 1; c <= N; c++) ws.getCell(r, c).fill = solido(AZ);
        ws.mergeCells(1, 7, 2, 16);
        const t = ws.getCell(1, 7); t.value = 'PAINEL GERENCIAL —'; t.font = F(20, true, 'FFFFFFFF', { name: 'Consolas' }); t.alignment = { horizontal: 'right', vertical: 'middle' };
        const cs = logo(document.querySelector('#topo .kh-logo-cs')), kh = logo(document.querySelector('#topo .kh-logo-kh'));
        if (cs) { const h = 40, w = cs.w * h / cs.h; ws.addImage(cs.id, { tl: { nativeCol: 0, nativeColOff: 14 * EMU, nativeRow: 0, nativeRowOff: 10 * EMU }, ext: { width: w, height: h }, editAs: 'oneCell' }); }
        if (kh) { const h = 32, w = kh.w * h / kh.h; ws.addImage(kh.id, { tl: { nativeCol: 16, nativeColOff: 10 * EMU, nativeRow: 0, nativeRowOff: 14 * EMU }, ext: { width: w, height: h }, editAs: 'oneCell' }); }
        // faturado e real, como os chips da tela
        const chip = (id, c1, c2, cor, fundoChip) => {
          const el = document.getElementById(id); if (!el) return;
          ws.mergeCells(1, c1, 1, c2); ws.mergeCells(2, c1, 2, c2);
          const l = ws.getCell(1, c1); l.value = { richText: [{ text: '● ', font: F(9, true, cor) }, { text: txt(el.querySelector('.kh-fr-l')).toUpperCase(), font: F(8, true, 'FFC9D3E3') }] };
          const v = ws.getCell(2, c1); const n = numeroBr(txt(el.querySelector('b'))); v.value = n ? n.v : txt(el.querySelector('b')); if (n) v.numFmt = n.z; v.font = F(16, true, 'FFFFFFFF');
          for (let r = 1; r <= 2; r++) for (let c = c1; c <= c2; c++) { const x = ws.getCell(r, c); x.fill = solido(fundoChip); x.alignment = { vertical: r === 1 ? 'bottom' : 'top', horizontal: 'left', indent: 1 }; }
        };
        chip('chip-faturado', 23, 26, 'FF7FB2F0', AZ);
        chip('chip-real', 27, 30, 'FFF2A900', 'FF2D4C73');
        ws.getRow(3).height = pt(22);
        const strip = Array.from(document.querySelectorAll('.kh-strip > span')).map(txt).filter(Boolean).join('   |   ');
        celula(3, 1, N, strip, F(10, true, 'FFFFFFFF'), solido('FF1D4F86'), { horizontal: 'center', indent: 0 });
        row = 4;
      }
      // filtros e resumo
      const sel = (id) => { const s = document.getElementById(id); return s && s.selectedIndex >= 0 ? s.options[s.selectedIndex].text : ''; };
      ws.getRow(row).height = pt(22);
      celula(row, 1, 12, 'Gerência: ' + (sel('f-gerente') || 'Todas'), F(10, true, 'FF1F3B6E'));
      celula(row, 13, N, 'Equipe / supervisão: ' + (sel('f-supervisor') || 'Todas as equipes'), F(10, true, 'FF1F3B6E'));
      row++;
      celula(row, 1, N, txt(document.getElementById('resumo')), F(10, false, 'FF475467'));
      row += 2;

      // cartões dos pilares: 5 cartões de 6 colunas
      const cards = Array.from(sec.querySelectorAll('#indicadores > .kpi'));
      const borda = { style: 'thin', color: { argb: 'FFD9D5CE' } };
      let alt = 0;
      cards.forEach((card, k) => {
        const c0 = 1 + k * 6, c1 = c0 + 5;
        const h = card.querySelector('.kpi-h'), acc = corDe(h, 'backgroundColor') || 'FF1F3B6E';
        let r = row;
        celula(r++, c0, c1, txt(h).toUpperCase(), F(10, true, corDe(h) || 'FFFFFFFF'), solido(acc));
        celula(r++, c0, c1, txt(card.querySelector('.kpi-big')), F(18, true), solido('FFFFFFFF'));
        const ring = card.querySelector('.kpi-ring');
        if (ring && txt(ring)) { celula(r, c0, c0 + 2, 'Atingimento', F(9, false, 'FF667085'), solido('FFFFFFFF')); celula(r++, c0 + 3, c1, txt(ring), F(10, true, acc), solido('FFFFFFFF'), { horizontal: 'right' }); }
        card.querySelectorAll('.kpi-lines > span').forEach((sp) => {
          // rótulo = texto antes do número; valor = o resto ("Clientes" | "39 de 60")
          const b = sp.querySelector('b'); let lbl = '', antes = true;
          sp.childNodes.forEach((n) => { if (n === b) antes = false; if (antes) lbl += n.textContent; });
          lbl = lbl.replace(/\s+/g, ' ').trim();
          const valor = txt(sp).slice(txt(sp).indexOf(txt(b))).trim();
          celula(r, c0, c0 + 2, lbl, F(9, false, 'FF667085'), solido('FFFFFFFF'));
          celula(r++, c0 + 3, c1, valor, F(10, true, corDe(b) || 'FF1D2433'), solido('FFFFFFFF'), { horizontal: 'right' });
        });
        const foot = card.querySelector('.kpi-foot-top');
        const fundoPe = solido('FFF4F2EE');
        if (foot) {
          const lbl = foot.querySelector('.lbl'), num = foot.querySelector('.num'), pct = foot.querySelector('b');
          const meta = Array.from(foot.children).filter((e) => e !== lbl && e !== num && e !== pct).map(txt).join(' ').replace(/^\//, '').trim();
          celula(r, c0, c0 + 2, txt(lbl).toUpperCase(), F(9, true, 'FF1D2433'), fundoPe);
          celula(r++, c0 + 3, c1, txt(pct), F(10, true, corDe(pct) || 'FF1D2433'), fundoPe, { horizontal: 'right' });
          celula(r, c0, c0 + 2, txt(num), F(14, true), fundoPe);
          celula(r++, c0 + 3, c1, meta ? 'meta ' + meta : '', F(9, false, 'FF667085'), fundoPe, { horizontal: 'right' });
        }
        alt = Math.max(alt, r - row);
        card.__fim = r;
      });
      cards.forEach((card, k) => {
        const c0 = 1 + k * 6, c1 = c0 + 5;
        for (let r = card.__fim; r < row + alt; r++) for (let c = c0; c <= c1; c++) ws.getCell(r, c).fill = solido('FFF4F2EE');
        delete card.__fim;
        for (let r = row; r < row + alt; r++) for (let c = c0; c <= c1; c++) {
          const x = ws.getCell(r, c);
          x.border = { top: r === row ? borda : undefined, bottom: r === row + alt - 1 ? borda : undefined, left: c === c0 ? { style: 'medium', color: { argb: 'FFFFFFFF' } } : undefined, right: c === c1 ? { style: 'medium', color: { argb: 'FFFFFFFF' } } : undefined };
        }
      });
      ws.getRow(row + 1).height = pt(34);
      row += alt + 1;

      // gráficos: por marca e ranking por supervisão (3 por linha)
      const grupos = [['VENDAS POR MARCA', Array.from(sec.querySelectorAll(':scope > .kh-grid3 > .kh-card')), null], ['RANKING POR SUPERVISÃO', Array.from(sec.querySelectorAll('#ranking-supervisao-vg .kh-card')), sec.querySelector('#ranking-supervisao-vg > .kh-legend')]];
      for (const [titulo, lista, leg] of grupos) {
        if (!lista.length) continue;
        faixa(row, titulo); row += 1;
        const lg = legenda(leg);
        if (lg) { celula(row, 1, N, '', null, null, { horizontal: 'center', indent: 0 }).value = lg; row += 1; }
        for (let i = 0; i < lista.length; i += 3) {
          // título e legenda de cada gráfico em células; o gráfico como imagem logo abaixo
          const grupo = lista.slice(i, i + 3);
          ws.getRow(row).height = pt(24);
          grupo.forEach((card, j) => celula(row, 1 + j * 10, 10 + j * 10, txt(card.querySelector('.kh-card-t')), F(11, true, 'FF1D2433'), null, { vertical: 'bottom' }));
          row += 1;
          if (grupo.some((card) => card.querySelector('.kh-legend'))) {
            grupo.forEach((card, j) => { const v = legenda(card.querySelector('.kh-legend')); if (v) celula(row, 1 + j * 10, 10 + j * 10, '').value = v; });
            row += 1;
          }
          let nr = 0;
          for (let j = 0; j < grupo.length; j++) {
            const svg = grupo[j].querySelector('.kh-chart svg');
            const img = svg ? await grafico(svg) : null;
            if (img) nr = Math.max(nr, poe(img, 1 + j * 10, 10, row, 6));
          }
          row += nr + 1;
        }
      }
      ws.views = [{ showGridLines: false }];
      ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.25, right: 0.25, top: 0.3, bottom: 0.3, header: 0.1, footer: 0.1 } };
    }

    function nomeFolha(nome, usados) {
      const base = String(nome || 'Dados').replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 28) || 'Dados';
      let n = base, i = 2;
      while (usados.has(n.toLowerCase())) n = base.slice(0, 26) + ' ' + i++;
      usados.add(n.toLowerCase());
      return n;
    }
    function baixar(blob, nome) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = nome;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }

    // mostra os dias do PBP durante a exportação (o botão − da tela só esconde na tela)
    const comDias = async (fn) => { const c = document.querySelector('.kh-pbpcard.sem-dias'); if (c) c.classList.remove('sem-dias'); try { return await fn(); } finally { if (c) c.classList.add('sem-dias'); } };
    async function excel(sec) { return comDias(() => excel0(sec)); }
    async function excel0(sec) {
      await libs('xlsx');
      const wb = new window.ExcelJS.Workbook(), usados = new Set();
      wb.creator = 'Painel Kraft Heinz';
      imgCache.clear();
      if (sec.id === 'visao-geral') await folhaVisaoGeral(wb, wb.addWorksheet(nomeFolha('Painel', usados)), sec);
      const mslAba = { 'msl-cliente': ['MSL por cliente', window.kh.mslExport], 'msl-inno': ['Mix INNO por cliente', window.kh.mslInnoExport], 'msl-top': ['Mix top contas por cliente', window.kh.mslTopExport] }[sec.id];
      if (mslAba) { const ws = wb.addWorksheet(nomeFolha(mslAba[0], usados)); if (!folhaMsl(wb, ws, sec, mslAba[1])) { wb.removeWorksheet(ws.id); usados.delete(mslAba[0].toLowerCase()); } }
      if (sec.id === 'cat-geral') await folhaPagina(wb, wb.addWorksheet(nomeFolha('Dashboard', usados)), sec);
      else if (DADOS[sec.id]) {
        DADOS[sec.id]().forEach(([nome, fonte, cols]) => {
          const rows = Array.isArray(fonte) ? fonte : (dash.data(fonte).data || []);
          folhaDados(wb, wb.addWorksheet(nomeFolha(nome, usados)), sec, rows, cols);
        });
      } else {
        const tabelas = Array.from(sec.querySelectorAll('table')).filter((t) => !t.closest('[hidden]') && t.rows.length && t.getClientRects().length);
        tabelas.forEach((t, i) => {
          const card = t.closest('.kh-card, article');
          const titulo = txt(card && card.querySelector('.kh-card-t, h3')) || (tabelas.length > 1 ? nomeAba(sec) + ' ' + (i + 1) : nomeAba(sec));
          folhaTabela(wb, wb.addWorksheet(nomeFolha(titulo, usados)), sec, t);
        });
      }
      if (!wb.worksheets.length) throw new Error('esta aba não tem dados para exportar.');
      const buf = await wb.xlsx.writeBuffer();
      baixar(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), arquivo(sec, 'xlsx'));
    }


    // ---------- Fechamento do mês: um Excel com as abas da planilha de fechamento ----------
    const PROPS_SVG = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'letter-spacing', 'paint-order', 'visibility'];
    // gráfico (svg) da tela -> png, sem cortar rótulos que passam da borda
    const svgPng = (wb, svg) => new Promise((ok) => {
      const r = svg.getBoundingClientRect();
      const vb0 = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : { x: 0, y: 0, width: r.width, height: r.height };
      const k = r.width / vb0.width;
      let bb; try { bb = svg.getBBox(); } catch (e) { bb = vb0; }
      const x0 = Math.min(vb0.x, bb.x - 3), y0 = Math.min(vb0.y, bb.y - 3), x1 = Math.max(vb0.x + vb0.width, bb.x + bb.width + 3), y1 = Math.max(vb0.y + vb0.height, bb.y + bb.height + 3);
      const cl = svg.cloneNode(true);
      const a = [svg, ...svg.querySelectorAll('*')], b = [cl, ...cl.querySelectorAll('*')];
      a.forEach((e, i) => { const cs = getComputedStyle(e); b[i].setAttribute('style', PROPS_SVG.map((p) => p + ':' + cs.getPropertyValue(p)).join(';') + (cs.display === 'none' ? ';display:none' : '')); });
      const W = (x1 - x0) * k, H = (y1 - y0) * k;
      cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.setAttribute('viewBox', [x0, y0, x1 - x0, y1 - y0].join(' ')); cl.setAttribute('width', W); cl.setAttribute('height', H);
      cl.style.fontFamily = getComputedStyle(svg).fontFamily;
      const im = new Image();
      im.onload = () => { const c = document.createElement('canvas'); c.width = Math.round(W * 2); c.height = Math.round(H * 2); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); ok({ id: wb.addImage({ base64: c.toDataURL('image/png'), extension: 'png' }), w: W, h: H }); };
      im.onerror = () => ok(null);
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(cl));
    });
    // aba inteira numa folha: título de cada quadro, gráficos (imagem) e tabelas, um embaixo do outro
    async function folhaPagina(wb, ws, sec) {
      let linha = topoPlanilha(wb, ws, sec) + 1, ultTitulo = '', primeira = true;
      const visivel = (n) => !n.closest('[hidden]') && n.getClientRects().length;
      const itens = Array.from(sec.querySelectorAll('.kh-chart svg, table')).filter((n) => visivel(n) && !(n.tagName === 'svg' && n.closest('table')) && !n.closest('.kh-msl-kpis'));
      for (const n of itens) {
        const card = n.closest('.kh-card, article');
        const titulo = txt(card && card.querySelector('.kh-card-t, .kh-px-q, h3'));
        let linhaTitulo = 0;
        if (titulo && titulo !== ultTitulo) {
          const tEl = card && card.querySelector('.kh-card-t, .kh-px-q, h3');
          const c = ws.getCell(linha, 1); c.value = titulo; c.font = { name: 'Calibri', size: 12, bold: true, color: { argb: (tEl && argb(getComputedStyle(tEl).color)) || NAVY } };
          ws.getRow(linha).height = 22; linhaTitulo = linha; linha += 1; ultTitulo = titulo;
        }
        if (n.tagName.toLowerCase() === 'svg') {
          const img = await svgPng(wb, n);
          if (!img) continue;
          ws.addImage(img.id, { tl: { nativeCol: 0, nativeColOff: 4 * EMU, nativeRow: linha - 1, nativeRowOff: 4 * EMU }, ext: { width: img.w, height: img.h }, editAs: 'oneCell' });
          linha += Math.ceil((img.h + 8) / 20) + 1;
        } else {
          const r = folhaTabela(wb, ws, sec, n, false, linha);
          if (primeira) { ws.views = [{ showGridLines: false }]; primeira = false; }
          // quadro colorido (dashboard): pinta a faixa do título e uma linha de margem embaixo na cor do quadro
          const q = corQuadro(n);
          if (q !== 'FFFFFFFF') {
            const fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: q } };
            [linhaTitulo, r.linha].filter(Boolean).forEach((ln) => { for (let c = 1; c <= r.ncol; c++) ws.getCell(ln, c).fill = fill; });
            ws.getRow(r.linha).height = 10;
            linha = r.linha + 2;
          } else linha = r.linha + 1;
        }
      }
      ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } };
      return itens.length > 0;
    }
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const quadros = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    async function irPara(id, visao) {
      const b = document.querySelector('.kh-subitem[data-page="' + id + '"], .kh-item[data-page="' + id + '"], [data-page="' + id + '"]');
      if (b) b.click();
      if (visao) { const v = document.querySelector('[data-mix-view="' + visao + '"]'); if (v) v.click(); }
      await quadros(); await espera(350);
      // espera as imagens da aba carregarem (as fotos entram no Excel)
      const sec = document.getElementById(id);
      const imgs = sec ? Array.from(sec.querySelectorAll('img')).filter((i) => !i.complete) : [];
      await Promise.race([Promise.all(imgs.map((i) => new Promise((ok) => { i.onload = i.onerror = ok; }))), espera(4000)]);
      return sec;
    }
    const FECHAMENTO = [
      ['PAINEL GERENCIAL - HEINZ', 'visao-geral', 'painel'],
      ['DASHBOARD', 'cat-geral'],
      ['PBP', 'cat-pbp'],
      ['VERSUS ANO ANTERIOR', 'ano-anterior'],
      ['MIX OBRIGATORIO SUP INNO', 'cat-mix-inno', '', 'mix-inno-sup'],
      ['MIX OBRIGATORIO INNO RCA', 'cat-mix-inno', '', 'mix-inno-rca'],
      ['MIX OBRIGATORIO RCA', 'cat-mix-obrig', '', 'mix-obrig-rca'],
      ['MIX OBRIGATORIO SUP', 'cat-mix-obrig', '', 'mix-obrig-sup'],
      ['RANKING RCA', 'ranking-pex'],
      ['RESUMO CATEGORIA', 'resumo-categoria'],
      ['PEX 2026', 'pex-2026'],
      ['JBP 2026', 'jbp-2026'],
      ['VENDA DIA GRAFICO', 'evolucao'],
      ['MIX OBRIGATORIO', 'msl-cliente', 'msl', '', 'mslExport'],
      ['MIX OBRIGATORIO INNO', 'msl-inno', 'msl', '', 'mslInnoExport'],
      ['MIX OBRIGATORIO TOP CONTAS', 'msl-top', 'msl', '', 'mslTopExport']
    ];
    async function fechamento(botao) {
      await libs('xlsx');
      const volta = abaAberta(), voltaId = volta ? volta.id : 'visao-geral';
      const visoes = Array.from(document.querySelectorAll('[data-mix-view][aria-pressed="true"]')).map((b) => b.dataset.mixView);
      const wb = new window.ExcelJS.Workbook(), usados = new Set(), faltou = [];
      wb.creator = 'Painel Kraft Heinz';
      imgCache.clear();
      try {
        for (let i = 0; i < FECHAMENTO.length; i++) {
          const [nome, id, modo, visao, exp] = FECHAMENTO[i];
          if (botao) botao.lastChild.textContent = 'Gerando ' + (i + 1) + '/' + FECHAMENTO.length + '…';
          const sec = await irPara(id, visao);
          if (!sec) { faltou.push(nome); continue; }
          const ws = wb.addWorksheet(nomeFolha(nome, usados));
          let ok = true;
          if (modo === 'painel') await folhaVisaoGeral(wb, ws, sec);
          else if (modo === 'msl') ok = folhaMsl(wb, ws, sec, window.kh[exp]);
          else ok = await folhaPagina(wb, ws, sec);
          if (!ok) faltou.push(nome);
        }
      } finally {
        visoes.forEach((v) => { const b = document.querySelector('[data-mix-view="' + v + '"]'); if (b) b.click(); });
        const b = document.querySelector('[data-page="' + voltaId + '"]'); if (b) b.click();
      }
      const mes = txt(document.querySelector('.kh-strip [data-draw="mes"]')) || hoje();
      const buf = await wb.xlsx.writeBuffer();
      baixar(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), ('Fechamento Kraft Heinz - ' + mes).replace(/[\\/:*?"<>|]+/g, '-') + '.xlsx');
      if (faltou.length) alert('Fechamento gerado. Sem dados para: ' + faltou.join(', ') + '.');
    }

    // ---------- PDF ----------
    async function pdf(sec) {
      await libs('pdf');
      const alvo = document.querySelector('.kh-main') || sec;
      const raiz = document.documentElement;
      raiz.classList.add('kh-gerando-pdf');
      let canvas;
      try {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        canvas = await window.html2canvas(alvo, {
          scale: Math.min(2, Math.max(1, 14000 / Math.max(1, alvo.scrollHeight))), useCORS: true, backgroundColor: '#f5f5f3', logging: false,
          ignoreElements: (n) => !!(n.classList && (n.classList.contains('kh-export') || n.classList.contains('kh-menu-btn') || n.classList.contains('kh-msl-mais')))
        });
      } finally { raiz.classList.remove('kh-gerando-pdf'); }
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const W = 297, H = 210, M = 8, larg = W - 2 * M, alt = H - 2 * M;
      const pxPorMm = canvas.width / larg, fatia = Math.floor(alt * pxPorMm);
      for (let y = 0, p = 0; y < canvas.height; y += fatia, p++) {
        const h = Math.min(fatia, canvas.height - y);
        const c = document.createElement('canvas'); c.width = canvas.width; c.height = h;
        const g = c.getContext('2d'); g.fillStyle = '#f5f5f3'; g.fillRect(0, 0, c.width, h); g.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
        if (p) doc.addPage();
        doc.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', M, M, larg, h / pxPorMm);
      }
      doc.save(arquivo(sec, 'pdf'));
    }

    // chamado pelo botão da página (que baixa este arquivo no primeiro clique)
    window.kh.exportar = (tipo, botao) => { if (tipo === 'fechamento') return comDias(() => fechamento(botao)); const sec = abaAberta(); if (!sec) return Promise.resolve(); return tipo === 'pdf' ? pdf(sec) : excel(sec); };
  })();