function per() {
  const m = $('filterMonth').value,
    y = Number($('filterYear').value);
  return {
    m,
    y,
    label: m === 'all' ? 'Ano ' + y : MN[+m] + ' de ' + y,
    test: (d) => !!d && +String(d).slice(0, 4) === y && (m === 'all' || +String(d).slice(5, 7) - 1 === +m)
  };
}
function balAt(a, endISO) {
  let b = accBalance(a);
  appState.transactions.forEach((t) => {
    if (t.account === a.id && t.date > endISO) b -= t.type === 'income' ? t.amount : -t.amount;
  });
  (appState.transfers || []).forEach((f) => {
    if (f.date > endISO) {
      if (f.to === a.id) b -= f.amount;
      if (f.from === a.id) b += f.amount;
    }
  });
  return b;
}
function evoPts() {
  const A = appState.accounts || [],
    now = new Date(),
    pts = [];
  for (let k = 5; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1),
      end = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())}`;
    pts.push({
      label:
        SH[d.getMonth()] +
        (d.getFullYear() !== now.getFullYear() ? '/' + String(d.getFullYear()).slice(2) : ''),
      full: MN[d.getMonth()] + ' de ' + d.getFullYear(),
      value: A.reduce((s, a) => s + (k === 0 ? accBalance(a) : balAt(a, end)), 0)
    });
  }
  return pts;
}
const tile = (ic, label, val, sub, cls) =>
  `<div class="ac-tile ${cls || ''}"><div class="ac-lbl"><span>${label}</span><span class="ac-ico"><i class="fa-solid ${ic}"></i></span></div><div class="ac-big acc-val">${val}</div><div class="ac-sub">${sub}</div></div>`;
const signed = (v) => (v < 0 ? '- ' : '') + money(Math.abs(v));
window.accSelect = function (id) {
  window._accSel = id;
  renderAccounts();
};
window.acPick = function (n) {
  $('acName').value = n;
  const c = BANKS[n];
  if (c) $('acColor').value = c;
  $('acInit').focus();
};
window.editAccountMeta = function (i) {
  const a = appState.accounts[i];
  if (!a) return;
  closeTxEdit();
  const m = document.createElement('div');
  m.id = 'txEditModal';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.className = 'fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm';
  m.innerHTML = `<form class="bg-dark-card border border-dark-border rounded-2xl p-6 w-full max-w-sm space-y-3"><div class="flex items-center gap-3">${logoHTML(a)}<h3 class="font-bold text-white">Editar conta</h3></div><input id="eaName" required maxlength="30" class="${IN}" value="${esc(a.name)}" placeholder="Nome da conta"><div class="flex items-center gap-3 text-xs text-gray-400"><span>Cor</span><input id="eaColor" type="color" value="${esc(a.color)}" aria-label="Cor" class="w-12 h-9 p-0.5 bg-dark-bg border border-dark-border rounded-lg cursor-pointer"></div><div class="flex justify-end gap-2"><button type="button" onclick="closeTxEdit()" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button class="${BTN}">Salvar</button></div></form>`;
  m.querySelector('form').onsubmit = (ev) => {
    ev.preventDefault();
    const n = $('eaName').value.trim();
    if (!n) return;
    a.name = n;
    a.color = $('eaColor').value;
    saveData();
    closeTxEdit();
    fillAccSelects();
    renderAccounts();
    updateDashboard();
    showToast('Conta atualizada!');
  };
  document.body.appendChild(m);
  $('eaName').focus();
};
window.renderAccounts = function () {
  const el = $('accBody');
  if (!el) return;
  const A = appState.accounts || [],
    T = appState.transactions || [],
    F = appState.transfers || [],
    P = per();
  const bal = A.map((a) => accBalance(a)),
    total = bal.reduce((s, v) => s + v, 0);
  const piggy = (appState.piggybanks || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const st = A.map((a) => {
    let i = 0,
      e = 0,
      n = 0,
      last = '';
    T.forEach((t) => {
      if (t.account !== a.id) return;
      if (!last || t.date > last) last = t.date;
      if (P.test(t.date)) {
        n++;
        if (t.type === 'income') i += t.amount;
        else e += t.amount;
      }
    });
    return { i, e, n, last };
  });
  const pi = st.reduce((s, x) => s + x.i, 0),
    pe = st.reduce((s, x) => s + x.e, 0);
  const posSum = bal.reduce((s, v) => s + Math.max(0, v), 0),
    neg = bal.filter((v) => v < 0).length;
  const nm = (id) =>
    String(id).startsWith('pg:')
      ? 'Cofrinho: ' + ((appState.piggybanks.find((p) => 'pg:' + p.id === id) || {}).name || 'removido')
      : (A.find((a) => a.id === id) || { name: 'Conta removida' }).name;
  let sel = A.findIndex((a) => a.id === window._accSel);
  if (sel < 0 && A.length) {
    sel = 0;
    window._accSel = A[0].id;
  }
  const orphan = T.filter((t) => !t.account).length;
  const opts = A.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('');
  const rs = pi - pe;
  const hero = `<div class="ac-hero"><div class="ac-hero-top"><div><div class="ac-hero-l">Contas e cofrinhos</div><div class="ac-hero-v acc-val">${money(total + piggy)}</div><div class="ac-hero-s">Saldo total · ${esc(P.label)}</div></div><div class="ac-hero-act"><button type="button" onclick="acGo()"><i class="fa-solid fa-plus"></i>Nova conta</button><button type="button" onclick="acGo(true)"><i class="fa-solid fa-right-left"></i>Transferir</button></div></div><div class="ac-hero-chips"><span class="${rs >= 0 ? 'up' : 'dn'}"><i class="fa-solid fa-arrow-trend-${rs >= 0 ? 'up' : 'down'}"></i>Resultado do período <b class="acc-val">${signed(rs)}</b></span></div></div>`;
  const PG = appState.piggybanks || [];
  const tiles = `<div class="ac-tiles">
