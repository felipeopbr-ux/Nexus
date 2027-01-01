var bad = {};
function rateOn(d) {
  var f = D(),
    hh = (f.fxh = f.fxh || {});
  if (d >= today()) return Promise.resolve(usdbrl() || null);
  if (hh[d] > 0) return Promise.resolve(hh[d]);
  return fetch('https://api.frankfurter.app/' + d + '?from=USD&to=BRL')
    .then(function (r) {
      if (!r.ok) throw 0;
      return r.json();
    })
    .then(function (j) {
      var v = j && j.rates ? N(j.rates.BRL) : 0;
      if (v > 0) {
        hh[d] = v;
        return v;
      }
      bad[d] = 1;
      return null;
    })
    .catch(function () {
      bad[d] = 1;
      return null;
    });
}
var fixing = false;
function fixRates() {
  if (fixing) return;
  var ds = [];
  D().ops.forEach(function (o) {
    if (!o.rh && o.date && o.date < today() && !bad[o.date] && ds.indexOf(o.date) < 0) ds.push(o.date);
  });
  if (!ds.length) return;
  fixing = true;
  ds.reduce(function (p, d) {
    return p.then(function () {
      return rateOn(d);
    });
  }, Promise.resolve()).then(function () {
    var hh = D().fxh || {},
      ch = false;
    D().ops.forEach(function (o) {
      if (!o.rh && o.date && o.date < today() && hh[o.date] > 0) {
        o.rate = hh[o.date];
        o.rh = 1;
        ch = true;
      }
    });
    fixing = false;
    if (ch) {
      save();
      take();
      redraw();
    }
  });
}
function getUsd() {
  return fetch('https://api.coingecko.com/api/v3/simple/price?ids=tether&vs_currencies=usd,brl')
    .then(function (r) {
      if (!r.ok) throw 0;
      return r.json();
    })
    .then(function (j) {
      if (j.tether && N(j.tether.usd) > 0 && N(j.tether.brl) > 0) {
        D().fx = { r: N(j.tether.brl) / N(j.tether.usd), ts: Date.now() };
        save();
        return true;
      }
      return false;
    })
    .catch(function () {
      return false;
    });
}
