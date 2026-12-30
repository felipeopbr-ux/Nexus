(function () {
  const DEF = {
    name: '',
    hideVals: false,
    lockMin: 5,
    backupDays: 7,
    evolStart: 8,
    fontPct: 100,
    theme: 'dark',
    accent: 'blue',
    compact: false,
    noAnim: false,
    lang: 'pt',
    currency: 'BRL',
    dateFmt: 'dmy',
    startTab: 'dashboard',
    startPeriod: 'month'
  };
  const BOOL = ['hideVals', 'compact', 'noAnim'];
  const NEW = ['theme', 'accent', 'compact', 'noAnim'];
  const NUM = ['lockMin', 'backupDays', 'evolStart', 'fontPct'];

  function getS() {
    appState.settings = Object.assign({}, DEF, appState.settings || {});
    return appState.settings;
  }
  window.applySettings = function (initial) {
    const S = getS(),
      n = S.name.trim() || 'Visitante';
    document.title = 'Nexus | Finanças Pessoais';
    document.querySelectorAll('h1.font-bold').forEach((h) => {
      h.textContent = n;
    });
    const ini =
      n
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase() || 'FF';
    document.querySelectorAll('.bg-gradient-to-tr').forEach((el) => {
      if (
        el.id !== 'brandLogo' &&
        el.id !== 'brandLogoM' &&
        el.children.length === 0 &&
        el.textContent.trim().length <= 3
      )
        el.textContent = ini;
    });
    const foot = document.querySelector('#sidebar [class*="text-[10px]"]');
    if (foot) foot.textContent = n + ' v4.0';
    document.documentElement.style.fontSize = S.fontPct === 100 ? '' : S.fontPct + '%';
    if (initial && S.hideVals) document.body.classList.add('hide-vals');
  };
  window.setPref = function (k, v) {
    const S = getS();
    S[k] = NUM.includes(k)
      ? Number(v)
      : BOOL.includes(k)
        ? v === true || v === '1' || v === 'true'
        : String(v).slice(0, 40);
    saveData();
    if (k === 'hideVals') document.body.classList.toggle('hide-vals', S.hideVals);
    applySettings(false);
    if (k === 'lockMin' && window.pinResetIdle) window.pinResetIdle();
    if (k === 'evolStart' || k === 'fontPct')
      setTimeout(() => {
        try {
          updateDashboard();
        } catch (_) {}
      }, 50);
    if (['theme', 'accent', 'compact', 'noAnim'].includes(k)) window.__applyTheme(S);
    if (NEW.includes(k))
      setTimeout(() => {
        try {
          updateDashboard();
        } catch (_) {}
        renderSettings();
      }, 30);
    if (k !== 'name') showToast('Configuração salva!');
  };
  function ensureArrays() {
    ['transactions', 'piggybanks', 'piggyLogs', 'accounts', 'transfers', 'templates'].forEach((k) => {
      appState[k] = Array.isArray(appState[k]) ? appState[k] : [];
    });
  }
  window.restorePrevious = async function () {
    const raw = volatileUI.getItem(STORAGE_KEY + '_prev');
    if (!raw) return showToast('Não há cópia anterior.', 'error');
    if (
      !(await ffAsk(
        'Restaurar a cópia anterior? Os dados atuais serão trocados por ela (e guardados no lugar, para você poder voltar).'
      ))
    )
      return;
    try {
      const prev = JSON.parse(raw),
        cur = JSON.stringify(appState);
      appState = prev;
      ensureArrays();
      volatileUI.setItem(STORAGE_KEY + '_prev', cur);
      saveData();
      applySettings();
      fillAccSelects();
      refreshAll();
      renderAccounts();
      renderSettings();
      showToast('Cópia anterior restaurada!');
    } catch (e) {
      showToast('A cópia anterior está ilegível.', 'error');
    }
  };
  window.wipeAll = async function () {
    if (
      !(await ffAsk(
        'Apagar TODOS os dados (lançamentos, cofrinhos, contas)? Uma cópia fica guardada para restaurar, mas faça um backup JSON antes.'
      ))
    )
      return;
    if (!(await ffAsk('Tem certeza? Esta ação limpa o app inteiro.'))) return;
    try {
      volatileUI.setItem(STORAGE_KEY + '_prev', JSON.stringify(appState));
    } catch (_) {}
    const keep = getS();
    appState = {
      transactions: [],
      piggybanks: [],
      piggyLogs: [],
      accounts: [],
      transfers: [],
      templates: [],
      settings: keep
    };
    saveData();
    fillAccSelects();
    refreshAll();
    renderAccounts();
    renderSettings();
    showToast('Todos os dados foram apagados. Use "Restaurar cópia anterior" para voltar.', 'error');
  };

  const TAB_KEY = 'ff_set_tab';
  window.ffSetTab = function (t) {
    try {
      volatileUI.setItem(TAB_KEY, t);
    } catch (_) {}
    renderSettings();
  };
  window.renderSettingsIfOpen = function () {
    const t = document.getElementById('tab-settings');
    if (t && !t.classList.contains('hidden')) renderSettings();
  };
  window.onPinChange = renderSettingsIfOpen;
  window.addEventListener('load', function () {
    document
      .querySelector('nav')
      .insertAdjacentHTML(
        'beforeend',
        `<button onclick="switchTab('settings')" id="nav-settings" class="nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200"><i class="fa-solid fa-gear w-5 text-center"></i><span>Configurações</span></button>`
      );
    document
      .querySelector('main')
      .insertAdjacentHTML(
        'beforeend',
        '<section id="tab-settings" class="tab-content hidden space-y-6"><div id="setBody"></div></section>'
      );
    const orig = window.switchTab;
    window.switchTab = function (id) {
      orig(id);
      if (id === 'settings') {
        document.getElementById('pageTitle').textContent = 'Configurações';
        document.getElementById('pageSubtitle').textContent = 'Personalize o app, a segurança e os dados';
        const h = document.getElementById('pageHeaderLogo');
        h.className =
          'w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg bg-gold-500/10 text-gold-500 border-gold-500/20';
        h.innerHTML = '<i class="fa-solid fa-gear"></i>';
        renderSettings();
      }
    };
    getS();
    applySettings(true);
    if (window.pinResetIdle) window.pinResetIdle();
  });
})();
