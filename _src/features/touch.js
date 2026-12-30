(function () {
  try {
    if (!matchMedia('(pointer:coarse)').matches) return;
    document.addEventListener('focusin', function (e) {
      var t = e.target;
      if (!t || !/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
      setTimeout(function () {
        if (
          document.activeElement !== t ||
          (matchMedia('(max-width:767px),(pointer:coarse)').matches && t.closest('.nx-panel,.nv-card'))
        )
          return;
        try {
          t.scrollIntoView({ block: 'center', behavior: 'smooth' });
        } catch (_) {}
      }, 320);
    });
  } catch (_) {}
})();
