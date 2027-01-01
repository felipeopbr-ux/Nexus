var $ = function (i) {
  return document.getElementById(i);
};
var N = function (v) {
  v = Number(v);
  return isFinite(v) ? v : 0;
};
var X = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
var M = function (v) {
  return '<span class="acc-val">' + formatCurr(v) + '</span>';
};
var C = function (v) {
  return '<span class="' + (v < 0 ? 'nb-neg' : 'nb-pos') + '">' + M(v) + '</span>';
};
var pn = function (v) {
  v = String(v == null ? '' : v)
    .trim()
    .replace(/\s/g, '');
  if (!v) return NaN;
  if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
  if (v.indexOf(',') > -1) v = v.replace(/\./g, '').replace(',', '.');
  var n = Number(v);
  return isFinite(n) ? n : NaN;
};
var pq = function (v) {
  v = String(v == null ? '' : v)
    .trim()
    .replace(/\s/g, '')
    .replace(',', '.');
  var n = Number(v);
  return v && isFinite(n) ? n : NaN;
};
var UM = function (v) {
  return (
    '<span class="acc-val">US$ ' +
    N(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
    '</span>'
  );
};
var UP = function (v) {
  return (
    '<span class="acc-val">US$ ' +
    N(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: N(v) < 1 ? 6 : 2 }) +
    '</span>'
  );
};
var pad = function (n) {
  return String(n).padStart(2, '0');
};
var iso = function (d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};
var today = function () {
  return iso(new Date());
};
var rid = function () {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
};
var fd = function (s) {
  var p = String(s).split('-');
  return p[2] + '/' + p[1] + '/' + p[0];
};
var pct = function (v) {
  return (v >= 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + '%';
};
var toast = function (m, t) {
  try {
    showToast(m, t);
  } catch (e) {}
};
function D() {
  var p = (appState.pro = appState.pro || {}),
    f = (p.fx = p.fx || {});
  if (!f.nw || typeof f.nw !== 'object' || Array.isArray(f.nw)) f.nw = {};
  ['debts', 'assets', 'plan', 'ops'].forEach(function (k) {
    if (!Array.isArray(f[k])) f[k] = [];
  });
  if (!f.prices || typeof f.prices !== 'object') f.prices = {};
  return f;
}
function save() {
  try {
    saveData();
  } catch (e) {}
}
function flows() {
  return (appState.transactions || []).filter(function (t) {
    return t && (t.type === 'income' || t.type === 'expense');
  });
}
function sgn(t) {
  return t.type === 'income' ? N(t.amount) : -N(t.amount);
}
function cash(cut) {
  var A = appState.accounts || [],
    ids = {};
  if (!A.length)
    return flows().reduce(function (s, t) {
      return t.date <= cut ? s + sgn(t) : s;
    }, 0);
  A.forEach(function (a) {
    ids[a.id] = N(a.initial);
  });
  flows().forEach(function (t) {
    if (t.date <= cut && ids[t.account] !== undefined) ids[t.account] += sgn(t);
  });
  (appState.transfers || []).forEach(function (f) {
    if (String(f.date) <= cut) {
      if (ids[f.to] !== undefined) ids[f.to] += N(f.amount);
      if (ids[f.from] !== undefined) ids[f.from] -= N(f.amount);
    }
  });
  return Object.keys(ids).reduce(function (s, k) {
    return s + ids[k];
  }, 0);
}
function piggy(cut) {
  if (!cut)
    return (appState.piggybanks || []).reduce(function (s, p) {
      return s + N(p.amount);
    }, 0);
  return (appState.piggyLogs || []).reduce(function (s, l) {
    if (!l.date || l.date > cut) return s;
    var a = N(l.amount);
    return /deposit|transfer_in/.test(l.type) ? s + a : /withdraw|transfer_out/.test(l.type) ? s - a : s;
  }, 0);
}
