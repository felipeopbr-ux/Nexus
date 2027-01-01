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
        (goal > 0
          ? '<button type="button" class="nw-remove" onclick="FX.removeGoal()">Remover meta</button>'
          : '') +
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
            '</tbody></table></div>' +
            (ks.slice(1).some((k) => mr[k])
              ? '<div class="ac-hs">* Estimativa de contas e cofrinhos</div>'
              : '')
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
