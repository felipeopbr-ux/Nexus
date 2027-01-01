function totals() {
  var f = D(),
    c = cash(today()),
    g = piggy(),
    k = cryptoTotals().vb;
  var b = f.assets.reduce(function (s, a) {
      return s + N(a.value);
    }, 0),
    p = f.debts.reduce(function (s, d) {
      return s + N(d.balance);
    }, 0);
  return { c: c, g: g, k: k, b: b, p: p, a: c + g + k + b, l: c + g + k + b - p };
}
function take() {
  var f = D(),
    t = totals(),
    k = today(),
    o = f.nw[k],
    r = function (v) {
      return Math.round(v * 100) / 100;
    };
  var n = { c: r(t.c), g: r(t.g), k: r(t.k), b: r(t.b), p: r(t.p) };
  if (
    o &&
    ['c', 'g', 'k', 'b', 'p'].every(function (x) {
      return o[x] === n[x];
    })
  )
    return;
  f.nw[k] = n;

  save();
}
function series(months) {
  var f = D(),
    keys = Object.keys(f.nw).sort(),
    pts = [],
    first = keys[0] || today();
  var ds = flows()
    .map(function (t) {
      return t.date;
    })
    .concat(
      (appState.piggyLogs || []).map(function (l) {
        return l.date;
      })
    )
    .filter(Boolean)
    .sort();
  if (ds.length) {
    var now = new Date(),
      minM = now.getFullYear() * 12 + now.getMonth() - 35,
      idx = Math.max(+ds[0].slice(0, 4) * 12 + (+ds[0].slice(5, 7) - 1), minM);
    for (; ; idx++) {
      var e = iso(new Date(Math.floor(idx / 12), (idx % 12) + 1, 0));
      if (e >= first || e >= today()) break;
      pts.push({ d: e, v: cash(e) + piggy(e), rec: 1 });
    }
  }
  keys.forEach(function (k) {
    var s = f.nw[k];
    pts.push({ d: k, v: N(s.c) + N(s.g) + N(s.k) + N(s.b) - N(s.p) });
  });
  if (months) {
    var lim = iso(new Date(new Date().getFullYear(), new Date().getMonth() - months, new Date().getDate()));
    pts = pts.filter(function (p) {
      return p.d >= lim;
    });
  }
  return pts;
}
