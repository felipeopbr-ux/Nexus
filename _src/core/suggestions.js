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
  refreshAll();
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
  updateDashboard();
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
function logoHTML(a, size = 40) {
  if (a.logo)
    return `<img src="${esc(a.logo)}" alt="" style="width:${size}px;height:${size}px" class="rounded-xl object-cover bg-white">`;
  const ini =
    BANK_INI[a.name] ||
    a.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  const h = (a.color || '#0A84FF').replace('#', ''),
    lum =
      (parseInt(h.slice(0, 2), 16) * 299 +
        parseInt(h.slice(2, 4), 16) * 587 +
        parseInt(h.slice(4, 6), 16) * 114) /
      1000;
  return `<span style="width:${size}px;height:${size}px;background:${esc(a.color)};color:${lum > 150 ? '#111' : '#fff'}" class="rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0">${esc(ini)}</span>`;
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
  window._undo = null;
  saveData();
  refreshAll();
  document.getElementById('toast').classList.add('hidden');
  showToast('Registro restaurado!');
}
