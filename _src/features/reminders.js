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
  function save() {
    saveData();
    draw();
    badge();
  }
  function pending() {
    return appState.transactions.filter(function (t) {
      return t.note && !t.noteDone;
    });
  }
  function badge() {
    var b = $('nav-obs');
    if (!b) return;
    var n = pending().length,
      s = b.querySelector('.obs-n');
    if (!s) {
      s = document.createElement('span');
      s.className =
        'obs-n ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400';
      b.appendChild(s);
    }
    s.textContent = n;
    s.style.display = n ? '' : 'none';
  }
  function row(t) {
    var inc = t.type === 'income';
    return (
      '<div class="rounded-xl border border-dark-border p-3 ' +
      (t.noteDone ? 'opacity-60' : '') +
      '">' +
      '<div class="flex items-start justify-between gap-3"><div class="min-w-0"><div class="text-sm font-semibold text-white">' +
      E(t.desc) +
      '</div>' +
      '<div class="text-[11px] text-gray-500">' +
      dt(t.date) +
      ' · ' +
      E(t.category) +
      '</div></div>' +
      '<div class="text-sm font-bold whitespace-nowrap ' +
      (inc ? 'text-emerald-400' : 'text-rose-400') +
      '">' +
      (inc ? '+' : '-') +
      ' ' +
      brl(t.amount) +
      '</div></div>' +
      '<div class="mt-2 text-xs text-gray-300 ' +
      (t.noteDone ? 'line-through' : '') +
      '"><i class="fa-regular fa-note-sticky text-amber-400 mr-1"></i>' +
      E(t.note) +
      '</div>' +
      '<div class="mt-2 flex gap-2 flex-wrap"><button class="' +
      B +
      '" onclick="ffNoteDone(\'' +
      E(t.id) +
      '\')">' +
      (t.noteDone ? 'Reabrir' : '✔ Resolvido') +
      '</button>' +
      '<button class="' +
      B +
      '" onclick="ffNoteEdit(\'' +
      E(t.id) +
      '\')">Editar</button>' +
      '<button class="' +
      B +
      '" onclick="ffNoteDel(\'' +
      E(t.id) +
      '\')">Remover nota</button></div></div>'
    );
  }
  function draw() {
    var box = $('nb-obs');
    if (!box) return;
    var all = appState.transactions
      .filter(function (t) {
        return t.note;
      })
      .sort(function (a, b) {
        return b.date.localeCompare(a.date);
      });
    var list = all.filter(function (t) {
      return SHOW === 'pend' ? !t.noteDone : SHOW === 'done' ? t.noteDone : true;
    });
    var opts = appState.transactions
      .slice()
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
        '" onclick="ffNoteTab(\'' +
        k +
        '\')">' +
        l +
        '</button>'
      );
    };
    box.innerHTML =
      '<div class="bg-dark-card border border-dark-border rounded-2xl p-5 hx-editor"><h3 class="font-bold text-white text-sm">Nova observação</h3>' +
      '<label>Lançamento<select id="obsTx" class="' +
      IN +
      '">' +
      (opts || '<option value="">Sem lançamentos</option>') +
      '</select></label>' +
      '<label>Observação<textarea id="obsTxt" rows="3" maxlength="300" class="' +
      IN +
      '" placeholder="Ex.: pedir o comprovante desta compra"></textarea></label>' +
      '<button class="' +
      B +
      ' !bg-gold-500/10 !text-gold-500" onclick="ffNoteAdd()">Salvar observação</button></div>' +
      '<div class="flex gap-2 flex-wrap">' +
      tab('pend', 'Pendentes (' + pending().length + ')') +
      tab('done', 'Resolvidas') +
      tab('all', 'Todas') +
      '</div>' +
      '<div class="space-y-2">' +
      (list.length
        ? list.map(row).join('')
        : '<p class="text-xs text-gray-500">Nenhuma observação aqui.</p>') +
      '</div>';
  }
  window.ffNoteTab = function (k) {
    SHOW = k;
    draw();
  };
  window.ffNoteAdd = function () {
    var t = find($('obsTx').value),
      v = $('obsTxt').value.trim();
    if (!t || !v) {
      showToast('Escolha o lançamento e escreva a observação.', 'error');
      return;
    }
    t.note = v;
    t.noteDone = false;
    save();
    showToast('Observação salva!');
  };
  window.ffNoteDone = function (id) {
    var t = find(id);
    if (t) {
      t.noteDone = !t.noteDone;
      save();
    }
  };
  window.ffNoteDel = function (id) {
    var t = find(id);
    if (t) {
      delete t.note;
      delete t.noteDone;
      save();
    }
  };
  window.ffNoteEdit = function (id) {
    var t = find(id);
    if (!t) return;
    Promise.resolve(
      window.ffInput ? ffInput('Editar observação', t.note) : prompt('Editar observação', t.note)
    ).then(function (v) {
      if (v == null || v === false) return;
      v = String(v).trim();
      if (!v) return;
      t.note = v.slice(0, 300);
      save();
    });
  };
  function install() {
    var nav = document.querySelector('#sidebar nav') || document.querySelector('nav'),
      main = document.querySelector('main');
    if (!nav || !main || typeof window.switchTab !== 'function' || !$('tab-settings')) return false;
    if ($('nav-obs')) return true;
    var b = document.createElement('button');
    b.id = 'nav-obs';
    b.className =
      'nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200';
    b.setAttribute('onclick', "switchTab('obs')");
    b.innerHTML = '<i class="fa-regular fa-note-sticky w-5 text-center"></i><span>Observações</span>';
    ($('ng-2') || nav).appendChild(b);
    main.insertAdjacentHTML(
      'beforeend',
      '<section id="tab-obs" class="tab-content hidden space-y-6"><div id="nb-obs" class="space-y-4"></div></section>'
    );
    var sw = window.switchTab;
    window.switchTab = function (id) {
      sw.apply(this, arguments);
      if (id !== 'obs') return;
      var mb = $('monthBar');
      if (mb) mb.style.display = 'none';
      $('pageTitle').textContent = 'Observações';
      $('pageSubtitle').textContent = 'Lembretes e anotações sobre lançamentos';
      var h = $('pageHeaderLogo');
      if (h) {
        h.className =
          'w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg bg-amber-500/10 text-amber-400 border-amber-500/20';
        h.innerHTML = '<i class="fa-regular fa-note-sticky"></i>';
      }
      draw();
    };
    window.addEventListener('nexus:refresh-view', ({ detail }) => {
      if (detail === 'tab-obs') draw();
    });
    var et = window.editTransaction;
    window.editTransaction = function (id) {
      et.apply(this, arguments);
      var m = $('txEditModal'),
        t = find(id),
        cat = $('teCat');
      if (!m || !t || !cat) return;
      cat.insertAdjacentHTML(
        'afterend',
        '<input id="teNote" maxlength="300" placeholder="Observação (opcional)" class="' +
          cat.className +
          '" value="' +
          E(t.note || '') +
          '">'
      );
      m.querySelector('form').addEventListener(
        'submit',
        function () {
          var v = $('teNote').value.trim();
          if (v) {
            if (v !== t.note) t.noteDone = false;
            t.note = v;
          } else {
            delete t.note;
            delete t.noteDone;
          }
          setTimeout(function () {
            saveData();
            badge();
          }, 80);
        },
        true
      );
    };
    badge();
    return true;
  }
  window.addEventListener('load', install, { once: true });
})();
