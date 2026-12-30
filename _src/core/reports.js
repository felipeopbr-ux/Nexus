(function () {
  'use strict';
  const MN = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro'
  ];
  const num = (v) => Number(v) || 0;
  const pad2 = (n) => String(n).padStart(2, '0');
  const isFlow = (t) => t.type === 'income' || t.type === 'expense';
  const sumOf = (l, ty) => l.reduce((a, t) => (t.type === ty ? a + num(t.amount) : a), 0);
  const colorOf = (k, ty) => (k === 'Demais' ? '#919db5' : catColor(k, ty));
  function groupBy(list, ty) {
    const o = {};
    list.forEach((t) => {
      if (t.type === ty) {
        const k = t.category || 'Outros';
        o[k] = (o[k] || 0) + num(t.amount);
      }
    });
    return Object.entries(o).sort((a, b) => b[1] - a[1]);
  }
  function topRows(rows, max) {
    if (rows.length <= max) return rows;
    return rows.slice(0, max - 1).concat([['Demais', rows.slice(max - 1).reduce((s, r) => s + r[1], 0)]]);
  }
  function periodList(y, m, shiftBack) {
    let yy = y,
      mm = m;
    if (shiftBack) {
      if (m === 'all') yy = y - 1;
      else if (m === 0) {
        mm = 11;
        yy = y - 1;
      } else mm = m - 1;
    }
    const prefix = mm === 'all' ? String(yy) : yy + '-' + pad2(mm + 1);
    return {
      prefix,
      y: yy,
      m: mm,
      list: appState.transactions.filter((t) => isFlow(t) && String(t.date).startsWith(prefix))
    };
  }
  function elapsedDays(y, m) {
    const now = new Date(),
      a = m === 'all' ? new Date(y, 0, 1) : new Date(y, m, 1),
      b = m === 'all' ? new Date(y, 11, 31) : new Date(y, m + 1, 0);
    if (now < a) return 1;
    return Math.max(1, Math.round(((now < b ? now : b) - a) / 864e5) + 1);
  }
  window.__pdfLabel = (m, y) => (m === 'all' ? 'Ano de ' + y : MN[m] + ' de ' + y);
  window.__pdfHtml = function (op, m, y) {
    const money = formatCurr,
      per = window.__pdfLabel(m, y);
    const cur = periodList(y, m, false),
      prv = periodList(y, m, true),
      list = cur.list;
    const inc = sumOf(list, 'income'),
      exp = sumOf(list, 'expense'),
      res = inc - exp;
    const pInc = sumOf(prv.list, 'income'),
      pExp = sumOf(prv.list, 'expense');
    const pper = m === 'all' ? String(prv.y) : MN[prv.m].slice(0, 3).toLowerCase() + '/' + prv.y;
    const rate = inc > 0 ? Math.round((res / inc) * 100) + '%' : '—';
    const signed = (v) => (v < 0 ? '− ' : '') + money(Math.abs(v));
    const dot = (c) => `<span class="dot" style="background:${esc(c)}"></span>`;
    const tg = (t) =>
      (t.tags || []).length
        ? ' <span class="mut sm">' + t.tags.map((g) => '#' + esc(g)).join(' ') + '</span>'
        : '';
    const delta = (c, p, badUp) => {
      if (!(p > 0)) return '<span class="mut">sem base de comparação</span>';
      const d = ((c - p) / p) * 100,
        up = d >= 0;
      return `<span class="${(badUp ? up : !up) ? 'neg' : 'pos'}">${up ? '▲' : '▼'} ${Math.abs(Math.round(d))}%</span> <span class="mut">vs ${esc(pper)}</span>`;
    };
    const st = appState.settings || {},
      ex = st.ext || {},
      nome = st.name || 'Visitante',
      sub = ex.sub || 'Finanças Pessoais';

    const logo =
      ex.logo && String(ex.logo).startsWith('data:image/')
        ? `<img src="${esc(ex.logo)}" alt="" style="width:100%;height:100%;object-fit:cover">`
        : ex.logo
          ? esc(ex.logo)
          : `<img src="${window.APP_LOGO_URI}" alt="" style="width:100%;height:100%;object-fit:cover">`;
    const cats = groupBy(list, 'expense'),
      expRows = topRows(cats, 7),
      incRows = topRows(groupBy(list, 'income'), 5);
    const insight = [
      list.length + ' lançamento' + (list.length === 1 ? '' : 's'),
      exp > 0 ? 'gasto médio de ' + money(exp / elapsedDays(y, m)) + ' por dia' : '',
      cats[0] && exp > 0
        ? 'maior categoria: ' + esc(cats[0][0]) + ' (' + Math.round((cats[0][1] / exp) * 100) + '%)'
        : ''
    ]
      .filter(Boolean)
      .join(' · ');
    const series = [];
    if (m === 'all')
      for (let k = 0; k < 12; k++) {
        const L = list.filter((t) => String(t.date).startsWith(y + '-' + pad2(k + 1)));
        series.push({ l: MN[k].slice(0, 3), i: sumOf(L, 'income'), e: sumOf(L, 'expense') });
      }
    else
      for (let k = 1, nd = new Date(y, m + 1, 0).getDate(); k <= nd; k++) {
        const d = y + '-' + pad2(m + 1) + '-' + pad2(k),
          L = list.filter((t) => t.date === d);
        series.push({ l: String(k), i: sumOf(L, 'income'), e: sumOf(L, 'expense') });
      }
    const flow = () => {
      const W = 700,
        H = 110,
        mx = Math.max(1, ...series.flatMap((q) => [q.i, q.e])),
        bw = W / series.length,
        w = Math.max(2, bw * 0.32),
        skip = series.length > 20;
      const grid = [0, 0.5, 1]
        .map(
          (f) =>
            `<line x1="0" x2="${W}" y1="${H - H * f}" y2="${H - H * f}" stroke="${f ? '#eff2f7' : '#d0d6de'}"/>`
        )
        .join('');
      const bars = series
        .map((q, k) => {
          const x = k * bw + bw * 0.16,
            hi = (q.i / mx) * H,
            he = (q.e / mx) * H;
          return `<rect x="${x}" y="${H - hi}" width="${w}" height="${hi}" fill="#34C759" rx="1.5"/><rect x="${x + w + 1}" y="${H - he}" width="${w}" height="${he}" fill="#FF3B30" rx="1.5"/><text x="${k * bw + bw / 2}" y="${H + 12}" font-size="8" fill="#919db5" text-anchor="middle">${skip && k % 2 ? '' : q.l}</text>`;
        })
        .join('');
      return `<svg viewBox="0 0 ${W} ${H + 16}" width="100%">${grid}${bars}</svg>`;
    };
    const bars = (rows, tot, ty) =>
      rows.length
        ? rows
            .map(([k, v]) => {
              const p = tot > 0 ? (v / tot) * 100 : 0;
              return `<div class="bar"><div class="bl"><span>${dot(colorOf(k, ty))}${esc(k)}</span><span><b>${money(v)}</b> <em>${Math.round(p)}%</em></span></div><div class="bt"><i style="width:${p.toFixed(1)}%;background:${esc(colorOf(k, ty))}"></i></div></div>`;
            })
            .join('')
        : '<p class="mut sm">Sem registros no período.</p>';
    const secFlow = op.g
      ? `<section><h2>${m === 'all' ? 'Fluxo de caixa por mês' : 'Movimento por dia'}<span class="legend"><i style="background:#34C759"></i>entradas<i style="background:#FF3B30"></i>gastos</span></h2>${flow()}</section>`
      : '';
    const secCats = `<section><h2>Categorias</h2><div class="grid2"><div><h3>Despesas</h3>${bars(expRows, exp, 'expense')}</div><div><h3>Receitas</h3>${bars(incRows, inc, 'income')}</div></div></section>`;
    const top = list
      .filter((t) => t.type === 'expense')
      .sort((a, b) => num(b.amount) - num(a.amount))
      .slice(0, 5);
    const secTop = top.length
      ? `<section><h2>Maiores gastos</h2><table class="t">${top.map((t) => `<tr><td>${esc(t.desc)}${tg(t)}</td><td>${dot(catColor(t.category, 'expense'))}${esc(t.category || '-')}</td><td class="mut">${formatDate(t.date)}</td><td class="r b">${money(t.amount)}</td></tr>`).join('')}</table></section>`
      : '';
    const accs = appState.accounts || [],
      pigs = appState.piggybanks || [];
    const accTot = accs.reduce((s, a) => s + accBalance(a), 0),
      pigTot = pigs.reduce((s, q) => s + num(q.amount), 0);
    const accTable = (rowsHtml, total, empty) =>
      rowsHtml
        ? `<table class="t">${rowsHtml}<tr class="tot"><td>Total</td><td class="r b">${money(total)}</td></tr></table>`
        : `<p class="mut sm">${empty}</p>`;
    const secAcc =
      op.a && (accs.length || pigs.length)
        ? `<section><h2>Contas e cofrinhos</h2><div class="grid2"><div><h3>Contas</h3>${accTable(
            accs
              .map((a) => {
                const b = accBalance(a);
                return `<tr><td>${dot(a.color || '#0A84FF')}${esc(a.name)}</td><td class="r b ${b < 0 ? 'neg' : ''}">${money(b)}</td></tr>`;
              })
              .join(''),
            accTot,
            'Nenhuma conta cadastrada.'
          )}</div><div><h3>Cofrinhos</h3>${accTable(
            pigs
              .map((q) => {
                const g = num(q.target);
                return `<tr><td>${esc(q.name)}${g > 0 ? ` <span class="mut sm">${Math.min(100, Math.round((num(q.amount) / g) * 100))}% da meta</span>` : ''}</td><td class="r b">${money(q.amount)}</td></tr>`;
              })
              .join(''),
            pigTot,
            'Nenhum cofrinho criado.'
          )}</div></div><p class="sm mut" style="margin-top:8px">Patrimônio atual (contas + cofrinhos): <b style="color:#000000">${money(accTot + pigTot)}</b></p></section>`
        : '';
    const rows = [...list].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const secList = op.l
      ? `<section class="break"><h2>Movimentações (${rows.length})</h2><table class="t"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="r">Valor</th></tr></thead><tbody>${
          rows.length
            ? rows
                .map((t) => {
                  const i1 = t.type === 'income';
                  return `<tr><td class="mut" style="white-space:nowrap">${formatDate(t.date)}</td><td>${esc(t.desc)}${tg(t)}</td><td>${dot(catColor(t.category, t.type))}${esc(t.category || '-')}</td><td class="r b ${i1 ? 'pos' : 'neg'}">${i1 ? '+' : '−'} ${money(t.amount)}</td></tr>`;
                })
                .join('') +
              `<tr class="tot"><td colspan="3">Resultado do período</td><td class="r b ${res >= 0 ? 'pos' : 'neg'}">${signed(res)}</td></tr>`
            : '<tr><td colspan="4" class="mut">Sem movimentações.</td></tr>'
        }</tbody></table></section>`
      : '';
    const kpi = (l, v, cls, d) =>
      `<div class="kpi"><small>${l}</small><div class="v ${cls}">${v}</div><div class="d">${d || '&nbsp;'}</div></div>`;
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório ${esc(per)}</title><style>
@page{size:A4;margin:14mm 14mm 16mm}
@page{@bottom-right{content:"Página " counter(page) " de " counter(pages);font-size:0.6875rem;color:#919db5}}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:11.5px/1.45 Helvetica,Arial,sans-serif;color:#000000;margin:0}
.mut{color:#828ea6}.sm{font-size:0.6875rem}.pos{color:#047857}.neg{color:#be123c}.b{font-weight:700}.r{text-align:right;white-space:nowrap}
.head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;padding-bottom:14px;border-bottom:2px solid #000000}
.brand{display:flex;gap:12px;align-items:center}
.logo{width:40px;height:40px;border-radius:10px;background:#000000;color:#f5d58a;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;overflow:hidden;flex-shrink:0}
h1{font-size:21px;margin:0;letter-spacing:-.02em;line-height:1.15}
.who{text-align:right;font-size:0.6875rem;color:#828ea6;line-height:1.5}.who b{color:#000000;font-size:0.6875rem}
.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px}
.kpi{padding:10px 12px;background:#f9fcff;border:1px solid #edf0f5;border-radius:9px}
.kpi small{display:block;color:#828ea6;text-transform:uppercase;font-size:8px;letter-spacing:.08em;font-weight:700}
.kpi .v{font-size:16px;font-weight:700;margin-top:3px;letter-spacing:-.01em;white-space:nowrap}.kpi .d{font-size:0.6875rem;margin-top:3px}
.ins{margin:10px 2px 0;font-size:10.5px;color:#828ea6}
section{margin-top:20px}
h2{font-size:0.6875rem;margin:0 0 9px;text-transform:uppercase;letter-spacing:.09em;color:#000000;display:flex;align-items:center;gap:8px;page-break-after:avoid}
h2:before{content:"";width:3px;height:11px;background:rgb(var(--g5));border-radius:2px}
h3{font-size:0.6875rem;margin:0 0 6px;color:#828ea6;font-weight:700;text-transform:uppercase;letter-spacing:.05em}
.legend{margin-left:auto;font-size:0.6875rem;text-transform:none;letter-spacing:0;font-weight:400;color:#828ea6}.legend i{display:inline-block;width:8px;height:8px;border-radius:2px;margin:0 3px 0 10px}
table.t{width:100%;border-collapse:collapse}.t td,.t th{padding:5px 4px;border-bottom:1px solid #f3f6fb;text-align:left;vertical-align:top}
.t th{font-size:8.5px;color:#919db5;text-transform:uppercase;letter-spacing:.06em;border-bottom:1px solid #e4eaf2}.t thead{display:table-header-group}
.t tr.tot td{border-top:1px solid #d0d6de;border-bottom:0;font-weight:700;padding-top:7px}
.dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px}
.grid2{display:flex;gap:28px;align-items:flex-start}.grid2>div{flex:1;min-width:0}
.bar{margin-bottom:7px}.bl{display:flex;justify-content:space-between;gap:8px;font-size:10.5px;margin-bottom:3px}.bl em{font-style:normal;color:#919db5;font-size:9.5px}
.bt{height:5px;background:#f3f6fb;border-radius:3px;overflow:hidden}.bt i{display:block;height:100%;border-radius:3px}
tr,.bar{page-break-inside:avoid}.break{page-break-before:always}
.foot{margin-top:24px;padding-top:8px;border-top:1px solid #e4eaf2;font-size:0.6875rem;color:#919db5;display:flex;justify-content:space-between}
@media screen{html{background:#fff}body{width:794px;margin:0 auto;padding:0 53px}}
</style></head><body>
<div class="head"><div class="brand"><div class="logo">${logo}</div><div><h1>Relatório financeiro</h1><div class="mut">${esc(per)} · ${esc(sub)}</div></div></div><div class="who"><b>${esc(nome)}</b><br>Gerado em ${formatDate(localToday())}</div></div>
<div class="cards">${kpi('Entradas', money(inc), 'pos', op.c ? delta(inc, pInc, false) : '')}${kpi('Gastos', money(exp), 'neg', op.c ? delta(exp, pExp, true) : '')}${kpi('Resultado', signed(res), res >= 0 ? 'pos' : 'neg', op.c ? '<span class="mut">anterior: ' + signed(pInc - pExp) + '</span>' : '')}${kpi('Taxa de poupança', rate, '', '')}</div>
<div class="ins">${insight}</div>
${secFlow}${secCats}${secTop}${secAcc}${secList}
<div class="foot"><span>${esc(nome)} · ${esc(sub)}</span><span>${esc(per)}</span></div></body></html>`;
  };
})();
