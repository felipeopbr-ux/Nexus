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
  const TABS = [
    ['geral', 'Perfil e início', 'fa-user', 'nome subtítulo idioma data moeda tela inicial período'],
    [
      'visual',
      'Aparência',
      'fa-palette',
      'tema cor estilo modo escuro claro automático texto densidade ícones animações movimento'
    ],
    [
      'pers',
      'Organização',
      'fa-tags',
      'categorias etiquetas extrato regras contas transferências mês evolução'
    ],
    ['avisos', 'Avisos', 'fa-bell', 'lembretes prazos gastos metas notificações diário'],
    [
      'seg',
      'Segurança',
      'fa-shield-halved',
      'privacidade ocultar valores sincronizar nuvem sair integridade duplicados registro'
    ],
    [
      'dados',
      'Backup e dados',
      'fa-database',
      'exportar importar csv versões cópias restaurar redefinir apagar lixeira'
    ]
  ];
  const TK = 'ff_set_tab';
  const THEMES = [
    ['light', 'Claro', 'fa-sun'],
    ['dark', 'Escuro', 'fa-moon'],
    ['system', 'Automático', 'fa-desktop']
  ];
  const ACC = [
    ['laranja', 'Laranja'],
    ['mint', 'Menta'],
    ['neon', 'Azul Neon'],
    ['mono', 'Minimalista'],
    ['graphite', 'Grafite'],
    ['blue', 'Azul'],
    ['green', 'Esmeralda'],
    ['purple', 'Violeta'],
    ['pink', 'Rosa'],
    ['orange', 'Âmbar']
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
  function row(label, control, hint = '') {
    const form = /<(?:select|input)\b/.test(control);
    const type = /type="checkbox"/.test(control) ? ' toggle' : form ? ' field' : '';
    const tag = form ? 'label' : 'div';
    return `<${tag} class="prefs-row${type}"><span class="prefs-label">${label}${hint ? `<small>${hint}</small>` : ''}</span><span class="prefs-control">${control}</span></${tag}>`;
  }
  function card(icon, title, body, hint = '') {
    return `<section class="prefs-card"><header><i class="fa-solid ${icon}" aria-hidden="true"></i><div><h3>${title}</h3>${hint ? `<p>${hint}</p>` : ''}</div></header>${body}</section>`;
  }
  function themePick(current) {
    return `<div class="prefs-choice"><strong>Modo de exibição</strong><div class="prefs-modes" role="group" aria-label="Modo de exibição">${THEMES.map(
      ([key, label, icon]) =>
        `<button type="button" data-mode-key="${key}" aria-pressed="${key === current}" onclick="ffPref('theme','${key}')"><i class="fa-solid ${icon}" aria-hidden="true"></i>${label}</button>`
    ).join('')}</div>
    <small>O modo automático acompanha o tema do aparelho.</small></div>`;
  }
  function accPick(current) {
    return `<div class="prefs-choice"><strong>Paleta de cores</strong><div class="prefs-swatches" role="group" aria-label="Paleta de cores">${ACC.map(
      ([key, label]) =>
        `<button type="button" data-swatch="${key}" aria-pressed="${key === current}" onclick="ffPref('accent','${key}')"><span class="prefs-sample" aria-hidden="true"><b></b><i></i><i></i><i></i><i></i><i></i></span><span>${label}</span></button>`
    ).join('')}</div></div>`;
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
      showToast('Preferência atualizada.');
      return;
    }
    if (k === 'icons') {
      ffSet('icons', v);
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
        'Redefinir as preferências do perfil e da aparência (tema, cor, texto, idioma, moeda, data, tela inicial e nome)?\n\nLançamentos, contas, cofrinhos, regras e avisos não serão alterados.'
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
      h +
      '<div class="flex flex-wrap gap-2 pt-3"><button class="' +
      B1 +
      '" onclick="ffSnap()"><i class="fa-solid fa-camera mr-1"></i>Salvar versão agora</button>' +
      (v.length ? '<button class="' + BD + '" onclick="ffClearVers()">Excluir todas</button>' : '') +
      '</div>'
    );
  }
  function chips() {
    try {
      var a = appState,
        kb = Math.round(JSON.stringify(a).length / 1024),
        c = function (n, s, p) {
          return '<span>' + n.toLocaleString('pt-BR') + ' ' + (n === 1 ? s : p) + '</span>';
        };
      return (
        '<div class="prefs-counts">' +
        c((a.transactions || []).length, 'lançamento', 'lançamentos') +
        c((a.accounts || []).length, 'conta', 'contas') +
        c((a.piggybanks || []).length, 'cofrinho', 'cofrinhos') +
        '<span>' +
        kb +
        ' KB de dados</span></div>'
      );
    } catch (e) {
      return '';
    }
  }
  window.renderSettings = function () {
    const el = $('nxPreferences');
    if (!el) return;
    const s = S(),
      X = window.ffCards || {},
      e = s.ext || {};
    const hasPrev = !!volatileUI.getItem(STORAGE_KEY + '_prev'),
      last = Number(volatileUI.getItem(STORAGE_KEY + '_last')) || 0;
    const sample = formatCurr(1234.5) + ' · ' + formatDate('2026-11-06');
    const requested = volatileUI.getItem(TK);
    const tab = TABS.find((t) => t[0] === requested)?.[0] || 'geral';
    const ex = ['pers', 'dados'].includes(tab) && X.extra ? X.extra() : {};
    const panels = {
      geral: () =>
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
            'Mostrado na página inicial e nos relatórios'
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
            )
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
            'Aplica-se aos menus e títulos disponíveis.'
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
              'Apenas o formato muda. Os valores permanecem iguais.'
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
              sample
            )
        ),
      visual: () =>
        card('fa-palette', 'Aparência', themePick(s.theme || 'dark') + accPick(s.accent || 'blue')) +
        card(
          'fa-sliders',
          'Leitura e movimento',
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
            row(
              'Estilo dos ícones',
              sel(
                'icons',
                [
                  ['color', 'Coloridos'],
                  ['simple', 'Simples'],
                  ['none', 'Sem ícones']
                ],
                e.icons || 'color'
              )
            ) +
            row(
              'Reduzir movimento',
              chk('noAnim', s.noAnim),
              'Desativa animações. O Nexus também respeita a preferência do aparelho.'
            )
        ),
      pers: () =>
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
        card(
          'fa-building-columns',
          'Contas',
          '<button class="ac-btn" onclick="acGo()">Gerenciar contas e transferências</button>'
        ),
      avisos: () => X.notify(row, card),
      seg: () =>
        card(
          'fa-eye-slash',
          'Privacidade',
          row(
            'Ocultar valores ao abrir',
            chk('hideVals', s.hideVals),
            'Use o ícone de olho para voltar a mostrá-los.'
          )
        ) + X.cloud(row, card),
      dados: () =>
        card(
          'fa-floppy-disk',
          'Backup, importação e exportação',
          row(
            'Última exportação completa',
            '<span class="text-xs text-gray-300">' + (last ? fmt(last) : 'Nenhuma') + '</span>'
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
            '"><i class="fa-solid fa-file-csv mr-1"></i>CSV</button></div>'
        ) +
        card(
          'fa-clock-rotate-left',
          'Versões desta sessão',
          backupList(hasPrev),
          'As últimas 10 cópias ficam disponíveis enquanto o app está aberto.'
        ) +
        card(
          'fa-database',
          'Dados da conta',
          row(
            'Banco de dados',
            'Supabase',
            'As alterações só estão salvas quando o banco confirma. As cópias de desfazer duram apenas nesta sessão.'
          ) + chips()
        ) +
        card(
          'fa-trash-can',
          'Lixeira',
          ex.trash || '<p class="text-xs text-gray-500">Lixeira vazia.</p>',
          'Lançamentos apagados ficam 30 dias na lixeira'
        ) +
        card(
          'fa-triangle-exclamation',
          'Redefinir e apagar',
          row(
            'Redefinir perfil e aparência',
            '<button onclick="ffResetPrefs()" class="' + B1 + '">Redefinir</button>',
            'Inclui idioma, moeda, datas e tela inicial.'
          ) +
            row(
              'Restaurar todas as configurações',
              '<button onclick="ffResetSettings()" class="' + B1 + '">Restaurar</button>',
              'Todas as configurações voltam ao padrão. Dados financeiros ficam intactos'
            ) +
            row(
              'Apagar todos os dados',
              '<button onclick="wipeAll()" class="' + BD + '">Apagar tudo</button>',
              'Revise o backup antes de confirmar a exclusão.'
            )
        )
    };
    const previous = el.querySelector('[data-page][aria-current]');
    const changed = previous && previous.dataset.page !== tab;
    const focused = el.contains(document.activeElement) ? document.activeElement : null;
    const keyboard = focused?.matches(':focus-visible');
    const index = focused ? [...el.querySelectorAll('button,input,select')].indexOf(focused) : -1;
    const menu = TABS.map(
      ([key, label, icon, keywords]) =>
        `<button data-page="${key}" data-words="${label} ${keywords}" ${tab === key ? 'aria-current="page"' : ''} onclick="ffSetTab('${key}')"><i class="fa-solid ${icon}" aria-hidden="true"></i>${label}</button>`
    ).join('');
    el.innerHTML = `<aside class="prefs-side"><div class="prefs-profile"><span aria-hidden="true"></span><div><strong></strong><small></small></div></div>
      <div class="prefs-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input type="search" autocomplete="off" placeholder="Buscar configuração" aria-label="Filtrar categorias de configuração"></div>
      <div class="prefs-menu" role="group" aria-label="Configurações">${menu}</div><p class="prefs-empty" role="status" hidden>Nenhuma categoria encontrada.</p></aside>
      <div class="prefs-content" data-section="${tab}" tabindex="-1">${panels[tab]()}</div>`;
    window.nxProfile();
    const search = el.querySelector('input[type="search"]');
    const norm = (t) =>
      t
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    search.oninput = () => {
      const q = norm(search.value);
      for (const btn of el.querySelectorAll('[data-page]')) btn.hidden = !norm(btn.dataset.words).includes(q);
      el.querySelector('.prefs-empty').hidden = !!el.querySelector('[data-page]:not([hidden])');
    };
    search.onkeydown = (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        el.querySelector('[data-page]:not([hidden])')?.click();
      }
      if (ev.key === 'Escape') {
        search.value = '';
        search.oninput();
      }
    };
    (X.hooks || []).forEach((h) => h());
    if (changed) {
      const button = el.querySelector('[data-page][aria-current]');
      if (keyboard) button.focus({ preventScroll: true });
      if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
    } else if (index >= 0 && keyboard)
      el.querySelectorAll('button,input,select')[index]?.focus({ preventScroll: true });
  };
  window.nxProfile = function () {
    const profile = document.querySelector('#nxPreferences .prefs-profile');
    if (!profile) return;
    const settings = S(),
      name = settings.name?.trim() || 'Visitante';
    profile.querySelector('strong').textContent = name;
    profile.querySelector('small').textContent = settings.ext?.sub || 'Finanças Pessoais';
    profile.querySelector('span').textContent = name
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase();
  };

  // As preferências podem chegar depois do carregamento da página.
  window.addEventListener(
    'nexus:loaded',
    () => {
      const start = () => {
        const s = S();
        if (s.startPeriod === 'all' && $('filterMonth')) {
          $('filterMonth').value = 'all';
          updateDashboard();
        }
        if (s.startTab && s.startTab !== 'dashboard' && $('tab-' + s.startTab)) switchTab(s.startTab);
      };
      if (document.readyState === 'complete') start();
      else window.addEventListener('load', start, { once: true });
    },
    { once: true }
  );
})();
