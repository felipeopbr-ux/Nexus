(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  var E = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var brl = function (n) {
    return Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };
  var dt = function (d) {
    var p = String(d).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : d;
  };
  var find = function (id) {
    return appState.transactions.find(function (t) {
      return t.id === id;
    });
  };
  var IN =
    'w-full bg-dark-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500';
  var B =
    'px-3 py-1.5 rounded-lg text-xs font-semibold border border-dark-border text-gray-300 hover:text-white hover:bg-dark-hover';
  var SHOW = 'pend';
  function parse(v, base) {
    // "70%" ou "46,90"
    v = String(v || '')
      .trim()
      .replace(/^R\$\s*/i, '');
    if (!v) return NaN;
    var pct = /%$/.test(v),
      n = parseFloat(v.replace('%', '').replace(/\./g, '').replace(',', '.'));
    if (!isFinite(n) || n <= 0) return NaN;
    var r = pct ? (base * n) / 100 : n;
    return Math.min(Math.round(r * 100) / 100, base);
  }
  function pend() {
    return appState.transactions.filter(function (t) {
      return t.reimbAmt > 0 && !t.reimbDone;
    });
  }
  function after() {
    saveData();
    try {
      refreshAll();
    } catch (e) {}
    draw();
    badge();
  }
  function badge() {
    var b = $('nav-reimb');
    if (!b) return;
    var n = pend().length,
      s = b.querySelector('.obs-n');
    if (!s) {
      s = document.createElement('span');
      s.className =
        'obs-n ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400';
      b.appendChild(s);
    }
    s.textContent = n;
    s.style.display = n ? '' : 'none';
  }
  var _tg = window.tagsHTML;
  window.tagsHTML = function (x) {
    var h = _tg ? _tg.apply(this, arguments) : '',
      t = (x && x.id && find(x.id)) || x;
    if (t && t.note)
      h +=
        '<div class="mt-1 text-[11px] ' +
        (t.noteDone ? 'text-gray-500 line-through' : 'text-amber-400') +
        '"><i class="fa-regular fa-note-sticky mr-1"></i>' +
        E(t.note) +
        '</div>';
    if (t && t.reimbAmt > 0)
      h +=
        '<div class="mt-1 text-[11px] ' +
        (t.reimbDone ? 'text-gray-500' : 'text-emerald-400') +
        '"><i class="fa-solid fa-rotate-left mr-1"></i>Reembolso ' +
        brl(t.reimbAmt) +
        (t.reimbDone ? ' (recebido)' : ' a receber') +
        '</div>';
    return h;
  };
  function row(t) {
    var pc = Math.round((t.reimbAmt / t.amount) * 100);
    return (
      '<div class="rounded-xl border border-dark-border p-3 ' +
      (t.reimbDone ? 'opacity-60' : '') +
      '"><div class="flex items-start justify-between gap-3"><div class="min-w-0">' +
      '<div class="text-sm font-semibold text-white">' +
      E(t.desc) +
      '</div><div class="text-[11px] text-gray-500">' +
      dt(t.date) +
      ' · gasto de ' +
      brl(t.amount) +
      '</div></div>' +
      '<div class="text-right whitespace-nowrap"><div class="text-sm font-bold text-emerald-400">' +
      brl(t.reimbAmt) +
      '</div><div class="text-[11px] text-gray-500">' +
      pc +
      '% · custo líquido ' +
      brl(t.amount - t.reimbAmt) +
      '</div></div></div>' +
      '<div class="mt-2 flex gap-2 flex-wrap">' +
      (t.reimbDone
        ? ''
        : '<button class="' + B + '" onclick="ffRbRecv(\'' + E(t.id) + '\')">✔ Recebi</button>') +
      '<button class="' +
      B +
      '" onclick="ffRbEdit(\'' +
      E(t.id) +
      '\')">Editar</button><button class="' +
      B +
      '" onclick="ffRbDel(\'' +
      E(t.id) +
      '\')">Remover</button></div></div>'
    );
  }
  function draw() {
    var box = $('nb-reimb');
    if (!box) return;
    var all = appState.transactions
      .filter(function (t) {
        return t.reimbAmt > 0;
      })
      .sort(function (a, b) {
        return b.date.localeCompare(a.date);
      });
    var P = pend(),
      toRecv = P.reduce(function (s, t) {
        return s + t.reimbAmt;
      }, 0);
    var got = all
      .filter(function (t) {
        return t.reimbDone;
      })
      .reduce(function (s, t) {
        return s + t.reimbAmt;
      }, 0);
    var list = all.filter(function (t) {
      return SHOW === 'pend' ? !t.reimbDone : SHOW === 'done' ? t.reimbDone : true;
    });
    var opts = appState.transactions
      .filter(function (t) {
        return t.type === 'expense';
      })
      .sort(function (a, b) {
        return b.date.localeCompare(a.date);
      })
      .slice(0, 300)
      .map(function (t) {
        return (
          '<option value="' +
          E(t.id) +
          '">' +
          dt(t.date) +
          ' · ' +
          E(t.desc) +
          ' · ' +
          brl(t.amount) +
          '</option>'
        );
      })
      .join('');
    var tab = function (k, l) {
      return (
        '<button class="' +
        B +
        (SHOW === k ? ' !text-gold-500 !border-gold-500/40' : '') +
        '" onclick="ffRbTab(\'' +
        k +
        '\')">' +
        l +
        '</button>'
      );
    };
    var card = function (l, v, c) {
      return (
        '<div class="bg-dark-card border border-dark-border rounded-2xl p-4"><div class="text-[11px] text-gray-500">' +
        l +
        '</div><div class="text-lg font-bold ' +
        c +
        '">' +
        brl(v) +
        '</div></div>'
      );
    };
    box.innerHTML =
      '<div class="grid grid-cols-2 gap-3">' +
      card('A receber', toRecv, 'text-emerald-400') +
      card('Já recebido', got, 'text-white') +
      '</div>' +
      '<div class="bg-dark-card border border-dark-border rounded-2xl p-5 hx-editor"><h3 class="font-bold text-white text-sm">Novo reembolso esperado</h3>' +
      '<label>Gasto<select id="rbTx" class="' +
      IN +
      '">' +
      (opts || '<option value="">Sem gastos</option>') +
      '</select></label>' +
      '<label>Valor ou percentual a receber<input id="rbVal" class="' +
      IN +
      '" placeholder="Ex.: 70% ou 46,90"></label>' +
      '<button class="' +
      B +
      ' !bg-gold-500/10 !text-gold-500" onclick="ffRbAdd()">Salvar</button></div>' +
      '<div class="flex gap-2 flex-wrap">' +
      tab('pend', 'A receber (' + P.length + ')') +
      tab('done', 'Recebidos') +
      tab('all', 'Todos') +
      '</div>' +
      '<div class="space-y-2">' +
      (list.length ? list.map(row).join('') : '<p class="text-xs text-gray-500">Nada por aqui.</p>') +
      '</div>' +
      '<p class="text-[11px] text-gray-500">Ao tocar em “Recebi”, o app cria uma Entrada (categoria Reembolsos) com o valor recebido.</p>';
  }
  window.ffRbTab = function (k) {
    SHOW = k;
    draw();
  };
  window.ffRbAdd = function () {
    var t = find($('rbTx').value),
      v = t ? parse($('rbVal').value, t.amount) : NaN;
    if (!t || isNaN(v)) {
      showToast('Escolha o gasto e informe % ou valor.', 'error');
      return;
    }
    t.reimbAmt = v;
    t.reimbDone = false;
    after();
    showToast('Reembolso registrado!');
  };
  window.ffRbEdit = function (id) {
    var t = find(id);
    if (!t) return;
    Promise.resolve(
      window.ffInput
        ? ffInput('Quanto vai voltar? (ex.: 70% ou 46,90)', String(t.reimbAmt).replace('.', ','))
        : prompt('Quanto vai voltar?')
    ).then(function (v) {
      var n = v ? parse(v, t.amount) : NaN;
      if (isNaN(n)) return;
      t.reimbAmt = n;
      after();
    });
  };
  window.ffRbDel = function (id) {
    var t = find(id);
    if (t) {
      delete t.reimbAmt;
      delete t.reimbDone;
      after();
    }
  };
  window.ffRbRecv = function (id) {
    var t = find(id);
    if (!t) return;
    Promise.resolve(
      window.ffInput
        ? ffInput('Valor recebido (R$)', String(t.reimbAmt).replace('.', ','))
        : prompt('Valor recebido', t.reimbAmt)
    ).then(function (v) {
      var n = v ? parse(v, t.amount) : NaN;
      if (isNaN(n)) return;
      var d = new Date(),
        today =
          d.getFullYear() +
          '-' +
          String(d.getMonth() + 1).padStart(2, '0') +
          '-' +
          String(d.getDate()).padStart(2, '0');
      appState.transactions.push({
        id: 'rb_' + t.id,
        type: 'income',
        desc: 'Reembolso: ' + t.desc,
        amount: n,
        date: today,
        category: 'Reembolsos',
        method: 'Pix'
      });
      t.reimbAmt = n;
      t.reimbDone = true;
      after();
      showToast('Entrada de reembolso criada!');
    });
  };
  function dupKey(t) {
    return [t.date, t.type, Number(t.amount).toFixed(2), String(t.desc).slice(0, 4).toLowerCase()].join('|');
  }
  function dups() {
    var seen = {},
      out = [];
    appState.transactions.forEach(function (t) {
      var k = dupKey(t);
      if (seen[k]) out.push(t);
      else seen[k] = t;
    });
    return out;
  }
  window.ffDupRemove = function () {
    var d = dups();
    if (!d.length) return;
    Promise.resolve(
      window.ffAsk
        ? ffAsk('Remover ' + d.length + ' lançamento(s) duplicado(s)? Fica o primeiro de cada grupo.')
        : confirm('Remover duplicados?')
    ).then(function (ok) {
      if (!ok) return;
      var ids = {};
      d.forEach(function (t) {
        ids[t.id] = 1;
      });
      appState.transactions = appState.transactions.filter(function (t) {
        return !ids[t.id];
      });
      after();
      if (window.switchTab) switchTab('obs');
    });
  };
  function dupCard() {
    var box = $('nb-obs'),
      d = dups();
    if (!box || !d.length) return;
    box.insertAdjacentHTML(
      'afterbegin',
      '<details class="nx-duplicates"><summary>' +
        d.length +
        (d.length === 1 ? ' possível duplicado' : ' possíveis duplicados') +
        '</summary><div tabindex="0" aria-label="Revisar possíveis duplicados">' +
        d
          .map(function (t) {
            return (
              '<div class="text-xs text-gray-300">' +
              dt(t.date) +
              ' · ' +
              E(t.desc) +
              ' · ' +
              brl(t.amount) +
              '</div>'
            );
          })
          .join('') +
        '</div><button class="' +
        B +
        '" onclick="ffDupRemove()">Remover duplicados</button></details>'
    );
  }
  function install() {
    var nav = document.querySelector('#sidebar nav') || document.querySelector('nav'),
      main = document.querySelector('main');
    if (!nav || !main || !$('nav-obs') || typeof window.switchTab !== 'function') return false;
    if ($('nav-reimb')) return true;
    var b = document.createElement('button');
    b.id = 'nav-reimb';
    b.className = $('nav-obs').className;
    b.setAttribute('onclick', "switchTab('reimb')");
    b.innerHTML = '<i class="fa-solid fa-rotate-left w-5 text-center"></i><span>Reembolsos</span>';
    $('nav-obs').insertAdjacentElement('afterend', b);
    main.insertAdjacentHTML(
      'beforeend',
      '<section id="tab-reimb" class="tab-content hidden space-y-6"><div id="nb-reimb" class="space-y-4"></div></section>'
    );
    window.addEventListener('nexus:refresh-view', ({ detail }) => {
      if (detail === 'tab-reimb') draw();
      if (detail === 'tab-obs') dupCard();
    });
    var sw = window.switchTab;
    window.switchTab = function (id) {
      sw.apply(this, arguments);
      if (id === 'obs') dupCard();
      if (id !== 'reimb') return;
      var mb = $('monthBar');
      if (mb) mb.style.display = 'none';
      $('pageTitle').textContent = 'Reembolsos';
      $('pageSubtitle').textContent = 'Dinheiro que deve voltar para você';
      var h = $('pageHeaderLogo');
      if (h) {
        h.className =
          'w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
        h.innerHTML = '<i class="fa-solid fa-rotate-left"></i>';
      }
      draw();
    };
    badge();
    try {
      refreshAll();
    } catch (e) {}
    return true;
  }
  window.addEventListener('load', install, { once: true });
})();
