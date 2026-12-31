(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, '0');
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
  const SH = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const rgbv = (k) =>
    getComputedStyle(document.documentElement)
      .getPropertyValue('--c-' + k)
      .trim()
      .split(/\s+/)
      .join(',');
  const tc = (k, a) => (a == null ? `rgb(${rgbv(k)})` : `rgba(${rgbv(k)},${a})`);
  const goldv = () =>
    getComputedStyle(document.documentElement).getPropertyValue('--g5').trim().split(/\s+/).join(',');
  const gold = (a) => (a == null ? `rgb(${goldv()})` : `rgba(${goldv()},${a})`);
  const loc = () => (window.__locale ? __locale() : 'pt-BR');
  const compact = (v) => {
    try {
      return new Intl.NumberFormat(loc(), { notation: 'compact', maximumFractionDigits: 1 }).format(v);
    } catch (_) {
      return String(Math.round(v));
    }
  };
  const money = (v) => formatCurr(v);
  const niceMax = (v) => {
    if (!(v > 0)) return 400;
    const s = v / 4,
      p = Math.pow(10, Math.floor(Math.log10(s))),
      n = s / p,
      q = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => x >= n - 1e-9);
    return q * p * 4;
  };

  function setup(cv) {
    const p = cv.parentElement;
    if (!p) return null;
    const w = p.clientWidth,
      h = p.clientHeight;
    if (w < 40 || h < 40) return null;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * d);
    cv.height = Math.round(h * d);
    const ctx = cv.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }
  function topRound(ctx, x, y, w, h, r) {
    if (h < 0.5) return;
    r = Math.min(r, w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }
  function tipEl(cv) {
    let t = cv.parentElement.querySelector('.ch-tip');
    if (!t) {
      t = document.createElement('div');
      t.className = 'ch-tip';
      cv.parentElement.appendChild(t);
    }
    return t;
  }
  function showTip(cv, html, x, y) {
    const t = tipEl(cv);
    t.innerHTML = html;
    t.style.display = 'block';
    const pw = cv.parentElement.clientWidth,
      ph = cv.parentElement.clientHeight,
      tw = t.offsetWidth,
      th = t.offsetHeight;
    let l = x + 14;
    if (l + tw > pw - 4) l = x - tw - 14;
    if (l < 4) l = 4;
    t.style.left = l + 'px';
    t.style.top = Math.max(4, Math.min(y - th / 2, ph - th - 4)) + 'px';
  }
  function hideTip(cv) {
    const t = cv.parentElement && cv.parentElement.querySelector('.ch-tip');
    if (t) t.style.display = 'none';
  }
  const pos = (cv, e) => {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  function gridY(ctx, L, w, R, base, ph, ticks, fmt) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '10px "Plus Jakarta Sans",system-ui,sans-serif';
    ticks.forEach((v, k) => {
      const y = base - (ph * k) / (ticks.length - 1);
      ctx.strokeStyle = k === 0 ? tc('border') : tc('border', 0.55);
      ctx.lineWidth = 1;
      ctx.setLineDash(k === 0 ? [] : [3, 4]);
      ctx.beginPath();
      ctx.moveTo(L, Math.round(y) + 0.5);
      ctx.lineTo(w - R, Math.round(y) + 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = tc('text', 0.45);
      ctx.fillText(fmt(v), L - 8, y);
    });
  }
  function donut(cv, segs, o) {
    o = o || {};
    const g = setup(cv);
    if (!g) return;
    const { ctx, w, h } = g;
    const total = segs.reduce((s, x) => s + x.value, 0);
    const R = Math.min(w, h) / 2 - 8,
      lw = Math.max(12, R * 0.26),
      r = R - lw / 2 - 3,
      cx = w / 2,
      cy = h / 2;
    cv._geo = { cx, cy, R, ri: R - lw, ranges: [] };
    if (total <= 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = tc('border');
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.fillStyle = tc('text', 0.5);
      ctx.font = '12px "Plus Jakarta Sans",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.empty || 'Sem dados', cx, cy);
      return;
    }
    const hov = cv._hover == null ? -1 : cv._hover,
      gap = segs.length > 1 ? 0.04 : 0;
    let cum = 0;
    segs.forEach((s, i) => {
      const sw = (s.value / total) * Math.PI * 2,
        a0 = -Math.PI / 2 + cum + gap / 2,
        a1 = -Math.PI / 2 + cum + sw - gap / 2;
      cv._geo.ranges.push([cum, cum + sw]);
      cum += sw;
      if (a1 <= a0) return;
      ctx.beginPath();
      ctx.arc(cx, cy, r + (i === hov ? 2 : 0), a0, a1);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = hov < 0 || i === hov ? 1 : 0.3;
      ctx.lineWidth = lw + (i === hov ? 6 : 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
    const sel = hov >= 0 ? segs[hov] : null,
      inner = (R - lw) * 2 - 14;
    const fit = (txt, size, weight) => {
      let s = size;
      ctx.font = `${weight} ${s}px "Plus Jakarta Sans",system-ui,sans-serif`;
      while (s > 9 && ctx.measureText(txt).width > inner) {
        s--;
        ctx.font = `${weight} ${s}px "Plus Jakarta Sans",system-ui,sans-serif`;
      }
    };
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const top = sel ? sel.label : o.title || 'Total';
    fit(top, 11, 500);
    ctx.fillStyle = tc('text', 0.55);
    ctx.fillText(top, cx, cy - 14);
    const val = money(sel ? sel.value : total);
    fit(val, 17, 700);
    ctx.fillStyle = tc('text');
    ctx.fillText(val, cx, cy + 3);
    const sub = sel ? Math.round((sel.value / total) * 100) + '% do total' : o.sub || '';
    fit(sub, 10, 400);
    ctx.fillStyle = tc('text', 0.5);
    ctx.fillText(sub, cx, cy + 20);
  }
  function wireDonut(cv) {
    if (cv._wired) return;
    cv._wired = 1;
    const mv = (e) => {
      const gm = cv._geo;
      if (!gm || !gm.ranges.length) return;
      const p = pos(cv, e),
        dx = p.x - gm.cx,
        dy = p.y - gm.cy,
        dist = Math.hypot(dx, dy);
      let idx = null;
      if (dist >= gm.ri - 6 && dist <= gm.R + 6) {
        const a = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
        const k = gm.ranges.findIndex((rg) => a >= rg[0] && a < rg[1]);
        idx = k < 0 ? null : k;
      }
      if (idx !== cv._hover) {
        cv._hover = idx;
        cv._redraw && cv._redraw();
      }
    };
    cv.addEventListener('pointermove', mv);
    cv.addEventListener('pointerdown', mv);
    cv.addEventListener('pointerleave', () => {
      if (cv._hover != null) {
        cv._hover = null;
        cv._redraw && cv._redraw();
      }
    });
  }
  window.ffDonutHover = function (id, i) {
    const cv = $(id);
    if (cv) {
      cv._hover = i;
      cv._redraw && cv._redraw();
    }
  };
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
      let gr = ctx.createLinearGradient(0, base - hi, 0, base);
      gr.addColorStop(0, tc('in'));
      gr.addColorStop(1, tc('in', 0.74));
      ctx.fillStyle = gr;
      topRound(ctx, cx - bw - 1, base - hi, bw, hi, 4);
      gr = ctx.createLinearGradient(0, base - he, 0, base);
      gr.addColorStop(0, tc('out'));
      gr.addColorStop(1, tc('out', 0.74));
      ctx.fillStyle = gr;
      topRound(ctx, cx + 1, base - he, bw, he, 4);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = sel ? gold() : tc('text', i === hov ? 0.9 : 0.5);
      ctx.font = (sel ? '700 ' : '500 ') + '10px "Plus Jakarta Sans",system-ui,sans-serif';
      ctx.fillText(months[i], cx, h - 8);
    });
    if (!any) {
      ctx.fillStyle = tc('text', 0.45);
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
        ctx.roundRect ? ctx.roundRect(L + 4, ry, tw, 15, 7) : ctx.rect(L + 4, ry, tw, 15);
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
  window.renderDonutChart = function (filtered) {
    const cv = $('donutChartCanvas');
    if (!cv) return;
    const tot = {};
    (filtered || []).forEach((t) => {
      if (t.type !== 'expense') return;
      const k = t.category || 'Outros';
      tot[k] = (tot[k] || 0) + (Number(t.amount) || 0);
    });
    let rows = Object.entries(tot).sort((a, b) => b[1] - a[1]);
    if (rows.length > 7) {
      const rest = rows.slice(6).reduce((s, r) => s + r[1], 0);
      rows = rows.slice(0, 6).concat([['Demais', rest]]);
    }
    const segs = rows.map(([k, v]) => ({
      label: k,
      value: v,
      key: k,
      color: k === 'Demais' ? '#828ea6' : catColor(k, 'expense')
    }));
    const total = segs.reduce((s, x) => s + x.value, 0),
      lg = $('donutLegend');
    if (lg)
      lg.innerHTML = segs
        .map((s, i) => {
          const m = s.key === 'Demais' ? ['solid', 'ellipsis'] : catMeta(s.key, 'expense');
          return `<div class="ff-leg" onmouseenter="ffDonutHover('donutChartCanvas',${i})" onmouseleave="ffDonutHover('donutChartCanvas',null)" onclick="ffDonutHover('donutChartCanvas',${i})" title="${esc(s.label)}: ${esc(money(s.value))}"><span class="ff-sw" style="color:${s.color};background:${_hexA(s.color, 0.18)}"><i class="fa-${m[0]} fa-${m[1]}"></i></span><span class="ff-ln">${esc(s.label)}</span><b>${Math.round((s.value / total) * 100)}%</b></div>`;
        })
        .join('');
    cv._hover = null;
    cv._redraw = () =>
      donut(cv, segs, {
        title: 'Total gasto',
        sub: segs.length + (segs.length === 1 ? ' categoria' : ' categorias'),
        empty: window.__t ? __t('Sem gastos') : 'Sem gastos'
      });
    cv._redraw();
    wireDonut(cv);
    cv.setAttribute('role', 'img');
    cv.setAttribute(
      'aria-label',
      total > 0
        ? 'Gastos por categoria, total ' + money(total) + '. Maior: ' + segs[0].label
        : 'Sem gastos no período'
    );
  };
  function line(cv, pts) {
    const g = setup(cv);
    if (!g) return;
    const { ctx, w, h } = g;
    const vals = pts.map((p) => p.value);
    let lo = Math.min(0, ...vals),
      hi = Math.max(0, ...vals);
    if (hi === lo) hi = lo + 100;
    const pv = (hi - lo) * 0.12;
    hi += pv;
    if (lo < 0) lo -= pv;
    const ticks = [0, 1, 2, 3].map((k) => lo + ((hi - lo) * k) / 3);
    ctx.font = '10px "Plus Jakarta Sans",system-ui,sans-serif';
    const L = Math.ceil(Math.max(...ticks.map((v) => ctx.measureText(compact(v)).width))) + 14,
      R = 16,
      T = 10,
      B = 24,
      pw = w - L - R,
      ph = h - T - B,
      base = T + ph;
    const X = (i) => L + (pts.length === 1 ? pw / 2 : (pw * i) / (pts.length - 1)),
      Y = (v) => T + ph - ((v - lo) / (hi - lo)) * ph;
    gridY(ctx, L, w, R, base, ph, ticks, compact);
    if (lo < 0) {
      ctx.strokeStyle = tc('text', 0.3);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(L, Math.round(Y(0)) + 0.5);
      ctx.lineTo(w - R, Math.round(Y(0)) + 0.5);
      ctx.stroke();
    }
    const hov = cv._hover == null ? -1 : cv._hover;
    const gr = ctx.createLinearGradient(0, T, 0, base);
    gr.addColorStop(0, gold(0.35));
    gr.addColorStop(1, gold(0));
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p.value)) : ctx.moveTo(X(i), Y(p.value))));
    ctx.lineTo(X(pts.length - 1), Y(Math.max(lo, 0)));
    ctx.lineTo(X(0), Y(Math.max(lo, 0)));
    ctx.closePath();
    ctx.fillStyle = gr;
    ctx.fill();
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p.value)) : ctx.moveTo(X(i), Y(p.value))));
    ctx.strokeStyle = gold();
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    if (hov >= 0) {
      ctx.strokeStyle = tc('text', 0.2);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(hov), T);
      ctx.lineTo(X(hov), base);
      ctx.stroke();
    }
    ctx.font = '500 10px "Plus Jakarta Sans",system-ui,sans-serif';
    const maxLabel = pts.reduce((size, p) => Math.max(size, ctx.measureText(p.label).width), 0);
    const step = Math.max(1, Math.ceil((maxLabel + 10) / Math.max(1, X(1) - X(0))));
    pts.forEach((p, i) => {
      const big = i === pts.length - 1 || i === hov;
      ctx.beginPath();
      ctx.arc(X(i), Y(p.value), big ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = tc('card');
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = gold();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = tc('text', i === hov ? 0.9 : 0.5);
      if (i % step === (pts.length - 1) % step) ctx.fillText(p.label, X(i), h - 8);
    });
    cv._geo = { X, pts, n: pts.length };
    if (!cv._wired) {
      cv._wired = 1;
      const mv = (e) => {
        const gm = cv._geo;
        if (!gm) return;
        const p = pos(cv, e);
        let best = 0,
          bd = 1e9;
        gm.pts.forEach((_, i) => {
          const d = Math.abs(gm.X(i) - p.x);
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        if (best !== cv._hover) {
          cv._hover = best;
          cv._redraw && cv._redraw();
        }
        const cur = gm.pts[best],
          prev = gm.pts[best - 1],
          dl = prev ? cur.value - prev.value : null;
        showTip(
          cv,
          `<div class="t">${esc(cur.full || cur.label)}</div><div class="r"><span>Saldo nas contas</span><b>${esc(money(cur.value))}</b></div>${dl == null ? '' : `<div class="r"><span>Variação</span><b style="color:${dl >= 0 ? 'var(--chart-in)' : 'var(--chart-out)'}">${dl < 0 ? '- ' : '+ '}${esc(money(Math.abs(dl)))}</b></div>`}`,
          gm.X(best),
          p.y
        );
      };
      cv.addEventListener('pointermove', mv);
      cv.addEventListener('pointerdown', mv);
      cv.addEventListener('pointerleave', () => {
        cv._hover = null;
        hideTip(cv);
        cv._redraw && cv._redraw();
      });
    }
  }
  function per() {
    const m = $('filterMonth').value,
      y = Number($('filterYear').value);
    return {
      m,
      y,
      label: m === 'all' ? 'Ano ' + y : MN[+m] + ' de ' + y,
      test: (d) => !!d && +String(d).slice(0, 4) === y && (m === 'all' || +String(d).slice(5, 7) - 1 === +m)
    };
  }
  function balAt(a, endISO) {
    let b = accBalance(a);
    appState.transactions.forEach((t) => {
      if (t.account === a.id && t.date > endISO) b -= t.type === 'income' ? t.amount : -t.amount;
    });
    (appState.transfers || []).forEach((f) => {
      if (f.date > endISO) {
        if (f.to === a.id) b -= f.amount;
        if (f.from === a.id) b += f.amount;
      }
    });
    return b;
  }
  function evoPts() {
    const A = appState.accounts || [],
      now = new Date(),
      pts = [];
    for (let k = 5; k >= 0; k--) {
      const d = new Date(now.getFullYear(), now.getMonth() - k, 1),
        end = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())}`;
      pts.push({
        label:
          SH[d.getMonth()] +
          (d.getFullYear() !== now.getFullYear() ? '/' + String(d.getFullYear()).slice(2) : ''),
        full: MN[d.getMonth()] + ' de ' + d.getFullYear(),
        value: A.reduce((s, a) => s + (k === 0 ? accBalance(a) : balAt(a, end)), 0)
      });
    }
    return pts;
  }
  const tile = (ic, label, val, sub, cls) =>
    `<div class="ac-tile ${cls || ''}"><div class="ac-lbl"><span>${label}</span><span class="ac-ico"><i class="fa-solid ${ic}"></i></span></div><div class="ac-big acc-val">${val}</div><div class="ac-sub">${sub}</div></div>`;
  const signed = (v) => (v < 0 ? '- ' : '') + money(Math.abs(v));
  window.accSelect = function (id) {
    window._accSel = id;
    renderAccounts();
  };
  window.acPick = function (n) {
    $('acName').value = n;
    const c = BANKS[n];
    if (c) $('acColor').value = c;
    $('acInit').focus();
  };
  window.editAccountMeta = function (i) {
    const a = appState.accounts[i];
    if (!a) return;
    closeTxEdit();
    const m = document.createElement('div');
    m.id = 'txEditModal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.className = 'fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm';
    m.innerHTML = `<form class="bg-dark-card border border-dark-border rounded-2xl p-6 w-full max-w-sm space-y-3"><div class="flex items-center gap-3">${logoHTML(a)}<h3 class="font-bold text-white">Editar conta</h3></div><input id="eaName" required maxlength="30" class="${IN}" value="${esc(a.name)}" placeholder="Nome da conta"><div class="flex items-center gap-3 text-xs text-gray-400"><span>Cor</span><input id="eaColor" type="color" value="${esc(a.color)}" aria-label="Cor" class="w-12 h-9 p-0.5 bg-dark-bg border border-dark-border rounded-lg cursor-pointer"></div><div class="flex justify-end gap-2"><button type="button" onclick="closeTxEdit()" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button class="${BTN}">Salvar</button></div></form>`;
    m.querySelector('form').onsubmit = (ev) => {
      ev.preventDefault();
      const n = $('eaName').value.trim();
      if (!n) return;
      a.name = n;
      a.color = $('eaColor').value;
      saveData();
      closeTxEdit();
      fillAccSelects();
      renderAccounts();
      refreshAll();
      showToast('Conta atualizada!');
    };
    document.body.appendChild(m);
    $('eaName').focus();
  };
  window.renderAccounts = function () {
    const el = $('accBody');
    if (!el) return;
    const A = appState.accounts || [],
      T = appState.transactions || [],
      F = appState.transfers || [],
      P = per();
    const bal = A.map((a) => accBalance(a)),
      total = bal.reduce((s, v) => s + v, 0);
    const piggy = (appState.piggybanks || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const st = A.map((a) => {
      let i = 0,
        e = 0,
        n = 0,
        last = '';
      T.forEach((t) => {
        if (t.account !== a.id) return;
        if (!last || t.date > last) last = t.date;
        if (P.test(t.date)) {
          n++;
          if (t.type === 'income') i += t.amount;
          else e += t.amount;
        }
      });
      return { i, e, n, last };
    });
    const pi = st.reduce((s, x) => s + x.i, 0),
      pe = st.reduce((s, x) => s + x.e, 0);
    const posSum = bal.reduce((s, v) => s + Math.max(0, v), 0),
      neg = bal.filter((v) => v < 0).length;
    const nm = (id) =>
      String(id).startsWith('pg:')
        ? 'Cofrinho: ' + ((appState.piggybanks.find((p) => 'pg:' + p.id === id) || {}).name || 'removido')
        : (A.find((a) => a.id === id) || { name: 'Conta removida' }).name;
    let sel = A.findIndex((a) => a.id === window._accSel);
    if (sel < 0 && A.length) {
      sel = 0;
      window._accSel = A[0].id;
    }
    const orphan = T.filter((t) => !t.account).length;
    const opts = A.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('');
    const rs = pi - pe;
    const hero = `<div class="ac-hero"><div class="ac-hero-top"><div><div class="ac-hero-l">Patrimônio total</div><div class="ac-hero-v acc-val">${money(total + piggy)}</div><div class="ac-hero-s">${A.length} ${A.length === 1 ? 'conta' : 'contas'}${neg ? ' · ' + neg + (neg > 1 ? ' negativas' : ' negativa') : ''} · ${esc(P.label)}</div></div><div class="ac-hero-act"><button type="button" onclick="acGo()"><i class="fa-solid fa-plus"></i>Nova conta</button><button type="button" onclick="acGo(true)"><i class="fa-solid fa-right-left"></i>Transferir</button></div></div><div class="ac-hero-chips"><span class="${rs >= 0 ? 'up' : 'dn'}"><i class="fa-solid fa-arrow-trend-${rs >= 0 ? 'up' : 'down'}"></i>Resultado do período <b class="acc-val">${signed(rs)}</b></span></div></div>`;
    const tiles = `<div class="ac-tiles">
${tile('fa-building-columns', 'Total nas contas', money(total), A.length + (A.length === 1 ? ' conta' : ' contas') + (neg ? ` · <span class="ac-neg">${neg} negativa${neg > 1 ? 's' : ''}</span>` : ''))}
${tile('fa-piggy-bank', 'Em cofrinhos', money(piggy), 'Guardado / reservado')}
${tile('fa-arrow-down', 'Entradas', `<span class="ac-pos">+${money(pi)}</span>`, esc(P.label))}
${tile('fa-arrow-up', 'Gastos', `<span class="ac-neg">−${money(pe)}</span>`, esc(P.label))}
</div>`;
    const dsegs = A.map((a, i) => ({ label: a.name, value: Math.max(0, bal[i]), color: a.color })).filter(
      (s) => s.value > 0
    );
    if (piggy > 0) dsegs.push({ label: 'Cofrinhos', value: piggy, color: '#14B8A6' });
    const dtotal = dsegs.reduce((s, x) => s + x.value, 0);
    const legend = dsegs.length
      ? dsegs
          .map(
            (s, i) =>
              `<div class="ac-lg" style="--w:${Math.round((s.value / dtotal) * 100)}%;--c:${esc(s.color)}" onmouseenter="ffDonutHover('acDonut',${i})" onmouseleave="ffDonutHover('acDonut',null)"><span class="ac-dot" style="background:${esc(s.color)}"></span><span class="ac-ln">${esc(s.label)}</span><span class="v acc-val">${money(s.value)}</span><b>${Math.round((s.value / dtotal) * 100)}%</b></div>`
          )
          .join('')
      : '<div class="ac-empty">Sem saldo positivo para distribuir.</div>';
    const charts = `<div class="ac-row2">
<div class="ac-panel"><div class="ac-head"><div><div class="ac-h">Evolução do saldo nas contas</div><div class="ac-hs">Saldo ao fim de cada mês · últimos 6 meses</div></div></div><div class="ac-chart"><canvas id="acLine"></canvas></div></div>
<div class="ac-panel"><div class="ac-head"><div><div class="ac-h">Distribuição do patrimônio</div><div class="ac-hs">Onde está o seu dinheiro</div></div></div><div class="ac-donutwrap"><div class="ac-donut"><canvas id="acDonut"></canvas></div><div>${legend}</div></div></div>
</div>`;
    const cards = A.length
      ? `<div class="ac-cards">${A.map((a, i) => {
          const b = bal[i],
            s = st[i],
            share = posSum > 0 ? (Math.max(0, b) / posSum) * 100 : 0;
          return `<div class="ac-card ${i === sel ? 'sel' : ''}" style="--ac:${esc(a.color)}" onclick="accSelect('${esc(a.id)}')">
<div class="ac-top"><div class="ac-who">${logoHTML(a, 44)}<div style="min-width:0"><div class="ac-name"><button type="button" aria-pressed="${i === sel}" aria-label="Ver extrato de ${esc(a.name)}">${esc(a.name)}</button></div><div class="ac-meta">${s.last ? 'Último lançamento ' + formatDate(s.last) : 'Sem lançamentos'}</div></div></div>
<div class="ac-acts" onclick="event.stopPropagation()"><button class="ac-ib" aria-label="Editar conta" title="Editar nome e cor" onclick="editAccountMeta(${i})"><i class="fa-solid fa-pen"></i></button><button class="ac-ib" aria-label="Trocar logo" title="Trocar logo" onclick="pickLogo(${i})"><i class="fa-solid fa-image"></i></button>${a.logo ? `<button class="ac-ib" aria-label="Remover logo" title="Remover logo" onclick="rmLogo(${i})"><i class="fa-solid fa-eraser"></i></button>` : ''}<button class="ac-ib" aria-label="Ajustar saldo" title="Ajustar saldo" onclick="adjustAccount(${i})"><i class="fa-solid fa-sliders"></i></button><button class="ac-ib d" aria-label="Excluir conta" title="Excluir conta" onclick="delAccount(${i})"><i class="fa-solid fa-trash"></i></button></div></div>
<div class="ac-bl">Saldo atual</div><div class="ac-bal acc-val ${b < 0 ? 'ac-neg' : ''}">${signed(b)}</div>
<div class="ac-share"><i style="width:${share.toFixed(1)}%"></i></div>
<div class="ac-sharel"><span>${share.toFixed(0)}% do saldo positivo</span>${b < 0 ? '<span class="ac-warn"><i class="fa-solid fa-triangle-exclamation"></i>Saldo negativo</span>' : `<span>${s.n} lanç. no período</span>`}</div>
<div class="ac-io"><div><small>Entradas</small><b class="ac-pos acc-val">+ ${money(s.i)}</b></div><div><small>Gastos</small><b class="ac-neg acc-val">− ${money(s.e)}</b></div></div>
</div>`;
        }).join('')}</div>`
      : `<div class="ac-panel"><div class="ac-empty">Adicione suas contas em Configurações › Contas e transferências para ver o saldo, o extrato e os gráficos de cada uma.</div></div>`;
    let detail = '';
    if (A.length && sel >= 0) {
      const a = A[sel],
        rows = [];
      T.forEach((t) => {
        if (t.account === a.id && P.test(t.date))
          rows.push({
            d: t.date,
            desc: t.desc,
            chip: categoryChipHTML(t.category, t.type),
            v: (t.type === 'income' ? 1 : -1) * t.amount
          });
      });
      F.forEach((f) => {
        if ((f.from === a.id || f.to === a.id) && P.test(f.date)) {
          const out = f.from === a.id;
          rows.push({
            d: f.date,
            desc:
              (out ? 'Transferência para ' + nm(f.to) : 'Transferência de ' + nm(f.from)) +
              (f.desc ? ' · ' + f.desc : ''),
            chip: '<span class="cat-chip" style="color:#0A84FF;background:rgba(10,132,255,.12);border-color:rgba(10,132,255,.3)"><i class="fa-solid fa-right-left"></i><span>Transferência</span></span>',
            v: out ? -f.amount : f.amount
          });
        }
      });
      rows.sort((x, y) => String(y.d).localeCompare(String(x.d)));
      const shown = rows.slice(0, 40);
      detail = `<div class="ac-panel"><div class="ac-head"><div class="ac-who">${logoHTML(a, 36)}<div><div class="ac-h">Extrato · ${esc(a.name)}</div><div class="ac-hs">${esc(P.label)} · ${rows.length} movimentaç${rows.length === 1 ? 'ão' : 'ões'} (muda no filtro de período do topo)</div></div></div></div>
<div class="ac-switch">${A.map((x, k) => `<button type="button" class="${k === sel ? 'on' : ''}" onclick="accSelect('${esc(x.id)}')"><i style="background:${esc(x.color)}"></i>${esc(x.name)}</button>`).join('')}</div>
<div class="ac-xsum"><div><small>Entradas</small><b class="ac-pos acc-val">+ ${money(st[sel].i)}</b></div><div><small>Gastos</small><b class="ac-neg acc-val">− ${money(st[sel].e)}</b></div><div><small>Saldo atual</small><b class="acc-val ${bal[sel] < 0 ? 'ac-neg' : ''}">${signed(bal[sel])}</b></div></div>
${rows.length ? `<div class="ac-tblwrap"><table class="ac-tbl"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="r">Valor</th></tr></thead><tbody>${shown.map((r) => `<tr><td style="white-space:nowrap;color:rgb(var(--c-text)/.5)">${formatDate(r.d)}</td><td style="color:rgb(var(--c-text))">${esc(r.desc)}</td><td>${r.chip}</td><td class="r acc-val ${r.v >= 0 ? 'ac-pos' : 'ac-neg'}">${r.v >= 0 ? '+' : '−'} ${money(Math.abs(r.v))}</td></tr>`).join('')}</tbody></table></div>${rows.length > shown.length ? `<div class="ac-hs" style="margin-top:.5rem">Mostrando os ${shown.length} mais recentes. Veja o restante no Histórico Central.</div>` : ''}` : '<div class="ac-empty">Nenhuma movimentação desta conta no período selecionado.</div>'}</div>`;
    }
    const orphanCard =
      orphan && A.length
        ? `<div class="ac-panel"><div class="ac-head" style="margin-bottom:.5rem"><div><div class="ac-h">${orphan} lançamentos sem conta</div><div class="ac-hs">Atribuir não muda o saldo que você definiu em cada conta.</div></div></div><div class="ac-form"><select id="asgAcc" class="ac-in">${opts}</select><button onclick="assignAll()" class="ac-btn">Atribuir todos</button></div></div>`
        : '';
    const chips = Object.keys(BANKS)
      .map(
        (b) =>
          `<button type="button" class="ac-chip" onclick="acPick('${b.replace(/'/g, "\\'")}')"><i style="background:${BANKS[b]}"></i>${esc(b)}</button>`
      )
      .join('');
    const tfs = [...F]
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 8)
      .map(
        (f) =>
          `<div class="ac-trf"><span class="d">${formatDate(f.date)}</span><span class="x">${esc(nm(f.from))} → ${esc(nm(f.to))}${f.desc ? ' · ' + esc(f.desc) : ''}</span><b class="acc-val">${money(f.amount)}</b><button class="ac-ib d" aria-label="Excluir transferência" onclick="delTransfer('${esc(f.id)}')"><i class="fa-solid fa-trash"></i></button></div>`
      )
      .join('');
    const PG = appState.piggybanks || [];
    const trOpts = (sel) =>
      `<optgroup label="Contas">${A.map((a) => `<option value="${esc(a.id)}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</optgroup>` +
      (PG.length
        ? `<optgroup label="Cofrinhos">${PG.map((p) => `<option value="pg:${esc(p.id)}" ${'pg:' + p.id === sel ? 'selected' : ''}>${esc(p.name)} (${esc(money(p.amount))})</option>`).join('')}</optgroup>`
        : '');
    const forms = `<div class="ac-forms" id="acForms">
<div class="ac-panel"><div class="ac-head" style="margin-bottom:.6rem"><div><div class="ac-h">Adicionar banco ou carteira</div><div class="ac-hs">Escolha um atalho ou digite o nome</div></div></div>
<div class="ac-form"><input id="acName" list="bankList" placeholder="Nome (ex: Nubank)" class="ac-in" oninput="const c=BANKS[this.value]; if(c) document.getElementById('acColor').value=c"><input id="acColor" type="color" value="#0A84FF" aria-label="Cor" class="ac-color"><input id="acInit" type="text" inputmode="decimal" placeholder="Saldo atual (R$)" class="ac-in"><button onclick="addAccount()" class="ac-btn">Adicionar</button><datalist id="bankList">${Object.keys(
      BANKS
    )
      .map((b) => `<option value="${esc(b)}">`)
      .join('')}</datalist></div>
<div class="ac-chips">${chips}</div></div>
<div class="ac-panel"><div class="ac-head" style="margin-bottom:.6rem"><div><div class="ac-h">Transferir entre contas e cofrinhos</div><div class="ac-hs">Move o saldo sem contar como gasto ou entrada</div></div></div>
${A.length < 1 || A.length + PG.length < 2 ? '<div class="ac-empty">Cadastre ao menos uma conta e mais uma conta ou cofrinho.</div>' : `<div class="ac-form"><select id="tfFrom" class="ac-in">${trOpts(A[0].id)}</select><select id="tfTo" class="ac-in">${trOpts(A.length > 1 ? A[1].id : 'pg:' + PG[0].id)}</select><input id="tfAmt" type="number" min="0.01" step="0.01" placeholder="Valor" class="ac-in"><input id="tfDate" type="date" value="${localToday()}" class="ac-in"><input id="tfDesc" placeholder="Descrição (opcional)" class="ac-in"><button onclick="addTransfer()" class="ac-btn">Transferir</button></div>${tfs ? `<div style="margin-top:.7rem">${tfs}</div>` : ''}`}</div>
</div>`;
    const sec = (t, d) => `<div class="ac-sec"><h3>${t}</h3><span>${d}</span></div>`;
    el.innerHTML =
      '<div class="fx-stack">' +
      hero +
      tiles +
      '</div>' +
      (A.length ? charts : '') +
      (A.length
        ? sec('Contas', A.length + (A.length === 1 ? ' conta' : ' contas') + ' · toque para ver o extrato')
        : '') +
      cards +
      detail +
      orphanCard +
      forms;
    el.querySelectorAll('.ac-name button').forEach((button, index) => {
      button.onclick = (event) => {
        event.stopPropagation();
        window.accSelect(A[index].id);
        const target = el.querySelector('.ac-switch .on');
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: 'center', inline: 'nearest' });
      };
    });
    const pts = evoPts();
    const lc = $('acLine');
    if (lc) {
      lc._hover = null;
      lc._redraw = () => line(lc, pts);
      lc._redraw();
    }
    const dc = $('acDonut');
    if (dc) {
      dc._hover = null;
      dc._redraw = () =>
        donut(dc, dsegs, { title: 'Patrimônio', sub: 'contas + cofrinhos', empty: 'Sem saldo' });
      dc._redraw();
      wireDonut(dc);
    }
  };
  window.acGo = function (transfer = false) {
    if ($('tab-accounts').classList.contains('hidden')) switchTab('accounts');
    const field = (transfer && $('tfFrom')) || $('acName');
    if (!field) return;
    field.focus({ preventScroll: true });
    field.closest('.ac-panel').scrollIntoView({ block: 'center', behavior: 'instant' });
    if (transfer && !$('tfFrom')) showToast('Cadastre dois destinos antes de transferir.', 'error');
  };
  window.addTransfer = function () {
    const g = (i) => $(i).value,
      amount = r2(parseFloat(g('tfAmt'))),
      from = g('tfFrom'),
      to = g('tfTo'),
      date = g('tfDate') || localToday(),
      desc = g('tfDesc').trim();
    if (!(amount > 0) || !from || !to || from === to)
      return showToast('Escolha dois destinos diferentes e um valor.', 'error');
    const pf = from.startsWith('pg:'),
      pt = to.startsWith('pg:');
    if (pf && pt) return showToast('Para mover entre cofrinhos, use a aba Cofrinhos.', 'error');
    const rec = { id: uid(), from, to, amount, date, desc };
    if (pf || pt) {
      const pid = pf ? from : to,
        p = appState.piggybanks.find((x) => 'pg:' + x.id === pid);
      if (!p) return showToast('Cofrinho não encontrado.', 'error');
      const acc = appState.accounts.find((a) => a.id === (pf ? to : from));
      if (pf && (Number(p.amount) || 0) < amount - 0.001)
        return showToast('Saldo insuficiente neste cofrinho!', 'error');
      const log = {
        id: 'pl_' + uid(),
        piggyId: p.id,
        type: pf ? 'withdraw' : 'deposit',
        amount,
        desc:
          (pf ? 'Transferência para ' : 'Transferência de ') +
          (acc ? acc.name : 'conta') +
          (desc ? ' · ' + desc : ''),
        date
      };
      p.amount = r2((Number(p.amount) || 0) + (pf ? -amount : amount));
      appState.piggyLogs = appState.piggyLogs || [];
      appState.piggyLogs.push(log);
      rec.logId = log.id;
    }
    appState.transfers.push(rec);
    saveData();
    refreshAll();
    renderAccounts();
    showToast('Transferência registrada!');
  };
  window.delTransfer = function (id) {
    const f = appState.transfers.find((x) => x.id === id);
    if (!f) return;
    const pf = String(f.from).startsWith('pg:'),
      pt = String(f.to).startsWith('pg:');
    if (pf || pt) {
      const p = appState.piggybanks.find((x) => 'pg:' + x.id === (pf ? f.from : f.to));
      if (p) {
        const delta = pf ? f.amount : -f.amount;
        if ((Number(p.amount) || 0) + delta < -0.001)
          return showToast('Não dá para desfazer: o cofrinho ficaria negativo.', 'error');
        p.amount = r2((Number(p.amount) || 0) + delta);
      }
      if (f.logId) appState.piggyLogs = (appState.piggyLogs || []).filter((l) => l.id !== f.logId);
    }
    appState.transfers = appState.transfers.filter((x) => x.id !== id);
    saveData();
    refreshAll();
    renderAccounts();
    showToast('Transferência desfeita.');
  };
  function injectDash() {
    const tab = $('tab-dashboard');
    if (!tab || $('dashBottom')) return;
    const rt = $('dashRecentTable');
    if (!rt) return;
    let recent = rt;
    while (recent && recent.parentElement !== tab) recent = recent.parentElement;
    if (!recent) return;
    const wrap = document.createElement('div');
    wrap.id = 'dashBottom';
    tab.insertBefore(wrap, recent);
    wrap.appendChild(recent);
    wrap.insertAdjacentHTML(
      'beforeend',
      `<div class="da-card"><div class="da-head"><div><div class="da-t">Minhas contas</div><div class="da-s" id="daSub">Total nas contas</div></div><button class="da-link" onclick="switchTab('accounts')">Ver contas &rarr;</button></div><div class="da-total acc-val" id="daTotal"></div><div class="da-spark"><canvas id="daSpark"></canvas></div><div id="daList" class="da-list"></div></div>`
    );
  }
  function spark(cv, pts) {
    const g = setup(cv);
    if (!g) return;
    const { ctx, w, h } = g;
    const vals = pts.map((p) => p.value);
    let lo = Math.min(...vals),
      hi = Math.max(...vals);
    if (hi === lo) {
      hi += 1;
      lo -= 1;
    }
    const X = (i) => 6 + ((w - 12) * i) / (pts.length - 1),
      Y = (v) => 6 + (h - 12) * (1 - (v - lo) / (hi - lo));
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, gold(0.35));
    gr.addColorStop(1, gold(0));
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p.value)) : ctx.moveTo(X(i), Y(p.value))));
    ctx.lineTo(X(pts.length - 1), h);
    ctx.lineTo(X(0), h);
    ctx.closePath();
    ctx.fillStyle = gr;
    ctx.fill();
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p.value)) : ctx.moveTo(X(i), Y(p.value))));
    ctx.strokeStyle = gold();
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    const l = pts.length - 1;
    ctx.beginPath();
    ctx.arc(X(l), Y(pts[l].value), 3.5, 0, Math.PI * 2);
    ctx.fillStyle = gold();
    ctx.fill();
  }
  function renderDashAccounts() {
    const list = $('daList');
    if (!list) return;
    const A = appState.accounts || [],
      bal = A.map((a) => accBalance(a)),
      total = bal.reduce((s, v) => s + v, 0);
    if (!A.length) {
      $('daTotal').textContent = '—';
      $('daSub').textContent = 'Nenhuma conta cadastrada';
      list.innerHTML = `<div class="da-empty">Cadastre seus bancos para ver o saldo de cada um aqui.<br><button class="da-link" style="margin-top:.5rem" onclick="switchTab('accounts')">Cadastrar contas &rarr;</button></div>`;
      const c = $('daSpark');
      if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height);
      return;
    }
    const pts = evoPts(),
      dl = pts[pts.length - 1].value - pts[pts.length - 2].value;
    $('daTotal').innerHTML = `<span class="${total < 0 ? 'da-neg' : ''}">${signed(total)}</span>`;
    $('daSub').innerHTML =
      `Total em ${A.length} conta${A.length > 1 ? 's' : ''} · <span class="${dl >= 0 ? 'da-pos' : 'da-neg'}">${dl >= 0 ? '▲' : '▼'} ${esc(money(Math.abs(dl)))}</span> no mês`;
    list.innerHTML = A.map(
      (a, i) =>
        `<div class="da-row" onclick="window._accSel='${esc(a.id)}';switchTab('accounts')">${logoHTML(a, 26)}<span class="da-n">${esc(a.name)}</span><b class="acc-val ${bal[i] < 0 ? 'da-neg' : ''}">${signed(bal[i])}</b></div>`
    ).join('');
    const c = $('daSpark');
    if (c) spark(c, pts);
  }
  injectDash();
  const _ud = window.updateDashboard;
  if (typeof _ud === 'function') {
    window.updateDashboard = function () {
      const r = _ud.apply(this, arguments);
      try {
        renderDashAccounts();
      } catch (e) {
        console.warn('[Contas] Falha ao atualizar o resumo do dashboard:', e);
      }
      return r;
    };
  } else {
    console.warn('[Contas] updateDashboard indisponível; resumo de contas não foi conectado.');
  }
  let rz;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      const t = $('tab-accounts');
      if (t && !t.classList.contains('hidden')) {
        for (const id of ['acLine', 'acDonut']) $(id)?._redraw?.();
      }
    }, 200);
  });
  function watch(id, fn) {
    const c = $(id);
    if (!c || !c.parentElement || !window.ResizeObserver) return;
    let t;
    new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(fn, 80);
    }).observe(c.parentElement);
  }
  window.addEventListener('load', () => {
    try {
      window.renderBarChart();
      renderAccounts();
      renderDashAccounts();
    } catch (e) {
      console.warn(e);
    }
    watch('barChartCanvas', () => window.renderBarChart());
    watch('donutChartCanvas', () => {
      const c = $('donutChartCanvas');
      if (c && c._redraw) c._redraw();
    });
    watch('daSpark', () => renderDashAccounts());
  });
})();
