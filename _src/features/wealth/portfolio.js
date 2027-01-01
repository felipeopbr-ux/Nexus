var COINS = [
  ['BTC', 'bitcoin', 'Bitcoin'],
  ['ETH', 'ethereum', 'Ethereum'],
  ['SOL', 'solana', 'Solana'],
  ['BNB', 'binancecoin', 'BNB'],
  ['XRP', 'ripple', 'XRP'],
  ['ADA', 'cardano', 'Cardano'],
  ['DOGE', 'dogecoin', 'Dogecoin'],
  ['USDT', 'tether', 'Tether'],
  ['USDC', 'usd-coin', 'USD Coin'],
  ['LTC', 'litecoin', 'Litecoin'],
  ['AVAX', 'avalanche-2', 'Avalanche'],
  ['DOT', 'polkadot', 'Polkadot'],
  ['LINK', 'chainlink', 'Chainlink'],
  ['TRX', 'tron', 'TRON'],
  ['TON', 'the-open-network', 'Toncoin']
];
var PAL = ['#0A84FF', '#30D158', '#FF9F0A', '#BF5AF2', '#FF453A', '#64D2FF', '#FFD60A', '#FF375F'];
function usdbrl() {
  var x = D().fx;
  return x && N(x.r) > 0 ? N(x.r) : 0;
}
function pos() {
  var m = {};
  D()
    .ops.slice()
    .sort(function (a, b) {
      return String(a.date).localeCompare(String(b.date));
    })
    .forEach(function (o) {
      var c = (m[o.coin] = m[o.coin] || { id: o.coin, sym: o.sym, qty: 0, cu: 0, cb: 0, ru: 0, rb: 0 });
      var q = N(o.qty),
        tu = N(o.tu),
        tb = tu * (N(o.rate) || usdbrl());
      if (o.type === 'buy') {
        c.qty += q;
        c.cu += tu;
        c.cb += tb;
      } else {
        var s = Math.min(q, c.qty),
          f = q > 0 ? s / q : 0,
          au = c.qty > 0 ? c.cu / c.qty : 0,
          ab = c.qty > 0 ? c.cb / c.qty : 0;
        c.ru += tu * f - au * s;
        c.rb += tb * f - ab * s;
        c.cu -= au * s;
        c.cb -= ab * s;
        c.qty -= s;
      }
      if (c.qty < 1e-10) {
        c.qty = 0;
        c.cu = 0;
        c.cb = 0;
      }
    });
  return Object.keys(m).map(function (k) {
    return m[k];
  });
}
function price(id) {
  var p = D().prices[id];
  return p && N(p.usd) > 0 ? N(p.usd) : 0;
}
function cryptoTotals() {
  var vu = 0,
    cu = 0,
    cb = 0,
    ok = true,
    r = usdbrl();
  pos().forEach(function (p) {
    if (p.qty <= 0) return;
    cu += p.cu;
    cb += p.cb;
    var pr = price(p.id);
    if (pr) vu += p.qty * pr;
    else {
      ok = false;
      vu += p.cu;
    }
  });
  return { vu: vu, vb: r ? vu * r : cu > 0 ? (cb * vu) / cu : 0, cu: cu, cb: cb, priced: ok, r: r };
}
var busy = false,
  lastErr = false;
function fetchPrices(force) {
  var f = D(),
    ids = pos()
      .filter(function (p) {
        return p.qty > 0;
      })
      .map(function (p) {
        return p.id;
      });
  if (!ids.length || busy) return Promise.resolve(false);
  if (
    !force &&
    f.fx &&
    Date.now() - N(f.fx.ts) < 300000 &&
    ids.every(function (i) {
      return f.prices[i] && Date.now() - N(f.prices[i].ts) < 300000;
    })
  )
    return Promise.resolve(false);
  busy = true;
  var q = ids.indexOf('tether') > -1 ? ids : ids.concat('tether');
  return fetch(
    'https://api.coingecko.com/api/v3/simple/price?ids=' +
      encodeURIComponent(q.join(',')) +
      '&vs_currencies=usd,brl&include_24hr_change=true'
  )
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(function (j) {
      ids.forEach(function (i) {
        if (j[i] && N(j[i].usd) > 0)
          f.prices[i] = { usd: N(j[i].usd), chg: N(j[i].usd_24h_change), ts: Date.now() };
      });
      if (j.tether && N(j.tether.usd) > 0 && N(j.tether.brl) > 0)
        f.fx = { r: N(j.tether.brl) / N(j.tether.usd), ts: Date.now() };
      lastErr = false;
      save();
      busy = false;
      return true;
    })
    .catch(function () {
      busy = false;
      lastErr = true;
      return false;
    });
}
