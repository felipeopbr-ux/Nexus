(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  function chips() {
    try {
      var a = appState,
        kb = Math.round(JSON.stringify(a).length / 1024),
        c = function (n, s, p) {
          return '<span>' + n.toLocaleString('pt-BR') + ' ' + (n === 1 ? s : p) + '</span>';
        };
      return (
        '<div class="chips">' +
        c((a.transactions || []).length, 'lançamento', 'lançamentos') +
        c((a.accounts || []).length, 'conta', 'contas') +
        c((a.piggybanks || []).length, 'cofrinho', 'cofrinhos') +
        '<span>' +
        kb +
        ' KB de dados</span></div>'
      );
    } catch (e) {
      return '';
    }
  }
  function hero() {
    var t = $('tab-settings');
    if (!t) return;
    var s = appState.settings || {},
      n = s.name || 'Visitante',
      sub = (s.ext && s.ext.sub) || 'Finanças Pessoais';
    var h = $('ffSetHero');
    if (!h) {
      h = document.createElement('div');
      h.id = 'ffSetHero';
      t.insertBefore(h, t.firstChild);
    }
    var html =
      '<div class="av">' +
      String(n).trim().charAt(0).toUpperCase().replace(/[<>&]/g, '') +
      '</div><div style="min-width:0"><b>' +
      String(n).replace(/[<>&"]/g, '') +
      '</b><small>' +
      String(sub).replace(/[<>&"]/g, '') +
      '</small></div><span class="pill">Salvamento automático</span>' +
      chips();
    if (h.innerHTML !== html) h.innerHTML = html;
  }
  function sync() {
    var vis = function (i) {
        return $(i) && !$(i).classList.contains('hidden');
      },
      on = vis('tab-settings') || vis('tab-analysis');
    if (vis('tab-settings')) hero();
    if (window.hideYear)
      try {
        window.hideYear(!!on);
      } catch (e) {}
    var mb = $('ffFilterRow');
    if (mb) mb.style.display = on ? 'none' : '';
  }
  function watchSections() {
    const observer=new MutationObserver(sync);
    for(const id of ['tab-analysis','tab-settings']){
      const tab=$(id);
      if(tab)observer.observe(tab,{attributes:true,attributeFilter:['class']});
    }
    sync();
  }
  window.addEventListener('load',watchSections,{once:true});
  window.addEventListener('nexus:loaded',sync);
  afterEdit(sync,120);
})();
