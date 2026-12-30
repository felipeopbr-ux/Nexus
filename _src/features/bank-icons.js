(function () {
  'use strict';
  var T = function (bg, body) {
    return (
      '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect width="48" height="48" fill="' +
      bg +
      '"/>' +
      body +
      '</svg>'
    );
  };
  var tx = function (s, c, sz, x, y, w) {
    return (
      '<text x="' +
      (x || 24) +
      '" y="' +
      (y || 31) +
      '" text-anchor="middle" font-family="Inter,Helvetica,Arial,sans-serif" font-weight="' +
      (w || 800) +
      '" font-size="' +
      sz +
      '" fill="' +
      c +
      '" letter-spacing="-.5">' +
      s +
      '</text>'
    );
  };
  var B = [
    [
      'nubank',
      'Nubank',
      '#8A05BE',
      function () {
        return T('#8A05BE', tx('nu', '#fff', 23, 24, 31, 800));
      }
    ],
    [
      'itaú|itau',
      'Itaú',
      '#EC7000',
      function () {
        return T('#EC7000', tx('itaú', '#003A8F', 16, 24, 29, 800));
      }
    ],
    [
      'bradesco',
      'Bradesco',
      '#CC092F',
      function () {
        return T(
          '#CC092F',
          '<rect x="12" y="12" width="24" height="24" rx="6" fill="none" stroke="#fff" stroke-width="3"/>' +
            tx('B', '#fff', 18, 24, 30)
        );
      }
    ],
    [
      'caixa',
      'Caixa',
      '#0070AF',
      function () {
        return T(
          '#0070AF',
          '<path d="M13 13l22 22M35 13L13 35" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M13 13l22 22" stroke="#F39200" stroke-width="3" stroke-linecap="round"/>'
        );
      }
    ],
    [
      'banco do brasil|bb',
      'Banco do Brasil',
      '#F8D117',
      function () {
        return T('#F8D117', tx('BB', '#0038A8', 21, 24, 31));
      }
    ],
    [
      'santander',
      'Santander',
      '#EC0000',
      function () {
        return T(
          '#EC0000',
          '<path d="M24 10c4 6 9 9 9 16a9 9 0 01-18 0c0-7 5-10 9-16z" fill="#fff"/><path d="M24 20c2 3 4 4 4 8a4 4 0 01-8 0c0-4 2-5 4-8z" fill="#EC0000"/>'
        );
      }
    ],
    [
      'inter',
      'Inter',
      '#FF7A00',
      function () {
        return T('#FF7A00', tx('inter', '#fff', 14.5, 24, 29, 800));
      }
    ],
    [
      'c6',
      'C6 Bank',
      '#242424',
      function () {
        return T('#242424', tx('C6', '#fff', 20, 24, 31));
      }
    ],
    [
      'mercado pago|mercadopago',
      'Mercado Pago',
      '#00B1EA',
      function () {
        return T('#00B1EA', '<circle cx="24" cy="24" r="13" fill="#fff"/>' + tx('mp', '#009EE3', 13, 24, 29));
      }
    ],
    [
      'picpay',
      'PicPay',
      '#21C25E',
      function () {
        return T('#21C25E', tx('P', '#fff', 26, 22, 33) + '<circle cx="33" cy="16" r="3.2" fill="#fff"/>');
      }
    ],
    [
      'dinheiro|carteira',
      'Dinheiro',
      '#30D158',
      function () {
        return T(
          '#2BB24C',
          '<rect x="9" y="14" width="30" height="20" rx="4" fill="#fff" opacity=".95"/><circle cx="24" cy="24" r="5.5" fill="#2BB24C"/><circle cx="14.5" cy="24" r="1.6" fill="#2BB24C"/><circle cx="33.5" cy="24" r="1.6" fill="#2BB24C"/>'
        );
      }
    ]
  ];
  function find(n) {
    n = String(n || '')
      .toLowerCase()
      .trim();
    for (var i = 0; i < B.length; i++)
      if (
        B[i][0].split('|').some(function (k) {
          return n === k || n.indexOf(k) === 0 || (k.length > 3 && n.indexOf(k) >= 0);
        })
      )
        return B[i];
    return null;
  }
  function hex(c) {
    c = String(c || '#0A84FF').replace('#', '');
    if (c.length === 3) c = c.replace(/./g, '$&$&');
    return [
      parseInt(c.slice(0, 2), 16) || 0,
      parseInt(c.slice(2, 4), 16) || 0,
      parseInt(c.slice(4, 6), 16) || 0
    ];
  }
  function gen(a) {
    var c = a.color || '#0A84FF',
      r = hex(c),
      lum = (r[0] * 299 + r[1] * 587 + r[2] * 114) / 1000,
      ini = String(a.name || '?')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(function (w) {
          return w[0];
        })
        .join('')
        .toUpperCase()
        .replace(/[<>&]/g, '');
    return T(
      c,
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs><rect width="48" height="48" fill="url(#g)"/>' +
        tx(ini, lum > 150 ? '#111' : '#fff', ini.length > 1 ? 19 : 24, 24, 31)
    );
  }
  window.ffBankSVG = function (a) {
    var b = find(a && a.name);
    return b ? b[3]() : gen(a || {});
  };
  window.logoHTML = function (a, size) {
    size = size || 40;
    if (a.logo)
      return (
        '<img src="' +
        String(a.logo).replace(/"/g, '&quot;') +
        '" alt="" style="width:' +
        size +
        'px;height:' +
        size +
        'px;border-radius:28%" class="object-cover bg-white shrink-0">'
      );
    return (
      '<span class="ffb" style="width:' +
      size +
      'px;height:' +
      size +
      'px" aria-hidden="true">' +
      ffBankSVG(a) +
      '</span>'
    );
  };
  function pick() {
    [].forEach.call(document.querySelectorAll('.ac-chip:not([data-ffb])'), function (c) {
      c.dataset.ffb = 1;
      var n = c.textContent.trim(),
        i = c.querySelector('i'),
        col = i ? i.style.background : '#0A84FF';
      var s = document.createElement('span');
      s.className = 'ffb';
      s.style.cssText = 'width:22px;height:22px;margin-right:.4rem;vertical-align:middle';
      s.innerHTML = ffBankSVG({ name: n, color: col });
      if (i) i.replaceWith(s);
      else c.insertBefore(s, c.firstChild);
    });
  }
  var _q = 0;
  new MutationObserver(function () {
    if (_q) return;
    _q = requestAnimationFrame(function () {
      _q = 0;
      pick();
    });
  }).observe(document.body, { childList: true, subtree: true });
  pick();
  try {
    if (typeof renderAccounts === 'function') renderAccounts();
  } catch (e) {}
})();
