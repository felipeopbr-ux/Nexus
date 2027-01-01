var TABS = {
  fxnw: ['Patrimônio', 'fa-scale-balanced', 'Evolução do patrimônio líquido, metas, bens e dívidas'],
  fxcr: ['Cripto', 'fa-bitcoin-sign', 'Carteira em dólar, preço médio e resultado']
};
function install() {
  var nav = document.querySelector('#sidebar nav') || document.querySelector('nav'),
    main = document.querySelector('main');
  if (
    !nav ||
    !main ||
    typeof window.switchTab !== 'function' ||
    $('nav-fxnw') ||
    !$('tab-settings') ||
    !$('tab-analysis')
  )
    return !!$('nav-fxnw');
  Object.keys(TABS).forEach(function (id) {
    var t = TABS[id],
      b = document.createElement('button');
    b.id = 'nav-' + id;
    b.className =
      'nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200';
    b.setAttribute('onclick', "switchTab('" + id + "')");
    b.innerHTML = '<i class="fa-solid ' + t[1] + ' w-5 text-center"></i><span>' + t[0] + '</span>';
    ($('ng-2') || nav).appendChild(b);
    main.insertAdjacentHTML(
      'beforeend',
      '<section id="tab-' +
        id +
        '" class="tab-content hidden space-y-6"><div class="nb" id="nb-' +
        id +
        '"></div></section>'
    );
  });
  var sw = window.switchTab;
  window.switchTab = function (id) {
    sw.apply(this, arguments);
    CUR = TABS[id] ? id : null;
    if (!CUR) return;
    $('pageTitle').textContent = TABS[id][0];
    $('pageSubtitle').textContent = TABS[id][2];
    var h = $('pageHeaderLogo');
    if (h) {
      h.className =
        'w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg bg-gold-500/10 text-gold-500 border-gold-500/20';
      h.innerHTML = '<i class="fa-solid ' + TABS[id][1] + '"></i>';
    }
    draw(id);
    if (id === 'fxcr' || id === 'fxnw')
      fetchPrices(false).then(function (ok) {
        if (ok && CUR === id) {
          take();
          draw(id);
        }
      });
  };
  return true;
}
window.addEventListener('load', install, { once: true });
