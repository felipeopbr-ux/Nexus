(function () {
  'use strict';
  var NK = 'ff_notif_v1',
    SK = 'ff_notif_seen_v1',
    PK = 'ff_notif_prefs_v1';
  var DEF = {
    backup: true,
    negative: true,
    accounts: true,
    goals: true,
    recurring: true,
    daily: false,
    dailyHour: 20,
    browser: false
  };
  var ICON = { info: 'fa-circle-info', warn: 'fa-triangle-exclamation', good: 'fa-circle-check' };
  var $ = function (id) {
    return document.getElementById(id);
  };
  var pad = function (n) {
    return String(n).padStart(2, '0');
  };
  function rd(k, d) {
    try {
      var v = JSON.parse(volatileUI.getItem(k));
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  }
  function wr(k, v) {
    try {
      volatileUI.setItem(k, JSON.stringify(v));
    } catch (e) {}
  }
  function prefs() {
    return Object.assign({}, DEF, rd(PK, {}));
  }
  function items() {
    var l = rd(NK, []);
    return Array.isArray(l) ? l : [];
  }
  function seen() {
    var s = rd(SK, []);
    return Array.isArray(s) ? s : [];
  }
  function esc2(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ago(ts) {
    var s = Math.max(1, Math.round((Date.now() - ts) / 1000));
    if (s < 60) return 'agora';
    var m = Math.round(s / 60);
    if (m < 60) return 'há ' + m + ' min';
    var h = Math.round(m / 60);
    if (h < 24) return 'há ' + h + ' h';
    var d = Math.round(h / 24);
    return d === 1 ? 'ontem' : 'há ' + d + ' dias';
  }
  function money(v) {
    try {
      return formatCurr(v);
    } catch (e) {
      return 'R$ ' + Number(v).toFixed(2);
    }
  }
  function badge() {
    var n = items().filter(function (x) {
      return !x.r;
    }).length;
    document.querySelectorAll('.nf-badge').forEach(function (b) {
      b.textContent = n > 9 ? '9+' : String(n);
      b.style.display = n ? 'block' : 'none';
    });
    document.querySelectorAll('.nf-bell').forEach(function (b) {
      b.setAttribute('aria-label', n ? 'Notificações (' + n + ' não lidas)' : 'Notificações');
    });
  }
  function sys(title, body, key) {
    if (!prefs().browser || !('Notification' in window) || Notification.permission !== 'granted') return;
    var o = { body: body, tag: key, icon: window.APP_LOGO_URI, badge: window.APP_LOGO_URI };
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker
          .getRegistration()
          .then(function (r) {
            if (r && r.showNotification) r.showNotification(title, o);
            else new Notification(title, o);
          })
          .catch(function () {
            try {
              new Notification(title, o);
            } catch (e) {}
          });
      } else new Notification(title, o);
    } catch (e) {}
  }
  window.ffNotify = function (key, lvl, title, text, go, pref) {
    if (pref && prefs()[pref] === false) return false;
    var s = seen();
    if (s.indexOf(key) >= 0) return false;
    s.push(key);
    wr(SK, s.slice(-500));
    var l = items();
    l.unshift({ k: key, t: Date.now(), l: lvl || 'info', ti: title, tx: text, go: go || '', r: 0 });
    wr(NK, l.slice(0, 50));
    badge();
    sys(title, text, key);
    refreshPanel();
    return true;
  };
  window.ffNfPrefs = prefs;
  function closePanel() {
    var p = $('nfPanel');
    if (p) p.remove();
    document.removeEventListener('mousedown', outside, true);
    document.removeEventListener('keydown', keyEsc);
  }
  function outside(e) {
    var p = $('nfPanel');
    if (p && !p.contains(e.target) && !(e.target.closest && e.target.closest('.nf-bell'))) closePanel();
  }
  function keyEsc(e) {
    if (e.key === 'Escape') closePanel();
  }
  function listHTML() {
    var l = items();
    if (!l.length)
      return '<div class="nf-e"><i class="fa-regular fa-bell-slash"></i>Nenhuma notificação por enquanto.<br>Avisos de backup, metas, saldo e lembretes aparecem aqui.</div>';
    return l
      .map(function (x, i) {
        return (
          '<div class="nf-it' +
          (x.r ? '' : ' un') +
          '" data-i="' +
          i +
          '"><span class="nf-ic ' +
          esc2(x.l) +
          '"><i class="fa-solid ' +
          (ICON[x.l] || ICON.info) +
          '"></i></span><div class="nf-b"><div class="nf-t">' +
          esc2(x.ti) +
          '</div><div class="nf-x">' +
          esc2(x.tx) +
          '</div><div class="nf-w">' +
          ago(x.t) +
          '</div></div>' +
          (x.r ? '' : '<span class="nf-d"></span>') +
          '</div>'
        );
      })
      .join('');
  }
  function refreshPanel() {
    var p = $('nfPanel');
    if (!p) return;
    p.querySelector('.nf-list').innerHTML = listHTML();
    var un = items().filter(function (x) {
      return !x.r;
    }).length;
    p.querySelector('.nf-h b').textContent = 'Notificações' + (un ? ' (' + un + ')' : '');
  }
  function go(dest) {
    closePanel();
    if (dest === 'quick') {
      try {
        quickAdd();
      } catch (e) {}
    } else if (dest) {
      try {
        switchTab(dest);
      } catch (e) {}
    }
  }
  window.ffNfToggle = function (btn) {
    if ($('nfPanel')) return closePanel();
    var p = document.createElement('div');
    p.id = 'nfPanel';
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', 'Notificações');
    p.innerHTML =
      '<div class="nf-h"><b>Notificações</b><div class="a"><button class="nf-link" data-a="read">Marcar lidas</button><button class="nf-link" data-a="clear">Limpar</button></div></div><div class="nf-list"></div><div class="nf-f"><button class="nf-link" data-a="cfg"><i class="fa-solid fa-gear" style="margin-right:.3rem"></i>Configurar avisos</button></div>';
    document.body.appendChild(p);
    var r = btn.getBoundingClientRect(),
      w = p.offsetWidth,
      left = Math.min(Math.max(8, r.right - w), window.innerWidth - w - 8);
    p.style.top = Math.round(r.bottom + 8) + 'px';
    p.style.left = Math.round(left) + 'px';
    refreshPanel();
    p.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'),
        it = e.target.closest('.nf-it');
      if (a) {
        var act = a.getAttribute('data-a');
        if (act === 'read') {
          var l = items();
          l.forEach(function (x) {
            x.r = 1;
          });
          wr(NK, l);
          badge();
          refreshPanel();
        } else if (act === 'clear') {
          wr(NK, []);
          badge();
          refreshPanel();
        } else if (act === 'cfg') go('settings');
        return;
      }
      if (it) {
        var l2 = items(),
          x = l2[Number(it.getAttribute('data-i'))];
        if (!x) return;
        x.r = 1;
        wr(NK, l2);
        badge();
        refreshPanel();
        if (x.go) go(x.go);
      }
    });
    document.addEventListener('mousedown', outside, true);
    document.addEventListener('keydown', keyEsc);
  };
  function check() {
    if(!window.nexusReady)return;
    var S = appState;
    if (!S || !Array.isArray(S.transactions)) return;
    if (document.getElementById('pinLock') || document.documentElement.classList.contains('locked')) return;
    var p = prefs(),
      now = new Date(),
      tk = localToday(),
      mk = now.getFullYear() + '-' + pad(now.getMonth() + 1);
    var MN = [
      'janeiro',
      'fevereiro',
      'março',
      'abril',
      'maio',
      'junho',
      'julho',
      'agosto',
      'setembro',
      'outubro',
      'novembro',
      'dezembro'
    ];
    try {
      var bd = S.settings && S.settings.backupDays != null ? Number(S.settings.backupDays) : 7;
      if (bd > 0 && S.transactions.length) {
        var last = Number(volatileUI.getItem(STORAGE_KEY + '_last')) || 0;
        if (last && Date.now() - last > bd * 864e5)
          ffNotify(
            'backup_' + Math.floor(Date.now() / (bd * 864e5)),
            'warn',
            'Hora de fazer backup',
            last
              ? 'Faz mais de ' + bd + ' dias desde o último backup. Exporte o JSON para guardar seus dados.'
              : 'Você ainda não fez nenhum backup. Exporte o JSON para guardar seus dados.',
            'settings',
            'backup'
          );
      }
      var inc = 0,
        exp = 0;
      S.transactions.forEach(function (t) {
        if (String(t.date).slice(0, 7) !== mk) return;
        if (t.type === 'income') inc += Number(t.amount) || 0;
        else if (t.type === 'expense') exp += Number(t.amount) || 0;
      });
      if (inc > 0 && exp > inc)
        ffNotify(
          'neg_' + mk,
          'warn',
          'Gastos acima das entradas',
          'Em ' + MN[now.getMonth()] + ' você gastou ' + money(exp) + ' e recebeu ' + money(inc) + '.',
          'expenses',
          'negative'
        );
      else if (inc > 0 && exp >= inc * 0.9)
        ffNotify(
          'near_' + mk,
          'warn',
          'Gastos perto do limite do mês',
          'Você já usou ' + Math.round((exp / inc) * 100) + '% das entradas de ' + MN[now.getMonth()] + '.',
          'expenses',
          'negative'
        );
      (S.accounts || []).forEach(function (a) {
        var b = accBalance(a);
        if (b < 0)
          ffNotify(
            'accneg_' + a.id + '_' + mk,
            'warn',
            'Saldo negativo em ' + a.name,
            'Saldo atual: ' + money(b) + '.',
            'accounts',
            'accounts'
          );
      });
      (S.piggybanks || []).forEach(function (q) {
        var tgt = Number(q.target) || 0,
          amt = Number(q.amount) || 0;
        if (!(tgt > 0)) return;
        if (amt >= tgt) {
          ffNotify(
            'goal_' + q.id + '_' + tgt,
            'good',
            'Meta alcançada!',
            '"' + q.name + '" chegou a ' + money(amt) + '.',
            'piggybanks',
            'goals'
          );
          return;
        }
        if (q.deadline) {
          var days = Math.ceil((new Date(q.deadline + 'T00:00:00') - new Date(tk + 'T00:00:00')) / 864e5);
          if (days >= 0 && days <= 7)
            ffNotify(
              'dl_' + q.id + '_' + q.deadline,
              'info',
              'Prazo da meta se aproxima',
              '"' +
                q.name +
                '" vence ' +
                (days === 0 ? 'hoje' : 'em ' + days + (days === 1 ? ' dia' : ' dias')) +
                '. Faltam ' +
                money(tgt - amt) +
                '.',
              'piggybanks',
              'goals'
            );
          else if (days < 0)
            ffNotify(
              'dlp_' + q.id + '_' + q.deadline,
              'warn',
              'Prazo da meta passou',
              '"' + q.name + '" não atingiu o valor-alvo. Faltam ' + money(tgt - amt) + '.',
              'piggybanks',
              'goals'
            );
        }
      });
      if (
        p.daily &&
        now.getHours() >= Number(p.dailyHour) &&
        !S.transactions.some(function (t) {
          return t.date === tk;
        })
      )
        ffNotify(
          'daily_' + tk,
          'info',
          'Registre os gastos de hoje',
          'Você ainda não lançou nada hoje. Toque aqui para um lançamento rápido.',
          'quick',
          'daily'
        );
    } catch (e) {
      console.warn('[notificações]', e);
    }
  }
  window.ffNfPref = function (k, v) {
    var p = prefs();
    p[k] = k === 'dailyHour' ? Number(v) : !!v;
    wr(PK, p);
    if (k === 'daily' || k === 'dailyHour') check();
    showToast('Preferência salva!');
  };
  window.ffNfBrowser = function (on) {
    var p = prefs();
    if (!on) {
      p.browser = false;
      wr(PK, p);
      showToast('Avisos do navegador desativados.');
      return renderSettings();
    }
    if (!('Notification' in window)) {
      showToast('Este navegador não suporta avisos do sistema.', 'error');
      return renderSettings();
    }
    if (Notification.permission === 'denied') {
      showToast('Os avisos estão bloqueados nas configurações do navegador para este site.', 'error');
      return renderSettings();
    }
    var done = function (res) {
      p.browser = res === 'granted';
      wr(PK, p);
      showToast(
        p.browser ? 'Avisos do navegador ativados!' : 'Permissão não concedida.',
        p.browser ? 'success' : 'error'
      );
      renderSettings();
    };
    var rq = Notification.requestPermission(done);
    if (rq && rq.then) rq.then(done);
  };
  window.ffNfTest = function () {
    var ok = ffNotify(
      'test_' + Date.now(),
      'info',
      'Notificação de teste',
      'Tudo certo! É assim que os avisos vão aparecer.',
      ''
    );
    if (ok) showToast('Teste enviado. Veja o sino.');
  };
  function cfgCard() {
    var p = prefs(),
      perm = 'Notification' in window ? Notification.permission : 'unsupported';
    var row = function (l, c, h) {
      return (
        '<div class="flex items-center justify-between gap-3 py-2 border-b border-dark-border/40 last:border-0"><div class="min-w-0"><div class="text-xs text-gray-200">' +
        l +
        '</div>' +
        (h ? '<div class="text-[10px] text-gray-500 mt-0.5">' + h + '</div>' : '') +
        '</div><div class="shrink-0">' +
        c +
        '</div></div>'
      );
    };
    var cb = function (k) {
      return (
        '<input type="checkbox" class="w-4 h-4" ' +
        (p[k] ? 'checked' : '') +
        ' onchange="ffNfPref(\'' +
        k +
        '\',this.checked)">'
      );
    };
    var hours = [];
    for (var h = 6; h <= 23; h++)
      hours.push(
        '<option value="' +
          h +
          '"' +
          (Number(p.dailyHour) === h ? ' selected' : '') +
          '>' +
          pad(h) +
          ':00</option>'
      );
    var IN =
      'bg-dark-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500';
    var B1 = 'px-3 py-2 text-xs rounded-xl bg-dark-border hover:bg-gray-800 text-gray-300 transition';
    var browser =
      perm === 'unsupported'
        ? '<span class="text-xs text-gray-500">Indisponível</span>'
        : perm === 'denied'
          ? '<span class="text-xs text-rose-400">Bloqueado no navegador</span>'
          : '<input type="checkbox" class="w-4 h-4" ' +
            (p.browser && perm === 'granted' ? 'checked' : '') +
            ' onchange="ffNfBrowser(this.checked)">';
    return (
      '<div id="ffNfCard" class="bg-dark-card border border-dark-border rounded-2xl p-5"><div class="flex items-center gap-2 mb-3"><span class="w-7 h-7 rounded-lg bg-gold-500/10 text-gold-500 flex items-center justify-center text-xs"><i class="fa-solid fa-bell"></i></span><h3 class="text-sm font-bold text-white">Notificações</h3></div>' +
      row('Lembrete de backup', cb('backup'), 'Usa o intervalo definido em Backup') +
      row('Gastos acima das entradas', cb('negative'), 'Avisa quando o mês fica no vermelho ou perto disso') +
      row('Saldo negativo em contas', cb('accounts')) +
      row('Metas e prazos', cb('goals'), 'Meta alcançada, prazo chegando ou vencido') +
      row('Lançamentos automáticos', cb('recurring'), 'Quando recorrências e parcelas são criadas') +
      row('Lembrete diário de lançar gastos', cb('daily'), 'Só se ainda não houver lançamento no dia') +
      (p.daily
        ? row(
            'Horário do lembrete',
            '<select class="' +
              IN +
              '" onchange="ffNfPref(\'dailyHour\',this.value)">' +
              hours.join('') +
              '</select>'
          )
        : '') +
      row(
        'Avisos do navegador',
        browser,
        'Também mostra o aviso fora do app. Funciona com o app aberto ou instalado; não há envio com o app totalmente fechado.'
      ) +
      '<div class="flex flex-wrap gap-2 pt-3"><button onclick="ffNfTest()" class="' +
      B1 +
      '"><i class="fa-solid fa-paper-plane mr-1"></i>Enviar teste</button></div></div>'
    );
  }
  (window.ffCards = window.ffCards || {}).notify = cfgCard;
  afterEdit(check, 2500);
  window.addEventListener('nexus:loaded',check);
  window.addEventListener('load', function () {
    badge();

    setInterval(
      function () {
        check();
        refreshPanel();
      },
      10 * 60 * 1000
    );
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        check();
        badge();
      }
    });
  });
})();
