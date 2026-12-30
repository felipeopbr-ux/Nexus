(function () {
  'use strict';
  var $ = function (i) {
    return document.getElementById(i);
  };
  var IN =
    'bg-dark-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500';
  var B1 = 'px-3 py-2 text-xs rounded-xl bg-dark-border hover:bg-dark-hover text-gray-200 transition';
  var BD =
    'px-3 py-2 text-xs rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition';
  var MONTHS = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro'
  ];
  var TABS = [
    ['geral', 'Geral', 'fa-sliders'],
    ['seg', 'Segurança', 'fa-shield-halved'],
    ['dados', 'Dados', 'fa-database'],
    ['pers', 'Personalização', 'fa-wand-magic-sparkles']
  ];
  var TK = 'ff_set_tab';
  var THEMES = [
    ['dark', 'Escuro', '#0C1838'],
    ['light', 'Claro', '#EEF3FF'],
    ['system', 'Automático', 'linear-gradient(90deg,#0C1838 50%,#EEF3FF 50%)']
  ];
  var ACC = [
    ['mint', 'Menta', '#8FE9A9'],
    ['neon', 'Azul Neon', '#3D8EFF'],
    ['mono', 'Minimalista', '#16161A'],
    ['graphite', 'Dark Premium', '#849ECC'],
    ['laranja', 'Laranja', '#FF8A24']
  ];
  var PREF_KEYS = [
    'theme',
    'accent',
    'fontPct',
    'compact',
    'noAnim',
    'currency',
    'dateFmt',
    'lang',
    'startTab',
    'startPeriod',
    'name'
  ];
  function S() {
    return (appState.settings = appState.settings || {});
  }
  function sel(k, opts, cur) {
    return (
      '<select onchange="ffPref(\'' +
      k +
      '\',this.value)" class="' +
      IN +
      '">' +
      opts
        .map(function (o) {
          return (
            '<option value="' +
            o[0] +
            '"' +
            (String(o[0]) === String(cur) ? ' selected' : '') +
            '>' +
            o[1] +
            '</option>'
          );
        })
        .join('') +
      '</select>'
    );
  }
  function chk(k, on) {
    return (
      '<input type="checkbox" class="w-4 h-4" ' +
      (on ? 'checked' : '') +
      ' onchange="ffPref(\'' +
      k +
      '\',this.checked)">'
    );
  }
  function row(l, c, h) {
    return (
      '<div class="ff-row"><div class="min-w-0"><div class="text-xs text-gray-200">' +
      l +
      '</div>' +
      (h ? '<div class="text-[10px] text-gray-500 mt-0.5">' + h + '</div>' : '') +
      '</div><div class="shrink-0">' +
      c +
      '</div></div>'
    );
  }
  function card(ic, t, body, sub) {
    return (
      '<div class="bg-dark-card border border-dark-border rounded-2xl p-5"><div class="flex items-center gap-2 mb-3"><span class="w-7 h-7 rounded-lg bg-gold-500/10 text-gold-500 flex items-center justify-center text-xs"><i class="fa-solid ' +
      ic +
      '"></i></span><div><h3 class="text-sm font-bold text-white">' +
      t +
      '</h3>' +
      (sub ? '<p class="text-[10px] text-gray-500">' + sub + '</p>' : '') +
      '</div></div>' +
      body +
      '</div>'
    );
  }
  function themePick(cur) {
    return (
      '<div class="flex gap-2">' +
      THEMES.map(function (t) {
        return (
          '<button type="button" onclick="ffPref(\'theme\',\'' +
          t[0] +
          '\')" class="flex flex-col items-center gap-1 text-[10px] ' +
          (cur === t[0] ? 'text-gold-500 font-semibold' : 'text-gray-400') +
          '"><span class="w-10 h-7 rounded-lg border-2 ' +
          (cur === t[0] ? 'border-gold-500' : 'border-dark-border') +
          '" style="background:' +
          t[2] +
          '"></span><span>' +
          t[1] +
          '</span></button>'
        );
      }).join('') +
      '</div>'
    );
  }
  function accPick(cur) {
    var PV = {
      mint: ['#0b0c0b', '#1a1c1b', '#8FE9A9'],
      neon: ['#030816', '#0a1a3c', '#3D8EFF'],
      mono: ['#f6f6f7', '#ffffff', '#16161A'],
      graphite: ['#0d0f13', '#1b1f27', '#849ECC'],
      laranja: ['#0c0907', '#1f1610', '#FF8A24']
    };
    return (
      '<div class="ff-acc">' +
      ACC.map(function (a) {
        var p = PV[a[0]],
          on = cur === a[0],
          th =
            a[0] === 'mono'
              ? "ffPref('theme','light');"
              : a[0] === 'graphite'
                ? "ffPref('theme','dark');"
                : '';
        return (
          '<button type="button" aria-label="' +
          a[1] +
          '" onclick="' +
          th +
          "ffPref('accent','" +
          a[0] +
          '\')" class="ffa' +
          (on ? ' on' : '') +
          '"><span class="pv" style="background:' +
          p[0] +
          '"><i style="background:' +
          p[1] +
          '"></i><b style="background:' +
          p[2] +
          '"></b></span><em>' +
          a[1] +
          '</em></button>'
        );
      }).join('') +
      '</div>'
    );
  }
  function kb(s) {
    return String(s || '').length / 1024;
  }
  function fk(n) {
    return n >= 1024 ? (n / 1024).toFixed(2) + ' MB' : n.toFixed(1) + ' KB';
  }
  function vers() {
    try {
      return JSON.parse(volatileUI.getItem(STORAGE_KEY + '_vers')) || [];
    } catch (e) {
      return [];
    }
  }

  window.ffPref = function (k, v) {
    if (['startTab', 'startPeriod', 'currency', 'dateFmt', 'lang'].indexOf(k) >= 0) {
      S()[k] = String(v);
      saveData();
      if (k === 'currency' || k === 'dateFmt' || k === 'lang') {
        try {
          applySettings(false);
          i18nApply();
        } catch (e) {}
        try {
          refreshAll();
        } catch (e) {}
        try {
          renderAccounts();
        } catch (e) {}
      }
      renderSettings();
      showToast('Preferência salva!');
      return;
    }
    setPref(k, v);
  };
  function after() {
    try {
      applySettings(false);
    } catch (e) {}
    try {
      __applyTheme(appState.settings);
    } catch (e) {}
    try {
      i18nApply();
    } catch (e) {}
    try {
      refreshAll();
    } catch (e) {}
    try {
      renderAccounts();
    } catch (e) {}
    renderSettings();
  }
  window.ffResetPrefs = async function () {
    if (
      !(await ffAsk(
        'Redefinir apenas as preferências de Geral (tema, cor, texto, idioma, moeda, data, tela inicial e nome)?\n\nLançamentos, contas, cofrinhos, regras e avisos não serão alterados.'
      ))
    )
      return;
    try {
      snapVersion('Antes de redefinir preferências', true);
    } catch (e) {}
    var s = S();
    PREF_KEYS.forEach(function (k) {
      delete s[k];
    });
    if (s.ext) {
      s.ext.sub = '';
      s.ext.icons = 'color';
    }
    saveData();
    after();
    showToast('Preferências redefinidas. Seus dados foram mantidos.');
  };
  window.ffResetSettings = async function () {
    if (
      !(await ffAsk(
        'Restaurar TODAS as configurações para o padrão (preferências, avisos, mês inicial e backup automático)?\n\nSeus dados financeiros NÃO serão alterados. Regras de categoria e lixeira são mantidas.'
      ))
    )
      return;
    try {
      snapVersion('Antes de restaurar padrões', true);
    } catch (e) {}
    var old = S().ext || {};
    appState.settings = { ext: { rules: old.rules || [], trash: old.trash || [] } };
    try {
      volatileUI.removeItem('ff_notif_prefs_v1');
    } catch (e) {}
    document.body.classList.remove('hide-vals');
    saveData();
    after();
    showToast('Configurações padrão restauradas. Seus dados foram mantidos.');
  };
  window.ffDlVer = function (i) {
    var v = vers()[i];
    if (!v) return;
    var u = URL.createObjectURL(new Blob([v.d], { type: 'application/json' })),
      a = document.createElement('a');
    a.href = u;
    a.download = 'versao_' + new Date(v.t).toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(u);
    }, 4000);
  };
  window.ffDelVerC = async function (i) {
    if (await ffAsk('Excluir esta versão do backup? Não dá para desfazer.')) ffDelVer(i);
  };
  window.ffClearVers = async function () {
    if (!(await ffAsk('Excluir TODAS as versões desta sessão?\n\nSeus dados atuais não serão alterados.')))
      return;
    try {
      volatileUI.removeItem(STORAGE_KEY + '_vers');
    } catch (e) {}
    renderSettings();
    showToast('Versões excluídas.');
  };
  function fmt(t) {
    try {
      return new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    } catch (e) {
      return '';
    }
  }
  function backupList(hasPrev) {
    var v = vers(),
      prevKb = hasPrev ? kb(volatileUI.getItem(STORAGE_KEY + '_prev')) : 0,
      h = '';
    if (hasPrev)
      h +=
        '<div class="ff-row"><span>Cópia anterior <span class="text-gray-500">· ' +
        fk(prevKb) +
        ' · guardada antes de importar/restaurar</span></span><button class="' +
        B1 +
        '" onclick="restorePrevious()">Restaurar</button></div>';
    h += v
      .map(function (x, i) {
        return (
          '<div class="ff-row"><span class="min-w-0">' +
          fmt(x.t) +
          ' <span class="text-gray-500">· ' +
          esc(x.l) +
          ' · ' +
          x.n +
          ' lanç. · ' +
          fk(kb(x.d)) +
          '</span></span><span class="flex gap-1 shrink-0"><button class="' +
          B1 +
          '" onclick="ffRestoreVer(' +
          i +
          ')">Restaurar</button><button class="' +
          B1 +
          '" onclick="ffDlVer(' +
          i +
          ')" aria-label="Baixar"><i class="fa-solid fa-download"></i></button><button class="' +
          B1 +
          '" onclick="ffDelVerC(' +
          i +
          ')" aria-label="Excluir"><i class="fa-solid fa-xmark"></i></button></span></div>'
        );
      })
      .join('');
    if (!h) h = '<p class="text-xs text-gray-500 py-2">Nenhuma versão guardada ainda.</p>';
    return (
      '<h4 class="text-[11px] uppercase tracking-wider font-bold text-gray-400 mt-4 mb-2">Versões da sessão (últimas 10)</h4>' +
      h +
      '<div class="flex flex-wrap gap-2 pt-3"><button class="' +
      B1 +
      '" onclick="ffSnap()"><i class="fa-solid fa-camera mr-1"></i>Salvar versão agora</button>' +
      (v.length ? '<button class="' + BD + '" onclick="ffClearVers()">Excluir todas</button>' : '') +
      '</div>'
    );
  }
  window.renderSettings = function () {
    var el = $('setBody');
    if (!el) return;
    var s = S(),
      X = window.ffCards || {},
      ex = X.extra ? X.extra() : {},
      e = s.ext || {};
    var hasPrev = !!volatileUI.getItem(STORAGE_KEY + '_prev');
    var last = Number(volatileUI.getItem(STORAGE_KEY + '_last')) || 0;

    var tab = 'geral';
    try {
      tab = volatileUI.getItem(TK) || 'geral';
    } catch (x) {}
    if (tab === 'contas') tab = 'pers';
    if (
      !TABS.some(function (t) {
        return t[0] === tab;
      })
    )
      tab = 'geral';
    var sample = '';
    try {
      sample = formatCurr(1234.5) + ' · ' + formatDate('2026-11-06');
    } catch (x) {}

    var P = {
      geral:
        card(
          'fa-user',
          'Perfil',
          row(
            'Nome exibido',
            '<input value="' +
              esc(s.name || '') +
              '" placeholder="Visitante" maxlength="40" oninput="setPref(\'name\',this.value)" class="' +
              IN +
              ' w-40">',
            'Menu, aba do navegador e relatórios'
          ) +
            row(
              'Subtítulo',
              '<input value="' +
                esc(e.sub || '') +
                '" maxlength="30" placeholder="Finanças Pessoais" oninput="ffSet(\'sub\',this.value)" class="' +
                IN +
                ' w-40">'
            )
        ) +
        card(
          'fa-palette',
          'Aparência',
          row('Tema', themePick(s.theme || 'dark'), 'Automático segue o aparelho') +
            row('Estilo do app', accPick(s.accent || 'blue')) +
            row(
              'Tamanho do texto',
              sel(
                'fontPct',
                [
                  [90, 'Pequeno'],
                  [100, 'Normal'],
                  [110, 'Grande'],
                  [125, 'Maior']
                ],
                s.fontPct || 100
              )
            ) +
            row(
              'Densidade',
              sel(
                'compact',
                [
                  [0, 'Confortável'],
                  [1, 'Compacta']
                ],
                s.compact ? 1 : 0
              )
            ) +
            '' +
            ''
        ) +
        card(
          'fa-globe',
          'Idioma, moeda e data',
          row(
            'Idioma',
            sel(
              'lang',
              [
                ['pt', 'Português'],
                ['en', 'English'],
                ['es', 'Español']
              ],
              s.lang || 'pt'
            ),
            'Traduz menus e títulos; alguns textos podem continuar em português'
          ) +
            row(
              'Moeda',
              sel(
                'currency',
                [
                  ['BRL', 'Real (R$)'],
                  ['USD', 'Dólar (US$)'],
                  ['EUR', 'Euro (€)'],
                  ['GBP', 'Libra (£)']
                ],
                s.currency || 'BRL'
              ),
              'Muda símbolo e formato; valores não são convertidos'
            ) +
            row(
              'Formato da data',
              sel(
                'dateFmt',
                [
                  ['dmy', 'DD/MM/AAAA'],
                  ['mdy', 'MM/DD/AAAA'],
                  ['ymd', 'AAAA-MM-DD']
                ],
                s.dateFmt || 'dmy'
              ),
              'Exemplo: ' + sample
            )
        ) +
        card(
          'fa-house',
          'Ao abrir o app',
          row(
            'Tela inicial',
            sel(
              'startTab',
              [
                ['dashboard', 'Dashboard'],
                ['incomes', 'Entradas'],
                ['expenses', 'Gastos'],
                ['history', 'Histórico Central'],
                ['piggybanks', 'Cofrinhos'],
                ['accounts', 'Minhas Contas'],
                ['analysis', 'Análises']
              ],
              s.startTab || 'dashboard'
            )
          ) +
            row(
              'Período',
              sel(
                'startPeriod',
                [
                  ['month', 'Mês atual'],
                  ['all', 'Ano todo']
                ],
                s.startPeriod || 'month'
              )
            ) +
            ''
        ),
      seg:
        card(
          'fa-eye-slash',
          'Privacidade',
          row(
            'Ocultar valores ao abrir',
            chk('hideVals', s.hideVals),
            'Borra os números do Dashboard. O botão "Ocultar valores" do menu alterna a qualquer momento.'
          )
        ) +
        (X.cloud ? X.cloud() : '') +
        card(
          'fa-trash-can',
          'Proteção contra exclusão acidental',
          ex.trash || '<p class="text-xs text-gray-500">Lixeira vazia.</p>',
          'Lançamentos apagados ficam 30 dias na lixeira'
        ),
      dados:
        card(
          'fa-floppy-disk',
          'Backup, importação e exportação',
          row(
            'Último backup completo',
            '<span class="text-xs text-gray-300">' + (last ? fmt(last) : 'Nunca') + '</span>'
          ) +
            row(
              'Lembrar de fazer backup',
              sel(
                'backupDays',
                [
                  [0, 'Nunca'],
                  [7, 'A cada 7 dias'],
                  [14, 'A cada 14 dias'],
                  [30, 'A cada 30 dias']
                ],
                s.backupDays != null ? s.backupDays : 7
              )
            ) +
            '<div class="flex flex-wrap gap-2 pt-3"><button onclick="exportData()" class="' +
            B1 +
            '"><i class="fa-solid fa-download mr-1"></i>Exportar</button><button onclick="document.getElementById(\'importFileInput\').click()" class="' +
            B1 +
            '"><i class="fa-solid fa-upload mr-1"></i>Importar</button><button onclick="exportCSV()" class="' +
            B1 +
            '"><i class="fa-solid fa-file-csv mr-1"></i>CSV</button></div>' +
            backupList(hasPrev)
        ) +
        card(
          'fa-database',
          'Dados da conta',
          row(
            'Banco de dados',
            'Supabase',
            'As alterações só estão salvas quando o banco confirma. As cópias de desfazer duram apenas nesta sessão.'
          ) + row('Versão', 'Nexus 4.0')
        ) +
        card(
          'fa-triangle-exclamation',
          'Zona de risco',
          row(
            'Restaurar configurações padrão',
            '<button onclick="ffResetSettings()" class="' + B1 + '">Restaurar</button>',
            'Todas as configurações voltam ao padrão. Dados financeiros ficam intactos'
          ) +
            row(
              'Apagar todos os dados',
              '<button onclick="wipeAll()" class="' + BD + '">Apagar tudo</button>',
              'Pede dupla confirmação e guarda uma cópia para restaurar'
            )
        ),
      pers:
        card(
          'fa-calendar-days',
          'Organização mensal',
          row(
            'Evolução mensal começa em',
            sel(
              'evolStart',
              MONTHS.map(function (m, i) {
                return [i, m];
              }),
              s.evolStart != null ? s.evolStart : 8
            ),
            'Tabela de evolução na aba Cofrinhos'
          )
        ) +
        card('fa-tags', 'Categorias e etiquetas', (ex.rules || '') + (ex.tags || '')) +
        (X.notify ? X.notify() : '') +
        card(
          'fa-building-columns',
          'Contas',
          '<button class="ac-btn" onclick="acGo()">Gerenciar contas e transferências</button>'
        )
    };
    var bar =
      '<div class="flex gap-2 overflow-x-auto pb-1 mb-4" role="tablist">' +
      TABS.map(function (t) {
        return (
          '<button role="tab" aria-selected="' +
          (t[0] === tab) +
          '" onclick="ffSetTab(\'' +
          t[0] +
          '\')" style="display:inline-flex;align-items:center;gap:.5rem;white-space:nowrap" class="shrink-0 px-3 py-2 rounded-xl text-xs font-semibold border transition ' +
          (t[0] === tab
            ? 'bg-gold-500/10 text-gold-500 border-gold-500/40'
            : 'border-dark-border text-gray-400 hover:text-white') +
          '"><i class="fa-solid ' +
          t[2] +
          '" style="width:1rem;text-align:center"></i><span>' +
          t[1] +
          '</span></button>'
        );
      }).join('') +
      '</div>';
    el.innerHTML =
      bar +
      '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">' +
      P[tab] +
      '</div><p class="text-[11px] text-gray-500 mt-4 text-center">Os dados da conta são salvos no Supabase. Aguarde a confirmação antes de fechar.</p>';
    (X.hooks || []).forEach(function (h) {
      try {
        h();
      } catch (x) {
        console.warn(x);
      }
    });
  };
  window.addEventListener('load', function () {
    try {
      volatileUI.removeItem('ff_pin_v1');
    } catch (e) {}
    setTimeout(function () {
      var s = appState.settings || {};
      if (s.ext && s.ext.logo) {
        s.ext.logo = '';
        saveData();
        try {
          applySettings(false);
        } catch (e) {}
      }
      if (s.startPeriod === 'all' && $('filterMonth')) {
        $('filterMonth').value = 'all';
        try {
          updateDashboard();
        } catch (e) {}
      }
      if (s.startTab && s.startTab !== 'dashboard' && $('tab-' + s.startTab)) {
        try {
          switchTab(s.startTab);
        } catch (e) {}
      }
    }, 600);
  });
})();
