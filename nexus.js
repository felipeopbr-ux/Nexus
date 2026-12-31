(() => {
  'use strict';
  const compact = matchMedia('(max-width:767px),(pointer:coarse)');
  function configure(root) {
    if (!(root instanceof HTMLElement)) return;
    const modal = root.closest('.fixed.inset-0,#nvOv,.ffd-ov') || root;
    if (modal.matches('.fixed.inset-0,#nvOv,.ffd-ov') && !modal.matches('.nv-gate,#sidebar')) {
      const panel = [...modal.children].find(
        (el) => el.querySelector('input,textarea,select') && !el.matches('.absolute')
      );
      if (panel) {
        modal.classList.add('nx-sheet');
        panel.classList.add('nx-panel');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('role', 'dialog');
        const actions = panel.querySelector('#qSave')?.parentElement;
        if (actions && actions !== panel) actions.classList.add('nx-actions');
      }
    }
    for (const field of root.matches('input') ? [root] : root.querySelectorAll('input')) {
      if (field.type === 'number' && !field.inputMode)
        field.inputMode = field.step === '1' ? 'numeric' : 'decimal';
      if (/amt|amount|valor|saldo|preco/i.test(field.id) && ['text', 'number'].includes(field.type))
        field.inputMode = 'decimal';
      if (!field.getAttribute('aria-label') && field.placeholder)
        field.setAttribute('aria-label', field.placeholder);
    }
  }
  new MutationObserver((changes) => {
    for (const change of changes) for (const el of change.addedNodes) if (el.nodeType === 1) configure(el);
  }).observe(document.body, { childList: true, subtree: true });
  let frame;
  function reveal() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const field = document.activeElement;
      if (!compact.matches || !field?.matches('input,textarea,select')) return;
      const sheet = field.closest('.nx-panel,.nv-card');
      if (!sheet) return;
      const rect = field.getBoundingClientRect(),
        box = sheet.getBoundingClientRect();
      const limit = Math.min(
        box.bottom,
        sheet.querySelector('.nx-actions')?.getBoundingClientRect().top ?? Infinity
      );
      // Keep the field above the sticky actions without scrolling the page.
      const gap = Math.max(0, Math.min(10, (limit - box.top - rect.height) / 2));
      const top = box.top + gap,
        bottom = limit - gap;
      if (rect.top < top || rect.bottom > bottom) {
        sheet.scrollBy({ top: rect.top - top - (bottom - top - rect.height) / 2, behavior: 'instant' });
      }
    });
  }
  window.visualViewport?.addEventListener('resize', reveal);
  document.addEventListener('focusin', reveal);
})();

// Só anima números visíveis. Os valores da conta nunca são alterados.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const badge = document.getElementById('nxSync');
  let expiry, frame;
  new MutationObserver(() => {
    clearTimeout(expiry);
    badge.classList.remove('nx-expired');
    if (badge.dataset.kind === 'ok') expiry = setTimeout(() => badge.classList.add('nx-expired'), 2600);
  }).observe(badge, { childList: true });
  const values = '.nx-funds b.acc-val,.ex-k b.acc-val';
  function count() {
    frame = 0;
    if (
      reduce.matches ||
      document.documentElement.hasAttribute('data-noanim') ||
      document.hidden ||
      document.documentElement.classList.contains('locked') ||
      document.body.classList.contains('hide-vals')
    )
      return;
    const items = [];
    document.querySelectorAll(values).forEach((el) => {
      if (!el.offsetWidth || el.dataset.nxCounted || el.childElementCount) return;
      const final = el.textContent;
      if (!/^-?R\$\s*[\d.]+,\d\d$/.test(final)) return;
      const amount = Number(final.replace(/[^\d,-]/g, '').replace(',', '.'));
      if (!Number.isFinite(amount) || !amount) return;
      el.dataset.nxCounted = '1';
      items.push({ el, final, amount, last: final });
    });
    if (!items.length) return;
    const start = performance.now();
    function tick(now) {
      const t =
        reduce.matches ||
        document.documentElement.hasAttribute('data-noanim') ||
        document.body.classList.contains('hide-vals')
          ? 1
          : Math.max(0, Math.min(1, (now - start) / 250));
      for (const item of items) {
        if (!item.el.isConnected || item.el.textContent !== item.last) continue;
        item.last = t === 1 ? item.final : currency.format(item.amount * (1 - (1 - t) ** 3));
        item.el.firstChild.nodeValue = item.last;
      }
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  const dash = document.getElementById('tab-dashboard');
  if (dash)
    new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(count);
    }).observe(dash, { childList: true, subtree: true });
})();
(() => {
  const tabs = ['dashboard', 'incomes', 'expenses', 'history', 'analysis', 'accounts', 'piggybanks'];
  document.addEventListener('keydown', (event) => {
    if (
      !window.nexusReady ||
      event.isComposing ||
      event.repeat ||
      event.target.closest('input,textarea,select,[contenteditable=true]') ||
      document.querySelector('#txEditModal,#nvOv,.ffd-ov')
    )
      return;
    if (event.altKey && !event.ctrlKey && !event.metaKey && /^Digit[1-7]$/.test(event.code)) {
      event.preventDefault();
      switchTab(tabs[Number(event.code.slice(-1)) - 1]);
    }
    if (event.key === '?' && !event.ctrlKey && !event.metaKey)
      showToast('N · novo lançamento  |  Ctrl ou ⌘ + K · buscar  |  Alt + 1 a 7 · abas');
  });
  const more = document.querySelector('#bottomNav button:last-child');
  more?.addEventListener(
    'click',
    (event) => {
      if (innerWidth >= 768 && document.getElementById('ffTp')) {
        event.stopImmediatePropagation();
        document.getElementById('ffTp').click();
      }
    },
    true
  );
  document.addEventListener('click', (event) => {
    const active = event.target.closest('#ffTop nav button');
    if (active)
      requestAnimationFrame(() =>
        document
          .querySelector('#ffTop nav button.on')
          ?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
      );
  });
})();

