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
  gr.addColorStop(0, gold(0.14));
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
    ctx.fillStyle = i === hov ? tc('text') : chartLabel();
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
        cv._redraw?.();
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
      cv._redraw?.();
    });
  }
}
