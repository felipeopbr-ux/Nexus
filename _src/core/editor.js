function closeTxEdit() {
  const m = document.getElementById('txEditModal');
  if (m) m.remove();
}
function editTransaction(id) {
  const t = appState.transactions.find((x) => x.id === id);
  if (!t) return;
  closeTxEdit();
  const m = document.createElement('div');
  m.id = 'txEditModal';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.className = 'fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm';
  const c =
    'w-full bg-dark-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500';
  m.innerHTML = `<form class="bg-dark-card border border-dark-border rounded-2xl p-6 w-full max-w-md space-y-3">
<h3 class="font-bold text-white">Editar ${t.type === 'income' ? 'entrada' : 'gasto'}</h3>
<input id="teDesc" required class="${c}" placeholder="Descrição" value="${esc(t.desc)}">
<input id="teAmount" type="number" step="0.01" min="0.01" required class="${c}" value="${t.amount}">
<input id="teDate" type="date" required class="${c}" value="${esc(t.date)}">
<input id="teCat" required class="${c}" placeholder="Categoria" value="${esc(t.category)}">
<input id="teTags" maxlength="60" placeholder="Etiquetas (separe por vírgula)" class="${c}" value="${esc((t.tags || []).join(', '))}">
<select id="teAcc"  class="${c}">${accOpts(t.account)}</select>
${t.type === 'expense' ? `<input id="teMethod" class="${c}" placeholder="Forma de pagamento" value="${esc(t.method || '')}">` : ''}
<div class="flex justify-end gap-2"><button type="button" onclick="closeTxEdit()" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button class="px-4 py-2 text-xs rounded-xl bg-gold-500 text-black font-bold">Salvar</button></div></form>`;
  m.querySelector('form').onsubmit = (ev) => {
    ev.preventDefault();
    const amt = parseFloat(document.getElementById('teAmount').value);
    if (!(amt > 0)) {
      showToast('Informe um valor maior que zero.', 'error');
      return;
    }
    const description = document.getElementById('teDesc').value.trim();
    if (!description) return showToast('Informe a descrição.', 'error');
    t.tags = parseTags(document.getElementById('teTags').value);
    t.desc = description;
    t.amount = amt;
    t.date = document.getElementById('teDate').value;
    t.category = document.getElementById('teCat').value;
    if (t.type === 'expense') t.method = document.getElementById('teMethod').value;
    t.account = document.getElementById('teAcc').value || undefined;
    saveData();
    closeTxEdit();
    updateDashboard();
    showToast('Registro atualizado!');
  };
  document.body.appendChild(m);
  document.getElementById('teDesc').focus();
}
function initExtras() {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeTxEdit();
    [closePiggyModal, closePiggyTxModal, closePiggyHistModal].forEach((f) => {
      try {
        f();
      } catch (_) {}
    });
  });
}
const CATS = [
  'Alimentação',
  'Transporte',
  'Lazer',
  'Compras',
  'Compras Online',
  'Assinaturas',
  'Estudos',
  'Saúde',
  'Família',
  'Contas',
  'Outros'
];
const IN =
  'w-full bg-dark-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500';
