(function () {
  'use strict';
  var $ = function (i) {
      return document.getElementById(i);
    },
    N = function (v) {
      return Number(v) || 0;
    },
    pad = function (n) {
      return String(n).padStart(2, '0');
    },
    MS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    E = function (s) {
      return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    },
    $$ = function (v) {
      return typeof formatCurr === 'function' ? formatCurr(v) : 'R$ ' + v.toFixed(2);
    },
    SV = function (p) {
      return (
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        p +
        '</svg>'
      );
    };
  var IC = {
    s: SV('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
    b: SV('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>'),
    g: SV('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'),
    u: SV('<path d="M7 17L17 7M8 7h9v9"/>'),
    d: SV('<path d="M17 7L7 17M16 17H7V8"/>'),
    c: SV('<path d="M7 10l5 5 5-5"/>'),
    p: SV('<path d="M12 5v14M5 12h14"/>')
  };
  var NAV = [
    ['dashboard', 'Dashboard'],
    ['incomes', 'Entradas'],
    ['expenses', 'Gastos'],
    ['history', 'Histórico'],
    ['analysis', 'Análises'],
    ['accounts', 'Contas'],
    ['piggybanks', 'Cofrinhos']
  ];
  var MORE = [
    ['fxnw', 'Patrimônio', 'tab'],
    ['fxcr', 'Cripto', 'tab'],
    ['settings', 'Configurações', 'tab'],
    ['btnStatement', 'Importar extrato', 'btn'],
    ['btnPdf', 'Gerar PDF', 'btn'],
    ['nvBtn', 'Sincronização', 'btn'],
    ['hideValsBtn', 'Ocultar valores', 'btn']
  ];
  function cur() {
    var a = [].slice.call(document.querySelectorAll('main > [id^="tab-"]')).filter(function (e) {
      return e.offsetParent !== null && !e.classList.contains('hidden');
    })[0];
    return a ? a.id.slice(4) : 'dashboard';
  }
  let previousHeader;
  function top() {
    var el = $('ffTop');
    if (!el) {
      el = document.createElement('header');
      el.id = 'ffTop';
      document.body.insertBefore(el, document.body.firstChild);
    }
    var nm = (typeof appState !== 'undefined' && appState.settings && appState.settings.name) || 'Visitante',
      ini = (nm.trim()[0] || 'F').toUpperCase(),
      c = cur();
    const logo = $('brandLogo')?.innerHTML || 'F';
    const key = JSON.stringify([nm, c, logo, appState.settings?.lang]);
    if (key === previousHeader && el.firstElementChild) return;
    previousHeader = key;
    el.innerHTML =
      '<button class="lo" onclick="switchTab(\'dashboard\')"><i>' +
      logo +
      '</i>Nexus</button><nav>' +
      NAV.map(function (n) {
        return (
          '<button type="button" data-t="' +
          n[0] +
          '" aria-current="' +
          (n[0] === c ? 'page' : 'false') +
          '" class="' +
          (n[0] === c ? 'on' : '') +
          '">' +
          n[1] +
          '</button>'
        );
      }).join('') +
      '</nav><div class="rt"><button type="button" class="nx-quick-wide" onclick="quickAdd()" aria-label="Novo lançamento">+</button><button class="ib" id="ffTs" aria-label="Buscar">' +
      IC.s +
      '</button><button class="ib nf-bell" id="ffTb" aria-label="Notificações">' +
      IC.b +
      '<span class="nf-badge"></span></button><div class="mo"><button class="pf" id="ffTp"><i>' +
      E(ini) +
      '</i><span>' +
      E(nm.split(' ')[0]) +
      '</span>' +
      IC.c.replace('<svg', '<svg style="width:.9rem;height:.9rem"') +
      '</button><div class="mm" id="ffTm">' +
      MORE.map(function (m) {
        return '<button type="button" data-m="' + m[0] + '" data-k="' + m[2] + '">' + m[1] + '</button>';
      }).join('') +
      '</div></div></div>';
    window.refreshNotificationBadge?.();
    el.onclick = function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var t = b.dataset.t,
        m = b.dataset.m;
      if (t) {
        switchTab(t);
        return;
      }
      if (m) {
        $('ffTm').classList.remove('on');
        if (b.dataset.k === 'tab') switchTab(m);
        else {
          var x = $(m);
          if (x) x.click();
        }
        return;
      }
      if (b.id === 'ffTp') {
        $('ffTm').classList.toggle('on');
        return;
      }
      if (b.id === 'ffTs') {
        var s = document.querySelector('.sk-sbtn');
        if (s) s.click();
        return;
      }
      if (b.id === 'ffTb') {
        window.ffNfToggle(b);
      }
    };
  }
  document.addEventListener('click', function (e) {
    var m = $('ffTm');
    if (m && !e.target.closest('#ffTp,#ffTm')) m.classList.remove('on');
  });
  function ref() {
    var n = new Date(),
      yv = $('filterYear'),
      mv = $('filterMonth'),
      y = (yv && +yv.value) || n.getFullYear(),
      m = mv && mv.value;
    return {
      y: y,
      m: m === '' || m == null || m === 'all' ? (y === n.getFullYear() ? n.getMonth() : 11) : +m
    };
  }
  function col(n) {
    try {
      return window.ffCatColor ? window.ffCatColor(n) : '#8FA3B8';
    } catch (e) {
      return '#8FA3B8';
    }
  }
  function nice(v) {
    var q = Math.pow(10, Math.floor(Math.log10(v || 1))),
      n = v / q;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * q;
  }
  // Agrupa os movimentos uma vez, sem reordenar nem modificar os registros.
  function summarize(transactions, year, current, previous, today) {
    const months = Array.from({ length: 12 }, () => [0, 0]);
    const cat = Object.create(null),
      recent = [],
      flow = new Map(),
      prior = [0, 0];
    let net = 0,
      annualNet = 0;
    for (const t of transactions) {
      if (!t.date || (t.type !== 'income' && t.type !== 'expense')) continue;
      const value = N(t.amount),
        index = t.type === 'income' ? 0 : 1;
      const key = t.date.slice(0, 7),
        m = Number(key.slice(5)) - 1;
      if (Number(key.slice(0, 4)) === year && months[m]) {
        months[m][index] += value;
        annualNet += index ? -value : value;
      }
      if (key === previous) prior[index] += value;
      if (key === current) {
        net += index ? -value : value;
        if (index) {
          const name = t.category || 'Outros';
          cat[name] = (cat[name] || 0) + value;
        }
        const pair = flow.get(t.account) || { income: 0, expense: 0 };
        pair[t.type] += value;
        flow.set(t.account, pair);
      }
      if (t.date <= today && (recent.length < 6 || t.date > recent[5].date)) {
        let i = recent.length;
        while (i > 0 && recent[i - 1].date < t.date) i--;
        recent.splice(i, 0, t);
        if (recent.length > 6) recent.pop();
      }
    }
    return { months, cat, flow, prior, recent, net, annualNet };
  }
  let flowMode = 'bars';
  function chart(months, selected) {
    const max = Math.max(0, ...months.flat());
    const limit = nice(max || 1);
    const compact = new Intl.NumberFormat(window.__locale?.() || 'pt-BR', {
      notation: 'compact',
      maximumFractionDigits: 1
    });
    const labels = Array.from({ length: 5 }, (_, k) => compact.format((limit * k) / 4));
    const gutter = Math.max(38, Math.max(...labels.map((x) => x.length)) * 6.5 + 10);
    const money = months[selected];
    const bars = months
      .map(
        (pair, m) => `
 <div class="nx-month" data-index="${m}" data-active="${m === selected}">
   ${pair.map((v, i) => `<i class="nx-point nx-series-${i}" style="bottom:${(100 * v) / limit}%"></i>`).join('')}
   <div class="nx-columns" aria-hidden="true">${pair.map((v, i) => `<i class="nx-series-${i}" style="height:${Math.max(0, (100 * v) / limit)}%;animation-delay:${m * 8}ms"></i>`).join('')}</div>
   <span>${MS[m]}</span><small>${MS[m].slice(0, 1)}</small>
 </div>`
      )
      .join('');
    return `<section class="nx-annual" data-mode="${flowMode}" aria-label="Movimentação mensal">
  <div class="nx-caption"><strong>Fluxo mensal</strong>
   ${
     max
       ? `<div class="nx-modes" role="group" aria-label="Visualização do fluxo">
   <button type="button" data-mode="bars" aria-label="Barras" title="Barras"><svg viewBox="0 0 24 24"><path d="M5 19V9m7 10V4m7 15v-7"/></svg></button>
   <button type="button" data-mode="lines" aria-label="Linhas" title="Linhas"><svg viewBox="0 0 24 24"><path d="m3 17 6-8 5 4 7-9"/></svg></button></div>`
       : ''
   }<div class="nx-step">
   <button type="button" aria-label="Mês anterior do gráfico" data-step="-1">‹</button>
   <output>${MS[selected]}</output>
   <button type="button" aria-label="Próximo mês do gráfico" data-step="1">›</button>
  </div></div>
  <div class="nx-totals" aria-live="polite">${['Entradas', 'Gastos'].map((name, i) => `<div><span><i class="nx-series-${i}"></i>${name}</span><b class="acc-val">${$$(money[i])}</b></div>`).join('')}</div>
  ${
    max
      ? `<div class="nx-plot" style="margin-inline-start:${gutter}px" tabindex="0" role="slider" aria-label="Mês do fluxo" aria-valuemin="1" aria-valuemax="12" aria-valuenow="${selected + 1}" aria-valuetext="${MS[selected]}">
   <svg class="nx-lines" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
    ${[0, 1].map((i) => `<polyline points="${months.map((pair, m) => [(m + 0.5) * 100, 200 - (200 * pair[i]) / limit].join(',')).join(' ')}" vector-effect="non-scaling-stroke" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke="${i ? 'var(--flow-out)' : 'var(--flow-in)'}"/>`).join('')}
   </svg>
   ${[0, 1, 2, 3, 4].map((k) => `<div class="nx-tick" aria-hidden="true" style="bottom:${k * 25}%"><span>${labels[k]}</span></div>`).join('')}
   ${bars}</div>`
      : '<p class="nx-none">O gráfico aparece após o primeiro lançamento do ano.</p>'
  }
 </section>`;
  }
  function wire(months, selected, year) {
    const root = document.querySelector('#ffD .nx-annual');
    if (!root) return;
    const nodes = [...root.querySelectorAll('.nx-month')];
    const values = root.querySelectorAll('.nx-totals b');
    const output = root.querySelector('output');
    function choose(m) {
      if (m === selected || !months[m]) return;
      if (nodes.length) {
        nodes[selected].dataset.active = 'false';
        nodes[m].dataset.active = 'true';
      }
      selected = m;
      output.textContent = MS[m];
      plot?.setAttribute('aria-valuenow', m + 1);
      plot?.setAttribute('aria-valuetext', MS[m]);
      values.forEach((node, i) => {
        node.textContent = $$(months[m][i]);
      });
      if (
        !document.documentElement.hasAttribute('data-noanim') &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        root.querySelector('.nx-totals').animate?.(
          [
            { opacity: 0.5, transform: 'translateY(3px)' },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 160, easing: 'ease-out' }
        );
    }
    root
      .querySelectorAll('[data-step]')
      .forEach((btn) => (btn.onclick = () => choose((selected + Number(btn.dataset.step) + 12) % 12)));
    const plot = root.querySelector('.nx-plot');
    if (!plot) return;
    const details = document.createElement('button');
    details.className = 'nx-inspect';
    details.type = 'button';
    details.setAttribute('aria-haspopup', 'dialog');
    details.textContent = 'Ver lançamentos do mês  →';
    details.onclick = () =>
      window.nexusMonth?.(
        year + '-' + pad(selected + 1),
        appState.transactions.filter((t) => t.date && ['income', 'expense'].includes(t.type))
      );
    root.append(details);
    const modes = root.querySelectorAll('button[data-mode]');
    function change(mode) {
      root.dataset.mode = flowMode = mode;
      modes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    }
    modes.forEach((b) => (b.onclick = () => change(b.dataset.mode)));
    change(flowMode);
    plot.onkeydown = (e) => {
      const next = {
        ArrowRight: selected + 1,
        ArrowUp: selected + 1,
        ArrowLeft: selected - 1,
        ArrowDown: selected - 1,
        Home: 0,
        End: 11
      };
      if (!Object.hasOwn(next, e.key)) return;
      e.preventDefault();
      choose(Math.max(0, Math.min(11, next[e.key])));
    };
    function inspect(e) {
      const rect = plot.getBoundingClientRect();
      choose(Math.max(0, Math.min(11, Math.floor(((e.clientX - rect.left) * 12) / rect.width))));
    }
    plot.addEventListener('pointerdown', (e) => {
      if (e.button === 0) inspect(e);
    });
    plot.addEventListener('pointermove', (e) => {
      if (e.buttons === 1) inspect(e);
    });
  }
  function ico(c, t) {
    var m;
    try {
      m = catMeta(c, t);
    } catch (e) {
      m = null;
    }
    return m && m[1]
      ? '<i class="fa-' + (m[0] || 'solid') + ' fa-' + m[1] + '"></i>'
      : E((c || '?')[0].toUpperCase());
  }
  function when(d) {
    var t = new Date(),
      k = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()),
      y = new Date(t.getTime() - 864e5),
      ky = y.getFullYear() + '-' + pad(y.getMonth() + 1) + '-' + pad(y.getDate());
    return d === k ? 'Hoje' : d === ky ? 'Ontem' : d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  }
  function savingsPanel(goals) {
    const { totalPiggy, target, funded, goalsPct } = savingsOverview(goals);
    const highlights = [...goals].sort((a, b) => N(b.amount) - N(a.amount)).slice(0, 3);
    const rows = highlights
      .map((p) => {
        const amount = N(p.amount);
        const limit = N(p.target);
        const pct = limit > 0 ? Math.max(0, Math.min(100, Math.round((amount / limit) * 100))) : null;
        const icon = /^fa-[a-z0-9-]+$/.test(p.icon) ? p.icon : 'fa-piggy-bank';
        return `<li class="nx-goal">
        <span class="nx-goal-icon" aria-hidden="true"><i class="fa-solid ${icon}"></i></span>
        <div><div class="nx-goal-title"><strong>${E(p.name || 'Cofrinho')}</strong>
        ${pct === null ? '' : `<b class="acc-val">${pct}%</b>`}</div>
        <small class="acc-val">${$$(amount)}${limit > 0 ? ' de ' + $$(limit) : ''}</small>
        ${pct === null ? '' : `<div class="nx-track acc-val" aria-hidden="true"><i style="width:${pct}%"></i></div>`}</div>
      </li>`;
      })
      .join('');
    return `<section class="cd nx-savings" aria-labelledby="nxSavingsTitle">
      <div class="tl"><h3 class="tt" id="nxSavingsTitle">Saldo em cofrinhos <span class="pill">${goals.length}</span></h3></div>
      <div class="nx-saved">
        <div class="nx-dial" style="--progress:${Math.max(0, goalsPct)}%">
          ${target > 0 ? `<strong class="acc-val">${goalsPct}%</strong>` : '<i class="fa-solid fa-piggy-bank" aria-hidden="true"></i>'}
        </div>
        <div><small>Total guardado</small><b class="acc-val">${$$(totalPiggy)}</b>
        ${target > 0 ? `<small class="acc-val">Metas · ${$$(funded)} de ${$$(target)}</small>` : ''}</div>
      </div>
      ${rows ? `<ul class="nx-goals">${rows}</ul>` : '<p class="nx-goal-empty">Crie um cofrinho para acompanhar sua primeira meta.</p>'}
      <button type="button" class="nx-open-goals" onclick="switchTab('piggybanks')">${goals.length ? 'Ver cofrinhos' : 'Abrir cofrinhos'} <span aria-hidden="true">→</span></button>
    </section>`;
  }
  function stack(balances, total, flow, month) {
    const all = appState.accounts || [];
    const ac = all
      .slice()
      .sort((a, b) => balances.get(b) - balances.get(a))
      .slice(0, 4);
    if (!ac.length)
      return '<div class="em"><div>Cadastre suas contas para vê-las aqui<br><button class="pill" style="margin-top:.7rem" onclick="acGo()">Cadastrar contas</button></div></div>';
    const period = month.slice(5) + '/' + month.slice(0, 4);
    let h = '<div class="nx-wallet">';
    ac.forEach((a, i) => {
      const totals = flow.get(a.id) || { income: 0, expense: 0 };
      const name = E(a.name || 'Conta');
      const theme = /mercado pago/i.test(a.name)
        ? 'sea'
        : /nubank/i.test(a.name)
          ? i % 2
            ? 'iris'
            : 'plum'
          : ['ink', 'sea', 'iris', 'plum'][i % 4];
      const logo = window.logoHTML?.(a, 32) || name[0];
      const balanceText = $$(balances.get(a));
      h +=
        '<div class="nx-account"><button type="button" class="nx-bank ' +
        theme +
        '" aria-pressed="false" title="Virar cartão para ver o movimento do mês" style="--order:' +
        i +
        '">' +
        '<span class="nx-turn"><span class="nx-face">' +
        '<span class="nx-id"><span class="nx-logo">' +
        logo +
        '</span><strong>' +
        name +
        '</strong></span>' +
        '<span class="nx-money acc-val' +
        (balanceText.length > 13 ? ' nx-long' : '') +
        '">' +
        balanceText +
        '</span>' +
        '<span class="nx-flip"><span>Movimento</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 9a8 8 0 1 0 0 6M20 3v6h-6"/></svg></span></span>' +
        '<span class="nx-face nx-reverse" aria-hidden="true"><span class="nx-id"><strong>' +
        name +
        '</strong><span>' +
        period +
        '</span></span>' +
        '<span class="nx-flows"><span>↙ Entradas<b class="acc-val">' +
        $$(totals.income) +
        '</b></span><span>↗ Gastos<b class="acc-val">' +
        $$(totals.expense) +
        '</b></span></span></span></span></button>' +
        '<button type="button" class="nx-statement" data-account="' +
        E(a.id) +
        '" aria-label="Abrir extrato de ' +
        name +
        '" title="Abrir extrato"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></button></div>';
    });
    return (
      h +
      '</div><button type="button" class="ctot" onclick="switchTab(\'accounts\')"><span>' +
      (all.length > ac.length ? 'Ver todas as ' : 'Total em ') +
      all.length +
      (all.length === 1 ? ' conta' : ' contas') +
      ' →' +
      '</span><b class="acc-val">' +
      $$(total) +
      '</b></button>'
    );
  }
  let lastSignature,
    lastLogos = [];
  function render() {
    var tab = $('tab-dashboard');
    if (!tab || typeof appState === 'undefined') return;
    top();
    document.body.classList.toggle('ffd-on', cur() === 'dashboard');
    var el = $('ffD');
    if (!el) {
      el = document.createElement('section');
      el.id = 'ffD';
      tab.insertBefore(el, tab.firstChild);
    }
    const r = ref(),
      mk = r.y + '-' + pad(r.m + 1),
      pk = r.m ? r.y + '-' + pad(r.m) : r.y - 1 + '-12';
    const {
      months,
      cat,
      flow,
      prior,
      recent: rec,
      net: nm,
      annualNet: yr
    } = summarize(appState.transactions || [], r.y, mk, pk, localToday());
    const balances = new Map((appState.accounts || []).map((a) => [a, N(accBalance(a))]));
    const b = { has: balances.size > 0, v: [...balances.values()].reduce((sum, n) => sum + n, 0) };
    var big = b.has ? b.v : yr,
      prev = big - nm,
      pc = prev !== 0 ? (nm / Math.abs(prev)) * 100 : null;
    var ks = Object.keys(cat).sort(function (a, c) {
        return cat[c] - cat[a];
      }),
      tot = ks.reduce(function (s, k) {
        return s + cat[k];
      }, 0),
      nmU = ((appState.settings && appState.settings.name) || 'Felipe').split(' ')[0],
      ci = months[r.m][0],
      ce = months[r.m][1],
      pi = prior[0],
      pe = prior[1],
      MNF = [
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
      dl2 = function (a, b) {
        return b > 0 ? ((a - b) / b) * 100 : null;
      },
      dt2 = function (v, inv) {
        if (v == null) return '<em class="mu">sem base anterior</em>';
        var good = inv ? v <= 0 : v >= 0;
        return (
          '<em class="' +
          (good ? 'up' : 'dn') +
          '">' +
          (v >= 0 ? '▲ ' : '▼ ') +
          Math.abs(v).toFixed(0) +
          '% vs mês ant.</em>'
        );
      },
      sv = ci - ce,
      rate = ci > 0 ? (sv / ci) * 100 : null,
      goals = appState.piggybanks || [],
      sig = JSON.stringify([
        goals.map((p) => [p.id, p.name, p.icon, p.amount, p.target]),
        months,
        nmU,
        big,
        nm,
        ci,
        ce,
        pi,
        pe,
        pc,
        yr,
        ks.map(function (k) {
          return [k, cat[k]];
        }),
        rec.map(function (t) {
          return [t.id, t.desc, t.amount, t.date, t.category, t.type];
        }),
        (appState.accounts || []).map(function (a) {
          return [a.id, a.name, a.color, balances.get(a), flow.get(a.id)];
        }),
        r,
        appState.settings?.currency,
        appState.settings?.lang,
        document.documentElement.dataset.accent,
        document.documentElement.dataset.theme,
        document.body.classList.contains('hide-vals')
      ]);
    const logos = (appState.accounts || []).map((a) => a.logo);
    if (lastSignature === sig && el.firstElementChild && logos.every((logo, i) => logo === lastLogos[i]))
      return;

    $('nxHomeHead').innerHTML =
      '<div class="gr"><h2>Olá, ' +
      E(nmU) +
      '!</h2><p>Visão geral · ' +
      MNF[r.m] +
      ' de ' +
      r.y +
      '</p></div><div class="nx-tools"><button class="sr" id="ffDs">' +
      IC.s +
      'Pesquisar<kbd>Ctrl K</kbd></button><button type="button" class="nx-add" onclick="quickAdd()" aria-keyshortcuts="n">+ Novo lançamento <kbd>N</kbd></button></div>';
    var h =
      '<div class="r1"><div class="cd or nx-balance"><div class="tl"><div class="tt">' +
      IC.g +
      (b.has ? 'Saldo em contas' : 'Resultado do ano') +
      '</div><span class="pill">Ano ' +
      r.y +
      '</span></div><div class="bal"><b class="acc-val">' +
      $$(big) +
      '</b>' +
      (pc == null
        ? ''
        : '<span class="pill">' +
          (pc >= 0 ? '▲ +' : '▼ −') +
          Math.abs(pc).toFixed(2).replace('.', ',') +
          '% no mês</span>') +
      '</div>' +
      chart(months, r.m) +
      '</div>';
    h +=
      '<div class="cd nx-accounts"><div class="tl"><div class="tt">Minhas contas <span class="pill">' +
      (appState.accounts || []).length +
      '</span></div><button class="pill" onclick="acGo()">' +
      IC.p +
      ' Adicionar</button></div>' +
      stack(balances, b.v, flow, mk) +
      '<div class="ba"><button onclick="switchTab(\'incomes\')">' +
      IC.d +
      'Depositar</button><button onclick="switchTab(\'expenses\')">' +
      IC.u +
      'Sacar</button></div></div>' +
      savingsPanel(goals) +
      '</div>';
    h +=
      '<div class="cd ex-card"><div class="ex-top"><div><small>Resumo do mês</small><span class="ex-big">' +
      MNF[r.m] +
      ' de ' +
      r.y +
      '</span></div><button type="button" class="ex-eye" aria-label="Ocultar valores" onclick="ffEye()"><i class="fa-solid fa-eye"></i></button></div><div class="ex-kpis"><div class="ex-k"><small>Receitas</small><b class="acc-val">' +
      $$(ci) +
      '</b>' +
      dt2(dl2(ci, pi), false) +
      '</div><div class="ex-k"><small>Despesas</small><b class="acc-val">' +
      $$(ce) +
      '</b>' +
      dt2(dl2(ce, pe), true) +
      '</div><div class="ex-k"><small>Economia</small><b class="acc-val">' +
      $$(sv) +
      '</b><em class="' +
      (sv >= 0 ? 'up' : 'dn') +
      '">' +
      (sv >= 0 ? 'Sobrou no mês' : 'Acima da receita') +
      '</em></div><div class="ex-k"><small>Poupança</small><b>' +
      (rate == null ? '—' : rate.toFixed(0) + '%') +
      '</b><div class="ex-bar"><i style="width:' +
      Math.max(0, Math.min(100, rate == null ? 0 : rate)) +
      '%"></i></div></div></div></div>';
    h +=
      '<div class="r2' +
      (ks.length <= 3 && rec.length >= 4 ? ' nx-aside' : '') +
      '"><div class="cd"><div class="hd"><h3>Transações recentes</h3><button onclick="switchTab(\'history\')">Ver todas</button></div>' +
      (rec.length
        ? rec
            .map(function (t) {
              var c = t.category || 'Outros',
                inc = t.type === 'income';
              return (
                '<div class="tx"><span class="ic" style="background:' +
                col(c) +
                '">' +
                ico(c, t.type) +
                '</span><div class="m"><b>' +
                E(t.desc || c) +
                '</b><small>' +
                when(t.date) +
                '</small></div><span class="st">' +
                E(c) +
                '</span><span class="am acc-val ' +
                (inc ? 'p' : 'n') +
                '">' +
                (inc ? '+ ' : '− ') +
                $$(N(t.amount)) +
                '</span></div>'
              );
            })
            .join('')
        : '<div class="no">Nenhum lançamento neste período.<br><button class="nx-first" onclick="quickAdd()">Adicionar lançamento</button></div>') +
      '</div>';
    h +=
      '<div class="cd"><div class="hd"><h3>Despesas por categoria</h3><button onclick="switchTab(\'analysis\')">Ver análises</button></div>' +
      (ks.length
        ? '<div class="cg">' +
          ks
            .slice(0, 6)
            .map(function (k) {
              return (
                '<div class="ct" style="--share:' +
                Math.max(0, Math.min(100, tot ? (cat[k] / tot) * 100 : 0)) +
                '%;--tone:' +
                col(k) +
                '"><span class="ic" style="background:' +
                col(k) +
                '">' +
                ico(k, 'expense') +
                '</span><div><span>' +
                E(k) +
                '</span><b class="acc-val">' +
                $$(cat[k]) +
                '</b><small>' +
                (tot ? (cat[k] / tot) * 100 : 0).toFixed(0) +
                '% do mês</small></div></div>'
              );
            })
            .join('') +
          '</div>'
        : '<div class="no">Sem despesas em ' + MS[r.m].toLowerCase() + '.</div>') +
      '</div></div>';
    const insights = $('ffIns');
    el.innerHTML = h;
    if (insights) el.querySelector('.r2').append(insights);
    for (const button of el.querySelectorAll('.nx-statement')) {
      button.onclick = () => {
        const account = appState.accounts.find((a) => String(a.id) === button.dataset.account);
        if (!account) return;
        window._accSel = account.id;
        switchTab('accounts');
      };
    }
    wire(months, r.m, r.y);
    lastSignature = sig;
    lastLogos = logos;
    var s = $('ffDs');
    if (s)
      s.onclick = function () {
        var q = document.querySelector('.sk-sbtn');
        if (q) q.click();
      };
    [].forEach.call(
      document.querySelectorAll('#tab-dashboard .vd-side>*').length
        ? document.querySelectorAll('#tab-dashboard .vd-side>*')
        : [],
      function (c) {
        if (/^\s*Minhas contas/i.test(c.textContent)) c.classList.add('ffdup');
      }
    );
    [].forEach.call(
      document.querySelectorAll(
        '#tab-dashboard .vd-card,#tab-dashboard .vd-grid .bg-dark-card,#tab-dashboard .vd-grid section,#tab-dashboard .vd-grid>*>*'
      ),
      function (c) {
        var t = (c.querySelector('h3,h2') || {}).textContent || '';
        if (
          /Últimas Movimenta|Gastos por Categoria|Minhas contas/i.test(t.trim()) &&
          c !== el &&
          !c.querySelector('#ffD')
        )
          c.classList.add('ffdup');
      }
    );
  }
  var _sw = window.switchTab;
  window.switchTab = function (id) {
    var r = _sw.apply(this, arguments);
    setTimeout(function () {
      top();
      document.body.classList.toggle('ffd-on', cur() === 'dashboard');
    }, 30);
    return r;
  };
  window.ffRefRender = render;
  if (window.__registerDashboardEnhancer) window.__registerDashboardEnhancer(render);
  document.addEventListener('DOMContentLoaded', render, { once: true });
  let frame = 0;
  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      render();
    });
  }
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-accent']
  });
  let hidden = document.body.classList.contains('hide-vals');
  new MutationObserver(() => {
    const next = document.body.classList.contains('hide-vals');
    if (hidden !== next) {
      hidden = next;
      schedule();
    }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
