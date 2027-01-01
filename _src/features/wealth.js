(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  var N = function (v) {
    v = Number(v);
    return isFinite(v) ? v : 0;
  };
  var X = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var M = function (v) {
    return '<span class="acc-val">' + formatCurr(v) + '</span>';
  };
  var C = function (v) {
    return '<span class="' + (v < 0 ? 'nb-neg' : 'nb-pos') + '">' + M(v) + '</span>';
  };
  var pn = function (v) {
    v = String(v == null ? '' : v)
      .trim()
      .replace(/\s/g, '');
    if (!v) return NaN;
    if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
    if (v.indexOf(',') > -1) v = v.replace(/\./g, '').replace(',', '.');
    var n = Number(v);
    return isFinite(n) ? n : NaN;
  };
  var pq = function (v) {
    v = String(v == null ? '' : v)
      .trim()
      .replace(/\s/g, '')
      .replace(',', '.');
    var n = Number(v);
    return v && isFinite(n) ? n : NaN;
  };
  var UM = function (v) {
    return (
      '<span class="acc-val">US$ ' +
      N(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
      '</span>'
    );
  };
  var UP = function (v) {
    return (
      '<span class="acc-val">US$ ' +
      N(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: N(v) < 1 ? 6 : 2 }) +
      '</span>'
    );
  };
  var pad = function (n) {
    return String(n).padStart(2, '0');
  };
  var iso = function (d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  var today = function () {
    return iso(new Date());
  };
  var rid = function () {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };
  var fd = function (s) {
    var p = String(s).split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  };
  var pct = function (v) {
    return (v >= 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + '%';
  };
  var toast = function (m, t) {
    try {
      showToast(m, t);
    } catch (e) {}
  };
  function D() {
    var p = (appState.pro = appState.pro || {}),
      f = (p.fx = p.fx || {});
    if (!f.nw || typeof f.nw !== 'object' || Array.isArray(f.nw)) f.nw = {};
    ['debts', 'assets', 'plan', 'ops'].forEach(function (k) {
      if (!Array.isArray(f[k])) f[k] = [];
    });
    if (!f.prices || typeof f.prices !== 'object') f.prices = {};
    return f;
  }
  function save() {
    try {
      saveData();
    } catch (e) {}
  }
  function flows() {
    return (appState.transactions || []).filter(function (t) {
      return t && (t.type === 'income' || t.type === 'expense');
    });
  }
  function sgn(t) {
    return t.type === 'income' ? N(t.amount) : -N(t.amount);
  }
  function cash(cut) {
    var A = appState.accounts || [],
      ids = {};
    if (!A.length)
      return flows().reduce(function (s, t) {
        return t.date <= cut ? s + sgn(t) : s;
      }, 0);
    A.forEach(function (a) {
      ids[a.id] = N(a.initial);
    });
    flows().forEach(function (t) {
      if (t.date <= cut && ids[t.account] !== undefined) ids[t.account] += sgn(t);
    });
    (appState.transfers || []).forEach(function (f) {
      if (String(f.date) <= cut) {
        if (ids[f.to] !== undefined) ids[f.to] += N(f.amount);
        if (ids[f.from] !== undefined) ids[f.from] -= N(f.amount);
      }
    });
    return Object.keys(ids).reduce(function (s, k) {
      return s + ids[k];
    }, 0);
  }
  function piggy(cut) {
    if (!cut)
      return (appState.piggybanks || []).reduce(function (s, p) {
        return s + N(p.amount);
      }, 0);
    return (appState.piggyLogs || []).reduce(function (s, l) {
      if (!l.date || l.date > cut) return s;
      var a = N(l.amount);
      return /deposit|transfer_in/.test(l.type) ? s + a : /withdraw|transfer_out/.test(l.type) ? s - a : s;
    }, 0);
  }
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
      '" preserveAspectRatio="none" style="width:100%;height:170px;display:block">';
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
  function pills(items, cur, fn) {
    return (
      '<div class="nb-tabs">' +
      items
        .map(function (x) {
          return (
            '<button type="button" aria-pressed="' + (x[0] === cur) + '" class="' +
            (x[0] === cur ? 'on' : '') +
            '" onclick="FX.' +
            fn +
            '(' +
            x[0] +
            ')">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function btn(label, fn, extra) {
    return '<button class="nb-b" onclick="' + fn + '" ' + (extra || '') + '>' + label + '</button>';
  }
  var tile = function (ic, lb, v, sub) {
    return (
      '<div class="ac-tile"><div class="ac-lbl"><span>' +
      lb +
      '</span><span class="ac-ico"><i class="fa-solid ' +
      ic +
      '"></i></span></div><div class="ac-big">' +
      v +
      '</div><div class="ac-sub">' +
      (sub || '&nbsp;') +
      '</div></div>'
    );
  };
  var pnl = function (t, s, body, right, id) {
    return (
      '<div class="ac-panel"' + (id ? ' id="' + id + '"' : '') + '><div class="ac-head"><div><div class="ac-h">' +
      t +
      '</div>' +
      (s ? '<div class="ac-hs">' + s + '</div>' : '') +
      '</div>' +
      (right || '') +
      '</div>' +
      body +
      '</div>'
    );
  };
  var fi = function (id, lb, type, extra, cls) {
    return (
      '<label class="fx-f' +
      (cls ? ' ' + cls : '') +
      '"><span>' +
      lb +
      '</span><input id="' +
      id +
      '" class="nb-in"' +
      (type ? ' type="' + type + '"' : '') +
      (extra || '') +
      '></label>'
    );
  };
  var ib = function (fn, ic, ttl, d) {
    return (
      '<button type="button" class="ac-ib' +
      (d ? ' d' : '') +
      '" onclick="' +
      fn +
      '" title="' +
      ttl +
      '" aria-label="' +
      ttl +
      '"><i class="fa-solid ' +
      ic +
      '"></i></button>'
    );
  };
  var chip = function (cls, ic, html) {
    return '<span class="' + cls + '"><i class="fa-solid ' + ic + '"></i>' + html + '</span>';
  };
  var hb = function (ic, lb, fn) {
    return (
      '<button type="button" onclick="' + fn + '"><i class="fa-solid ' + ic + '"></i>' + lb + '</button>'
    );
  };
  var hero = function (lb, v, sub, chips, acts) {
    return (
      '<div class="ac-hero"><div class="ac-hero-top"><div><div class="ac-hero-l">' +
      lb +
      '</div><div class="ac-hero-v">' +
      v +
      '</div>' +
      (sub ? '<div class="ac-hero-s">' + sub + '</div>' : '') +
      '</div>' +
      (acts ? '<div class="ac-hero-act">' + acts + '</div>' : '') +
      '</div>' +
      (chips ? '<div class="ac-hero-chips">' + chips + '</div>' : '') +
      '</div>'
    );
  };
  var btnp = function (label, fn) {
    return '<button type="button" class="ac-btn" onclick="' + fn + '">' + label + '</button>';
  };
  function tblBA(arr, k, fld, none, head) {
    if (!arr.length) return '<div class="ac-empty">' + none + '</div>';
    var sum = arr.reduce(function (s, x) {
      return s + N(x[fld]);
    }, 0);
    return (
      '<div class="fx-wrap"><table class="ac-tbl"><thead><tr><th>Nome</th><th class="r">' +
      head +
      '</th><th class="r"></th></tr></thead><tbody>' +
      arr
        .map(function (x, i) {
          return (
            '<tr><td><b>' +
            X(x.name) +
            '</b>' +
            (k === 'debts' && N(x.pay) > 0
              ? '<div class="nb-mut" style="font-size:.68rem;margin-top:.1rem">' + debtInfo(x) + '</div>'
              : '') +
            '</td><td class="r">' +
            M(N(x[fld])) +
            '</td><td class="r">' +
            ib("FX.upd('" + k + "'," + i + ')', 'fa-pen', 'Atualizar valor') +
            ib("FX.del('" + k + "'," + i + ')', 'fa-trash', 'Remover', 1) +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody><tfoot><tr><td><b>Total</b></td><td class="r"><b>' +
      M(sum) +
      '</b></td><td></td></tr></tfoot></table></div>'
    );
  }
  function wealthChart() {
    const pts = series(RNG);
    return pnl(
      'Evolução do patrimônio líquido',
      pts.some((point) => point.rec) ? 'Trechos tracejados estimam apenas contas e cofrinhos.' : '',
      line(pts, true),
      pills(
        [
          [3, '3m'],
          [6, '6m'],
          [12, '12m'],
          [0, 'Tudo']
        ],
        RNG,
        'rng'
      ),
      'nwChart'
    );
  }
  function renderNW(el, fromCloud = false) {
    if (!fromCloud) take();
    var f = D(),
      t = totals(),
      all = series(0),
      real = all.filter(function (p) {
        return !p.rec;
      });
    var lim = iso(new Date(Date.now() - 30 * 864e5)),
      old = all.filter(function (p) {
        return p.d <= lim;
      }),
      diff = old.length ? t.l - old[old.length - 1].v : null;
    const tones = ['var(--brand)', 'var(--nx-positive)', '#c58936', '#9373c4'];
    var comp = [
        ['Contas', t.c],
        ['Cofrinhos', t.g],
        ['Cripto', t.k],
        ['Bens', t.b]
      ],
      pc = comp.filter(function (x) {
        return x[1] > 0;
      }),
      tot =
        pc.reduce(function (s, x) {
          return s + x[1];
        }, 0) || 1;
    var bar = pc.length
      ? '<div class="fx-bar">' +
        pc
          .map(function (x) {
            return (
              '<div title="' +
              x[0] +
              '" style="width:' +
              (x[1] / tot) * 100 +
              '%;background:' +
              tones[comp.indexOf(x)] +
              '"></div>'
            );
          })
          .join('') +
        '</div>'
      : '';
    var legend = comp
      .map(function (x, i) {
        return (
          '<div class="ac-lg"><span class="ac-dot" style="background:' +
          tones[i] +
          '"></span><span class="ac-ln">' +
          x[0] +
          '</span><span class="v">' +
          M(x[1]) +
          '</span><b>' +
          (x[1] > 0 ? Math.round((x[1] / tot) * 100) : 0) +
          '%</b></div>'
        );
      })
      .join('');
    var goal = N(f.goal),
      gp = 0,
      left = 0,
      eta = '';
    if (goal > 0) {
      gp = Math.max(0, Math.min(100, (t.l / goal) * 100));
      left = goal - t.l;
      if (left <= 0) eta = '<span class="nb-pos">Meta atingida 🎉</span>';
      else if (real.length >= 2 && (new Date(real[real.length - 1].d) - new Date(real[0].d)) / 864e5 >= 25) {
        var rate =
          ((real[real.length - 1].v - real[0].v) /
            ((new Date(real[real.length - 1].d) - new Date(real[0].d)) / 864e5)) *
          30;
        if (rate > 0) {
          var mo = Math.ceil(left / rate),
            dt = new Date();
          dt.setMonth(dt.getMonth() + mo);
          eta =
            'No ritmo atual (' +
            C(rate) +
            '/mês): cerca de ' +
            mo +
            (mo === 1 ? ' mês' : ' meses') +
            ' (' +
            pad(dt.getMonth() + 1) +
            '/' +
            dt.getFullYear() +
            ')';
        } else eta = '<span class="nb-neg">No ritmo atual o patrimônio não está crescendo.</span>';
      } else eta = '<span class="nb-mut">A estimativa de prazo aparece após 30 dias de histórico.</span>';
    }
    var mm = {},
      mr = {};
    all.forEach(function (p) {
      mm[p.d.slice(0, 7)] = p.v;
      mr[p.d.slice(0, 7)] = p.rec;
    });
    var ks = Object.keys(mm).sort().slice(-7),
      mrows = ks
        .slice(1)
        .map(function (k, i) {
          var d = mm[k] - mm[ks[i]];
          return (
            '<tr><td>' +
            k.slice(5) +
            '/' +
            k.slice(0, 4) +
            (mr[k] ? ' *' : '') +
            '</td><td class="r">' +
            M(mm[k]) +
            '</td><td class="r">' +
            C(d) +
            '</td></tr>'
          );
        })
        .reverse()
        .join('');
    var dr = t.a > 0 ? (t.p / t.a) * 100 : 0,
      K = cryptoTotals();
    var chips =
      (diff == null
        ? chip('', 'fa-clock', 'Variação após 30 dias de histórico')
        : chip(
            diff >= 0 ? 'up' : 'dn',
            'fa-arrow-trend-' + (diff >= 0 ? 'up' : 'down'),
            'Últimos 30 dias <b>' + (diff >= 0 ? '+' : '−') + M(Math.abs(diff)) + '</b>'
          )) + (goal > 0 ? chip('', 'fa-bullseye', 'Meta ' + gp.toFixed(0) + '%') : '');
    var head =
      '<div class="fx-stack">' +
      hero('Patrimônio líquido', M(t.l), '', chips, '') +
      '<div class="ac-tiles">' +
      tile('fa-arrow-trend-up', 'Ativos', M(t.a), 'Contas, cofrinhos, cripto e bens') +
      tile(
        'fa-file-invoice-dollar',
        'Passivos',
        '<span class="' + (t.p > 0 ? 'nb-neg' : '') + '">' + M(t.p) + '</span>',
        t.p > 0 ? dr.toFixed(0) + '% dos ativos' : 'Nenhuma dívida'
      ) +
      tile('fa-house', 'Bens', M(t.b), f.assets.length + (f.assets.length === 1 ? ' item' : ' itens')) +
      tile('fa-bitcoin-sign', 'Cripto', M(t.k), UM(K.vu)) +
      '</div></div>';
    var summary =
      '<div class="nw-summary" data-nw="res">' +
      wealthChart() +
      pnl(
        'Composição dos ativos',
        'Participação por tipo de ativo',
        bar + '<div style="margin-top:.6rem">' + legend + '</div>'
      ) +
      pnl(
        'Meta de patrimônio',
        'Quanto você quer juntar?',
        '<div class="fx-form">' +
          fi(
            'fxGo',
            'Valor da meta (R$)',
            'text',
            ' inputmode="decimal" value="' + (goal > 0 ? String(goal).replace('.', ',') : '') + '"'
          ) +
          btnp('Salvar meta', 'FX.setGoal()') +
          (goal > 0 ? '<button type="button" class="nw-remove" onclick="FX.removeGoal()">Remover meta</button>' : '') +
          '</div>' +
          (goal > 0
            ? '<div style="margin-top:.9rem;font-size:.8rem">' +
              M(t.l) +
              ' de ' +
              M(goal) +
              ' · faltam ' +
              M(Math.max(0, left)) +
              '</div><div class="ac-share"><i style="width:' +
              gp +
              '%;--ac:var(--nx-positive)"></i></div><div class="ac-sharel"><span>' +
              gp.toFixed(0) +
              '% concluído</span></div><div class="ac-sub" style="margin-top:.5rem">' +
              eta +
              '</div>'
            : '')
      ) +
      pnl(
        'Últimos meses',
        'Último saldo registrado em cada mês',
        mrows
          ? '<div class="fx-wrap"><table class="ac-tbl"><thead><tr><th>Mês</th><th class="r">Patrimônio</th><th class="r">Variação</th></tr></thead><tbody>' +
              mrows +
              '</tbody></table></div>' + (ks.slice(1).some((k) => mr[k]) ? '<div class="ac-hs">* Estimativa de contas e cofrinhos</div>' : '')
          : '<div class="ac-empty">A comparação aparece no segundo mês com histórico.</div>'
      ) +
      '</div>';
    var bd =
      '<div class="fx-g2" data-nw="bd">' +
      pnl(
        'Bens',
        'Imóvel, veículo, investimentos fora do app',
        tblBA(f.assets, 'assets', 'value', 'Nenhum bem cadastrado.', 'Valor') +
          '<div class="fx-form" style="margin-top:.9rem">' +
          fi('fxAn', 'Nome do bem', '', ' maxlength="40" placeholder="Ex: Apartamento"') +
          fi('fxAv', 'Valor (R$)', 'text', ' inputmode="decimal"') +
          btnp('Adicionar bem', 'FX.addAsset()') +
          '</div>'
      ) +
      pnl(
        'Dívidas e financiamentos',
        'Saldo devedor, juros e parcela',
        tblBA(f.debts, 'debts', 'balance', 'Nenhuma dívida cadastrada.', 'Saldo devedor') +
          '<div class="fx-form" style="margin-top:.9rem">' +
          fi('fxDn', 'Nome', '', ' maxlength="40" placeholder="Ex: Financiamento"') +
          fi('fxDb', 'Saldo devedor (R$)', 'text', ' inputmode="decimal"') +
          fi('fxDr', 'Juros (% ao mês)', 'text', ' inputmode="decimal"') +
          fi('fxDp', 'Parcela mensal (R$)', 'text', ' inputmode="decimal"') +
          btnp('Adicionar dívida', 'FX.addDebt()') +
          '</div>'
      ) +
      '</div>';
    el.innerHTML = head + summary + bd;
    if (window.ffNwSplit) ffNwSplit(el);
  }
  function debtInfo(d) {
    var rem = N(d.balance),
      pay = N(d.pay),
      r = N(d.rate) / 100,
      n = 0,
      tot = 0;
    if (!(rem > 0) || !(pay > 0)) return '';
    if (pay <= rem * r) return 'a parcela não cobre os juros';
    while (rem > 0 && n < 1200) {
      var i = rem * r;
      tot += i;
      rem = rem + i - Math.min(pay, rem + i);
      n++;
    }
    return 'quita em ' + n + (n === 1 ? ' mês' : ' meses') + (tot > 0 ? ' · juros ≈ ' + formatCurr(tot) : '');
  }
  var CH = { id: '', sym: '', days: 7, mode: 'c' },
    OH = {},
    chn = 0;
  function chartCoins() {
    var seen = {},
      out = [];
    pos()
      .filter(function (p) {
        return p.qty > 0;
      })
      .map(function (p) {
        return [p.sym, p.id];
      })
      .concat(
        COINS.map(function (c) {
          return [c[0], c[1]];
        })
      )
      .forEach(function (x) {
        if (!seen[x[1]]) {
          seen[x[1]] = 1;
          out.push(x);
        }
      });
    return out;
  }
  function ohlc(id, days) {
    var k = id + '|' + days,
      c = OH[k];
    if (c && Date.now() - c.ts < 120000) return Promise.resolve(c.d);
    return fetch(
      'https://api.coingecko.com/api/v3/coins/' +
        encodeURIComponent(id) +
        '/ohlc?vs_currency=usd&days=' +
        days
    )
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (a) {
        if (!Array.isArray(a)) throw new Error('x');
        OH[k] = { ts: Date.now(), d: a };
        return a;
      });
  }
  var fa = function (v) {
    return N(v).toLocaleString('pt-BR', {
      minimumFractionDigits: v >= 1 ? 2 : 0,
      maximumFractionDigits: v >= 1000 ? 2 : v >= 1 ? 2 : 6
    });
  };
  var tl = function (ts, days) {
    var d = new Date(ts);
    return days <= 1
      ? pad(d.getHours()) + ':' + pad(d.getMinutes())
      : pad(d.getDate()) +
          '/' +
          pad(d.getMonth() + 1) +
          (days >= 90 ? '/' + String(d.getFullYear()).slice(2) : '');
  };
  var tfu = function (ts) {
    var d = new Date(ts);
    return (
      pad(d.getDate()) +
      '/' +
      pad(d.getMonth() + 1) +
      '/' +
      d.getFullYear() +
      ' ' +
      pad(d.getHours()) +
      ':' +
      pad(d.getMinutes())
    );
  };
  function chartCtl() {
    var cs = chartCoins(),
      dd = [
        [1, '24h'],
        [7, '7d'],
        [30, '30d'],
        [90, '90d'],
        [365, '1a']
      ];
    return (
      '<div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-bottom:.6rem"><select class="nb-in" onchange="FX.chart({id:this.value.split(\'|\')[0],sym:this.value.split(\'|\')[1]})">' +
      cs
        .map(function (c) {
          return (
            '<option value="' +
            X(c[1]) +
            '|' +
            X(c[0]) +
            '"' +
            (c[1] === CH.id ? ' selected' : '') +
            '>' +
            X(c[0]) +
            '/USD</option>'
          );
        })
        .join('') +
      '</select>' +
      '<div class="nb-tabs">' +
      dd
        .map(function (x) {
          return (
            '<button class="' +
            (x[0] === CH.days ? 'on' : '') +
            '" onclick="FX.chart({days:' +
            x[0] +
            '})">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<div class="nb-tabs"><button class="' +
      (CH.mode === 'c' ? 'on' : '') +
      '" onclick="FX.chart({mode:\'c\'})">Velas</button><button class="' +
      (CH.mode === 'l' ? 'on' : '') +
      '" onclick="FX.chart({mode:\'l\'})">Linha</button></div></div>'
    );
  }
  function drawChart() {
    var box = $('fxChart');
    if (!box) return;
    if (!CH.id) {
      var cs = chartCoins();
      CH.id = cs[0][1];
      CH.sym = cs[0][0];
    }
    var key = ++chn,
      c = OH[CH.id + '|' + CH.days],
      fresh = c && Date.now() - c.ts < 120000;
    box.innerHTML =
      chartCtl() +
      '<div id="fxChBody">' +
      (fresh
        ? ''
        : '<div class="nb-mut" style="padding:2.5rem 0;text-align:center;font-size:.8rem">Carregando gráfico…</div>') +
      '</div>';
    ohlc(CH.id, CH.days)
      .then(function (d) {
        if (key === chn && $('fxChBody')) paint($('fxChBody'), d);
      })
      .catch(function () {
        if (key === chn && $('fxChBody'))
          $('fxChBody').innerHTML =
            '<div class="nb-mut" style="padding:1.5rem 0;text-align:center;font-size:.8rem">Não consegui carregar o gráfico (sem internet ou limite da API).<br><br>' +
            btn('Tentar de novo', 'FX.chart({})') +
            '</div>';
      });
  }
  function paint(body, d) {
    if (!d || d.length < 2) {
      body.innerHTML =
        '<div class="nb-mut" style="padding:1.5rem 0;text-align:center;font-size:.8rem">Sem dados para este período.</div>';
      return;
    }
    var n = d.length,
      W = Math.max(300, Math.floor(body.clientWidth) || 600),
      H = W < 520 ? 270 : 380,
      L = 6,
      R = 64,
      T = 10,
      B = 22,
      pw = W - L - R,
      ph = H - T - B,
      line = CH.mode === 'l';
    var hi = Math.max.apply(
        null,
        d.map(function (c) {
          return line ? c[4] : c[2];
        })
      ),
      lo = Math.min.apply(
        null,
        d.map(function (c) {
          return line ? c[4] : c[3];
        })
      );
    var pd = (hi - lo) * 0.07 || hi * 0.01;
    hi += pd;
    lo -= pd;
    var x = function (i) {
        return L + ((i + 0.5) * pw) / n;
      },
      y = function (v) {
        return T + ((hi - v) * ph) / (hi - lo);
      };
    var last = d[n - 1][4],
      first = d[0][1],
      chg = (last / first - 1) * 100,
      hh = Math.max.apply(
        null,
        d.map(function (c) {
          return c[2];
        })
      ),
      ll = Math.min.apply(
        null,
        d.map(function (c) {
          return c[3];
        })
      );
    var up = last >= first,
      col = up ? '#30D158' : '#FF453A',
      g = '';
    for (var k = 0; k <= 4; k++) {
      var v = hi - (k * (hi - lo)) / 4,
        yy = y(v);
      g +=
        '<line x1="' +
        L +
        '" x2="' +
        (W - R) +
        '" y1="' +
        yy +
        '" y2="' +
        yy +
        '" style="stroke:rgb(var(--c-border))" stroke-width="1" opacity=".6"/><text x="' +
        (W - R + 5) +
        '" y="' +
        (yy + 3) +
        '" font-size="10" fill="currentColor" opacity=".65">' +
        fa(v) +
        '</text>';
    }
    for (var q = 0; q < 5; q++) {
      var i = Math.round((q * (n - 1)) / 4);
      g +=
        '<text x="' +
        Math.min(Math.max(x(i), 22), W - R - 20) +
        '" y="' +
        (H - 6) +
        '" font-size="10" text-anchor="middle" fill="currentColor" opacity=".65">' +
        tl(d[i][0], CH.days) +
        '</text>';
    }
    if (line) {
      var pts = d
        .map(function (c, i) {
          return x(i).toFixed(1) + ',' + y(c[4]).toFixed(1);
        })
        .join(' ');
      g +=
        '<polygon points="' +
        pts +
        ' ' +
        x(n - 1).toFixed(1) +
        ',' +
        (H - B) +
        ' ' +
        x(0).toFixed(1) +
        ',' +
        (H - B) +
        '" fill="' +
        col +
        '" fill-opacity=".12"/><polyline points="' +
        pts +
        '" fill="none" stroke="' +
        col +
        '" stroke-width="2" stroke-linejoin="round"/>';
    } else {
      var bw = Math.max(1, Math.min(14, (pw / n) * 0.7));
      d.forEach(function (c, i) {
        var u = c[4] >= c[1],
          cc = u ? '#30D158' : '#FF453A',
          yo = y(c[1]),
          yc = y(c[4]);
        g +=
          '<line x1="' +
          x(i) +
          '" x2="' +
          x(i) +
          '" y1="' +
          y(c[2]) +
          '" y2="' +
          y(c[3]) +
          '" stroke="' +
          cc +
          '" stroke-width="1"/><rect x="' +
          (x(i) - bw / 2) +
          '" y="' +
          Math.min(yo, yc) +
          '" width="' +
          bw +
          '" height="' +
          Math.max(1, Math.abs(yo - yc)) +
          '" fill="' +
          cc +
          '"/>';
      });
    }
    var P = pos().filter(function (z) {
        return z.id === CH.id && z.qty > 0;
      })[0],
      avg = P ? P.cu / P.qty : 0;
    if (avg > lo && avg < hi)
      g +=
        '<line x1="' +
        L +
        '" x2="' +
        (W - R) +
        '" y1="' +
        y(avg) +
        '" y2="' +
        y(avg) +
        '" stroke="var(--brand)" stroke-dasharray="5 4" stroke-width="1.2"/><rect x="' +
        (W - R) +
        '" y="' +
        (y(avg) - 8) +
        '" width="' +
        R +
        '" height="16" fill="var(--brand)"/><text x="' +
        (W - R + 4) +
        '" y="' +
        (y(avg) + 4) +
        '" font-size="10" fill="var(--mint-ink)">PM ' +
        fa(avg) +
        '</text>';
    g +=
      '<line x1="' +
      L +
      '" x2="' +
      (W - R) +
      '" y1="' +
      y(last) +
      '" y2="' +
      y(last) +
      '" stroke="' +
      col +
      '" stroke-dasharray="2 3" stroke-width="1"/><rect x="' +
      (W - R) +
      '" y="' +
      (y(last) - 8) +
      '" width="' +
      R +
      '" height="16" fill="' +
      col +
      '"/><text x="' +
      (W - R + 4) +
      '" y="' +
      (y(last) + 4) +
      '" font-size="10" fill="#000" font-weight="700">' +
      fa(last) +
      '</text>';
    var step = (d[n - 1][0] - d[0][0]) / (n - 1 || 1);
    D()
      .ops.filter(function (o) {
        return o.coin === CH.id;
      })
      .forEach(function (o) {
        var ts = new Date(o.date + 'T12:00:00').getTime();
        if (ts < d[0][0] - step || ts > d[n - 1][0] + step) return;
        var i = Math.min(n - 1, Math.max(0, Math.round((ts - d[0][0]) / step))),
          yy = Math.min(H - B - 4, Math.max(T + 4, y(N(o.px)))),
          b = o.type === 'buy',
          cx = x(i);
        g +=
          '<polygon points="' +
          (b
            ? cx + ',' + (yy - 6) + ' ' + (cx - 6) + ',' + (yy + 5) + ' ' + (cx + 6) + ',' + (yy + 5)
            : cx + ',' + (yy + 6) + ' ' + (cx - 6) + ',' + (yy - 5) + ' ' + (cx + 6) + ',' + (yy - 5)) +
          '" fill="' +
          (b ? '#0A84FF' : '#BF5AF2') +
          '" stroke="#fff" stroke-width="1"><title>' +
          (b ? 'Compra' : 'Venda') +
          ' ' +
          fd(o.date) +
          ' a US$ ' +
          fa(N(o.px)) +
          '</title></polygon>';
      });
    g +=
      '<line id="fxVx" y1="' +
      T +
      '" y2="' +
      (H - B) +
      '" stroke="currentColor" opacity=".45" stroke-dasharray="3 3" style="display:none"/><line id="fxHy" x1="' +
      L +
      '" x2="' +
      (W - R) +
      '" stroke="currentColor" opacity=".45" stroke-dasharray="3 3" style="display:none"/><rect id="fxOv" x="' +
      L +
      '" y="' +
      T +
      '" width="' +
      pw +
      '" height="' +
      ph +
      '" fill="transparent"/>';
    var pr = price(CH.id) || last,
      pos1 = P
        ? '<span class="nb-mut">Sua posição: ' +
          P.qty.toLocaleString('pt-BR', { maximumFractionDigits: 8 }) +
          ' ' +
          X(P.sym) +
          ' · PM ' +
          UP(avg) +
          ' · </span><span class="' +
          (pr >= avg ? 'nb-pos' : 'nb-neg') +
          '">' +
          pct((pr / avg - 1) * 100) +
          '</span>'
        : '';
    body.innerHTML =
      '<div style="display:flex;gap:1rem;flex-wrap:wrap;align-items:baseline;margin-bottom:.3rem"><b style="font-size:1.3rem">' +
      UP(pr) +
      '</b><span class="' +
      (chg < 0 ? 'nb-neg' : 'nb-pos') +
      '" style="font-size:.85rem">' +
      pct(chg) +
      ' no período</span><span class="nb-mut" style="font-size:.72rem">Máx ' +
      UP(hh) +
      ' · Mín ' +
      UP(ll) +
      '</span></div><div style="font-size:.72rem;margin-bottom:.3rem">' +
      pos1 +
      '</div>' +
      '<div id="fxTip" class="nb-mut" style="font-size:.7rem;min-height:1rem;margin-bottom:.2rem">Passe o mouse ou o dedo sobre o gráfico</div>' +
      '<svg viewBox="0 0 ' +
      W +
      ' ' +
      H +
      '" width="100%" style="display:block;color:rgb(var(--c-text));touch-action:pan-y;user-select:none">' +
      g +
      '</svg>' +
      '<div class="nb-mut" style="font-size:.66rem;margin-top:.3rem">Dados de mercado: CoinGecko (USD). Linha amarela: seu preço médio. ▲ azul: compra · ▼ roxo: venda.</div>';
    var ov = $('fxOv'),
      vx = $('fxVx'),
      hy = $('fxHy'),
      tip = $('fxTip'),
      svg = body.querySelector('svg');
    var mv = function (e) {
      var r = svg.getBoundingClientRect(),
        px = ((e.clientX - r.left) * W) / r.width,
        i = Math.min(n - 1, Math.max(0, Math.floor((px - L) / (pw / n)))),
        c = d[i];
      vx.setAttribute('x1', x(i));
      vx.setAttribute('x2', x(i));
      vx.style.display = '';
      hy.setAttribute('y1', y(c[4]));
      hy.setAttribute('y2', y(c[4]));
      hy.style.display = '';
      tip.innerHTML =
        tfu(c[0]) +
        ' · A ' +
        fa(c[1]) +
        ' · M ' +
        fa(c[2]) +
        ' · m ' +
        fa(c[3]) +
        ' · F ' +
        fa(c[4]) +
        ' <span class="' +
        (c[4] >= c[1] ? 'nb-pos' : 'nb-neg') +
        '">' +
        pct((c[4] / c[1] - 1) * 100) +
        '</span>';
    };
    ov.addEventListener('pointermove', mv);
    ov.addEventListener('pointerdown', mv);
    ov.addEventListener('pointerleave', function () {
      vx.style.display = 'none';
      hy.style.display = 'none';
      tip.textContent = 'Passe o mouse ou o dedo sobre o gráfico';
    });
  }
  var rzT;
  window.addEventListener('resize', function () {
    clearTimeout(rzT);
    rzT = setTimeout(function () {
      if (CUR === 'fxcr' && $('fxChBody')) drawChart();
    }, 250);
  });
  function renderCR(el, fromCloud = false) {
    var f = D(),
      all = pos(),
      ps = all.filter(function (p) {
        return p.qty > 0;
      }),
      T = cryptoTotals(),
      r = T.r;
    var resU = T.vu - T.cu,
      resB = T.vb - T.cb,
      ru = all.reduce(function (s, p) {
        return s + p.ru;
      }, 0),
      rb = all.reduce(function (s, p) {
        return s + p.rb;
      }, 0);
    var ts = ps.reduce(function (m, p) {
      var x = f.prices[p.id];
      return x ? Math.max(m, N(x.ts)) : m;
    }, 0);
    var st = !ps.length
      ? 'Registre sua primeira compra para ver a carteira'
      : (ts
          ? 'Preços atualizados há ' +
            Math.max(0, Math.round((Date.now() - ts) / 60000)) +
            ' min (CoinGecko, em dólar)'
          : 'Sem preços ainda') +
        (lastErr ? ' · <span class="nb-neg">falha ao atualizar, usando o último preço salvo</span>' : '') +
        (T.priced ? '' : ' · <span class="nb-neg">moeda sem preço, contada pelo custo</span>');
    var vOf = function (p) {
      return price(p.id) ? p.qty * price(p.id) : p.cu;
    };
    var tot =
      ps.reduce(function (s, p) {
        return s + vOf(p);
      }, 0) || 1;
    var rc = function (v) {
        return v < 0 ? 'nb-neg' : 'nb-pos';
      },
      sg = function (v) {
        return v < 0 ? '−' : '+';
      };
    var cname = function (id) {
      for (var i = 0; i < COINS.length; i++) if (COINS[i][1] === id) return COINS[i][2];
      return '';
    };
    var fq = function (v) {
      return N(v).toLocaleString('pt-BR', { maximumFractionDigits: 8 });
    };
    var bar = ps.length
      ? '<div class="fx-bar">' +
        ps
          .map(function (p, i) {
            return (
              '<div title="' +
              X(p.sym) +
              '" style="width:' +
              (vOf(p) / tot) * 100 +
              '%;background:' +
              PAL[i % PAL.length] +
              '"></div>'
            );
          })
          .join('') +
        '</div><div class="fx-leg">' +
        ps
          .map(function (p, i) {
            return (
              '<span><i class="ac-dot" style="background:' +
              PAL[i % PAL.length] +
              '"></i> ' +
              X(p.sym) +
              ' <b>' +
              ((vOf(p) / tot) * 100).toFixed(0) +
              '%</b></span>'
            );
          })
          .join('') +
        '</div>'
      : '';
    var table = ps.length
      ? '<div class="fx-wrap"><table class="ac-tbl" style="min-width:40rem"><thead><tr><th>Moeda</th><th class="r">Quantidade</th><th class="r">Preço médio</th><th class="r">Preço atual</th><th class="r">Valor</th><th class="r">Resultado</th><th class="r">24h</th><th class="r"></th></tr></thead><tbody>' +
        ps
          .map(function (p, i) {
            var pr = price(p.id),
              vu = vOf(p),
              vb = r ? vu * r : p.cu > 0 ? (p.cb * vu) / p.cu : 0,
              ru1 = vu - p.cu,
              ch = f.prices[p.id] ? N(f.prices[p.id].chg) : null;
            return (
              '<tr><td><span class="fx-coin" style="background:' +
              PAL[i % PAL.length] +
              '">' +
              X(p.sym).slice(0, 4) +
              '</span> <b>' +
              X(p.sym) +
              '</b> <span class="nb-mut">' +
              X(cname(p.id)) +
              '</span></td><td class="r">' +
              fq(p.qty) +
              '</td><td class="r">' +
              UP(p.cu / p.qty) +
              '</td><td class="r">' +
              (pr ? UP(pr) : '—') +
              '</td><td class="r"><b>' +
              UM(vu) +
              '</b><div class="nb-mut" style="font-size:.68rem">' +
              M(vb) +
              '</div></td><td class="r"><span class="' +
              rc(ru1) +
              '">' +
              sg(ru1) +
              UM(Math.abs(ru1)) +
              '</span><div class="nb-mut" style="font-size:.68rem">' +
              (p.cu > 0 ? pct((ru1 / p.cu) * 100) : '') +
              '</div></td><td class="r">' +
              (ch == null ? '—' : '<span class="' + rc(ch) + '">' + pct(ch) + '</span>') +
              '</td><td class="r">' +
              ib("FX.setPrice('" + X(p.id) + "')", 'fa-tag', 'Definir preço atual manualmente') +
              '</td></tr>'
            );
          })
          .join('') +
        '</tbody></table></div>'
      : '<div class="ac-empty">Nenhuma posição aberta. Registre uma compra abaixo, com o preço em dólar que você pagou: preço médio, resultado e alocação são calculados sozinhos.</div>';
    var ops = f.ops
      .slice()
      .sort(function (a, b) {
        return String(b.date).localeCompare(String(a.date));
      })
      .slice(0, 15);
    var opsT = ops.length
      ? '<div class="fx-wrap"><table class="ac-tbl" style="min-width:40rem"><thead><tr><th>Data</th><th>Tipo</th><th>Moeda</th><th class="r">Quantidade</th><th class="r">Preço (US$)</th><th class="r">Total</th><th class="r">Dólar (R$)</th><th class="r"></th></tr></thead><tbody>' +
        ops
          .map(function (o) {
            return (
              '<tr><td>' +
              fd(o.date) +
              '</td><td><span class="nb-tag ' +
              (o.type === 'buy' ? 'nb-pos' : 'nb-neg') +
              '">' +
              (o.type === 'buy' ? 'Compra' : 'Venda') +
              '</span></td><td><b>' +
              X(o.sym) +
              '</b></td><td class="r">' +
              fq(o.qty) +
              '</td><td class="r">' +
              UP(o.px) +
              '</td><td class="r">' +
              UM(o.tu) +
              (N(o.fee) > 0
                ? '<div class="nb-mut" style="font-size:.68rem">taxa ' + UM(o.fee) + '</div>'
                : '') +
              '</td><td class="r">' +
              N(o.rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) +
              '</td><td class="r">' +
              ib("FX.delOp('" + o.id + "')", 'fa-trash', 'Remover operação', 1) +
              '</td></tr>'
            );
          })
          .join('') +
        '</tbody></table></div>'
      : '<div class="ac-empty">Nenhuma operação registrada.</div>';
    var chips = ps.length
      ? chip(
          '',
          'fa-clock',
          ts ? 'Atualizado há ' + Math.max(0, Math.round((Date.now() - ts) / 60000)) + ' min' : 'Sem preços'
        )
      : '';
    var focus =
      "var e=document.getElementById('fxCq');if(e){e.scrollIntoView({behavior:'smooth',block:'center'});e.focus();}";
    var head =
      '<div class="fx-stack">' +
      hero(
        'Carteira cripto',
        UM(T.vu),
        r
          ? 'Dólar a R$ ' + r.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
          : '',
        chips,
        (ps.length ? hb('fa-rotate', 'Atualizar preços', 'FX.refresh()') : '') +
          hb('fa-plus', 'Nova operação', focus)
      ) +
      '<div class="ac-tiles">' +
      tile(
        'fa-brazilian-real-sign',
        'Valor em reais',
        M(T.vb),
        r ? 'Cotação do dólar em uso' : 'Cotação automática do dólar'
      ) +
      tile('fa-wallet', 'Investido (custo)', UM(T.cu), M(T.cb)) +
      tile(
        'fa-chart-line',
        'Resultado em aberto',
        '<span class="' + rc(resU) + '">' + sg(resU) + UM(Math.abs(resU)) + '</span>',
        M(resB) + ' · ' + pct(T.cu > 0 ? (resU / T.cu) * 100 : 0)
      ) +
      tile(
        'fa-circle-check',
        'Resultado realizado',
        '<span class="' + rc(ru) + '">' + sg(ru) + UM(Math.abs(ru)) + '</span>',
        'Vendas · ' + M(rb)
      ) +
      '</div></div>';
    var form = pnl(
      'Registrar operação',
      'Valores em dólar. O preço médio usa custo médio e o dólar da data da operação é aplicado automaticamente.',
      '<div class="fx-form">' +
        '<label class="fx-f"><span>Tipo</span><select id="fxCt" class="nb-in"><option value="buy">Compra</option><option value="sell">Venda</option></select></label>' +
        '<label class="fx-f"><span>Moeda</span><select id="fxCc" class="nb-in" onchange="FX.coinSel()">' +
        COINS.map(function (c) {
          return '<option value="' + c[1] + '|' + c[0] + '">' + c[0] + ' · ' + c[2] + '</option>';
        }).join('') +
        '<option value="other">Outra moeda…</option></select></label>' +
        '<div id="fxCo" class="fx-wide" style="display:none;gap:.7rem">' +
        fi('fxCi', 'ID no CoinGecko', '', ' placeholder="ex: pepe"') +
        fi('fxCs', 'Símbolo', '', ' placeholder="ex: PEPE"') +
        '</div>' +
        fi('fxCq', 'Quantidade', 'text', ' inputmode="decimal"') +
        fi(
          'fxCp',
          'Preço pago por unidade (US$)',
          'text',
          ' inputmode="decimal" placeholder="USDT/USDC: vazio = 1,00"'
        ) +
        fi('fxCf', 'Taxa (US$) · opcional', 'text', ' inputmode="decimal"') +
        fi('fxCd', 'Data', 'date', ' value="' + today() + '"') +
        btnp('Registrar operação', 'FX.addOp()') +
        '</div>'
    );
    el.innerHTML =
      head +
      '<div class="fx-market">' +
      pnl('Evolução', 'Histórico de preço das moedas da carteira', '<div id="fxChart"></div>') +
      pnl('Carteira', st, bar + '<div style="margin-top:.8rem">' + table + '</div>') +
      '</div>' +
      form +
      pnl('Últimas operações', 'As 15 mais recentes', opsT);
    drawChart();
    if (!fromCloud) fixRates();
  }
  var RENDER = { fxnw: renderNW, fxcr: renderCR },
    CUR = null;
  window.addEventListener('nexus:refresh-view', ({ detail }) => {
    if (CUR && detail === 'tab-' + CUR) draw(CUR, true);
  });
  function draw(id, fromCloud = false) {
    var el = $('nb-' + id);
    if (!el) return;
    try {
      RENDER[id](el, fromCloud);
    } catch (e) {
      console.error(e);
      el.innerHTML = '<div class="nb-card nb-mut">Não consegui montar esta aba.</div>';
    }
  }
  function redraw() {
    if (CUR && RENDER[CUR]) draw(CUR);
  }
  function invalidField(id, message) {
    $(id).focus();
    toast(message, 'error');
  }
  var need = function (v, m) {
    if (!(v > 0)) {
      toast(m, 'error');
      return false;
    }
    return true;
  };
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
  window.FX = {
    rng: function (n) {
      const panel = $('nwChart');
      if (!panel || n === RNG) return;
      RNG = n;
      const restoreFocus = panel.contains(document.activeElement);
      panel.outerHTML = wealthChart();
      if (restoreFocus) $('nwChart').querySelector('.nb-tabs .on')?.focus({ preventScroll: true });
    },
    chart: function (o) {
      if (o.id) {
        CH.id = o.id;
        CH.sym = o.sym;
      }
      if (o.days) CH.days = o.days;
      if (o.mode) CH.mode = o.mode;
      drawChart();
    },
    addAsset: function () {
      var n = $('fxAn').value.trim(),
        v = pn($('fxAv').value);
      if (!n) return toast('Informe o nome do bem.', 'error');
      if (!need(v, 'Informe um valor maior que zero.')) return;
      D().assets.push({ id: rid(), name: n.slice(0, 40), value: v });
      save();
      take();
      redraw();
    },
    addDebt: function () {
      var n = $('fxDn').value.trim(),
        b = pn($('fxDb').value),
        r = pn($('fxDr').value),
        p = pn($('fxDp').value);
      if (!n) return toast('Informe o nome da dívida.', 'error');
      if (!need(b, 'Informe o saldo devedor.')) return;
      if ($('fxDr').value.trim() && (!Number.isFinite(r) || r < 0))
        return invalidField('fxDr', 'Informe juros válidos ou deixe o campo vazio.');
      if ($('fxDp').value.trim() && (!Number.isFinite(p) || p < 0))
        return invalidField('fxDp', 'Informe uma parcela válida ou deixe o campo vazio.');
      D().debts.push({
        id: rid(),
        name: n.slice(0, 40),
        balance: b,
        rate: r || 0,
        pay: p || 0
      });
      save();
      take();
      redraw();
    },
    upd: async function (k, i) {
      var o = D()[k][i];
      if (!o) return;
      var f = k === 'assets' ? 'value' : 'balance',
        v = pn(await ffInput('Novo valor de "' + o.name + '" (R$):', String(N(o[f])).replace('.', ',')));
      if (!isFinite(v) || v < 0) return;
      if (D()[k][i] !== o) return toast('A lista mudou. Confira o item novamente.', 'error');
      o[f] = v;
      save();
      take();
      redraw();
    },
    del: async function (k, i) {
      var o = D()[k][i];
      if (!o || !(await ffAsk('Remover "' + o.name + '"?'))) return;
      if (D()[k][i] !== o) return toast('A lista mudou. Confira o item novamente.', 'error');
      D()[k].splice(i, 1);
      save();
      take();
      redraw();
    },
    setGoal: function () {
      var v = pn($('fxGo').value);
      if (!Number.isFinite(v) || v <= 0) return invalidField('fxGo', 'Informe uma meta maior que zero.');
      D().goal = v;
      save();
      redraw();
    },
    removeGoal: async function () {
      const data = D();
      const goal = data.goal;
      if (!goal || !(await ffAsk('Remover apenas a meta de patrimônio? Seus saldos serão mantidos.'))) return;
      if (D() !== data || data.goal !== goal) return;
      data.goal = 0;
      save();
      redraw();
    },
    coinSel: function () {
      $('fxCo').style.display = $('fxCc').value === 'other' ? 'flex' : 'none';
    },
    addOp: function () {
      var d0 = $('fxCd').value;
      if (
        /^\d{4}-\d{2}-\d{2}$/.test(d0) &&
        d0 < today() &&
        !(D().fxh && D().fxh[d0] > 0) &&
        !bad[d0] &&
        !FX._hist
      ) {
        FX._hist = 1;
        rateOn(d0).then(function () {
          FX._hist = 0;
          FX.addOp();
        });
        return;
      }
      if (!usdbrl()) {
        getUsd().then(function (ok) {
          if (ok) FX.addOp();
          else toast('Não consegui obter a cotação do dólar agora. Tente novamente.', 'error');
        });
        return;
      }
      var sel = $('fxCc').value,
        id,
        sym;
      if (sel === 'other') {
        id = $('fxCi')
          .value.trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '');
        sym = $('fxCs').value.trim().toUpperCase().slice(0, 10);
        if (!id || !sym) return toast('Informe o ID do CoinGecko e o símbolo.', 'error');
      } else {
        var p = sel.split('|');
        id = p[0];
        sym = p[1];
      }
      var q = pq($('fxCq').value),
        px = pn($('fxCp').value),
        fee = pn($('fxCf').value),
        rate = 0,
        d = $('fxCd').value,
        t = $('fxCt').value === 'sell' ? 'sell' : 'buy';
      if (!(px > 0) && (id === 'tether' || id === 'usd-coin')) px = 1;
      if (!need(q, 'Informe a quantidade.')) return;
      if (!need(px, 'Informe o preço pago por unidade em dólar.')) return;
      fee = fee > 0 ? fee : 0;
      rate = d < today() && D().fxh && D().fxh[d] > 0 ? D().fxh[d] : usdbrl();
      if (!rate) return toast('Informe a cotação do dólar na operação (R$).', 'error');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast('Escolha a data.', 'error');
      if (t === 'sell') {
        var held = pos()
          .filter(function (x) {
            return x.id === id;
          })
          .reduce(function (s, x) {
            return s + x.qty;
          }, 0);
        if (q > held + 1e-10)
          return toast(
            'Você tem só ' +
              held.toLocaleString('pt-BR', { maximumFractionDigits: 8 }) +
              ' ' +
              sym +
              ' para vender.',
            'error'
          );
      }
      var tu = t === 'buy' ? q * px + fee : Math.max(0, q * px - fee);
      D().ops.push({
        id: rid(),
        date: d,
        type: t,
        coin: id,
        sym: sym,
        qty: q,
        px: px,
        fee: fee,
        rate: rate,
        tu: tu
      });
      save();
      take();
      redraw();
      fetchPrices(false).then(function (ok) {
        if (ok) {
          take();
          redraw();
        }
      });
    },
    delOp: async function (id) {
      if (!(await ffAsk('Remover esta operação?'))) return;
      var f = D();
      f.ops = f.ops.filter(function (o) {
        return o.id !== id;
      });
      save();
      take();
      redraw();
    },
    setPrice: async function (id) {
      var v = pn(await ffInput('Preço atual por unidade (US$):', ''));
      if (!(v > 0)) return;
      D().prices[id] = { usd: v, chg: 0, ts: Date.now(), manual: 1 };
      save();
      take();
      redraw();
    },
    setUsd: async function () {
      var v = pn(await ffInput('Cotação do dólar (R$):', ''));
      if (!(v > 0)) return;
      D().fx = { r: v, ts: Date.now(), manual: 1 };
      save();
      take();
      redraw();
    },
    refresh: function () {
      fetchPrices(true).then(function () {
        take();
        redraw();
      });
    }
  };
  var TABS = {
    fxnw: ['Patrimônio', 'fa-scale-balanced', 'Evolução do patrimônio líquido, metas, bens e dívidas'],
    fxcr: ['Cripto', 'fa-bitcoin-sign', 'Carteira em dólar, preço médio e resultado']
  };
  function install() {
    var nav = document.querySelector('#sidebar nav') || document.querySelector('nav'),
      main = document.querySelector('main');
    if (
      !nav ||
      !main ||
      typeof window.switchTab !== 'function' ||
      $('nav-fxnw') ||
      !$('tab-settings') ||
      !$('tab-analysis')
    )
      return !!$('nav-fxnw');
    Object.keys(TABS).forEach(function (id) {
      var t = TABS[id],
        b = document.createElement('button');
      b.id = 'nav-' + id;
      b.className =
        'nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200';
      b.setAttribute('onclick', "switchTab('" + id + "')");
      b.innerHTML = '<i class="fa-solid ' + t[1] + ' w-5 text-center"></i><span>' + t[0] + '</span>';
      ($('ng-2') || nav).appendChild(b);
      main.insertAdjacentHTML(
        'beforeend',
        '<section id="tab-' +
          id +
          '" class="tab-content hidden space-y-6"><div class="nb" id="nb-' +
          id +
          '"></div></section>'
      );
    });
    var sw = window.switchTab;
    window.switchTab = function (id) {
      sw.apply(this, arguments);
      CUR = TABS[id] ? id : null;
      if (!CUR) return;
      $('pageTitle').textContent = TABS[id][0];
      $('pageSubtitle').textContent = TABS[id][2];
      var h = $('pageHeaderLogo');
      if (h) {
        h.className =
          'w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg bg-gold-500/10 text-gold-500 border-gold-500/20';
        h.innerHTML = '<i class="fa-solid ' + TABS[id][1] + '"></i>';
      }
      draw(id);
      if (id === 'fxcr' || id === 'fxnw')
        fetchPrices(false).then(function (ok) {
          if (ok && CUR === id) {
            take();
            draw(id);
          }
        });
    };
    return true;
  }
  window.addEventListener('load', install, { once: true });
})();
