(function () {
  'use strict';
  var $ = function (id) {
    return document.getElementById(id);
  };
  var MN = [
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
  ];
  var N = function (v) {
      return Number(v) || 0;
    },
    R = function (v) {
      return '<span class="acc-val">' + formatCurr(v) + '</span>';
    };
  var mlabel = function (k) {
    return MN[+k.slice(5, 7) - 1] + ' de ' + k.slice(0, 4);
  };
  var flow = function () {
    return (appState.transactions || []).filter(function (t) {
      return t.type === 'income' || t.type === 'expense';
    });
  };
  var monthsOf = function () {
    var o = {};
    flow().forEach(function (t) {
      o[String(t.date).slice(0, 7)] = 1;
    });
    return Object.keys(o).sort().reverse();
  };
  var tabs = {};
  function addTab(id, label, icon, sub, render) {
    tabs[id] = { label: label, icon: icon, sub: sub, render: render };
    var nav = document.querySelector('nav'),
      st = $('nav-settings');
    var b = document.createElement('button');
    b.id = 'nav-' + id;
    b.className =
      'nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200';
    b.setAttribute('onclick', "switchTab('" + id + "')");
    b.innerHTML = '<i class="fa-solid ' + icon + ' w-5 text-center"></i><span>' + label + '</span>';
    nav.insertBefore(b, st || null);
    document
      .querySelector('main')
      .insertAdjacentHTML(
        'beforeend',
        '<section id="tab-' +
          id +
          '" class="tab-content hidden space-y-6"><div class="nb" id="nb-' +
          id +
          '"></div></section>'
      );
  }
  function draw(id) {
    var el = $('nb-' + id);
    if (el)
      try {
        tabs[id].render(el);
      } catch (e) {
        console.error(e);
        el.innerHTML = '<div class="nb-card nb-mut">Não consegui montar esta aba.</div>';
      }
  }
  function pills(items, cur, fn) {
    return (
      '<div class="nb-tabs">' +
      items
        .map(function (x) {
          return (
            '<button class="' +
            (x[0] === cur ? 'on' : '') +
            '" onclick="' +
            fn +
            "('" +
            x[0] +
            "')" +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function monthSel(id, cur, fn, extra) {
    return (
      '<select id="' +
      id +
      '" class="nb-in" onchange="' +
      fn +
      '()">' +
      (extra || '') +
      monthsOf()
        .map(function (k) {
          return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + mlabel(k) + '</option>';
        })
        .join('') +
      '</select>'
    );
  }
  function renderGoals(el) {
    var P = appState.piggybanks || [],
      L = appState.piggyLogs || [],
      now = new Date(),
      since = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()).toISOString().slice(0, 10);
    if (!P.length) {
      el.innerHTML = '<div class="nb-card nb-mut">Crie um cofrinho para acompanhar uma meta com prazo.</div>';
      return;
    }
    el.innerHTML =
      '<div class="nb-g">' +
      P.map(function (p) {
        var tgt = N(p.target),
          amt = N(p.amount),
          pct = tgt > 0 ? Math.min(100, (amt / tgt) * 100) : 0,
          left = Math.max(0, tgt - amt);
        var net =
          L.filter(function (l) {
            return l.piggyId === p.id && l.date >= since;
          }).reduce(function (s, l) {
            return (
              s +
              (/deposit|transfer_in/.test(l.type)
                ? N(l.amount)
                : /withdraw|transfer_out/.test(l.type)
                  ? -N(l.amount)
                  : 0)
            );
          }, 0) / 3;
        var info = '',
          tag = '';
        if (!(tgt > 0)) info = 'Edite o cofrinho para definir o valor da meta.';
        else if (left <= 0) tag = '<span class="nb-tag nb-pos">Concluída</span>';
        else {
          if (net > 0) {
            var m = Math.ceil(left / net),
              d = new Date(now.getFullYear(), now.getMonth() + m, 1);
            info =
              'No ritmo atual (' +
              formatCurr(net) +
              '/mês) você chega em ' +
              MN[d.getMonth()].slice(0, 3).toLowerCase() +
              '/' +
              d.getFullYear() +
              '.';
          } else info = 'Sem depósitos nos últimos 3 meses para projetar.';
          if (p.deadline) {
            var ml = Math.max(1, Math.ceil((new Date(p.deadline + 'T00:00:00') - now) / 2629800000)),
              need = left / ml,
              late = new Date(p.deadline + 'T23:59:59') < now;
            info =
              (late
                ? 'Prazo vencido. '
                : 'Guarde ' + formatCurr(need) + '/mês por ' + ml + (ml > 1 ? ' meses' : ' mês') + '. ') +
              info;
            tag = late
              ? '<span class="nb-tag nb-neg">Atrasada</span>'
              : net >= need
                ? '<span class="nb-tag nb-pos">No ritmo</span>'
                : '<span class="nb-tag" style="color:#FF9F0A">Abaixo do ritmo</span>';
          }
        }
        return (
          '<div class="nb-card"><div class="nb-row" style="border:0;padding:0"><h3>' +
          esc(p.name) +
          '</h3>' +
          tag +
          '</div><div class="s">' +
          R(amt) +
          (tgt > 0 ? ' de ' + R(tgt) : '') +
          '</div><div class="nb-bar"><i style="width:' +
          pct.toFixed(1) +
          '%"></i></div><div class="s" style="margin:0 0 .6rem">' +
          info +
          '</div><label class="s">Prazo <input type="date" class="nb-in" value="' +
          esc(p.deadline || '') +
          '" onchange="nbGoal(\'' +
          esc(p.id) +
          '\',this.value)"></label></div>'
        );
      }).join('') +
      '</div>';
  }
  window.nbGoal = function (id, v) {
    var p = appState.piggybanks.find(function (x) {
      return x.id === id;
    });
    if (!p) return;
    if (v) p.deadline = v;
    else delete p.deadline;
    saveData();
    renderGoals($('nb-goals'));
  };
  var an = { v: 'cmp', a: '', b: '' };
  var IGN = 'ff_anom_ignore';
  var ign = function () {
    try {
      return JSON.parse(volatileUI.getItem(IGN)) || [];
    } catch (e) {
      return [];
    }
  };
  function byCat(key, ty) {
    var o = {};
    flow().forEach(function (t) {
      if (t.type === ty && String(t.date).startsWith(key)) {
        var k = t.category || 'Outros';
        o[k] = (o[k] || 0) + N(t.amount);
      }
    });
    return o;
  }
  function sumM(key, ty) {
    return flow().reduce(function (s, t) {
      return s + (t.type === ty && String(t.date).startsWith(key) ? N(t.amount) : 0);
    }, 0);
  }
  function cmpHtml() {
    var ms = monthsOf();
    if (ms.length < 2)
      return '<div class="nb-card nb-mut">Preciso de lançamentos em pelo menos 2 meses para comparar.</div>';
    if (!an.b) {
      an.b = ms[0];
      an.a = ms[1];
    }
    var A = byCat(an.a, 'expense'),
      B = byCat(an.b, 'expense'),
      cats = Object.keys(Object.assign({}, A, B)).sort(function (x, y) {
        return Math.abs((B[y] || 0) - (A[y] || 0)) - Math.abs((B[x] || 0) - (A[x] || 0));
      });
    var d = function (x, y) {
      var df = y - x;
      return (
        '<span class="' +
        (df > 0 ? 'nb-neg' : df < 0 ? 'nb-pos' : 'nb-mut') +
        '">' +
        (df > 0 ? '▲ ' : df < 0 ? '▼ ' : '') +
        formatCurr(Math.abs(df)) +
        (x > 0 ? ' (' + Math.round((df / x) * 100) + '%)' : '') +
        '</span>'
      );
    };
    var ia = sumM(an.a, 'income'),
      ib = sumM(an.b, 'income'),
      ea = sumM(an.a, 'expense'),
      eb = sumM(an.b, 'expense');
    return (
      '<div class="nb-card"><div class="nb-row" style="border:0;padding:0 0 .75rem"><div><h3>Comparar meses</h3><div class="s">Gastos por categoria, do maior movimento ao menor</div></div><div style="display:flex;gap:.5rem;flex-wrap:wrap">' +
      monthSel('nbA', an.a, 'nbCmp') +
      '<span class="nb-mut" style="align-self:center">vs</span>' +
      monthSel('nbB', an.b, 'nbCmp') +
      '</div></div><div class="nb-wrap"><table class="nb-tbl"><thead><tr><th>Categoria</th><th class="r">' +
      mlabel(an.a).split(' de ')[0].slice(0, 3) +
      '</th><th class="r">' +
      mlabel(an.b).split(' de ')[0].slice(0, 3) +
      '</th><th class="r">Diferença</th></tr></thead><tbody>' +
      cats
        .map(function (k) {
          return (
            '<tr><td>' +
            esc(k) +
            '</td><td class="r">' +
            R(A[k] || 0) +
            '</td><td class="r">' +
            R(B[k] || 0) +
            '</td><td class="r">' +
            d(A[k] || 0, B[k] || 0) +
            '</td></tr>'
          );
        })
        .join('') +
      '<tr style="font-weight:700"><td>Total de gastos</td><td class="r">' +
      R(ea) +
      '</td><td class="r">' +
      R(eb) +
      '</td><td class="r">' +
      d(ea, eb) +
      '</td></tr><tr style="font-weight:700"><td>Entradas</td><td class="r">' +
      R(ia) +
      '</td><td class="r">' +
      R(ib) +
      '</td><td class="r">' +
      d(ib, ia)
        .replace(/nb-neg/g, 'X')
        .replace(/nb-pos/g, 'nb-neg')
        .replace(/X/g, 'nb-pos') +
      '</td></tr><tr style="font-weight:700"><td>Resultado</td><td class="r">' +
      R(ia - ea) +
      '</td><td class="r">' +
      R(ib - eb) +
      '</td><td class="r nb-mut">' +
      formatCurr(Math.abs(ib - eb - (ia - ea))) +
      (ib - eb >= ia - ea ? ' a mais' : ' a menos') +
      '</td></tr></tbody></table></div></div>'
    );
  }
  function findOdd() {
    var ex = flow().filter(function (t) {
        return t.type === 'expense';
      }),
      g = {},
      out = [],
      hid = ign();
    ex.forEach(function (t) {
      (g[t.category || 'Outros'] = g[t.category || 'Outros'] || []).push(t);
    });
    Object.keys(g).forEach(function (k) {
      var a = g[k];
      if (a.length < 5) return;
      var m =
          a.reduce(function (s, t) {
            return s + N(t.amount);
          }, 0) / a.length,
        sd = Math.sqrt(
          a.reduce(function (s, t) {
            return s + Math.pow(N(t.amount) - m, 2);
          }, 0) / a.length
        );
      a.forEach(function (t) {
        if (N(t.amount) > m + 2 * sd && N(t.amount) >= 1.8 * m)
          out.push({ t: t, why: 'Acima do padrão de ' + esc(k) + ' (média ' + formatCurr(m) + ')' });
      });
    });
    var grp = {};
    flow().forEach(function (t) {
      var key =
        t.type +
        '|' +
        N(t.amount).toFixed(2) +
        '|' +
        String(t.desc)
          .toLowerCase()
          .replace(/[^a-z]/g, '');
      (grp[key] = grp[key] || []).push(t);
    });
    Object.keys(grp).forEach(function (k) {
      var a = grp[k].sort(function (x, y) {
        return x.date < y.date ? -1 : 1;
      });
      for (var i = 1; i < a.length; i++)
        if ((new Date(a[i].date) - new Date(a[i - 1].date)) / 864e5 <= 1)
          out.push({ t: a[i], why: 'Possível duplicado de ' + formatDate(a[i - 1].date) });
    });
    return out
      .filter(function (o) {
        return hid.indexOf(o.t.id) < 0;
      })
      .sort(function (x, y) {
        return x.t.date < y.t.date ? 1 : -1;
      });
  }
  function oddHtml() {
    var o = findOdd();
    return (
      '<div class="nb-card"><h3>Fora do padrão</h3><div class="s">Gastos muito acima da média da categoria e lançamentos que parecem duplicados</div>' +
      (o.length
        ? '<div style="margin-top:.5rem">' +
          o
            .slice(0, 60)
            .map(function (x) {
              return (
                '<div class="nb-row"><div style="min-width:0"><div>' +
                esc(x.t.desc) +
                ' <span class="nb-mut">· ' +
                formatDate(x.t.date) +
                '</span></div><div class="s">' +
                x.why +
                '</div></div><div style="display:flex;align-items:center;gap:.6rem"><b>' +
                R(x.t.amount) +
                '</b><button class="nb-b" onclick="nbIgn(\'' +
                esc(x.t.id) +
                '\')">Ignorar</button></div></div>'
              );
            })
            .join('') +
          '</div>'
        : '<p class="nb-mut" style="margin-top:.75rem">Nada suspeito por enquanto.</p>') +
      '</div>'
    );
  }
  function renderAn(el) {
    el.innerHTML =
      pills(
        [
          ['cmp', 'Comparar meses'],
          ['odd', 'Fora do padrão']
        ],
        an.v,
        'nbAn'
      ) + (an.v === 'cmp' ? cmpHtml() : oddHtml());
  }
  window.nbAn = function (v) {
    an.v = v;
    draw('analysis');
  };
  window.nbCmp = function () {
    an.a = $('nbA').value;
    an.b = $('nbB').value;
    draw('analysis');
  };
  window.nbIgn = function (id) {
    var l = ign();
    l.push(id);
    try {
      volatileUI.setItem(IGN, JSON.stringify(l));
    } catch (e) {}
    draw('analysis');
  };
  window.addEventListener('load', function () {
    var rp = window.renderPiggybanks;
    if (typeof rp === 'function') {
      window.renderPiggybanks = function () {
        var r = rp.apply(this, arguments);
        try {
          renderGoals($('nb-goals'));
        } catch (e) {
          console.error('[Análises] Falha ao atualizar metas:', e);
        }
        return r;
      };
    }
    addTab(
      'analysis',
      'Análises',
      'fa-chart-column',
      'Compare meses e encontre gastos fora do padrão',
      renderAn
    );
    var sw = window.switchTab;
    if (typeof sw !== 'function') {
      console.error('[Análises] Navegação principal indisponível; módulo não instalou o interceptador.');
      return;
    }
    window.switchTab = function (id) {
      sw.apply(this, arguments);
      var mb = $('monthBar');
      if (mb) mb.style.display = tabs[id] || id === 'settings' ? 'none' : '';
      if (!tabs[id]) return;
      $('pageTitle').textContent = tabs[id].label;
      $('pageSubtitle').textContent = tabs[id].sub;
      var h = $('pageHeaderLogo');
      h.className =
        'w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg bg-gold-500/10 text-gold-500 border-gold-500/20';
      h.innerHTML = '<i class="fa-solid ' + tabs[id].icon + '"></i>';
      draw(id);
    };
  });
})();