(() => {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let pending, frame;
  function tilt() {
    frame = 0;
    if (!pending || !pending.card.isConnected) return;
    const { card, x, y } = pending;
    pending = null;
    const box = card.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const dx = (x - box.left) / box.width - 0.5;
    const dy = (y - box.top) / box.height - 0.5;
    card.style.setProperty('--pitch', (-dy * 7).toFixed(2) + 'deg');
    card.style.setProperty('--yaw', (dx * 9).toFixed(2) + 'deg');
  }
  function reset(card) {
    if (pending?.card === card) pending = null;
    card.style.removeProperty('--pitch');
    card.style.removeProperty('--yaw');
  }
  document.addEventListener(
    'pointermove',
    (event) => {
      if (
        event.pointerType !== 'mouse' ||
        reduced.matches ||
        document.documentElement.hasAttribute('data-noanim')
      )
        return;
      const card = event.target.closest('.nx-bank');
      if (!card) return;
      pending = { card, x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(tilt);
    },
    { passive: true }
  );
  document.addEventListener('pointerout', (event) => {
    const card = event.target.closest('.nx-bank');
    if (card && !card.contains(event.relatedTarget)) reset(card);
  });
  document.addEventListener('click', (event) => {
    const card = event.target.closest('.nx-bank');
    if (!card) return;
    reset(card);
    const flipped = card.getAttribute('aria-pressed') !== 'true';
    card.setAttribute('aria-pressed', String(flipped));
    card.querySelector('.nx-reverse').setAttribute('aria-hidden', String(!flipped));
    card.querySelector('.nx-face').setAttribute('aria-hidden', String(flipped));
    card.title = flipped ? 'Voltar ao saldo' : 'Virar cartão';
  });
})();

// Detalhamento somente para leitura. Usa o mesmo conjunto de dados do gráfico.
window.nexusMonth = (period, transactions) => {
  const rows = transactions
    .filter((t) => t.date.slice(0, 7) === period)
    .sort((a, b) => b.date.localeCompare(a.date));
  const dialog = document.createElement('dialog');
  dialog.className = 'nx-detail';
  dialog.setAttribute('aria-labelledby', 'nx-detail-title');
  dialog.innerHTML =
    '<header><div><small>Fluxo mensal</small><h2 id="nx-detail-title"></h2></div><button type="button" aria-label="Fechar" autofocus>×</button></header>' +
    '<div class="nx-tabs" role="group" aria-label="Tipo de lançamento"><button data-kind="">Todos</button><button data-kind="income">Entradas</button><button data-kind="expense">Gastos</button></div>' +
    '<p role="status"></p><ul></ul><footer><button type="button">Abrir histórico completo →</button></footer>';
  const month = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(period + '-01T00:00:00Z')
  );
  dialog.querySelector('h2').textContent = month[0].toUpperCase() + month.slice(1);
  const list = dialog.querySelector('ul');
  const buttons = dialog.querySelectorAll('[data-kind]');
  function filter(kind) {
    buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.kind === kind)));
    const entries = rows.filter((t) => !kind || kind === t.type);
    dialog.querySelector('p').textContent = entries.length
      ? entries.length + (entries.length === 1 ? ' lançamento' : ' lançamentos')
      : 'Nenhum lançamento neste filtro.';
    const group = document.createDocumentFragment();
    for (const t of entries) {
      const item = document.createElement('li');
      item.innerHTML = '<div><strong></strong><small></small></div><b class="acc-val"></b>';
      item.querySelector('strong').textContent = t.desc || t.category || 'Lançamento';
      item.querySelector('small').textContent = [t.date.slice(8, 10) + '/' + period.slice(5), t.category]
        .filter(Boolean)
        .join(' · ');
      item.querySelector('b').textContent =
        (t.type === 'income' ? '+ ' : '− ') + formatCurr(Number(t.amount));
      group.append(item);
    }
    list.replaceChildren(group);
    list.scrollTop = 0;
  }
  buttons.forEach((btn) => (btn.onclick = () => filter(btn.dataset.kind)));
  dialog.querySelector('header button').onclick = () => dialog.close();
  dialog.querySelector('footer button').onclick = () => {
    dialog.close();
    switchTab('history');
  };
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  });
  dialog.onclose = () => dialog.remove();
  filter('');
  document.body.append(dialog);
  dialog.showModal();
};
