window.addEventListener('load', function () {
  setTimeout(function () {
    var t = document.getElementById('tab-piggybanks'),
      v = t && t.querySelector('.vp-stats');
    if (v) {
      t.appendChild(v);
      v.style.order = 1;
    }
  }, 300);
});
