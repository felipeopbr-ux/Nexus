function statementParts({ A, P, ledgers, st, bal, nm }, sel) {
  const a = A[sel],
    rows = [];
  ledgers[sel].transactions.forEach((t) => {
    if (P.test(t.date))
      rows.push({
        d: t.date,
        desc: t.desc,
        transaction: t,
        v: (t.type === 'income' ? 1 : -1) * t.amount
      });
  });
  ledgers[sel].transfers.forEach((f) => {
    if (P.test(f.date)) {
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
  return {
    header: `<div class="ac-head"><div class="ac-who">${logoHTML(a, 36)}<div><div class="ac-h">Extrato · ${esc(a.name)}</div><div class="ac-hs">${esc(P.label)} · ${rows.length} movimentaç${rows.length === 1 ? 'ão' : 'ões'} (muda no filtro de período do topo)</div></div></div></div>`,
    body: `<div class="ac-xsum"><div><small>Entradas</small><b class="ac-pos acc-val">+ ${money(st[sel].i)}</b></div><div><small>Gastos</small><b class="ac-neg acc-val">− ${money(st[sel].e)}</b></div><div><small>Saldo atual</small><b class="acc-val ${bal[sel] < 0 ? 'ac-neg' : ''}">${signed(bal[sel])}</b></div></div>
${rows.length ? `<div class="ac-tblwrap"><table class="ac-tbl"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="r">Valor</th></tr></thead><tbody>${shown.map((r) => `<tr><td style="white-space:nowrap;color:rgb(var(--c-text)/.5)">${formatDate(r.d)}</td><td style="color:rgb(var(--c-text))">${esc(r.desc)}</td><td>${r.transaction ? categoryChipHTML(r.transaction.category, r.transaction.type) : r.chip}</td><td class="r acc-val ${r.v >= 0 ? 'ac-pos' : 'ac-neg'}">${r.v >= 0 ? '+' : '−'} ${money(Math.abs(r.v))}</td></tr>`).join('')}</tbody></table></div>${rows.length > shown.length ? `<div class="ac-hs" style="margin-top:.5rem">Mostrando os ${shown.length} mais recentes. Veja o restante no Histórico Central.</div>` : ''}` : '<div class="ac-empty">Nenhuma movimentação desta conta no período selecionado.</div>'}`
  };
}

function statementHTML(statement, sel) {
  const { A } = statement;
  const { header, body } = statementParts(statement, sel);
  return `<div id="accountStatement" class="ac-panel">${header}
<div class="ac-switch">${A.map((x, k) => `<button type="button" class="${k === sel ? 'on' : ''}" aria-pressed="${k === sel}" data-account-index="${k}"><i style="background:${esc(x.color)}"></i>${esc(x.name)}</button>`).join('')}</div>
<div class="ac-statement-body">${body}</div></div>`;
}

function bindAccountSelection(el, statement) {
  const cards = el.querySelectorAll('.ac-card[data-account-index]');
  const buttons = el.querySelectorAll('#accountStatement .ac-switch button');
  function mark(i, active) {
    cards[i].classList.toggle('sel', active);
    cards[i].querySelector('.ac-name button').setAttribute('aria-pressed', String(active));
    buttons[i].classList.toggle('on', active);
    buttons[i].setAttribute('aria-pressed', String(active));
  }
  el.onclick = (event) => {
    const trigger = event.target.closest('[data-account-index]');
    if (!trigger || event.target.closest('.ac-acts')) return;
    const index = Number(trigger.dataset.accountIndex);
    const account = statement.A[index];
    if (!account || !buttons[index]) return;
    if (window._accSel !== account.id) {
      const panel = el.querySelector('#accountStatement');
      if (!panel) return;
      const { header, body } = statementParts(statement, index);
      panel.querySelector('.ac-head').outerHTML = header;
      panel.querySelector('.ac-statement-body').innerHTML = body;
      const tableBody = panel.querySelector('tbody');
      if (tableBody) configurePreview(tableBody, tableBody.rows.length);
      const previous = statement.A.findIndex((item) => item.id === window._accSel);
      if (previous >= 0) mark(previous, false);
      mark(index, true);
      window._accSel = account.id;
    }
    if (event.target.closest('.ac-name button')) {
      buttons[index].focus({ preventScroll: true });
      buttons[index].scrollIntoView({ block: 'center', inline: 'nearest' });
    }
  };
}
