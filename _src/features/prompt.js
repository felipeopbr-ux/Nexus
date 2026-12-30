(function () {
  'use strict';
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function show(o) {
    return new Promise(function (res) {
      var prev = document.activeElement,
        ov = document.createElement('div');
      ov.className = 'ffd-ov';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.innerHTML =
        '<div class="ffd-box"><div class="ffd-t">' +
        esc(o.title) +
        '</div><div class="ffd-m">' +
        esc(o.msg).replace(/\n/g, '<br>') +
        '</div>' +
        (o.input
          ? '<input class="ffd-in" type="' +
            (o.pw ? 'password' : 'text') +
            '" inputmode="' +
            o.mode +
            '" autocomplete="off" value="' +
            esc(o.def) +
            '">'
          : '') +
        '<div class="ffd-a"><button type="button" class="ffd-b" data-k="0">Cancelar</button><button type="button" class="ffd-b ' +
        (o.danger ? 'd' : 'p') +
        '" data-k="1">' +
        esc(o.ok) +
        '</button></div></div>';
      document.body.appendChild(ov);
      var no = o.input ? null : false;
      function val() {
        return o.input ? ov.querySelector('.ffd-in').value : true;
      }
      function close(v) {
        document.removeEventListener('keydown', kd, true);
        ov.remove();
        try {
          if (prev && prev.focus) prev.focus();
        } catch (e) {}
        res(v);
      }
      function kd(e) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          close(no);
        } else if (e.key === 'Enter' && (o.input || document.activeElement.tagName !== 'BUTTON')) {
          e.preventDefault();
          e.stopPropagation();
          close(val());
        } else if (e.key === 'Tab') {
          var f = ov.querySelectorAll('input,button'),
            a = document.activeElement;
          if (e.shiftKey && a === f[0]) {
            e.preventDefault();
            f[f.length - 1].focus();
          } else if (!e.shiftKey && a === f[f.length - 1]) {
            e.preventDefault();
            f[0].focus();
          }
        }
      }
      ov.addEventListener('click', function (e) {
        if (e.target === ov) return close(no);
        var k = e.target.closest && e.target.closest('[data-k]');
        if (k) close(k.getAttribute('data-k') === '1' ? val() : no);
      });
      document.addEventListener('keydown', kd, true);
      setTimeout(function () {
        var f = ov.querySelector('.ffd-in') || ov.querySelector('.ffd-b.p,.ffd-b.d');
        if (f) {
          f.focus();
          if (f.select) f.select();
        }
      }, 30);
    });
  }
  window.ffAsk = function (msg) {
    var d = /exclu|apag|remov|limpa|esvazi|TODOS|substitu|restaur|redefin/i.test(msg);
    return show({ title: d ? 'Tem certeza?' : 'Confirmar', msg: msg, ok: 'Confirmar', danger: d });
  };
  window.ffInput = function (msg, def) {
    var pin = /PIN/.test(msg);
    return show({
      title: 'Informe',
      msg: msg,
      input: true,
      pw: pin,
      mode: pin ? 'numeric' : /R\$|US\$|valor|preço|cotação|meta/i.test(msg) ? 'decimal' : 'text',
      def: def == null ? '' : def,
      ok: 'Salvar'
    });
  };
})();
