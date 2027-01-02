var CH = { id: '', sym: '', days: 7, mode: 'c' },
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
    fresh = cachedSeries(CH.id + '|' + CH.days);
  box.innerHTML =
    chartCtl() +
    '<div id="fxChBody">' +
    (fresh
      ? ''
      : '<div class="nb-mut" style="padding:12px 0;text-align:center;font-size:.8rem">Carregando gráfico…</div>') +
    '</div>';
  ohlc(CH.id, CH.days)
    .then(function (d) {
      if (key === chn && CUR === 'fxcr' && $('fxChBody')) paint($('fxChBody'), d);
    })
    .catch(function () {
      if (key === chn && CUR === 'fxcr' && $('fxChBody'))
        $('fxChBody').innerHTML =
          '<div class="nb-mut" style="padding:12px 0;text-align:center;font-size:.8rem">Não consegui carregar o gráfico (sem internet ou limite da API).<br><br>' +
          btn('Tentar de novo', 'FX.chart({})') +
          '</div>';
    });
}
function paint(body, d) {
  if (!d || d.length < 2) {
    body.innerHTML =
      '<div class="nb-mut" style="padding:12px 0;text-align:center;font-size:.8rem">Sem dados para este período.</div>';
    return;
  }
  var n = d.length,
    W = Math.max(300, Math.floor(body.clientWidth) || 600),
    H = window.innerWidth < 768 ? 168 : 208,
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
