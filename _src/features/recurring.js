(function () {
  'use strict';
  var $ = function (id) {
    return document.getElementById(id);
  };
  var pad = function (n) {
    return String(n).padStart(2, '0');
  };
  function P() {
    var p = (appState.pro = appState.pro || {});
    p.recurring = Array.isArray(p.recurring) ? p.recurring : [];
    return p;
  }
  function genRec() {
    if (!window.nexusReady) return;
    var p = P(),
      now = new Date(),
      cur = now.getFullYear() * 12 + now.getMonth(),
      today = localToday(),
      made = 0;
    p.recurring.forEach(function (r) {
      if (r.paused) return;
      var s = String(r.start || '')
        .split('-')
        .map(Number);
      if (s.length < 2 || !s[0]) return;
      var idx = s[0] * 12 + s[1] - 1;
      if (r.last) {
        var l = r.last.split('-').map(Number);
        idx = l[0] * 12 + l[1];
      }
      for (var m = idx; m <= cur; m++) {
        var k = r.done || 0;
        if (r.count && k >= r.count) break;
        var y = Math.floor(m / 12),
          mo = m % 12,
          d = Math.min(Number(r.day) || 1, new Date(y, mo + 1, 0).getDate());
        var date = y + '-' + pad(mo + 1) + '-' + pad(d);
        if (date > today) break;
        var dup = appState.transactions.some(function (t) {
          return t.recId === r.id && t.date === date;
        });
        if (!dup) {
          var t = {
            id: uid(),
            type: r.type,
            desc: r.count ? r.desc + ' (' + (k + 1) + '/' + r.count + ')' : r.desc,
            amount: r.amount,
            date: date,
            category: r.category,
            recId: r.id
          };
          if (r.type === 'expense') t.method = r.count ? 'Parcelado' : 'Recorrente';
          if (
            r.account &&
            appState.accounts.some(function (a) {
              return a.id === r.account;
            })
          )
            t.account = r.account;
          appState.transactions.push(t);
          made++;
        }
        r.last = y + '-' + pad(mo + 1);
        r.done = k + 1;
      }
    });
    if (made) {
      saveData();
      try {
        updateDashboard();
      } catch (e) {}
      try {
        renderAccounts();
      } catch (e) {}
      if (window.ffNotify)
        window.ffNotify(
          'rec_' + Date.now(),
          'info',
          'Lançamentos automáticos',
          made +
            (made === 1 ? ' lançamento recorrente foi criado' : ' lançamentos recorrentes foram criados') +
            ' automaticamente.',
          'history',
          'recurring'
        );
      else showToast(made + ' lançamento(s) recorrente(s) gerado(s) automaticamente.');
    }
    return made;
  }
  var deferred = null;
  function pwa() {
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferred = e;
      if (volatileUI.getItem('ff_install_no')) return;
      var b = document.createElement('div');
      b.id = 'ffInstall';
      b.innerHTML =
        '<span><b>Instalar o app</b> no seu aparelho</span><button id="ffIyes" style="background:rgb(var(--g5));color:#090d17">Instalar</button><button id="ffIno" style="background:rgb(var(--c-hover));color:rgb(var(--c-text))">Agora não</button>';
      document.body.appendChild(b);
      $('ffIyes').onclick = function () {
        b.remove();
        deferred.prompt();
        deferred = null;
      };
      $('ffIno').onclick = function () {
        b.remove();
        try {
          volatileUI.setItem('ff_install_no', '1');
        } catch (x) {}
      };
    });
    var off = function () {
      $('ffOffline').style.display = navigator.onLine ? 'none' : 'block';
    };
    window.addEventListener('online', off);
    window.addEventListener('offline', off);
    off();
  }
  window.addEventListener('nexus:loaded', genRec);
  window.addEventListener('load', function () {
    pwa();
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') genRec();
    });
  });
})();
