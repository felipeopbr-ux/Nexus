let appState = {
  transactions: [],
  piggybanks: [],
  piggyLogs: []
};
const STORAGE_KEY = window.financeKey;
function loadData(record) {
  if (record) {
    try {
      appState = record;

      appState.transactions = appState.transactions || [];
      appState.piggybanks = appState.piggybanks || [];
      appState.piggyLogs = appState.piggyLogs || [];
      appState.transactions.forEach((t) => {
        t.amount = Number(t.amount) || 0;
      });
      appState.piggybanks.forEach((p) => {
        p.amount = Number(p.amount) || 0;
      });
      (appState.goals || []).forEach((g) => {
        if (!appState.piggybanks.some((p) => p.id === 'goal_' + g.id)) {
          const migratedId = 'goal_' + g.id;
          const current = Number(g.current) || 0;
          appState.piggybanks.push({
            id: migratedId,
            name: g.title || 'Meta',
            amount: current,
            target: Number(g.target) || 0,
            deadline: g.deadline || '',
            desc: g.desc || '',
            icon: 'fa-bullseye'
          });
          if (current > 0)
            appState.piggyLogs.push({
              id: 'migration_' + g.id,
              piggyId: migratedId,
              type: 'deposit',
              amount: current,
              desc: 'Saldo inicial migrado da meta',
              date: localToday()
            });
        }
      });
      const hadGoals = (appState.goals || []).length > 0;
      appState.goals = [];
      if (hadGoals) saveData();
    } catch (e) {
      console.error('Erro ao carregar dados', e);
      throw e;
    }
  } else {
    appState = { transactions: [], piggybanks: [], piggyLogs: [] };
    saveData();
  }
}
// A persistência tem um único ponto de entrada. Observadores recebem
// apenas um sinal de edição e não substituem saveData.
const stateEdits = new EventTarget();
function afterEdit(callback, delay = 0) {
  let timer;
  function notify() {
    if (!delay) return callback();
    clearTimeout(timer);
    timer = setTimeout(callback, delay);
  }
  stateEdits.addEventListener('edit', notify);
}
function saveData() {
  if (!window.nexusReady) return;
  window.queueNexusSave();
  stateEdits.dispatchEvent(new Event('edit'));
}
window.addEventListener(
  'load',
  function initializeFinanceApp() {
    loadData();
    initYearFilter();
    document.getElementById('filterMonth').value = String(new Date().getMonth());
    initPiggyMonthFilter();
    setTodayDates();
    updateDashboard();
    setupMobileMenu();
    initExtras();
    initPlan();
    initAccounts();
    initSmart();
  },
  { once: true }
);
function setupMobileMenu() {
  const btn = document.getElementById('mobileMenuBtn');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  function closeMenu() {
    sidebar.classList.add('-translate-x-full');
    overlay.classList.add('hidden');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Abrir menu');
  }
  function toggleMenu() {
    const opening = sidebar.classList.contains('-translate-x-full');
    if (opening) {
      sidebar.classList.remove('-translate-x-full');
      overlay.classList.remove('hidden');
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('aria-label', 'Fechar menu');
    } else {
      closeMenu();
    }
  }
  btn.addEventListener('click', toggleMenu);
  overlay.addEventListener('click', closeMenu);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !sidebar.classList.contains('-translate-x-full')) {
      closeMenu();
      btn.focus();
    }
  });
}
function initYearFilter() {
  const select = document.getElementById('filterYear');
  const currentYear = new Date().getFullYear();
  select.innerHTML = '';
  for (let y = currentYear - 2; y <= currentYear + 2; y++) {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = y;
    opt.className = 'bg-dark-card';
    if (y === currentYear) opt.selected = true;
    select.appendChild(opt);
  }
}
function setTodayDates() {
  const today = localToday();
  document.getElementById('incDate').value = today;
  document.getElementById('expDate').value = today;
}
function switchTab(tabId) {
  window.nxSyncPeriod?.(tabId);
  document.querySelectorAll('.tab-content').forEach((el) => el.classList.add('hidden'));
  document.getElementById(`tab-${tabId}`).classList.remove('hidden');
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.className =
      'nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-dark-hover transition-all duration-200';
  });
  const activeNav = document.getElementById(`nav-${tabId}`);
  if (activeNav) {
    if (tabId === 'incomes') {
      activeNav.className =
        'nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 text-emerald-400 bg-emerald-500/10 border border-emerald-500/20';
    } else if (tabId === 'expenses') {
      activeNav.className =
        'nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 text-rose-400 bg-rose-500/10 border border-rose-500/20';
    } else {
      activeNav.className =
        'nav-btn w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 text-gold-500 bg-gold-500/10 border border-gold-500/20';
    }
  }
  const headerConfig = {
    accounts: {
      title: 'Minhas Contas',
      subtitle: 'Saldo de cada banco e transferências entre contas',
      icon: '<i class="fa-solid fa-building-columns"></i>',
      style: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
    },
    dashboard: {
      title: 'Dashboard',
      subtitle: 'Visão geral do seu patrimônio e fluxo financeiro',
      icon: '<i class="fa-solid fa-table-cells-large"></i>',
      style: 'bg-gold-500/10 text-gold-500 border-gold-500/20'
    },
    incomes: {
      title: 'Entradas de Dinheiro',
      subtitle: 'Gestão completa de recebimentos, salários e ganhos extras',
      icon: '<i class="fa-solid fa-hand-holding-dollar"></i>',
      style: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    },
    expenses: {
      title: 'Lista de Gastos',
      subtitle: 'Controle rigoroso de despesas e saídas operacionais',
      icon: '<i class="fa-solid fa-credit-card"></i>',
      style: 'bg-rose-500/20 text-rose-400 border-rose-500/30'
    },
    piggybanks: {
      title: 'Cofrinhos e Metas',
      subtitle: 'Organize seus objetivos e acompanhe as movimentações por mês',
      icon: '<i class="fa-solid fa-piggy-bank"></i>',
      style: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
    },
    history: {
      title: 'Histórico Central',
      subtitle: 'Auditoria completa e busca de todas as movimentações',
      icon: '<i class="fa-solid fa-clock-rotate-left"></i>',
      style: 'bg-gold-500/10 text-gold-500 border-gold-500/20'
    }
  };
  if (headerConfig[tabId]) {
    const cfg = headerConfig[tabId];
    document.getElementById('pageTitle').textContent = cfg.title;
    document.getElementById('pageSubtitle').textContent = cfg.subtitle;
    const headerLogo = document.getElementById('pageHeaderLogo');
    headerLogo.className = `w-12 h-12 rounded-2xl border flex items-center justify-center text-xl shadow-lg ${cfg.style}`;
    headerLogo.innerHTML = cfg.icon;
  }
  if (tabId === 'dashboard') updateDashboard();
  if (tabId === 'incomes') renderIncomesTable();
  if (tabId === 'expenses') renderExpensesTable();
  if (tabId === 'piggybanks') {
    renderPiggybanks();
    renderPiggyMonthly();
  }
  if (tabId === 'history') renderHistoryTable();
  if (tabId === 'accounts') renderAccounts();
  document.getElementById('sidebar').classList.add('-translate-x-full');
  document.getElementById('sidebarOverlay').classList.add('hidden');
}
function formatCurr(val) {
  return window.fmtMoney
    ? fmtMoney(val || 0)
    : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
}
function formatDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) return window.fmtDate ? fmtDate(parts) : `${parts[2]}/${parts[1]}/${parts[0]}`;
  return dateStr;
}
function piggyTypeLabel(type) {
  return (
    {
      deposit: 'Depósito',
      withdraw: 'Resgate',
      transfer_in: 'Transferência recebida',
      transfer_out: 'Transferência enviada'
    }[type] || type
  );
}
function r2(v) {
  return Math.round((Number(v) + Number.EPSILON) * 100) / 100;
}
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  const content = document.getElementById('toastContent');
  const colorClass =
    type === 'success' ? 'text-emerald-400 border-emerald-500/30' : 'text-rose-400 border-rose-500/30';
  const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
  content.className = `flex items-center space-x-3 px-4 py-3 rounded-xl shadow-2xl bg-dark-card border text-sm font-medium ${colorClass}`;
  content.innerHTML = `<i class="fa-solid ${icon}"></i><span></span>`;
  content.lastElementChild.textContent = msg;
  toast.setAttribute('role', 'status');
  toast.classList.remove('hidden');
  clearTimeout(window._tt);
  window._tt = setTimeout(() => toast.classList.add('hidden'), 6000);
}
