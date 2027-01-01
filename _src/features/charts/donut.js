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
    ctx.fillStyle = chartLabel();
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
  ctx.fillStyle = chartLabel();
  ctx.fillText(top, cx, cy - 14);
  const val = money(sel ? sel.value : total);
  fit(val, 17, 700);
  ctx.fillStyle = tc('text');
  ctx.fillText(val, cx, cy + 3);
  const sub = sel ? Math.round((sel.value / total) * 100) + '% do total' : o.sub || '';
  fit(sub, 10, 400);
  ctx.fillStyle = chartLabel();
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
      cv._redraw?.();
    }
  };
  cv.addEventListener('pointermove', mv);
  cv.addEventListener('pointerdown', mv);
  cv.addEventListener('pointerleave', () => {
    if (cv._hover != null) {
      cv._hover = null;
      cv._redraw?.();
    }
  });
}
window.ffDonutHover = function (id, i) {
  const cv = $(id);
  if (cv) {
    cv._hover = i;
    cv._redraw?.();
  }
};
