(function () {
  var q = 0;
  function fix() {
    q = 0;
    [].forEach.call(document.querySelectorAll('img:not([loading])'), function (i) {
      i.loading = 'lazy';
      i.decoding = 'async';
    });
    [].forEach.call(document.querySelectorAll('button:not([aria-label])'), function (b) {
      if (b.textContent.trim()) return;
      var t =
        b.getAttribute('title') ||
        (/edit/i.test(b.getAttribute('onclick') || '')
          ? 'Editar'
          : /delete|del[A-Z]|remove/i.test(b.getAttribute('onclick') || '')
            ? 'Excluir'
            : '');
      if (t) b.setAttribute('aria-label', t);
    });
  }
  new MutationObserver(function () {
    if (!q) q = requestAnimationFrame(fix);
  }).observe(document.body, { childList: true, subtree: true });
  fix();
})();
