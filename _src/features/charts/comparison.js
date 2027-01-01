window.renderBarChart = function () {
  const cv = $('barChartCanvas');
  if (!cv) return;
  const g = setup(cv);
  if (!g) return;
  const { ctx, w, h } = g;
  const year = Number($('filterYear').value),
    selM = $('filterMonth').value;
  const data = Array.from({ length: 12 }, () => ({ i: 0, e: 0 }));
  appState.transactions.forEach((t) => {
    if (!t.date || (t.type !== 'income' && t.type !== 'expense') || +t.date.slice(0, 4) !== year) return;
    const m = +t.date.slice(5, 7) - 1;
    if (m < 0 || m > 11) return;
    data[m][t.type === 'income' ? 'i' : 'e'] += Number(t.amount) || 0;
  });
  const months = window.i18nMonthsShort ? i18nMonthsShort() : SH;
  const any = data.some((d) => d.i || d.e),
    mx = niceMax(Math.max(...data.map((d) => Math.max(d.i, d.e)), 0));
  const ticks = [0, 1, 2, 3, 4].map((k) => (mx * k) / 4);
  ctx.font = '10px "Plus Jakarta Sans",system-ui,sans-serif';
  const L = Math.ceil(Math.max(...ticks.map((v) => ctx.measureText(compact(v)).width))) + 14,
    R = 6,
    T = 8,
    B = 24;
  const pw = w - L - R,
    ph = h - T - B,
    gw = pw / 12,
    bw = Math.max(4, Math.min(20, gw * 0.3)),
    base = T + ph;
  const hov = cv._hover == null ? -1 : cv._hover;
  gridY(ctx, L, w, R, base, ph, ticks, compact);
  data.forEach((d, i) => {
    const cx = L + gw * i + gw / 2,
      sel = selM !== 'all' && +selM === i;
    if (i === hov) {
      ctx.fillStyle = tc('text', 0.07);
      ctx.fillRect(cx - gw / 2 + 2, T, gw - 4, ph);
    } else if (sel) {
      ctx.fillStyle = gold(0.09);
      ctx.fillRect(cx - gw / 2 + 2, T, gw - 4, ph);
    }
    const hi = (d.i / mx) * ph,
      he = (d.e / mx) * ph;
    ctx.fillStyle = tc('in');
    topRound(ctx, cx - bw - 1, base - hi, bw, hi, 4);
    ctx.fillStyle = tc('out');
    topRound(ctx, cx + 1, base - he, bw, he, 4);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = sel ? gold() : i === hov ? tc('text') : chartLabel();
    ctx.font = (sel ? '700 ' : '500 ') + '10px "Plus Jakarta Sans",system-ui,sans-serif';
    ctx.fillText(months[i], cx, h - 8);
  });
  if (!any) {
    ctx.fillStyle = chartLabel();
    ctx.font = '12px "Plus Jakarta Sans",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Sem movimentações em ' + year, L + pw / 2, T + ph / 2);
  }
  const act = data.filter((d) => d.e > 0);
  if (act.length > 1) {
    const avg = act.reduce((s, d) => s + d.e, 0) / act.length,
      ya = base - (avg / mx) * ph;
    ctx.strokeStyle = tc('out', 0.55);
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(L, ya);
    ctx.lineTo(w - R, ya);
    ctx.stroke();
    ctx.setLineDash([]);
    {
      const tx = 'média ' + compact(avg);
      ctx.font = '600 9px "Plus Jakarta Sans",system-ui,sans-serif';
      const tw = ctx.measureText(tx).width + 10,
        ry = Math.max(T, ya - 18);
      ctx.fillStyle = tc('card');
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(L + 4, ry, tw, 15, 7);
      else ctx.rect(L + 4, ry, tw, 15);
      ctx.fill();
      ctx.strokeStyle = tc('out', 0.5);
      ctx.setLineDash([]);
      ctx.stroke();
      ctx.fillStyle = tc('out');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(tx, L + 9, ry + 8);
    }
  }
  cv.setAttribute('role', 'img');
  cv.setAttribute(
    'aria-label',
    'Fluxo de caixa de ' +
      year +
      ': entradas ' +
      money(data.reduce((s, d) => s + d.i, 0)) +
      ', gastos ' +
      money(data.reduce((s, d) => s + d.e, 0))
  );
  cv._geo = { L, gw, data, months, year };
  if (!cv._wired) {
    cv._wired = 1;
    cv.style.cursor = 'pointer';
    const idx = (e) => {
      const gm = cv._geo;
      if (!gm) return -1;
      const i = Math.floor((pos(cv, e).x - gm.L) / gm.gw);
      return i >= 0 && i < 12 ? i : -1;
    };
    const mv = (e) => {
      const i = idx(e);
      if (i !== (cv._hover == null ? -1 : cv._hover)) {
        cv._hover = i < 0 ? null : i;
        window.renderBarChart();
      }
      if (i < 0) return hideTip(cv);
      const gm = cv._geo,
        d = gm.data[i],
        net = d.i - d.e,
        p = pos(cv, e);
      showTip(
        cv,
        `<div class="t">${MN[i]} ${gm.year}</div><div class="r"><span><i style="background:var(--chart-in)"></i>Entradas</span><b>${esc(money(d.i))}</b></div><div class="r"><span><i style="background:var(--chart-out)"></i>Gastos</span><b>${esc(money(d.e))}</b></div><div class="r"><span><i style="background:${gold()}"></i>Resultado</span><b style="color:${net >= 0 ? 'var(--chart-in)' : 'var(--chart-out)'}">${net < 0 ? '- ' : ''}${esc(money(Math.abs(net)))}</b></div>`,
        p.x,
        p.y
      );
    };
    cv.addEventListener('pointermove', mv);
    cv.addEventListener('pointerdown', mv);
    cv.addEventListener('pointerleave', () => {
      cv._hover = null;
      hideTip(cv);
      window.renderBarChart();
    });
    cv.addEventListener('click', (e) => {
      const i = idx(e);
      if (i < 0) return;
      const f = $('filterMonth');
      f.value = f.value === String(i) ? 'all' : String(i);
      try {
        updateDashboard();
      } catch (_) {}
    });
  }
};