const BTN = 'px-4 py-2 text-xs rounded-xl bg-gold-500 text-black font-bold';
const catOpts = (sel) => CATS.map((c) => `<option ${c === sel ? 'selected' : ''}>${c}</option>`).join('');
const mk = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
function quickAdd() {
  closeTxEdit();
  const T = appState.templates,
    P = appState.prefs || {};
  const m = document.createElement('div');
  m.id = 'txEditModal';
  m.setAttribute('role', 'dialog');
  m.className =
    'fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto';
  const chips = T.map(
    (t, i) =>
      `<span class="inline-flex items-center rounded-full bg-dark-bg border border-dark-border text-xs"><button onclick="useTemplate(${i})" class="px-3 py-1.5 text-gray-200">${esc(t.label)}</button><button aria-label="Remover modelo" onclick="delTemplate(${i})" class="pr-2 text-gray-500 hover:text-rose-400">×</button></span>`
  ).join('');
  m.innerHTML = `<div class="bg-dark-card border border-dark-border rounded-2xl p-6 w-full max-w-sm space-y-3"><h3 class="font-bold text-white">Lançamento rápido</h3>${chips ? `<div class="flex flex-wrap gap-2">${chips}</div>` : ''}<textarea id="qPaste" rows="2" placeholder="Cole aqui a mensagem do banco (opcional)" oninput="parsePaste(this.value)" class="${IN}"></textarea><select id="qType" class="${IN}"><option value="expense">Gasto</option><option value="income">Entrada</option></select><input id="qAmt" type="number" step="0.01" min="0.01" inputmode="decimal" placeholder="Valor (R$)" class="${IN}"><input id="qDesc" placeholder="Descrição" onchange="const c=suggestCat(this.value,document.getElementById('qType').value); if(c) document.getElementById('qCat').value=c" class="${IN}"><select id="qCat" class="${IN}">${catOpts(P.cat)}</select><select id="qAcc" class="${IN}">${accOpts(P.acc)}</select><div class="grid grid-cols-2 gap-2"><input id="qDate" type="date" value="${localToday()}" class="${IN}" aria-label="Data"><select id="qMeth" class="${IN}" aria-label="Forma de pagamento">${[...document.getElementById('expMethod').options].map((o) => `<option>${esc(o.value)}</option>`).join('')}</select></div><label class="flex items-center gap-2 text-xs text-gray-400"><input id="qTpl" type="checkbox"> Salvar como modelo de um toque</label><div class="flex justify-end gap-2"><button onclick="closeTxEdit()" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button id="qSave" class="${BTN}">Salvar</button></div></div>`;
  document.body.appendChild(m);
  document.getElementById('qAmt').focus();
  const valueField = m.querySelector('#qAmt'),
    description = m.querySelector('#qDesc');
  const feedback = document.createElement('div');
  feedback.id = 'quickError';
  feedback.setAttribute('role', 'alert');
  function clearFeedback() {
    const field = m.querySelector('[aria-describedby="quickError"]');
    field?.removeAttribute('aria-invalid');
    field?.removeAttribute('aria-describedby');
    feedback.remove();
  }
  function showFieldError(field, message) {
    field.after(feedback);
    feedback.textContent = message;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', feedback.id);
    field.focus();
  }
  for (const field of [valueField, description]) {
    field.setAttribute('aria-required', 'true');
    field.addEventListener('input', () => {
      if (field.hasAttribute('aria-invalid')) clearFeedback();
    });
  }
  valueField.enterKeyHint = 'next';
  valueField.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      if (Number.isFinite(quickAmount(valueField.value))) description.focus();
      else showFieldError(valueField, 'Use um valor positivo, como 12,50.');
    }
  });
  document.getElementById('qSave').onclick = () => {
    clearFeedback();
    const amount = quickAmount(valueField.value),
      desc = description.value.trim();
    if (!Number.isFinite(amount)) return showFieldError(valueField, 'Use um valor positivo, como 12,50.');
    if (!desc) return showFieldError(description, 'Descreva o lançamento. Exemplo: Mercado.');
    const type = document.getElementById('qType').value,
      category = document.getElementById('qCat').value,
      account = document.getElementById('qAcc').value || undefined;
    appState.transactions.push({
      id: uid(),
      type,
      desc,
      amount,
      category,
      date: document.getElementById('qDate').value || localToday(),
      account,
      ...(type === 'expense' ? { method: document.getElementById('qMeth').value || 'Pix' } : {})
    });
    appState.prefs = { cat: category, acc: account || '' };
    if (document.getElementById('qTpl').checked && T.length < 12)
      T.push({ label: `${desc} ${formatCurr(amount)}`, type, amount, desc, category, account });
    saveData();
    closeTxEdit();
    updateDashboard();
  };
}
function quickAmount(input) {
  const value = input
    .trim()
    .replace(/^R\$\s*/i, '')
    .replace(/[x×]/gi, '*')
    .replace(/÷/g, '/');
  if (!value || value.length > 150 || /\d\s+\d/.test(value)) return NaN;
  const text = value.replace(/\s/g, '');
  let i = 0;
  function term() {
    if (text[i] === '-') {
      i++;
      return -term();
    }
    if (text[i] === '(') {
      i++;
      const n = sum();
      if (text[i++] !== ')') return NaN;
      return n;
    }
    const part = text.slice(i).match(/^(?:[1-9]\d{0,2}(?:\.\d{3})+(?:,\d{1,2})|\d*[.,]\d{1,2}|\d+)/);
    if (!part) return NaN;
    i += part[0].length;
    const raw = part[0];
    return Number((/\.\d{3}/.test(raw) ? raw.replace(/\./g, '') : raw).replace(',', '.'));
  }
  function product() {
    let n = term();
    while (text[i] === '*' || text[i] === '/') {
      const op = text[i++],
        next = term();
      n = op === '*' ? n * next : n / next;
    }
    return n;
  }
  function sum() {
    let n = product();
    while (text[i] === '+' || text[i] === '-') {
      const op = text[i++],
        next = product();
      n = op === '+' ? n + next : n - next;
    }
    return n;
  }
  const result = sum();
  const cents = Math.round((result + Number.EPSILON * result) * 100);
  return i === text.length && Number.isSafeInteger(cents) && cents > 0 ? cents / 100 : NaN;
}
function initPlan() {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div class="fixed bottom-5 right-5 z-40 flex flex-col gap-2"><button aria-label="Ocultar valores" onclick="document.body.classList.toggle('hide-vals')" class="w-10 h-10 rounded-full bg-dark-card border border-dark-border text-gray-300 shadow-lg"><i class="fa-solid fa-eye-slash"></i></button><button aria-label="Lançamento rápido" onclick="quickAdd()" class="w-12 h-12 rounded-full bg-gold-500 text-black text-xl shadow-lg"><i class="fa-solid fa-plus"></i></button></div>`
  );
  updateDashboard();
}
const BANKS = {
  Nubank: '#8a05be',
  Itaú: '#ec7000',
  Bradesco: '#cc092f',
  Caixa: '#0070af',
  'Banco do Brasil': '#f8d117',
  Santander: '#ec0000',
  Inter: '#ff7a00',
  'C6 Bank': '#919db5',
  'Mercado Pago': '#00b1ea',
  PicPay: '#21c25e',
  'Dinheiro (carteira)': '#30D158'
};
