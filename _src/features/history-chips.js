(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  var SECS = { history: 'Histórico', obs: 'Observações', reimb: 'Reembolsos' };
  var GOLD =
    'nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 text-gold-500 bg-gold-500/10 border border-gold-500/20';
  function counts() {
    var t = (typeof appState !== 'undefined' && appState && appState.transactions) || [];
    return {
      obs: t.filter(function (x) {
        return x.note && !x.noteDone;
      }).length,
      reimb: t.filter(function (x) {
        return x.reimbAmt > 0 && !x.reimbDone;
      }).length
    };
  }
  function html(cur) {
    var c = counts();
    function chip(id, label, n) {
      return (
        '<button type="button" class="hc-chip' +
        (cur === id ? ' on' : '') +
        '" aria-pressed="' +
        String(cur === id) +
        '" data-t="' +
        id +
        '" onclick="switchTab(\'' +
        id +
        '\')">' +
        label +
        (n ? '<span class="hc-n">' + n + '</span>' : '') +
        '</button>'
      );
    }
    return (
      '<div class="hc-bar" data-hc="1">' +
      chip('history', 'Lançamentos', 0) +
      chip('obs', 'Observações', c.obs) +
      chip('reimb', 'Reembolsos', c.reimb) +
      '</div>'
    );
  }
  function paint(cur) {
    Object.keys(SECS).forEach(function (id) {
      var s = $('tab-' + id);
      if (!s) return;
      var old = s.querySelector(':scope > .hc-bar');
      if (old) old.remove();
      s.insertAdjacentHTML('afterbegin', html(id));
    });
  }
  function wrap() {
    var sw = window.switchTab;
    if (typeof sw !== 'function' || sw.__hc) return false;
    var n = function (id) {
      var r = sw.apply(this, arguments);
      if (SECS[id]) {
        paint(id);
        if (id !== 'history') {
          var h = $('nav-history');
          if (h) h.className = GOLD;
        }
      }
      return r;
    };
    n.__hc = true;
    window.switchTab = n;
    return true;
  }
  function init() {
    if (!$('tab-history') || !$('tab-obs') || !$('tab-reimb') || typeof window.switchTab !== 'function')
      return false;
    wrap();
    paint('history');
    return true;
  }
  window.addEventListener('load', init, { once: true });
  afterEdit(() => {
    const current = ['history', 'obs', 'reimb'].find((id) =>
      document.getElementById('tab-' + id)?.matches(':not(.hidden)')
    );
    if (current) paint(current);
  }, 60);
})();
