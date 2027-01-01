function pills(items, cur, fn) {
  return (
    '<div class="nb-tabs">' +
    items
      .map(function (x) {
        return (
          '<button type="button" aria-pressed="' +
          (x[0] === cur) +
          '" class="' +
          (x[0] === cur ? 'on' : '') +
          '" onclick="FX.' +
          fn +
          '(' +
          x[0] +
          ')">' +
          x[1] +
          '</button>'
        );
      })
      .join('') +
    '</div>'
  );
}

function btn(label, fn, extra) {
  return '<button class="nb-b" onclick="' + fn + '" ' + (extra || '') + '>' + label + '</button>';
}
var tile = function (ic, lb, v, sub) {
  return (
    '<div class="ac-tile"><div class="ac-lbl"><span>' +
    lb +
    '</span><span class="ac-ico"><i class="fa-solid ' +
    ic +
    '"></i></span></div><div class="ac-big">' +
    v +
    '</div><div class="ac-sub">' +
    (sub || '&nbsp;') +
    '</div></div>'
  );
};
var pnl = function (t, s, body, right, id) {
  return (
    '<div class="ac-panel"' +
    (id ? ' id="' + id + '"' : '') +
    '><div class="ac-head"><div><div class="ac-h">' +
    t +
    '</div>' +
    (s ? '<div class="ac-hs">' + s + '</div>' : '') +
    '</div>' +
    (right || '') +
    '</div>' +
    body +
    '</div>'
  );
};
var fi = function (id, lb, type, extra, cls) {
  return (
    '<label class="fx-f' +
    (cls ? ' ' + cls : '') +
    '"><span>' +
    lb +
    '</span><input id="' +
    id +
    '" class="nb-in"' +
    (type ? ' type="' + type + '"' : '') +
    (extra || '') +
    '></label>'
  );
};
var ib = function (fn, ic, ttl, d) {
  return (
    '<button type="button" class="ac-ib' +
    (d ? ' d' : '') +
    '" onclick="' +
    fn +
    '" title="' +
    ttl +
    '" aria-label="' +
    ttl +
    '"><i class="fa-solid ' +
    ic +
    '"></i></button>'
  );
};
var chip = function (cls, ic, html) {
  return '<span class="' + cls + '"><i class="fa-solid ' + ic + '"></i>' + html + '</span>';
};
var hb = function (ic, lb, fn) {
  return '<button type="button" onclick="' + fn + '"><i class="fa-solid ' + ic + '"></i>' + lb + '</button>';
};
var hero = function (lb, v, sub, chips, acts) {
  return (
    '<div class="ac-hero"><div class="ac-hero-top"><div><div class="ac-hero-l">' +
    lb +
    '</div><div class="ac-hero-v">' +
    v +
    '</div>' +
    (sub ? '<div class="ac-hero-s">' + sub + '</div>' : '') +
    '</div>' +
    (acts ? '<div class="ac-hero-act">' + acts + '</div>' : '') +
    '</div>' +
    (chips ? '<div class="ac-hero-chips">' + chips + '</div>' : '') +
    '</div>'
  );
};
var btnp = function (label, fn) {
  return '<button type="button" class="ac-btn" onclick="' + fn + '">' + label + '</button>';
};