${tile('fa-building-columns', 'Total nas contas', money(total), A.length + (A.length === 1 ? ' conta' : ' contas') + (neg ? ` · <span class="ac-neg">${neg} negativa${neg > 1 ? 's' : ''}</span>` : ''))}
${tile('fa-piggy-bank', 'Em cofrinhos', money(piggy), PG.length + (PG.length === 1 ? ' cofrinho' : ' cofrinhos'))}
${tile('fa-arrow-down', 'Entradas', `<span class="ac-pos">+${money(pi)}</span>`, '')}
${tile('fa-arrow-up', 'Gastos', `<span class="ac-neg">−${money(pe)}</span>`, '')}
</div>`;
  const dsegs = A.map((a, i) => ({ label: a.name, value: Math.max(0, bal[i]), color: a.color })).filter(
    (s) => s.value > 0
  );
  if (piggy > 0) dsegs.push({ label: 'Cofrinhos', value: piggy, color: '#38887f' });
  const dtotal = dsegs.reduce((s, x) => s + x.value, 0);
  const legend = dsegs.length
    ? dsegs
        .map(
          (s, i) =>
            `<div class="ac-lg" style="--w:${Math.round((s.value / dtotal) * 100)}%;--c:${esc(s.color)}" onmouseenter="ffDonutHover('acDonut',${i})" onmouseleave="ffDonutHover('acDonut',null)"><span class="ac-dot" style="background:${esc(s.color)}"></span><span class="ac-ln">${esc(s.label)}</span><span class="v acc-val">${money(s.value)}</span><b>${Math.round((s.value / dtotal) * 100)}%</b></div>`
        )
        .join('')
    : '<div class="ac-empty">Sem saldo positivo para distribuir.</div>';
  const charts = `<div class="ac-row2">
