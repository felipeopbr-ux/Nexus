function sanitizeState(src) {
  const id = (v) => String(v ?? uid()).replace(/[^\w-]/g, '_');
  const pid = (v) => (/^pg:[\w-]+$/.test(String(v)) ? String(v) : id(v));
  const num = (v) => {
    const n = Number(v);
    return isFinite(n) ? n : NaN;
  };
  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(value + 'T00:00:00Z');
    return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value;
  }
  const transactions = (src.transactions || [])
    .filter((t) => t && ['income', 'expense'].includes(t.type) && num(t.amount) > 0 && validDate(t.date))
    .map((t) => ({
      ...t,
      id: id(t.id),
      desc: String(t.desc || t.description || 'Sem descrição'),
      amount: num(t.amount),
      category: String(t.category || 'Outros')
    }));
  const piggybanks = (src.piggybanks || [])
    .filter((p) => p && p.name)
    .map((p) => ({
      ...p,
      id: id(p.id),
      name: String(p.name),
      amount: num(p.amount) || 0,
      target: num(p.target) || 0,
      icon: /^fa-[\w-]+$/.test(p.icon || '') ? p.icon : 'fa-piggy-bank'
    }));
  const ids = new Set(piggybanks.map((p) => p.id));
  const piggyLogs = (src.piggyLogs || [])
    .filter((l) => l && ids.has(id(l.piggyId)) && num(l.amount) >= 0)
    .map((l) => ({ ...l, id: id(l.id), piggyId: id(l.piggyId), amount: num(l.amount) }));
  const accounts = (Array.isArray(src.accounts) ? src.accounts : [])
    .filter((a) => a && a.name)
    .map((a) => ({
      id: id(a.id),
      name: String(a.name),
      initial: num(a.initial) || 0,
      color: /^#[0-9a-f]{6}$/i.test(a.color || '') ? a.color : '#0A84FF',
      logo:
        typeof a.logo === 'string' &&
        /^data:image\/(png|jpeg|webp);base64,/.test(a.logo) &&
        a.logo.length < 80000
          ? a.logo
          : undefined
    }));
  const transfers = (Array.isArray(src.transfers) ? src.transfers : [])
    .filter((f) => f && num(f.amount) > 0)
    .map((f) => ({
      ...f,
      id: id(f.id),
      from: pid(f.from),
      to: pid(f.to),
      amount: num(f.amount),
      date: String(f.date || localToday())
    }));
  const templates = (Array.isArray(src.templates) ? src.templates : [])
    .filter((t) => t && t.label && num(t.amount) > 0)
    .map((t) => ({ ...t, amount: num(t.amount), label: String(t.label) }));
  const st = src.settings && typeof src.settings === 'object' ? src.settings : {};
  const pick = (v, list, d) => (list.includes(Number(v)) ? Number(v) : d);
  const settings = {
    name: String(st.name || '').slice(0, 40),
    hideVals: !!st.hideVals,
    lockMin: pick(st.lockMin, [0, 1, 5, 15, 30], 5),
    backupDays: pick(st.backupDays, [0, 7, 14, 30], 7),
    evolStart: pick(st.evolStart, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 8),
    fontPct: pick(st.fontPct, [90, 100, 110, 125], 100),
    theme: ['light', 'dark', 'system'].includes(st.theme) ? st.theme : 'dark',
    accent: [
      'blue',
      'green',
      'purple',
      'pink',
      'orange',
      'mint',
      'neon',
      'mono',
      'graphite',
      'laranja'
    ].includes(st.accent)
      ? st.accent
      : 'blue',
    lang: ['pt', 'en', 'es'].includes(st.lang) ? st.lang : 'pt',
    currency: ['BRL', 'USD', 'EUR', 'GBP'].includes(st.currency) ? st.currency : 'BRL',
    dateFmt: ['dmy', 'mdy', 'ymd'].includes(st.dateFmt) ? st.dateFmt : 'dmy',
    compact: !!st.compact,
    noAnim: !!st.noAnim,
    startTab: ['dashboard', 'incomes', 'expenses', 'piggybanks', 'history', 'accounts', 'analysis'].includes(
      st.startTab
    )
      ? st.startTab
      : 'dashboard',
    startPeriod: st.startPeriod === 'all' ? 'all' : 'month'
  };
  return {
    transactions,
    piggybanks,
    piggyLogs,
    accounts,
    transfers,
    templates,
    settings,
    skipped: (src.transactions || []).length - transactions.length
  };
}
