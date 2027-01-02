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
    "var e=document.getElementById('fxCq');if(e){e.closest('details').open=true;e.scrollIntoView({behavior:'smooth',block:'center'});e.focus();}";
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
    '<div class="fx-actions"><details class="ledger-tools"><summary>Registrar operação</summary>' +
    form + '</details>' +
    pnl('Últimas operações', 'As 15 mais recentes', opsT) + '</div>';
  drawChart();
  if (!fromCloud) fixRates();
}
