window.addEventListener(
  'load',
  function initializeFinanceApp() {
    loadData();
    initYearFilter();
    document.getElementById('filterMonth').value = String(new Date().getMonth());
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
