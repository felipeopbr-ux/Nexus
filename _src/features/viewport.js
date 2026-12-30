(function () {
  const v = window.visualViewport;
  if (!v) return;
  function size() {
    if (v.scale !== 1) return;
    document.documentElement.style.setProperty('--visible-height', v.height + 'px');
    document.documentElement.style.setProperty('--visible-top', v.offsetTop + 'px');
  }
  size();
  v.addEventListener('resize', size);
  v.addEventListener('scroll', size);
})();
