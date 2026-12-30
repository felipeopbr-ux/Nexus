window.hideYear = function (on) {
  var y = document.getElementById('filterYear'),
    b = y && y.parentElement;
  if (b) b.style.display = on ? 'none' : '';
};
window.addEventListener(
  'load',
  () => {
    const switchView = window.switchTab;
    window.switchTab = function (...args) {
      hideYear(false);
      return switchView.apply(this, args);
    };
  },
  { once: true }
);
