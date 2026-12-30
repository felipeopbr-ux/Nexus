window.ffEye = function () {
  var on = !document.body.classList.contains('hide-vals');
  if (typeof setPref === 'function') setPref('hideVals', on);
  else document.body.classList.toggle('hide-vals', on);
};
