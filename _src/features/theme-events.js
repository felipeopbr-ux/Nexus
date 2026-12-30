(function () {
  var o = window.__applyTheme;
  if (!o) return;
  function m() {
    try {
      var v = getComputedStyle(document.documentElement)
        .getPropertyValue('--c-bg')
        .trim()
        .split(/\s+/)
        .join(',');
      var e = document.querySelector('meta[name=theme-color]');
      if (e && v) e.setAttribute('content', 'rgb(' + v + ')');
    } catch (x) {}
  }
  window.__applyTheme = function () {
    var r = o.apply(this, arguments);
    m();
    return r;
  };
  window.addEventListener('load', m);
})();
