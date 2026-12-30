(function () {
  'use strict';
  var $ = function (i) {
      return document.getElementById(i);
    },
    N = function (v) {
      return Number(v) || 0;
    },
    $$ = function (v) {
      return typeof formatCurr === 'function' ? formatCurr(v) : 'R$ ' + v.toFixed(2);
    },
    E = function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },
    cmp = function (v) {
      try {
        return new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(v);
      } catch (e) {
        return Math.round(v);
      }
    },
    MS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    MN = [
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
    ],
    WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
    PAL = ['#6C8CFF', '#A78BFA', '#F5B544', '#34C3B0', '#F27D96', '#8FA3B8', '#9CCB5B', '#E8896B'],
    S = { p: 'm1', v: 'ov', open: null },
    LB = { m1: 'Este mês', m3: '3 meses', m6: '6 meses', m12: '12 meses' },
    LN = { m1: 1, m3: 3, m6: 6, m12: 12 };
  var mk = function (d) {
      return +d.slice(0, 4) * 12 + (+d.slice(5, 7) - 1);
    },
    col = function (n) {
      var s = 0;
      String(n)
        .split('')
        .forEach(function (c) {
          s = (s * 31 + c.charCodeAt(0)) >>> 0;
        });
      return PAL[s % PAL.length];
    };
  window.ffCatColor = col;
  function range() {
    var n = new Date(),
      e = n.getFullYear() * 12 + n.getMonth(),
      l = LN[S.p];
    return { s: e - l + 1, e: e, l: l };
  }
  function agg(s, e) {
    var o = {
      I: 0,
      E: 0,
      cat: {},
      inc: {},
      meth: {},
      wd: [0, 0, 0, 0, 0, 0, 0],
      wdn: [0, 0, 0, 0, 0, 0, 0],
      days: {},
      mon: {},
      top: [],
      n: 0
    };
    (appState.transactions || []).forEach(function (t) {
      if (!t.date || (t.type !== 'income' && t.type !== 'expense')) return;
      var k = mk(t.date);
      if (k < s || k > e) return;
      var a = N(t.amount),
        m = (o.mon[k] = o.mon[k] || { i: 0, e: 0 });
      if (t.type === 'income') {
        o.I += a;
        m.i += a;
        var c = t.category || 'Outros';
        o.inc[c] = (o.inc[c] || 0) + a;
        return;
      }
      o.E += a;
      m.e += a;
      o.n++;
      var c2 = t.category || 'Outros';
      o.cat[c2] = o.cat[c2] || { v: 0, tx: [] };
      o.cat[c2].v += a;
      o.cat[c2].tx.push(t);
      var me = t.method || 'Não informado';
      o.meth[me] = (o.meth[me] || 0) + a;
      var d = new Date(t.date + 'T12:00:00').getDay();
      o.wd[d] += a;
      o.wdn[d]++;
      o.days[t.date] = 1;
      o.top.push(t);
    });
    o.top.sort(function (a, b) {
      return N(b.amount) - N(a.amount);
    });
    return o;
  }
  function nstep(v) {
    var q = Math.pow(10, Math.floor(Math.log10(v))),
      n = v / q;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * q;
  }
  function rows(map, total, fmt) {
    var ks = Object.keys(map).sort(function (a, b) {
      return map[b] - map[a];
    });
    return ks
      .map(function (k, i) {
        var v = map[k],
          pc = total > 0 ? (v / total) * 100 : 0;
        return (
          '<div class="an-r" data-t="' +
          E(k + '\n' + $$(v) + ' · ' + pc.toFixed(0) + '%') +
          '"><span><b>' +
          E(k) +
          '</b></span><span class="t acc-val">' +
          $$(v) +
          ' <small>' +
          pc.toFixed(0) +
          '%</small></span><div class="br"><i style="width:' +
          pc +
          '%;background:' +
          (fmt ? fmt(k, i) : PAL[i % PAL.length]) +
          '"></i></div></div>'
        );
      })
      .join('');
  }
  function bars(W, mon, s, e, mode) {
    var H = W < 440 ? 190 : 238,
      L = 48,
      R = 6,
      T = 10,
      B = 22,
      pw = W - L - R,
      ph = H - T - B,
      n = e - s + 1,
      gw = pw / n,
      vals = [],
      i;
    for (i = s; i <= e; i++) {
      var m = mon[i] || { i: 0, e: 0 };
      vals.push({ k: i, i: m.i, e: m.e, r: m.i > 0 ? ((m.i - m.e) / m.i) * 100 : null });
    }
    var mx =
        mode === 'r'
          ? 100
          : Math.max.apply(
              0,
              vals
                .map(function (v) {
                  return Math.max(v.i, v.e);
                })
                .concat(1)
            ),
      mn =
        mode === 'r'
          ? Math.min(
              0,
              Math.min.apply(
                0,
                vals.map(function (v) {
                  return v.r == null ? 0 : v.r;
                })
              )
            )
          : 0,
      st = nstep((mx - mn) / 4),
      hi = mode === 'r' ? 100 : Math.ceil(mx / st) * st,
      lo = mode === 'r' ? Math.floor(mn / 50) * 50 : 0,
      Y = function (v) {
        return T + ph - ((v - lo) / (hi - lo)) * ph;
      },
      g = '';
    var ts = [];
    // Limita a quantidade de rótulos mesmo com percentuais negativos muito altos.
    const tickStep = mode === 'r' ? Math.max(50, Math.ceil((hi - lo) / 250) * 50) : st;
    for (let i = 0; i <= 6; i++) {
      const tick = mode === 'r' ? hi - i * tickStep : lo + i * tickStep;
      if (tick >= lo && tick <= hi + 1e-6) ts.push(tick);
    }
    ts.forEach(function (t) {
      var y = Math.round(Y(t)) + 0.5;
      g +=
        '<line x1="' +
        L +
        '" x2="' +
        (W - R) +
        '" y1="' +
        y +
        '" y2="' +
        y +
        '" stroke="rgb(var(--c-text))" opacity="' +
        (t === 0 ? 0.25 : 0.08) +
        '"/><text x="' +
        (L - 6) +
        '" y="' +
        (y + 3) +
        '" text-anchor="end" font-size="11" opacity=".78">' +
        (mode === 'r' ? cmp(t) + '%' : cmp(t)) +
        '</text>';
    });
    var bw = Math.min(22, gw * (mode === 'r' ? 0.5 : 0.32));
    vals.forEach(function (v, j) {
      var cx = L + gw * j + gw / 2,
        lab = MS[v.k % 12],
        tip =
          lab +
          '/' +
          Math.floor(v.k / 12) +
          '\n' +
          (mode === 'r'
            ? 'Poupança ' + (v.r == null ? '—' : v.r.toFixed(0) + '%')
            : 'Receitas ' + $$(v.i) + '\nDespesas ' + $$(v.e) + '\nEconomia ' + $$(v.i - v.e));
      g +=
        '<rect x="' +
        (cx - gw / 2) +
        '" y="' +
        T +
        '" width="' +
        gw +
        '" height="' +
        ph +
        '" fill="transparent" data-t="' +
        E(tip) +
        '"/>';
      if (mode === 'r') {
        if (v.r == null) return;
        var r = v.r,
          y0 = Y(0),
          y1 = Y(r);
        g +=
          '<rect x="' +
          (cx - bw / 2) +
          '" y="' +
          Math.min(y0, y1) +
          '" width="' +
          bw +
          '" height="' +
          Math.abs(y1 - y0) +
          '" rx="4" fill="' +
          (r >= 0 ? 'rgb(var(--g5))' : 'var(--chart-out)') +
          '" pointer-events="none"/>';
      } else {
        var yi = Y(v.i),
          ye = Y(v.e),
          y0b = Y(0);
        g +=
          '<rect x="' +
          (cx - bw - 1) +
          '" y="' +
          yi +
          '" width="' +
          bw +
          '" height="' +
          Math.max(0, y0b - yi) +
          '" rx="4" fill="var(--chart-in)" pointer-events="none"/><rect x="' +
          (cx + 1) +
          '" y="' +
          ye +
          '" width="' +
          bw +
          '" height="' +
          Math.max(0, y0b - ye) +
          '" rx="4" fill="var(--chart-out)" opacity=".9" pointer-events="none"/>';
      }
      if (gw >= 34 || j % Math.ceil(32 / gw) === (n - 1) % Math.ceil(32 / gw))
        g +=
          '<text x="' +
          cx +
          '" y="' +
          (H - 6) +
          '" text-anchor="middle" font-size="11" opacity=".78">' +
          lab +
          '</text>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '">' + g + '</svg>';
  }
  function wdChart(W, o) {
    var H = 150,
      L = 8,
      R = 8,
      T = 8,
      B = 22,
      pw = W - L - R,
      ph = H - T - B,
      mx = Math.max.apply(0, o.wd.concat(1)),
      order = [1, 2, 3, 4, 5, 6, 0],
      gw = pw / 7,
      bw = Math.min(30, gw * 0.55),
      g = '',
      im = o.wd.indexOf(mx);
    order.forEach(function (d, j) {
      var cx = L + gw * j + gw / 2,
        h = (o.wd[d] / mx) * ph;
      g +=
        '<rect x="' +
        (cx - gw / 2) +
        '" y="' +
        T +
        '" width="' +
        gw +
        '" height="' +
        ph +
        '" fill="transparent" data-t="' +
        E(WD[d] + '\n' + $$(o.wd[d]) + '\n' + o.wdn[d] + ' lançamentos') +
        '"/><rect x="' +
        (cx - bw / 2) +
        '" y="' +
        (T + ph - h) +
        '" width="' +
        bw +
        '" height="' +
        h +
        '" rx="5" fill="' +
        (d === im ? 'rgb(var(--g5))' : 'rgb(var(--c-text))') +
        '" opacity="' +
        (d === im ? 1 : 0.22) +
        '" pointer-events="none"/><text x="' +
        cx +
        '" y="' +
        (H - 6) +
        '" text-anchor="middle" font-size="11" opacity=".8">' +
        WD[d] +
        '</text>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '">' + g + '</svg>';
  }

  function hl(o, pv, r) {
    var L = [],
      f = function (t, k) {
        L.push([t, k]);
      },
      e12 = agg(r.e - 11, r.e),
      neg = 0,
      mths = 0;
    for (var k = r.e - 11; k <= r.e; k++) {
      var m = e12.mon[k];
      if (m && (m.i || m.e)) {
        mths++;
        if (m.e > m.i) neg++;
      }
    }
    var nw = new Date(),
      dm = new Date(nw.getFullYear(), nw.getMonth() + 1, 0).getDate(),
      dd = nw.getDate(),
      pj = S.p === 'm1' && dd < dm && dd >= 3 && o.E > 0 ? (o.E / dd) * dm : 0;
    if (pj) {
      f(
        'No ritmo atual (dia ' +
          dd +
          ' de ' +
          dm +
          '), você fecha o mês gastando cerca de ' +
          $$(pj) +
          (o.I > 0 ? ' e sobrando ' + $$(Math.max(0, o.I - pj)) : '') +
          '.',
        o.I > 0 && pj > o.I ? 'bad' : 'neu'
      );
    }
    if (pv.E > 0) {
      var eE = pj || o.E,
        d = ((eE - pv.E) / pv.E) * 100;
      f(
        'Gastos ' +
          (pj ? 'devem ' : '') +
          (d >= 0 ? (pj ? 'subir ' : 'subiram ') : pj ? 'cair ' : 'caíram ') +
          Math.abs(d).toFixed(0) +
          '% (' +
          $$(Math.abs(eE - pv.E)) +
          ') em relação ao período anterior.',
        d > 5 ? 'bad' : d < -5 ? 'good' : 'neu'
      );
    }
    var ks = Object.keys(o.cat).sort(function (a, b) {
      return o.cat[b].v - o.cat[a].v;
    });
    if (ks.length)
      f(
        ks[0] +
          ' concentra ' +
          ((o.cat[ks[0]].v / o.E) * 100).toFixed(0) +
          '% dos seus gastos (' +
          $$(o.cat[ks[0]].v) +
          ').',
        'neu'
      );
    var up = ks
      .map(function (k) {
        var q = pv.cat[k] ? pv.cat[k].v : 0;
        return { k: k, d: o.cat[k].v - q, p: q > 0 ? ((o.cat[k].v - q) / q) * 100 : null };
      })
      .filter(function (x) {
        return x.p != null && x.d >= 50 && x.p >= 25;
      })
      .sort(function (a, b) {
        return b.d - a.d;
      })[0];
    if (up) f(up.k + ' subiu ' + up.p.toFixed(0) + '% (' + $$(up.d) + ' a mais) e merece atenção.', 'bad');
    if (mths >= 3)
      f(
        neg
          ? 'Em ' + neg + ' de ' + mths + ' meses recentes os gastos passaram das receitas.'
          : 'Nos últimos ' + mths + ' meses os gastos ficaram sempre abaixo das receitas.',
        neg ? 'bad' : 'good'
      );
    return L.slice(0, 4);
  }
  function spark(o, r) {
    var W = 210,
      H = 84,
      ks = [],
      k;
    for (k = r.e - 5; k <= r.e; k++) ks.push(k);
    var mon = agg(r.e - 5, r.e).mon,
      vs = ks.map(function (k) {
        var m = mon[k] || { i: 0, e: 0 };
        return m.i - m.e;
      }),
      mx = Math.max.apply(0, vs.map(Math.abs).concat(1)),
      mid = H / 2 - 6,
      g = '',
      bw = 22,
      gw = W / 6;
    vs.forEach(function (v, i) {
      var hh = Math.max(3, (Math.abs(v) / mx) * (mid - 4)),
        x = gw * i + (gw - bw) / 2,
        y = v >= 0 ? mid - hh : mid;
      g +=
        '<rect x="' +
        gw * i +
        '" y="0" width="' +
        gw +
        '" height="' +
        H +
        '" fill="transparent" data-t="' +
        E(MS[ks[i] % 12] + '/' + Math.floor(ks[i] / 12) + '\nEconomia ' + $$(v)) +
        '"/><rect x="' +
        x +
        '" y="' +
        y +
        '" width="' +
        bw +
        '" height="' +
        hh +
        '" rx="6" fill="' +
        (v >= 0 ? 'rgb(var(--g5))' : 'var(--chart-out)') +
        '" opacity="' +
        (i === 5 ? 1 : 0.45) +
        '" pointer-events="none"/><text x="' +
        (x + bw / 2) +
        '" y="' +
        (H - 2) +
        '" text-anchor="middle" font-size="10.5" opacity=".76">' +
        MS[ks[i] % 12] +
        '</text>';
    });
    return (
      '<svg viewBox="0 0 ' +
      W +
      ' ' +
      H +
      '" width="' +
      W +
      '" height="' +
      H +
      '"><line x1="0" x2="' +
      W +
      '" y1="' +
      mid +
      '" y2="' +
      mid +
      '" stroke="rgb(var(--c-text))" opacity=".15"/>' +
      g +
      '</svg>'
    );
  }
  function hero(o, pv, r) {
    var sv = o.I - o.E,
      ps = pv.I - pv.E,
      rate = o.I > 0 ? (sv / o.I) * 100 : null,
      d = sv - ps,
      has = pv.I || pv.E;
    return (
      '<div class="an-h"><div class="l"><small>Resultado · ' +
      LB[S.p].toLowerCase() +
      '</small><b class="acc-val ' +
      (sv >= 0 ? 'pos' : 'neg') +
      '">' +
      $$(sv) +
      '</b><div class="cp">' +
      (rate == null ? '' : '<span>Poupança ' + rate.toFixed(0) + '%</span>') +
      (has
        ? '<span class="' +
          (d >= 0 ? 'up' : 'dn') +
          '">' +
          (d >= 0 ? '▲ ' : '▼ ') +
          $$(Math.abs(d)) +
          ' vs período anterior</span>'
        : '') +
      '</div></div><div class="r an-chart">' +
      spark(o, r) +
      '<small>Economia dos últimos 6 meses</small></div></div>'
    );
  }
  function tiles(o, r) {
    var rate = o.I > 0 ? ((o.I - o.E) / o.I) * 100 : null,
      m = r.l;
    return (
      '<div class="an-g3"><div class="ex-k"><small>Receitas</small><b class="acc-val">' +
      $$(o.I) +
      '</b>' +
      (m > 1 ? '<em class="mu">média ' + $$(o.I / m) + '/mês</em>' : '') +
      '</div><div class="ex-k"><small>Despesas</small><b class="acc-val">' +
      $$(o.E) +
      '</b>' +
      (m > 1 ? '<em class="mu">média ' + $$(o.E / m) + '/mês</em>' : '') +
      '</div><div class="ex-k"><small>Poupança</small><b>' +
      (rate == null ? '—' : rate.toFixed(0) + '%') +
      '</b><div class="ex-bar"><i style="width:' +
      Math.max(0, Math.min(100, rate || 0)) +
      '%"></i></div></div></div>'
    );
  }
  function view() {
    var r = range(),
      o = agg(r.s, r.e),
      W = Math.max(260, $('ffAnBody') ? $('ffAnBody').clientWidth : 340),
      v = S.v,
      h = '';
    var none = !o.I && !o.E;
    if (none && v !== 'cmp' && v !== 'evo')
      return '<div class="an-c an-em">Sem lançamentos em ' + LB[S.p].toLowerCase() + '.</div>';
    if (v === 'ov') {
      var H = hl(o, agg(r.s - r.l, r.s - 1), r);
      h =
        hero(o, agg(r.s - r.l, r.s - 1), r) +
        tiles(o, r) +
        (H.length
          ? '<div class="an-c"><h3>Destaques</h3><div class="sb">O que mudou em ' +
            LB[S.p].toLowerCase() +
            '</div>' +
            H.map(function (x) {
              return (
                '<div class="an-r" style="grid-template-columns:auto 1fr;gap:.8rem;align-items:center;padding:.7rem .9rem;border:0;border-radius:.9rem;background:rgb(var(--c-text)/.04);margin-bottom:.45rem"><i style="width:.55rem;height:.55rem;border-radius:50%;margin-top:0;background:' +
                (x[1] === 'bad'
                  ? 'var(--chart-out)'
                  : x[1] === 'good'
                    ? 'rgb(var(--g5))'
                    : 'rgb(var(--c-text)/.35)') +
                '"></i><span>' +
                E(x[0]) +
                '</span></div>'
              );
            }).join('') +
            '</div>'
          : '') +
        '<div class="an-c" id="anFlow"></div><div class="an-2"><div class="an-c"><h3>De onde vem o dinheiro</h3><div class="sb">Receitas por categoria</div>' +
        (o.I
          ? rows(o.inc, o.I, function (k, i) {
              return PAL[i % PAL.length];
            })
          : '<div class="an-em">Sem receitas no período.</div>') +
        '</div><div class="an-c"><h3>Formas de pagamento</h3><div class="sb">Como você pagou seus gastos</div>' +
        (o.E ? rows(o.meth, o.E) : '<div class="an-em">Sem gastos no período.</div>') +
        '</div></div>';
    } else if (v === 'cat') {
      var prev = agg(r.s - r.l, r.s - 1),
        ks = Object.keys(o.cat).sort(function (a, b) {
          return o.cat[b].v - o.cat[a].v;
        });
      h =
        '<div class="an-c"><h3>Gastos por categoria</h3><div class="sb">' +
        LB[S.p] +
        ' · variação contra o período anterior de mesma duração. Toque para ver os maiores lançamentos.</div>' +
        (ks.length
          ? ks
              .map(function (k, i) {
                var c = o.cat[k],
                  pv = prev.cat[k] ? prev.cat[k].v : 0,
                  d = pv > 0 ? ((c.v - pv) / pv) * 100 : null,
                  pc = o.E > 0 ? (c.v / o.E) * 100 : 0;
                return (
                  '<div class="an-r" data-k="' +
                  E(k) +
                  '" style="cursor:pointer"><span><b>' +
                  E(k) +
                  '</b> <small>' +
                  c.tx.length +
                  ' lanç.</small></span><span class="t acc-val">' +
                  $$(c.v) +
                  ' <small>' +
                  pc.toFixed(0) +
                  '%</small> ' +
                  (d == null
                    ? ''
                    : '<small class="' +
                      (d > 0 ? 'an-up' : 'an-dn') +
                      '">' +
                      (d > 0 ? '▲' : '▼') +
                      Math.abs(d).toFixed(0) +
                      '%</small>') +
                  '</span><div class="br"><i style="width:' +
                  pc +
                  '%;background:' +
                  col(k, i) +
                  '"></i></div>' +
                  (S.open === k
                    ? '<div class="dt">' +
                      c.tx
                        .slice()
                        .sort(function (a, b) {
                          return N(b.amount) - N(a.amount);
                        })
                        .slice(0, 5)
                        .map(function (t) {
                          return (
                            '<div style="display:flex;justify-content:space-between;gap:.6rem;padding:.15rem 0"><span>' +
                            E(t.desc) +
                            ' <small>' +
                            t.date.split('-').reverse().join('/') +
                            '</small></span><span class="acc-val">' +
                            $$(N(t.amount)) +
                            '</span></div>'
                          );
                        })
                        .join('') +
                      '</div>'
                    : '') +
                  '</div>'
                );
              })
              .join('')
          : '<div class="an-em">Sem gastos no período.</div>') +
        '</div>';
    } else if (v === 'evo') {
      var e12 = r.e,
        s12 = e12 - 11,
        m12 = agg(s12, e12);
      h =
        '<div class="an-c an-chart"><h3>Receitas × despesas</h3><div class="sb">Últimos 12 meses</div>' +
        bars(W - 40, m12.mon, s12, e12, 'v') +
        '<div class="an-legend"><span style="color:var(--chart-in)">●</span> Receitas &nbsp; <span style="color:var(--chart-out)">●</span> Despesas</div></div><div class="an-c an-chart"><h3>Taxa de poupança</h3><div class="sb">Quanto da receita sobrou em cada mês</div>' +
        bars(W - 40, m12.mon, s12, e12, 'r') +
        '</div>';
    } else if (v === 'pad') {
      var dias = r.l === 1 ? new Date().getDate() : Math.round((r.e - r.s + 1) * 30.4),
        nd = Object.keys(o.days).length,
        mx = o.wd.indexOf(Math.max.apply(0, o.wd)),
        tp = o.top[0],
        tk = o.n ? o.E / o.n : 0;
      h =
        '<div class="an-c an-chart"><h3>Gastos por dia da semana</h3><div class="sb">Em que dia você mais gasta · ' +
        LB[S.p] +
        '</div>' +
        wdChart(W - 40, o) +
        '</div><div class="an-c"><h3>Seu padrão de gastos</h3><div class="sb">Números do período</div><div class="an-st"><div><small>Dia mais caro</small><b>' +
        ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][mx] +
        '</b></div><div><small>Ticket médio</small><b class="acc-val">' +
        $$(tk) +
        '</b></div><div><small>Gasto médio por dia</small><b class="acc-val">' +
        $$(o.E / Math.max(1, dias)) +
        '</b></div><div><small>Dias com gasto</small><b>' +
        nd +
        ' de ' +
        dias +
        '</b></div><div style="grid-column:1/-1"><small>Maior gasto</small><b>' +
        (tp ? E(tp.desc) + ' · <span class="acc-val">' + $$(N(tp.amount)) + '</span>' : '—') +
        '</b></div></div></div><div class="an-c"><h3>Maiores gastos</h3><div class="sb">Os 5 maiores lançamentos do período</div>' +
        o.top
          .slice(0, 5)
          .map(function (t, i) {
            return (
              '<div class="an-r"><span><b>' +
              E(t.desc) +
              '</b> <small>' +
              E(t.category || '') +
              ' · ' +
              t.date.split('-').reverse().join('/') +
              '</small></span><span class="t acc-val">' +
              $$(N(t.amount)) +
              '</span></div>'
            );
          })
          .join('') +
        '</div>';
    }
    return h;
  }
  function render() {
    var t = $('tab-analysis');
    if (!t || typeof appState === 'undefined') return;
    var el = $('ffAn');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ffAn';
      chartEvents(el);
      t.insertBefore(el, t.firstChild);
    }
    var VS = [
      ['ov', 'Visão geral'],
      ['cat', 'Categorias'],
      ['evo', 'Evolução'],
      ['pad', 'Padrões'],
      ['cmp', 'Comparar']
    ];
    el.innerHTML =
      '<div class="an-bar"><div class="an-seg" role="group" aria-label="Tipo de análise">' +
      VS.map(function (x) {
        return (
          '<button data-v="' + x[0] + '" class="' + (S.v === x[0] ? 'on' : '') + '">' + x[1] + '</button>'
        );
      }).join('') +
      '</div>' +
      (S.v === 'cmp' || S.v === 'evo'
        ? ''
        : '<div class="an-per" role="group" aria-label="Período da análise">' +
          Object.keys(LB)
            .map(function (k) {
              return (
                '<button data-p="' + k + '" class="' + (S.p === k ? 'on' : '') + '">' + LB[k] + '</button>'
              );
            })
            .join('') +
          '</div>') +
      '</div><div id="ffAnBody" style="display:flex;flex-direction:column;gap:1rem;min-width:0"></div><div class="an-tip" id="anTip"></div>';
    for (const button of el.querySelectorAll('.an-bar button'))
      button.setAttribute('aria-pressed', String(button.classList.contains('on')));
    var nb = $('nb-analysis');
    if (nb) nb.style.display = S.v === 'cmp' ? '' : 'none';
    t.dataset.v = S.v;
    [$('pageSubtitle'), document.querySelector('#mobileHeader p')].forEach(function (s) {
      if (s) s.textContent = 'Para onde vai o dinheiro, tendências e padrões';
    });
    var b = $('ffAnBody');
    b.innerHTML = S.v === 'cmp' ? '' : view();
    for (const plot of b.querySelectorAll('.an-chart svg')) {
      const bars = plot.querySelectorAll('rect[data-t]');
      if (!bars.length) continue;
      plot.setAttribute('role', 'group');
      plot.setAttribute(
        'aria-label',
        plot.closest('.an-c')?.querySelector('h3')?.textContent || 'Economia mensal'
      );
      bars.forEach((bar, i) => {
        bar.setAttribute('role', 'img');
        bar.setAttribute('aria-label', bar.dataset.t);
        bar.setAttribute('tabindex', i === 0 ? '0' : '-1');
      });
    }
    var f = $('anFlow');
    if (f && window.ffSankey) {
      var r = range(),
        o = agg(r.s, r.e),
        C = {};
      Object.keys(o.cat).forEach(function (k) {
        C[k] = o.cat[k].v;
      });
      window.ffSankey(
        f,
        o.I,
        C,
        LB[S.p].toLowerCase() === 'este mês' ? MN[new Date().getMonth()] : 'últimos ' + LB[S.p]
      );
    }
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('#ffAn');
    if (!a) return;
    var b = e.target.closest('[data-v],[data-p],[data-k]');
    if (!b) return;
    if (b.dataset.v) {
      S.v = b.dataset.v;
      S.open = null;
    } else if (b.dataset.p) S.p = b.dataset.p;
    else S.open = S.open === b.dataset.k ? null : b.dataset.k;
    const focused = b.matches(':focus-visible');
    render();
    const selected = b.dataset.k
      ? [...a.querySelectorAll('[data-k]')].find((x) => x.dataset.k === b.dataset.k)
      : a.querySelector(b.dataset.p ? '.an-per .on' : '.an-seg .on');
    if (focused && selected) selected.focus({ preventScroll: true });
    if (selected?.parentElement.scrollWidth > selected?.parentElement.clientWidth)
      selected.parentElement.scrollLeft =
        selected.offsetLeft - selected.parentElement.clientWidth / 2 + selected.offsetWidth / 2;
  });
  function dismissTip() {
    const tip = $('anTip');
    if (tip) tip.style.opacity = 0;
  }
  function showTip(bar, x, y) {
    const tip = $('anTip');
    if (!tip || !bar) return dismissTip();
    tip.textContent = bar.dataset.t;
    tip.style.opacity = 1;
    tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x - tip.offsetWidth / 2)) + 'px';
    tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + 'px';
  }
  function chartEvents(el) {
    const barFor = (event) => event.target.closest('rect[data-t]');
    const pointer = (event) => showTip(barFor(event), event.clientX, event.clientY);
    el.addEventListener('pointermove', pointer);
    el.addEventListener('pointerdown', pointer);
    el.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse') dismissTip();
    });
    el.addEventListener('focusin', (e) => {
      const bar = barFor(e);
      if (!bar) return;
      const rect = bar.getBoundingClientRect();
      showTip(bar, rect.left + rect.width / 2, rect.top + rect.height / 3);
    });
    el.addEventListener('focusout', dismissTip);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return dismissTip();
      const bar = barFor(e);
      if (!bar || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const bars = [...bar.closest('svg').querySelectorAll('rect[data-t]')];
      const index = bars.indexOf(bar);
      const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: bars.length - 1 }[e.key];
      if (!bars[next]) return;
      bar.setAttribute('tabindex', '-1');
      bars[next].setAttribute('tabindex', '0');
      bars[next].focus({ preventScroll: true });
    });
    document.querySelector('main').addEventListener('scroll', dismissTip, { passive: true });
  }
  function sync() {
    var t = $('tab-analysis');
    if (t && !t.classList.contains('hidden') && !t.dataset.on) {
      t.dataset.on = 1;
      render();
    } else if (t && t.classList.contains('hidden')) delete t.dataset.on;
  }
  window.addEventListener(
    'load',
    () => {
      const section = $('tab-analysis');
      if (section)
        new MutationObserver(sync).observe(section, { attributes: true, attributeFilter: ['class'] });
      sync();
    },
    { once: true }
  );
  function place() {
    var b = $('nav-analysis'),
      x = $('nav-history') || $('nav-expenses');
    if (b && x && x.parentNode) x.parentNode.insertBefore(b, x.nextSibling);
  }
  place();
  window.addEventListener('load', function () {
    place();
    setTimeout(place, 600);
    setTimeout(place, 2000);
  });
  var nv = document.getElementById('ng-0');
  if (nv)
    new MutationObserver(function () {
      var x = $('nav-history'),
        b = $('nav-analysis');
      if (b && x && b.previousSibling !== x) place();
    }).observe(nv, { childList: true });
  window.addEventListener('load', function () {
    setTimeout(place, 50);
  });
  var rz;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      var t = $('tab-analysis');
      if (t && !t.classList.contains('hidden')) render();
    }, 150);
  });
})();
