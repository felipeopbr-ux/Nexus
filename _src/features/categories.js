(function () {
  'use strict';
  const IN =
    'bg-dark-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500';
  const B1 = 'px-3 py-2 text-xs rounded-xl bg-dark-border hover:bg-dark-hover text-gray-200 transition';
  const BP = 'px-3 py-2 text-xs rounded-xl bg-gold-500 hover:bg-gold-600 text-black font-bold transition';
  const nz = (v) =>
    String(v || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  const clean = (v) => String(v || '').replace(/[<>"'&\\]/g, '');
  function E() {
    const st = (appState.settings = appState.settings || {});
    const e = (st.ext = st.ext || {});
    e.rules = e.rules || [];
    e.trash = e.trash || [];
    e.logo = e.logo || '';
    e.sub = e.sub || '';
    e.icons = e.icons || 'color';
    return e;
  }
  function prune() {
    const e = E(),
      lim = Date.now() - 30 * 864e5;
    e.trash = e.trash.filter((x) => x.at > lim).slice(0, 200);
  }
  const _sc = window.suggestCat;
  window.suggestCat = function (d, t) {
    const n = nz(d);
    for (const r of E().rules) if ((!r.t || r.t === t) && n.includes(nz(r.k))) return r.c;
    return _sc ? _sc.apply(this, arguments) : '';
  };
  window.ffAddRule = function () {
    const k = clean(document.getElementById('ruK').value).trim(),
      c = clean(document.getElementById('ruC').value).trim();
    if (!k || !c) return showToast('Preencha o texto e a categoria.', 'error');
    E().rules.push({ k, c, t: document.getElementById('ruT').value });
    saveData();
    renderSettings();
    showToast('Regra criada!');
  };
  window.ffDelRule = (i) => {
    E().rules.splice(i, 1);
    saveData();
    renderSettings();
  };
  const _del = window.deleteTransaction;
  window.deleteTransaction = function (id) {
    const t = appState.transactions.find((x) => x.id === id);
    if (t) {
      E().trash.unshift({ tx: t, at: Date.now() });
      prune();
    }
    _del(id);
  };
  const _und = window.undoDelete;
  window.undoDelete = function () {
    const u = window._undo;
    if (u) E().trash = E().trash.filter((x) => x.tx.id !== u.id);
    _und();
  };
  window.ffRestore = function (id) {
    const e = E(),
      i = e.trash.findIndex((x) => x.tx.id === id);
    if (i < 0) return;
    const t = e.trash.splice(i, 1)[0].tx;
    if (!appState.transactions.some((x) => x.id === t.id)) appState.transactions.push(t);
    saveData();
    refreshAll();
    renderSettings();
    showToast('Lançamento restaurado!');
  };
  window.ffPurge = function (id) {
    const e = E();
    e.trash = id ? e.trash.filter((x) => x.tx.id !== id) : [];
    saveData();
    renderSettings();
  };
  window.tagsHTML = function (x) {
    const t = x.tags ? x : appState.transactions.find((y) => y.id === x.id);
    if (!t || !t.tags || !t.tags.length) return '';
    return (
      '<div class="mt-1 flex flex-wrap gap-1">' +
      t.tags
        .map((g) => `<span class="tag-chip" onclick="filterTag('${esc(g)}')">#${esc(g)}</span>`)
        .join('') +
      '</div>'
    );
  };
  window.filterTag = function (g) {
    window._tagF = g;
    switchTab('history');
    renderHistoryTable();
  };
  const _rh = window.renderHistoryTable;
  window.renderHistoryTable = function () {
    const sel = document.getElementById('histTagFilter');
    if (sel) {
      const all = [...new Set(appState.transactions.flatMap((t) => t.tags || []))].sort(),
        cur = window._tagF || sel.value;
      sel.innerHTML =
        '<option value="all">Todas as Etiquetas</option>' +
        all.map((g) => `<option value="${esc(g)}">#${esc(g)}</option>`).join('');
      sel.value = all.includes(cur) ? cur : 'all';
      window._tagF = null;
    }
    _rh();
    const v = sel && sel.value;
    if (v && v !== 'all')
      document.querySelectorAll('#historyTableBody tr').forEach((tr) => {
        const m = tr.innerHTML.match(/editTransaction\('([^']+)'\)/),
          t = m && appState.transactions.find((x) => x.id === m[1]);
        if (!t || !(t.tags || []).includes(v)) tr.remove();
      });
  };
  window.ffDelTag = function (g) {
    appState.transactions.forEach((t) => {
      if (t.tags) t.tags = t.tags.filter((x) => x !== g);
    });
    saveData();
    refreshAll();
    renderSettings();
  };
  function initTags() {
    [
      ['incDesc', 'incTags'],
      ['expDesc', 'expTags']
    ].forEach(([a, b]) => {
      const d = document.getElementById(a);
      if (!d || document.getElementById(b)) return;
      d.parentElement.insertAdjacentHTML(
        'afterend',
        `<div><label class="block text-xs text-gray-400 mb-1">Etiquetas <span class="text-gray-600">(opcional, separe por vírgula)</span></label><input id="${b}" maxlength="60" placeholder="Ex: viagem, canal" class="${d.className}"></div>`
      );
    });
    const cf = document.getElementById('histCatFilter');
    if (cf && !document.getElementById('histTagFilter'))
      cf.insertAdjacentHTML(
        'afterend',
        `<select id="histTagFilter" onchange="renderHistoryTable()" aria-label="Etiqueta" class="${cf.className}"><option value="all">Todas as Etiquetas</option></select>`
      );
  }
  let busy = false;
  const BRAND_SVG = '<span class="app-logo-img"></span>'; // logo padrão do app
  function applyIdentity() {
    const e = E();
    document.documentElement.setAttribute('data-icons', e.icons);
    const logos = [...document.querySelectorAll('.bg-gradient-to-tr')].filter(
      (el) => el.classList.contains('shadow-lg') && el.classList.contains('items-center')
    );
    let reset = false;
    logos.forEach((el) => {
      if (el.id === 'brandLogo' || el.id === 'brandLogoM') {
        el.innerHTML =
          e.logo && e.logo.startsWith('data:')
            ? `<img src="${e.logo}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`
            : BRAND_SVG.replace(/__ID__/g, el.id);
        return;
      }
      if (e.logo)
        el.innerHTML = e.logo.startsWith('data:')
          ? `<img src="${e.logo}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`
          : esc(e.logo);
      else if (el.querySelector('img')) {
        el.textContent = '';
        reset = true;
      }
    });
    if (reset && !busy) {
      busy = true;
      try {
        _as(false);
      } catch (_) {}
      busy = false;
    }
    document.querySelectorAll('p.text-gold-500').forEach((q) => {
      if (!q.dataset.orig && /Finanças Pessoais|Personal Finance|Finanzas/.test(q.textContent))
        q.dataset.orig = q.textContent;
      if (q.dataset.orig) q.textContent = e.sub || q.dataset.orig;
    });
  }
  const _as = window.applySettings;
  window.applySettings = function (i) {
    _as(i);
    applyIdentity();
  };
  window.ffSet = function (k, v) {
    E()[k] = k === 'logo' ? String(v).slice(0, 30000) : clean(v).slice(0, 30);
    saveData();
    applyIdentity();
  };
  window.ffLogoFile = function (inp) {
    const f = inp.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas');
        c.width = c.height = 96;
        const sz = Math.min(im.width, im.height);
        c.getContext('2d').drawImage(im, (im.width - sz) / 2, (im.height - sz) / 2, sz, sz, 0, 0, 96, 96);
        ffSet('logo', c.toDataURL('image/jpeg', 0.82));
        renderSettings();
      };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  };
  const VK = () => STORAGE_KEY + '_vers';
  function vers() {
    try {
      return JSON.parse(volatileUI.getItem(VK())) || [];
    } catch (_) {
      return [];
    }
  }
  function putVers(v) {
    for (let i = 0; i < 5; i++) {
      try {
        volatileUI.setItem(VK(), JSON.stringify(v));
        return true;
      } catch (_) {
        v = v.slice(0, -1);
      }
    }
    return false;
  }
  window.snapVersion = function (label, force) {
    const v = vers(),
      d = JSON.stringify(appState);
    if (!force && v[0] && v[0].d === d) return false;
    v.unshift({ t: Date.now(), l: label || 'Automática', n: appState.transactions.length, d });
    return putVers(v.slice(0, 10));
  };
  window.ffSnap = function () {
    snapVersion('Manual', true);
    renderSettings();
    showToast('Versão salva!');
  };
  window.ffDelVer = function (i) {
    const v = vers();
    v.splice(i, 1);
    putVers(v);
    renderSettings();
  };
  window.ffRestoreVer = async function (i) {
    const v = vers();
    if (
      !v[i] ||
      !(await ffAsk('Restaurar esta versão? Seu estado atual será guardado antes como uma nova versão.'))
    )
      return;
    const o = JSON.parse(v[i].d);
    snapVersion('Antes de restaurar', true);
    ['transactions', 'piggybanks', 'piggyLogs', 'accounts', 'transfers', 'templates'].forEach((k) => {
      o[k] = o[k] || [];
    });
    o.settings = o.settings || {};
    appState = o;
    saveData();
    refreshAll();
    try {
      applySettings(false);
      __applyTheme(appState.settings);
    } catch (_) {}
    renderSettings();
    showToast('Versão restaurada!');
  };

  const fmt = (ts) => new Date(ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const sub = (t, b) =>
    `<h4 class="text-[11px] uppercase tracking-wider font-bold text-gray-400 mt-4 mb-2">${t}</h4>${b}`;
  function cards() {
    const e = E();
    prune();
    const catOpts = [
      ...new Set([
        ...CATS,
        'Salário',
        'YouTube',
        'Serviços Extras',
        'Presentes',
        'Reembolsos',
        'Investimentos'
      ])
    ]
      .map((c) => `<option value="${esc(c)}">`)
      .join('');
    const identRows =
      `<div class="ff-row"><span>Subtítulo</span><input value="${esc(e.sub)}" maxlength="30" placeholder="Finanças Pessoais" oninput="ffSet('sub',this.value)" class="${IN} w-44"></div>` +
      `<div class="ff-row"><span>Estilo dos ícones</span><select onchange="ffSet('icons',this.value)" class="${IN}">${[
        ['color', 'Coloridos'],
        ['simple', 'Simples'],
        ['none', 'Sem ícones']
      ]
        .map(([v, l]) => `<option value="${v}" ${e.icons === v ? 'selected' : ''}>${l}</option>`)
        .join('')}</select></div>`;
    const rules = sub(
      'Regras do extrato',
      `<p class="text-[11px] text-gray-500 mb-2">Ao importar o extrato, se a descrição contiver o texto, usa a categoria escolhida.</p>` +
        (e.rules.length
          ? e.rules
              .map(
                (r, i) =>
                  `<div class="ff-row"><span>“${esc(r.k)}” → <b>${esc(r.c)}</b> <span class="text-gray-500">(${r.t === 'income' ? 'entrada' : 'gasto'})</span></span><button class="text-gray-500 hover:text-rose-400" onclick="ffDelRule(${i})" aria-label="Apagar"><i class="fa-solid fa-xmark"></i></button></div>`
              )
              .join('')
          : '<p class="text-xs text-gray-500">Nenhuma regra ainda.</p>') +
        `<datalist id="ruList">${catOpts}</datalist><div class="flex flex-wrap gap-2 pt-3"><input id="ruK" placeholder="Contém (ex: ifood)" class="${IN} flex-1 min-w-[7rem]"><input id="ruC" list="ruList" placeholder="Categoria" class="${IN} flex-1 min-w-[7rem]"><select id="ruT" class="${IN}"><option value="expense">Gasto</option><option value="income">Entrada</option></select><button class="${BP}" onclick="ffAddRule()">Adicionar</button></div>`
    );
    const tg = {};
    appState.transactions.forEach((t) => (t.tags || []).forEach((g) => (tg[g] = (tg[g] || 0) + 1)));
    const tags = sub(
      'Etiquetas',
      Object.keys(tg).length
        ? Object.keys(tg)
            .sort()
            .map(
              (g) =>
                `<div class="ff-row"><span class="tag-chip" onclick="filterTag('${esc(g)}')">#${esc(g)}</span><span class="text-gray-400">${tg[g]} lançamento(s) <button class="ml-2 text-gray-500 hover:text-rose-400" onclick="ffDelTag('${esc(g)}')" aria-label="Remover"><i class="fa-solid fa-xmark"></i></button></span></div>`
            )
            .join('')
        : '<p class="text-xs text-gray-500">Adicione etiquetas ao criar ou editar um lançamento. Clique numa etiqueta para filtrar o histórico.</p>'
    );
    const trash = sub(
      'Lixeira',
      `<p class="text-[11px] text-gray-500 mb-2">Lançamentos apagados ficam aqui por 30 dias.</p>` +
        (e.trash.length
          ? e.trash
              .map(
                (x) =>
                  `<div class="ff-row"><span class="truncate">${esc(x.tx.desc)} <span class="text-gray-500">· ${formatCurr(x.tx.amount)} · apagado ${fmt(x.at)}</span></span><span class="flex gap-1 shrink-0"><button class="${B1}" onclick="ffRestore('${esc(x.tx.id)}')">Restaurar</button><button class="${B1}" onclick="ffPurge('${esc(x.tx.id)}')" aria-label="Excluir"><i class="fa-solid fa-xmark"></i></button></span></div>`
              )
              .join('') +
            `<div class="pt-3"><button class="${B1}" onclick="ffAsk('Esvaziar a lixeira?').then(function(o){if(o)ffPurge()})">Esvaziar lixeira</button></div>`
          : '<p class="text-xs text-gray-500">Vazia.</p>')
    );
    const v = vers();
    const ver = sub(
      'Versões do backup',
      `<p class="text-[11px] text-gray-500 mb-2">Guarda as últimas 10 versões (automática a cada 12h, ao exportar ou manual).</p>` +
        (v.length
          ? v
              .map(
                (x, i) =>
                  `<div class="ff-row"><span>${fmt(x.t)} <span class="text-gray-500">· ${esc(x.l)} · ${x.n} lanç.</span></span><span class="flex gap-1 shrink-0"><button class="${B1}" onclick="ffRestoreVer(${i})">Restaurar</button><button class="${B1}" onclick="ffDelVer(${i})" aria-label="Excluir"><i class="fa-solid fa-xmark"></i></button></span></div>`
              )
              .join('')
          : '<p class="text-xs text-gray-500">Nenhuma versão ainda.</p>') +
        `<div class="pt-3"><button class="${BP}" onclick="ffSnap()"><i class="fa-solid fa-camera mr-1"></i>Salvar versão agora</button></div>`
    );
    return { identRows, rules, tags, trash, ver };
  }
  (window.ffCards = window.ffCards || {}).extra = cards;
  window.addEventListener('load', () => {
    initTags();
    applyIdentity();
    const v = vers();
    if (!v[0] || Date.now() - v[0].t > 12 * 36e5) snapVersion('Automática');
  });
})();
