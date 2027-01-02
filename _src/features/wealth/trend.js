function line(pts, zero) {
  if (pts.length < 2)
    return '<div class="nb-mut" style="padding:1rem 0;font-size:.75rem">A curva aparece a partir do segundo dia com saldo registrado.</div>';
  var W = 640,
    H = 170,
    P = 8,
    vs = pts.map(function (p) {
      return p.v;
    }),
    mn = Math.min.apply(null, zero ? vs.concat(0) : vs),
    mx = Math.max.apply(null, zero ? vs.concat(0) : vs);
  if (mx === mn) {
    mx += 1;
    mn -= 1;
  }
  const dates = pts.map((point) => Date.parse(point.d));
  const span = dates.at(-1) - dates[0];
  var x = function (i) {
      const progress = span > 0 ? (dates[i] - dates[0]) / span : i / (pts.length - 1);
      return P + progress * (W - 2 * P);
    },
    y = function (v) {
      return H - P - ((v - mn) * (H - 2 * P)) / (mx - mn);
    };
  var pt = function (i) {
    return x(i).toFixed(1) + ',' + y(pts[i].v).toFixed(1);
  };
  var split = pts.reduce(function (a, p, i) {
      return p.rec ? i : a;
    }, -1),
    solid = [],
    dash = [];
  pts.forEach(function (p, i) {
    if (i <= split + 1 && split >= 0) dash.push(pt(i));
    if (i >= split + 1) solid.push(pt(i));
  });
  var area =
    solid.join(' ') +
    ' ' +
    x(pts.length - 1).toFixed(1) +
    ',' +
    (H - P) +
    ' ' +
    x(split + 1).toFixed(1) +
    ',' +
    (H - P);
  var s =
    '<svg viewBox="0 0 ' +
    W +
    ' ' +
    H +
    '" preserveAspectRatio="none" style="width:100%;height:var(--plot-height);display:block">';
  if (zero && mn < 0)
    s +=
      '<line x1="0" x2="' +
      W +
      '" y1="' +
      y(0).toFixed(1) +
      '" y2="' +
      y(0).toFixed(1) +
      '" stroke="var(--chart-out)" stroke-dasharray="4 4" stroke-width="1" vector-effect="non-scaling-stroke"/>';
  s += '<polygon points="' + area + '" fill="var(--brand)" fill-opacity=".12"/>';
  if (dash.length > 1)
    s +=
      '<polyline points="' +
      dash.join(' ') +
      '" fill="none" stroke="var(--brand)" stroke-width="2" stroke-dasharray="5 4" stroke-opacity=".7" vector-effect="non-scaling-stroke"/>';
  s +=
    '<polyline points="' +
    solid.join(' ') +
    '" fill="none" stroke="var(--brand)" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
  return (
    s +
    '<div class="nb-mut nx-chart-range"><span>' +
    fd(pts[0].d) +
    '</span><span>mín ' +
    M(Math.min(...vs)) +
    ' · máx ' +
    M(Math.max(...vs)) +
    '</span><span>' +
    fd(pts[pts.length - 1].d) +
    '</span></div>'
  );
}
var RNG = 12;
