(function () {
  var $ = function (i) {
    return document.getElementById(i);
  };
  function build() {
    ['incomeForm', 'expenseForm'].forEach(function (id) {
      var f = $(id);
      if (!f) return;
      var c = f.closest('.bg-dark-card');
      if (!c || c.classList.contains('vf-card')) return;
      c.classList.add('vf-card');
      const trigger = c.firstElementChild;
      const compact = matchMedia('(max-width: 1023px)');
      const sync = () => {
        if (compact.matches) {
          trigger.setAttribute('role', 'button');
          trigger.tabIndex = 0;
          trigger.setAttribute('aria-controls', id);
          trigger.setAttribute('aria-expanded', String(c.classList.contains('vf-open')));
        } else {
          for (const key of ['role', 'tabindex', 'aria-controls', 'aria-expanded'])
            trigger.removeAttribute(key);
        }
      };
      trigger.addEventListener('click', () => {
        if (!compact.matches) return;
        c.classList.toggle('vf-open');
        sync();
      });
      trigger.addEventListener('keydown', (event) => {
        if (compact.matches && ['Enter', ' '].includes(event.key)) {
          event.preventDefault();
          trigger.click();
        }
      });
      compact.addEventListener('change', sync);
      sync();
    });
  }
  if (document.readyState === 'complete') build();
  else window.addEventListener('load', build);
})();
