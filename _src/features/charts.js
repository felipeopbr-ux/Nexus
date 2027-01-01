const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const MN = [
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
const SH = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const rgbv = (k) =>
  getComputedStyle(document.documentElement)
    .getPropertyValue('--c-' + k)
    .trim()
    .split(/\s+/)
    .join(',');
const tc = (k, a) => (a == null ? `rgb(${rgbv(k)})` : `rgba(${rgbv(k)},${a})`);
const chartLabel = () => getComputedStyle(document.documentElement).getPropertyValue('--subtle').trim();
const goldv = () =>
  getComputedStyle(document.documentElement).getPropertyValue('--g5').trim().split(/\s+/).join(',');
const gold = (a) => (a == null ? `rgb(${goldv()})` : `rgba(${goldv()},${a})`);
const loc = () => (window.__locale ? __locale() : 'pt-BR');
const compact = (v) => {
  try {
    return new Intl.NumberFormat(loc(), { notation: 'compact', maximumFractionDigits: 1 }).format(v);
  } catch (_) {
    return String(Math.round(v));
  }
};
const money = (v) => formatCurr(v);
const niceMax = (v) => {
  if (!(v > 0)) return 400;
  const s = v / 4,
    p = Math.pow(10, Math.floor(Math.log10(s))),
    n = s / p,
    q = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => x >= n - 1e-9);
  return q * p * 4;
};

function setup(cv) {
  const p = cv.parentElement;
  if (!p) return null;
  const w = p.clientWidth,
    h = p.clientHeight;
  if (w < 40 || h < 40) return null;
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(w * d);
  const height = Math.round(h * d);
  // Atribuir as dimensões reinicia o canvas, mesmo quando o tamanho não mudou.
  if (cv.width !== width) cv.width = width;
  if (cv.height !== height) cv.height = height;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  ctx.restore();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.beginPath();
  ctx.setTransform(d, 0, 0, d, 0, 0);
  return { ctx, w, h };
}
function topRound(ctx, x, y, w, h, r) {
  if (h < 0.5) return;
  r = Math.min(r, w / 2, h);
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
}
function tipEl(cv) {
  let t = cv.parentElement.querySelector('.ch-tip');
  if (!t) {
    t = document.createElement('div');
    t.className = 'ch-tip';
    cv.parentElement.appendChild(t);
  }
  return t;
}
function showTip(cv, html, x, y) {
  const t = tipEl(cv);
  t.innerHTML = html;
  t.style.display = 'block';
  const pw = cv.parentElement.clientWidth,
    ph = cv.parentElement.clientHeight,
    tw = t.offsetWidth,
    th = t.offsetHeight;
  let l = x + 14;
  if (l + tw > pw - 4) l = x - tw - 14;
  if (l < 4) l = 4;
  t.style.left = l + 'px';
  t.style.top = Math.max(4, Math.min(y - th / 2, ph - th - 4)) + 'px';
}
function hideTip(cv) {
  const t = cv.parentElement && cv.parentElement.querySelector('.ch-tip');
  if (t) t.style.display = 'none';
}
const pos = (cv, e) => {
  const r = cv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
function gridY(ctx, L, w, R, base, ph, ticks, fmt) {
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '10px "Plus Jakarta Sans",system-ui,sans-serif';
  ticks.forEach((v, k) => {
    const y = base - (ph * k) / (ticks.length - 1);
    ctx.strokeStyle = k === 0 ? tc('border') : tc('border', 0.55);
    ctx.lineWidth = 1;
    ctx.setLineDash(k === 0 ? [] : [3, 4]);
    ctx.beginPath();
    ctx.moveTo(L, Math.round(y) + 0.5);
    ctx.lineTo(w - R, Math.round(y) + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = chartLabel();
    ctx.fillText(fmt(v), L - 8, y);
  });
}
