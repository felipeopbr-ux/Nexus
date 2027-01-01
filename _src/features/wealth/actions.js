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
