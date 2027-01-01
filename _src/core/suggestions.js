function suggestCat(desc, type) {
  const k = String(desc).trim().toLowerCase();
  if (k.length < 3) return null;
  const vote = (f) => {
    const c = {};
    appState.transactions.forEach((t) => {
      if (t.type === type && t.desc.length >= 3 && f(t.desc.toLowerCase()))
        c[t.category] = (c[t.category] || 0) + 1;
    });
    return Object.entries(c).sort((a, b) => b[1] - a[1])[0];
  };
  const best = vote((d) => d === k) || vote((d) => d.includes(k) || k.includes(d));
  return best ? best[0] : null;
}
function parsePaste(txt) {
  const mt = txt.match(/R\$\s*([\d.]+,\d{2})/i);
  if (!mt) return;
  document.getElementById('qAmt').value = mt[1].replace(/\./g, '').replace(',', '.');
  document.getElementById('qType').value = /recebeu|recebid|dep[óo]sito|cr[ée]dito em|estorno/i.test(txt)
    ? 'income'
    : 'expense';
  const d = txt.replace(mt[0], '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const de = document.getElementById('qDesc');
  if (!de.value) de.value = d;
}
function useTemplate(i) {
  const t = appState.templates[i];
  if (!t) return;
  appState.transactions.push({
    id: uid(),
    type: t.type,
    desc: t.desc,
    amount: t.amount,
    category: t.category,
    date: localToday(),
    account: t.account,
    ...(t.type === 'expense' ? { method: 'Dinheiro/Pix' } : {})
  });
  saveData();
  closeTxEdit();
  updateDashboard();
  showToast(`${t.label} lançado!`);
}
function delTemplate(i) {
  appState.templates.splice(i, 1);
  saveData();
  quickAdd();
}
function initSmart() {
  appState.templates = appState.templates || [];
  [
    ['incDesc', 'incCategory', 'income'],
    ['expDesc', 'expCategory', 'expense']
  ].forEach(([d, c, t]) =>
    document.getElementById(d).addEventListener('change', () => {
      const v = suggestCat(document.getElementById(d).value, t),
        sel = document.getElementById(c);
      if (v && [...sel.options].some((o) => o.value === v)) sel.value = v;
    })
  );
}
const BANK_INI = {
  'Banco do Brasil': 'BB',
  'Mercado Pago': 'MP',
  'Dinheiro (carteira)': '$',
  'C6 Bank': 'C6',
  Itaú: 'It',
  Nubank: 'Nu',
  Caixa: 'CX',
  Bradesco: 'Br',
  Santander: 'St',
  Inter: 'In',
  PicPay: 'Pp'
};
// Insígnias vetoriais para contas sem imagem personalizada.
function logoHTML(a, size = 40) {
  const dim = Math.max(16, Math.min(96, Number(size) || 40));
  if (a.logo && /^data:image\/(png|jpeg|webp);base64,/.test(a.logo))
    return `<img src="${esc(a.logo)}" alt="" style="width:${dim}px;height:${dim}px" class="nx-bank-mark rounded-xl object-cover">`;
  const name = String(a.name || 'Conta').trim();
  const key = name.toLowerCase();
  const initials = /nubank/.test(key) ? 'Nu' : /mercado pago/.test(key) ? 'MP' :
    BANK_INI[name] || name.split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
  const color = /^#[0-9a-f]{6}$/i.test(a.color || '') ? a.color : '#315a9c';
  const symbol = /mercado pago/.test(key)
    ? '<path d="M7 16l5-4 4 2 4-2 5 4-7 6-5-2-3 1z" fill="none" stroke="white" stroke-width="1.5" stroke-linejoin="round"/>'
    : /nubank/.test(key)
      ? '<path d="M8 23V13l5 3 5-5 6 3v9" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
      : '';
  return `<span class="nx-bank-mark" aria-hidden="true" style="width:${dim}px;height:${dim}px;--mark:${color}"><svg viewBox="0 0 32 32" width="100%" height="100%" focusable="false">${symbol || '<text x="16" y="21" text-anchor="middle" fill="white" font-size="13" font-weight="750" font-family="system-ui,sans-serif">' + esc(initials) + '</text>'}</svg></span>`;
}
function pickLogo(i) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/png,image/jpeg,image/webp,image/svg+xml';
  inp.onchange = () => {
    const f = inp.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f),
      img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 96;
      const x = c.getContext('2d'),
        r = Math.max(96 / img.width, 96 / img.height);
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 96, 96);
      x.drawImage(img, (96 - img.width * r) / 2, (96 - img.height * r) / 2, img.width * r, img.height * r);
      appState.accounts[i].logo = c.toDataURL('image/png');
      URL.revokeObjectURL(url);
      saveData();
      renderAccounts();
      showToast('Logo atualizado!');
    };
    img.onerror = () => showToast('Não consegui ler essa imagem.', 'error');
    img.src = url;
  };
  inp.click();
}
function rmLogo(i) {
  delete appState.accounts[i].logo;
  saveData();
  renderAccounts();
}
function undoDelete() {
  const t = window._undo;
  if (!t) return;
  appState.transactions.push(t);
  syncImportedRefund(t, true);
  window._undo = null;
  saveData();
  updateDashboard();
  document.getElementById('toast').classList.add('hidden');
  showToast('Registro restaurado!');
}
