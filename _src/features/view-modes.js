(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  function bar(items, cur, fn) {
    return (
      '<div class="nb-tabs ff-sub">' +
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
  var NW = [
    ['res', 'Resumo e evolução'],
    ['bd', 'Bens e dívidas']
  ];
  function nwApply(el) {
    const view = get('ff_nw_view', 'res') === 'bd' ? 'bd' : 'res';
    el.querySelectorAll('[data-nw]').forEach((panel) => {
      panel.hidden = panel.dataset.nw !== view;
    });
    el.querySelectorAll('.ff-sub button').forEach((button, index) => {
      const active = NW[index][0] === view;
      button.classList.toggle('on', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  window.ffNwView = function (v) {
    put('ff_nw_view', v);
    var el = $('nb-fxnw');
    if (el) nwApply(el);
  };
  window.ffNwSplit = function (el) {
    if (!el.querySelector('.ff-sub')) el.firstElementChild.insertAdjacentHTML('afterend', bar(NW, 'res', 'ffNwView'));
    nwApply(el);
  };
})();
