// Um observador para ícones e rótulos acessíveis.
(function () {
  'use strict';
  var MAP = {
    xmark: 'Fechar',
    trash: 'Excluir',
    'trash-can': 'Excluir',
    pen: 'Editar',
    'pen-to-square': 'Editar',
    plus: 'Adicionar',
    eye: 'Mostrar ou ocultar valores',
    'eye-slash': 'Mostrar ou ocultar valores',
    bars: 'Menu',
    'chevron-left': 'Anterior',
    'chevron-right': 'Próximo',
    'rotate-left': 'Desfazer',
    gear: 'Configurações',
    copy: 'Copiar',
    download: 'Baixar',
    upload: 'Enviar',
    'arrow-left': 'Voltar',
    'arrow-right': 'Avançar'
  };
  function rotular() {
    document.querySelectorAll('button:not([aria-label])').forEach(function (b) {
      if ((b.textContent || '').trim()) return;
      var t = b.getAttribute('title'),
        i = b.querySelector('i[class*="fa-"]');
      if (!t && i) {
        var m = (i.className.match(/fa-(?!solid|regular|brands|fw|lg|xs|sm)([\w-]+)/) || [])[1];
        t = MAP[m];
      }
      if (t) b.setAttribute('aria-label', t);
    });
  }
  var ARIA = [
    [/fa-(trash|trash-can)\b/, 'Excluir'],
    [/fa-(pen|pen-to-square|pencil|edit)\b/, 'Editar'],
    [/fa-(xmark|times|circle-xmark)\b/, 'Fechar'],
    [/fa-plus\b/, 'Adicionar'],
    [/fa-bars\b/, 'Abrir menu'],
    [/fa-(eye|eye-slash)\b/, 'Ocultar ou mostrar valores'],
    [/fa-(download|file-export)\b/, 'Exportar'],
    [/fa-(upload|file-import)\b/, 'Importar'],
    [/fa-(magnifying-glass|search)\b/, 'Buscar'],
    [/fa-bell\b/, 'Notificações'],
    [/fa-gear\b/, 'Configurações'],
    [/fa-copy\b/, 'Copiar'],
    [/fa-(rotate|arrows-rotate|sync)\b/, 'Atualizar'],
    [/fa-check\b/, 'Confirmar'],
    [/fa-chevron-left\b/, 'Anterior'],
    [/fa-chevron-right\b/, 'Próximo'],
    [/fa-(share|share-nodes)\b/, 'Compartilhar'],
    [/fa-ellipsis/, 'Mais opções'],
    [/fa-clock-rotate-left\b/, 'Histórico'],
    [/fa-filter\b/, 'Filtrar'],
    [/fa-file-pdf\b/, 'Gerar PDF']
  ];
  function labelIconButtons(root) {
    root.querySelectorAll('button,[role=button]').forEach(function (b) {
      if (b.textContent.replace(/\s+/g, '') !== '') return;
      var al = b.getAttribute('aria-label'),
        ti = b.getAttribute('title');
      if (!al && ti) b.setAttribute('aria-label', ti);
      else if (al && !ti) b.setAttribute('title', al);
      else if (!al && !ti) {
        var ic = b.querySelector('i'),
          cls = ic ? ic.className : '';
        for (var k = 0; k < ARIA.length; k++)
          if (ARIA[k][0].test(cls)) {
            b.setAttribute('aria-label', ARIA[k][1]);
            b.setAttribute('title', ARIA[k][1]);
            break;
          }
      }
    });
  }

  /* ---------- 2 · ícones em botões e rótulos sem ícone ---------- */
  var BTN = [
    [/^(adicionar|novo|nova|criar)/i, 'plus'],
    [/^(salvar|gravar)/i, 'floppy-disk'],
    [/^(excluir|remover|apagar)/i, 'trash'],
    [/^editar/i, 'pen'],
    [/exportar/i, 'file-export'],
    [/importar/i, 'file-import'],
    [/pdf/i, 'file-pdf'],
    [/^filtrar/i, 'filter'],
    [/^(buscar|pesquisar)/i, 'magnifying-glass'],
    [/^(cancelar|fechar)/i, 'xmark'],
    [/^voltar/i, 'arrow-left'],
    [/^(baixar|download)/i, 'download'],
    [/^copiar/i, 'copy'],
    [/^limpar/i, 'eraser'],
    [/^restaurar/i, 'rotate-left'],
    [/^transferir/i, 'right-left'],
    [/^depositar/i, 'arrow-down'],
    [/^sacar/i, 'arrow-up'],
    [/^(confirmar|aplicar)/i, 'check']
  ];
  var LBL = [
    [/descri/i, 'align-left'],
    [/valor|pre[cç]o|montante|quanto/i, 'dollar-sign'],
    [/data|vencimento|^m[eê]s|^ano/i, 'calendar'],
    [/categoria|origem/i, 'tag'],
    [/conta|banco/i, 'building-columns'],
    [/^(nome|t[ií]tulo)/i, 'pen'],
    [/obs|nota|anota/i, 'note-sticky'],
    [/meta|alvo/i, 'bullseye'],
    [/e-?mail/i, 'envelope'],
    [/senha/i, 'lock'],
    [/tipo/i, 'layer-group'],
    [/pagamento|cart[aã]o/i, 'credit-card']
  ];
  function mk(name) {
    var i = document.createElement('i');
    i.className = 'fa-solid fa-' + name + ' cf-ic';
    i.setAttribute('aria-hidden', 'true');
    return i;
  }
  function addIcons(root) {
    root
      .querySelectorAll('main button:not(.nb-tabs button):not(.mb-pill):not([role=tab]):not(.nb-in)')
      .forEach(function (b) {
        if (b.querySelector('i,svg') || b.dataset.cfNo) return;
        var tx = b.textContent.trim();
        if (!tx || tx.length > 40) return;
        for (var k = 0; k < BTN.length; k++)
          if (BTN[k][0].test(tx)) {
            b.insertBefore(mk(BTN[k][1]), b.firstChild);
            b.style.gap = b.style.gap || '.5rem';
            return;
          }
      });
    root.querySelectorAll('main form label,main label.block').forEach(function (l) {
      if (l.querySelector('i,svg,input[type=checkbox],input[type=radio]')) return;
      var tx = l.textContent.trim();
      if (!tx || tx.length > 40) return;
      for (var k = 0; k < LBL.length; k++)
        if (LBL[k][0].test(tx)) {
          l.insertBefore(mk(LBL[k][1]), l.firstChild);
          return;
        }
    });
  }

  var pend = 0;
  function pass() {
    pend = 0;
    try {
      labelIconButtons(document);
      rotular();
      addIcons(document);
    } catch (e) {}
  }
  function schedule() {
    if (!pend) pend = setTimeout(pass, 150);
  }
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var a = ms[i].addedNodes;
      for (var j = 0; j < a.length; j++) {
        if (a[j].nodeType === 1 && !(a[j].classList && a[j].classList.contains('cf-ic'))) {
          schedule();
          return;
        }
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
  schedule();
})();
