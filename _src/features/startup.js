document.addEventListener(
  'DOMContentLoaded',
  function initializeFinanceApp() {
    // O primeiro desenho acontece em sync.install, após a leitura da conta.
    initYearFilter();
    document.getElementById('filterMonth').value = String(new Date().getMonth());
    setTodayDates();
    setupMobileMenu();
    initExtras();
    initPlan();
    initAccounts();
    initSmart();
  },
  { once: true }
);