<div class="ac-panel"><div class="ac-head"><div><div class="ac-h">Evolução do saldo nas contas</div><div class="ac-hs">Saldo ao fim de cada mês · últimos 6 meses</div></div></div><div class="ac-chart"><canvas id="acLine"></canvas></div></div>
<div class="ac-panel"><div class="ac-head"><div><div class="ac-h">Distribuição do patrimônio</div></div></div><div class="ac-donutwrap"><div class="ac-donut"><canvas id="acDonut"></canvas></div><div>${legend}</div></div></div>
</div>`;
  const cards = A.length
    ? `<div class="ac-cards">${A.map((a, i) => {
        const b = bal[i],
          s = st[i],
          share = posSum > 0 ? (Math.max(0, b) / posSum) * 100 : 0;
        return `<div class="ac-card ${i === sel ? 'sel' : ''}" style="--ac:${esc(a.color)}" onclick="accSelect('${esc(a.id)}')">
<div class="ac-top"><div class="ac-who">${logoHTML(a, 44)}<div style="min-width:0"><div class="ac-name"><button type="button" aria-pressed="${i === sel}" aria-label="Ver extrato de ${esc(a.name)}">${esc(a.name)}</button></div><div class="ac-meta">${s.last ? 'Último lançamento ' + formatDate(s.last) : 'Sem lançamentos'}</div></div></div>
<div class="ac-acts" onclick="event.stopPropagation()"><button class="ac-ib" aria-label="Editar conta" title="Editar nome e cor" onclick="editAccountMeta(${i})"><i class="fa-solid fa-pen"></i></button><button class="ac-ib" aria-label="Trocar logo" title="Trocar logo" onclick="pickLogo(${i})"><i class="fa-solid fa-image"></i></button>${a.logo ? `<button class="ac-ib" aria-label="Remover logo" title="Remover logo" onclick="rmLogo(${i})"><i class="fa-solid fa-eraser"></i></button>` : ''}<button class="ac-ib" aria-label="Ajustar saldo" title="Ajustar saldo" onclick="adjustAccount(${i})"><i class="fa-solid fa-sliders"></i></button><button class="ac-ib d" aria-label="Excluir conta" title="Excluir conta" onclick="delAccount(${i})"><i class="fa-solid fa-trash"></i></button></div></div>
<div class="ac-bal acc-val ${b < 0 ? 'ac-neg' : ''}">${signed(b)}</div>
<div class="ac-sharel"><span>${share.toFixed(0)}% do saldo positivo</span>${b < 0 ? '<span class="ac-warn"><i class="fa-solid fa-triangle-exclamation"></i>Saldo negativo</span>' : `<span>${s.n} lanç. no período</span>`}</div>
<div class="ac-io"><div><small>Entradas</small><b class="ac-pos acc-val">+ ${money(s.i)}</b></div><div><small>Gastos</small><b class="ac-neg acc-val">− ${money(s.e)}</b></div></div>
</div>`;
      }).join('')}</div>`
    : `<div class="ac-panel"><div class="ac-empty">Use “Nova conta” para começar.</div></div>`;
  let detail = '';
  if (A.length && sel >= 0) {
    const a = A[sel],
      rows = [];
    T.forEach((t) => {
      if (t.account === a.id && P.test(t.date))
        rows.push({
          d: t.date,
          desc: t.desc,
          chip: categoryChipHTML(t.category, t.type),
          v: (t.type === 'income' ? 1 : -1) * t.amount
        });
    });
    F.forEach((f) => {
      if ((f.from === a.id || f.to === a.id) && P.test(f.date)) {
        const out = f.from === a.id;
        rows.push({
          d: f.date,
          desc:
            (out ? 'Transferência para ' + nm(f.to) : 'Transferência de ' + nm(f.from)) +
            (f.desc ? ' · ' + f.desc : ''),
          chip: '<span class="cat-chip" style="color:#0A84FF;background:rgba(10,132,255,.12);border-color:rgba(10,132,255,.3)"><i class="fa-solid fa-right-left"></i><span>Transferência</span></span>',
          v: out ? -f.amount : f.amount
        });
      }
    });
    rows.sort((x, y) => String(y.d).localeCompare(String(x.d)));
    const shown = rows.slice(0, 40);
    detail = `<div class="ac-panel"><div class="ac-head"><div class="ac-who">${logoHTML(a, 36)}<div><div class="ac-h">Extrato · ${esc(a.name)}</div><div class="ac-hs">${esc(P.label)} · ${rows.length} movimentaç${rows.length === 1 ? 'ão' : 'ões'} (muda no filtro de período do topo)</div></div></div></div>
