(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  function bar(items, cur, fn, id) {
    return (
      '<div ' +
      (id ? 'id="' + id + '" ' : '') +
      'class="nb-tabs ff-sub">' +
      items
        .map(function (x) {
          return (
            '<button type="button" class="' +
            (x[0] === cur ? 'on' : '') +
            '" onclick="' +
            fn +
            "('" +
            x[0] +
            '\')">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function get(k, d) {
    try {
      return volatileUI.getItem(k) || d;
    } catch (_) {
      return d;
    }
  }
  function put(k, v) {
    try {
      volatileUI.setItem(k, v);
    } catch (_) {}
  }
  var PIG = [
    ['cof', 'Cofrinhos'],
    ['metas', 'Metas e prazos'],
    ['mes', 'Organização mensal'],
    ['evo', 'Evolução']
  ];
  function pigBlocks() {
    var t = $('tab-piggybanks');
    if (!t) return null;
    var mes = $('piggyMonthlySummary'),
      ev = $('piggyEvolutionYearLabel'),
      g = $('nb-goals');
    return {
      head: t.firstElementChild,
      cof: $('piggyGrid'),
      metas: g && g.parentElement,
      mes: mes && mes.parentElement,
      evo: ev && ev.closest('.bg-dark-card')
    };
  }
  window.ffPigView = function (v) {
    put('ff_pig_view', v);
    var b = pigBlocks();
    if (!b) return;
    ['cof', 'metas', 'mes', 'evo'].forEach(function (k) {
      if (b[k]) b[k].style.display = k === v ? '' : 'none';
    });
    var bx = $('ffPigBar');
    if (bx) bx.outerHTML = bar(PIG, v, 'ffPigView', 'ffPigBar');
  };
  function initPig() {
    var b = pigBlocks();
    if (!b || !b.head || $('ffPigBar')) return;
    b.head.insertAdjacentHTML('afterend', bar(PIG, 'cof', 'ffPigView', 'ffPigBar'));
    ffPigView(get('ff_pig_view', 'cof'));
  }
  var NW = [
    ['res', 'Resumo e evolução'],
    ['bd', 'Bens e dívidas']
  ];
  function nwApply(el) {
    var bx = el.querySelector('.ff-sub'),
      v = get('ff_nw_view', 'res');
    var parts = [].filter.call(el.children, function (x) {
      return x !== bx;
    });
    if (parts.length < 4) return;
    parts[1].style.display = parts[2].style.display = v === 'res' ? '' : 'none';
    parts[3].style.display = v === 'bd' ? '' : 'none';
    if (bx) bx.outerHTML = bar(NW, v, 'ffNwView');
  }
  window.ffNwView = function (v) {
    put('ff_nw_view', v);
    var el = $('nb-fxnw');
    if (el) nwApply(el);
  };
  window.ffNwSplit = function (el) {
    var first = el.firstElementChild;
    if (!first || el.querySelector('.ff-sub')) return;
    first
      .querySelector('.ac-hero')
      .insertAdjacentHTML('beforeend', bar(NW, get('ff_nw_view', 'res'), 'ffNwView'));
    nwApply(el);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPig);
  else initPig();
  window.addEventListener('load', initPig);
})();
