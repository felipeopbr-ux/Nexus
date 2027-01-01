const CAT_META = {
  expense: {
    alimentacao: ['solid', 'utensils', '#FF9F0A'],
    mercado: ['solid', 'basket-shopping', '#FF9F0A'],
    transporte: ['solid', 'car-side', '#0A84FF'],
    combustivel: ['solid', 'gas-pump', '#0A84FF'],
    lazer: ['solid', 'gamepad', '#FF375F'],
    viagem: ['solid', 'plane', '#FF375F'],
    compras: ['solid', 'bag-shopping', '#BF5AF2'],
    'compras online': ['solid', 'cart-shopping', '#FF6B9D'],
    vestuario: ['solid', 'shirt', '#BF5AF2'],
    assinaturas: ['solid', 'tv', '#64D2FF'],
    estudos: ['solid', 'graduation-cap', '#30D158'],
    saude: ['solid', 'heart-pulse', '#40C8E0'],
    familia: ['solid', 'people-roof', '#FF9F0A'],
    contas: ['solid', 'file-invoice-dollar', '#FF453A'],
    moradia: ['solid', 'house', '#30D158'],
    pets: ['solid', 'paw', '#FF9500'],
    beleza: ['solid', 'scissors', '#FF375F'],
    academia: ['solid', 'dumbbell', '#30D158'],
    cartao: ['solid', 'credit-card', '#8793ab'],
    impostos: ['solid', 'landmark', '#FF453A'],
    outros: ['solid', 'ellipsis', '#828ea6']
  },
  income: {
    youtube: ['brands', 'youtube', '#FF453A'],
    salario: ['solid', 'money-bill-wave', '#30D158'],
    'servicos extras': ['solid', 'briefcase', '#0ea5e9'],
    freelance: ['solid', 'laptop-code', '#0ea5e9'],
    presentes: ['solid', 'gift', '#FF375F'],
    reembolsos: ['solid', 'rotate-left', '#BF5AF2'],
    investimentos: ['solid', 'chart-line', '#30D158'],
    rendimentos: ['solid', 'coins', '#FFD60A'],
    vendas: ['solid', 'tags', '#FF9F0A'],
    outros: ['solid', 'wallet', '#30D158']
  }
};
function _catKey(c) {
  return String(c || 'Outros')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}
function catMeta(category, type) {
  const t = type === 'income' ? 'income' : 'expense';
  const k = _catKey(category);
  return CAT_META[t][k] || (t === 'income' ? ['solid', 'wallet', '#30D158'] : ['solid', 'tag', '#8793ab']);
}
function catColor(category, type) {
  return window.ffCatColor?.(category) || catMeta(category, type)[2];
}
function categoryIconHTML(category, type, size) {
  const [pre, ic] = catMeta(category, type);
  const col = catColor(category, type);
  const sz = size || 32;
  return `<span class="cat-ico" style="width:${sz}px;height:${sz}px;--category:${col}"><i class="fa-${pre} fa-${ic}"></i></span>`;
}
function categoryChipHTML(category, type) {
  const [pre, ic] = catMeta(category, type);
  const col = catColor(category, type);
  return `<span class="cat-chip" style="--category:${col}"><i class="fa-${pre} fa-${ic}"></i><span>${esc(category || '-')}</span></span>`;
}