<div class="ac-switch">${A.map((x, k) => `<button type="button" class="${k === sel ? 'on' : ''}" onclick="accSelect('${esc(x.id)}')"><i style="background:${esc(x.color)}"></i>${esc(x.name)}</button>`).join('')}</div>
<div class="ac-xsum"><div><small>Entradas</small><b class="ac-pos acc-val">+ ${money(st[sel].i)}</b></div><div><small>Gastos</small><b class="ac-neg acc-val">− ${money(st[sel].e)}</b></div><div><small>Saldo atual</small><b class="acc-val ${bal[sel] < 0 ? 'ac-neg' : ''}">${signed(bal[sel])}</b></div></div>
${rows.length ? `<div class="ac-tblwrap"><table class="ac-tbl"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="r">Valor</th></tr></thead><tbody>${shown.map((r) => `<tr><td style="white-space:nowrap;color:rgb(var(--c-text)/.5)">${formatDate(r.d)}</td><td style="color:rgb(var(--c-text))">${esc(r.desc)}</td><td>${r.chip}</td><td class="r acc-val ${r.v >= 0 ? 'ac-pos' : 'ac-neg'}">${r.v >= 0 ? '+' : '−'} ${money(Math.abs(r.v))}</td></tr>`).join('')}</tbody></table></div>${rows.length > shown.length ? `<div class="ac-hs" style="margin-top:.5rem">Mostrando os ${shown.length} mais recentes. Veja o restante no Histórico Central.</div>` : ''}` : '<div class="ac-empty">Nenhuma movimentação desta conta no período selecionado.</div>'}</div>`;
  }
  const orphanCard =
    orphan && A.length
      ? `<div class="ac-panel"><div class="ac-head" style="margin-bottom:.5rem"><div><div class="ac-h">${orphan} lançamentos sem conta</div><div class="ac-hs">Atribuir não muda o saldo que você definiu em cada conta.</div></div></div><div class="ac-form"><select id="asgAcc" class="ac-in">${opts}</select><button onclick="assignAll()" class="ac-btn">Atribuir todos</button></div></div>`
      : '';
  const chips = Object.keys(BANKS)
    .map(
      (b) =>
        `<button type="button" class="ac-chip" onclick="acPick('${b.replace(/'/g, "\\'")}')"><i style="background:${BANKS[b]}"></i>${esc(b)}</button>`
    )
    .join('');
  const tfs = [...F]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 8)
    .map(
      (f) =>
        `<div class="ac-trf"><span class="d">${formatDate(f.date)}</span><span class="x">${esc(nm(f.from))} → ${esc(nm(f.to))}${f.desc ? ' · ' + esc(f.desc) : ''}</span><b class="acc-val">${money(f.amount)}</b><button class="ac-ib d" aria-label="Excluir transferência" onclick="delTransfer('${esc(f.id)}')"><i class="fa-solid fa-trash"></i></button></div>`
    )
    .join('');
  const trOpts = (sel) =>
    `<optgroup label="Contas">${A.map((a) => `<option value="${esc(a.id)}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</optgroup>` +
    (PG.length
      ? `<optgroup label="Cofrinhos">${PG.map((p) => `<option value="pg:${esc(p.id)}" ${'pg:' + p.id === sel ? 'selected' : ''}>${esc(p.name)} (${esc(money(p.amount))})</option>`).join('')}</optgroup>`
      : '');
  const forms = `<div class="ac-forms" id="acForms">
<div class="ac-panel"><div class="ac-head" style="margin-bottom:.6rem"><div><div class="ac-h">Adicionar banco ou carteira</div><div class="ac-hs">Escolha um atalho ou digite o nome</div></div></div>
<div class="ac-form"><input id="acName" list="bankList" placeholder="Nome (ex: Nubank)" class="ac-in" oninput="const c=BANKS[this.value]; if(c) document.getElementById('acColor').value=c"><input id="acColor" type="color" value="#0A84FF" aria-label="Cor" class="ac-color"><input id="acInit" type="text" inputmode="decimal" placeholder="Saldo atual (R$)" class="ac-in"><button onclick="addAccount()" class="ac-btn">Adicionar</button><datalist id="bankList">${Object.keys(
    BANKS
  )
    .map((b) => `<option value="${esc(b)}">`)
    .join('')}</datalist></div>
<div class="ac-chips">${chips}</div></div>
<div class="ac-panel"><div class="ac-head" style="margin-bottom:.6rem"><div><div class="ac-h">Transferir entre contas e cofrinhos</div><div class="ac-hs">Move o saldo sem contar como gasto ou entrada</div></div></div>
${A.length < 1 || A.length + PG.length < 2 ? '<div class="ac-empty">Cadastre ao menos uma conta e mais uma conta ou cofrinho.</div>' : `<div class="ac-form"><select id="tfFrom" class="ac-in">${trOpts(A[0].id)}</select><select id="tfTo" class="ac-in">${trOpts(A.length > 1 ? A[1].id : 'pg:' + PG[0].id)}</select><input id="tfAmt" type="number" min="0.01" step="0.01" placeholder="Valor" class="ac-in"><input id="tfDate" type="date" value="${localToday()}" class="ac-in"><input id="tfDesc" placeholder="Descrição (opcional)" class="ac-in"><button onclick="addTransfer()" class="ac-btn">Transferir</button></div>${tfs ? `<div style="margin-top:.7rem">${tfs}</div>` : ''}`}</div>
</div>`;
  el.innerHTML =
    '<div class="fx-stack">' +
    hero +
    tiles +
    '</div>' +
    cards +
    (A.length ? charts : '') +
    detail +
    orphanCard +
    forms;
  el.querySelectorAll('.ac-name button').forEach((button, index) => {
    button.onclick = (event) => {
      event.stopPropagation();
      window.accSelect(A[index].id);
      const target = el.querySelector('.ac-switch .on');
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'center', inline: 'nearest' });
    };
  });
  const pts = evoPts();
  const lc = $('acLine');
  if (lc) {
    lc._hover = null;
    lc._redraw = () => line(lc, pts);
    lc._redraw();
  }
  const dc = $('acDonut');
  if (dc) {
    dc._hover = null;
    dc._redraw = () =>
      donut(dc, dsegs, { title: 'Patrimônio', sub: 'contas + cofrinhos', empty: 'Sem saldo' });
    dc._redraw();
    wireDonut(dc);
  }
};
