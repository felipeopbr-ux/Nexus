var RENDER = { fxnw: renderNW, fxcr: renderCR },
  CUR = null;
window.addEventListener('nexus:refresh-view', ({ detail }) => {
  if (CUR && detail === 'tab-' + CUR) draw(CUR, true);
});
function draw(id, fromCloud = false) {
  var el = $('nb-' + id);
  if (!el) return;
  try {
    RENDER[id](el, fromCloud);
  } catch (e) {
    console.error(e);
    el.innerHTML = '<div class="nb-card nb-mut">Não consegui montar esta aba.</div>';
  }
}
function redraw() {
  if (CUR && RENDER[CUR]) draw(CUR);
}
function invalidField(id, message) {
  $(id).focus();
  toast(message, 'error');
}
var need = function (v, m) {
  if (!(v > 0)) {
    toast(m, 'error');
    return false;
  }
  return true;
};
