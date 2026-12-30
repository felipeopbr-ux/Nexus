(function () {
  'use strict';
  const IN =
    'w-full bg-dark-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500';
  const B1 = 'px-3 py-2 text-xs rounded-xl bg-dark-border hover:bg-dark-hover text-gray-200 transition';
  const K = () => STORAGE_KEY + '_cofre';
  let V = null,
    taps = [];
  const load = () => {
    try {
      return JSON.parse(volatileUI.getItem(K())) || null;
    } catch (_) {
      return null;
    }
  };
  const save = () => {
    try {
      volatileUI.setItem(K(), JSON.stringify(V));
    } catch (_) {
      showToast('Não foi possível salvar o cofre.', 'error');
    }
  };
  async function hash(p) {
    const s = 'ff-cofre:' + p;
    if (window.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381;
    for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0;
    return 'f' + h;
  }
  function ov(html) {
    let o = document.getElementById('vaultOv');
    if (!o) {
      o = document.createElement('div');
      o.id = 'vaultOv';
      o.style.cssText =
        'position:fixed;inset:0;z-index:10001;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:1rem;overflow:auto';
      o.addEventListener('mousedown', (e) => {
        if (e.target === o) close();
      });
      document.body.appendChild(o);
    }
    o.innerHTML =
      '<div class="bg-dark-card border border-dark-border rounded-2xl p-6 w-full max-w-md" style="max-height:92vh;overflow:auto">' +
      html +
      '</div>';
  }
  function close() {
    const o = document.getElementById('vaultOv');
    if (o) o.remove();
    V = null;
  }
  const msg = (t) => {
    const m = document.getElementById('vMsg');
    if (m) m.textContent = t;
  };
  function gate() {
    V = load();
    const first = !V || !V.h;
    ov(`<h3 class="font-bold text-white mb-1"><i class="fa-solid fa-lock text-gold-500 mr-1"></i>${first ? 'Criar PIN do cofre' : 'Cofre'}</h3>
<p class="text-xs text-gray-400 mb-3">${first ? 'Escolha um PIN só seu (mínimo 4 dígitos). Não há como recuperá-lo.' : 'Digite o PIN para entrar.'}</p>
<input id="vPin" type="password" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="PIN" class="${IN} mb-2">
${first ? `<input id="vPin2" type="password" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="Repita o PIN" class="${IN}">` : ''}
<div id="vMsg" class="text-xs text-rose-400 mt-2" style="min-height:1rem"></div>
<div class="flex justify-end gap-2 mt-3"><button class="${B1}" onclick="vaultClose()">Cancelar</button><button id="vOk" class="px-4 py-2 text-xs rounded-xl bg-gold-500 hover:bg-gold-600 text-black font-bold">${first ? 'Criar' : 'Entrar'}</button></div>`);
    const pin = document.getElementById('vPin');
    pin.focus();
    document.getElementById('vaultOv').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') document.getElementById('vOk').click();
      if (e.key === 'Escape') close();
    });
    document.getElementById('vOk').onclick = async () => {
      const p = pin.value;
      if (first) {
        if (!/^\d{4,12}$/.test(p)) return msg('Use de 4 a 12 dígitos.');
        if (p !== document.getElementById('vPin2').value) return msg('Os PINs não conferem.');
        V = { h: await hash(p), goal: 10000, name: 'Cofre', es: [], fail: 0, until: 0 };
        save();
        return render();
      }
      if (Date.now() < V.until)
        return msg('Muitas tentativas. Aguarde ' + Math.ceil((V.until - Date.now()) / 1000) + 's.');
      if ((await hash(p)) === V.h) {
        V.fail = 0;
        save();
        return render();
      }
      V.fail = (V.fail || 0) + 1;
      if (V.fail >= 5) {
        V.until = Date.now() + 30000;
        V.fail = 0;
      }
      save();
      msg('PIN incorreto.');
      pin.value = '';
    };
  }
  const num = (v) => parseFloat(String(v).replace(',', '.'));
  const total = () => V.es.reduce((a, e) => a + (e.t === 'd' ? e.a : -e.a), 0);
  function render() {
    const sum = total(),
      pct = Math.min(100, Math.max(0, (sum / V.goal) * 100)),
      left = Math.max(0, V.goal - sum);
    const list =
      [...V.es]
        .sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id))
        .slice(0, 30)
        .map(
          (e) =>
            `<div class="flex items-center justify-between py-2 border-b border-dark-border/50 text-xs"><span class="truncate"><span class="${e.t === 'd' ? 'text-emerald-400' : 'text-rose-400'} font-bold">${e.t === 'd' ? '+' : '−'} ${formatCurr(e.a)}</span> <span class="text-gray-400">· ${formatDate(e.d)}${e.n ? ' · ' + esc(e.n) : ''}</span></span><button class="text-gray-500 hover:text-rose-400 shrink-0 ml-2" onclick="vaultDel('${e.id}')" aria-label="Apagar"><i class="fa-solid fa-xmark"></i></button></div>`
        )
        .join('') || '<p class="text-xs text-gray-500 py-2">Nenhum depósito ainda.</p>';
    ov(`<div class="flex items-center justify-between mb-4"><h3 class="font-bold text-white"><i class="fa-solid fa-vault text-gold-500 mr-1"></i>${esc(V.name)}</h3><div class="flex gap-2"><button class="${B1}" onclick="vaultClose()"><i class="fa-solid fa-lock mr-1"></i>Bloquear</button></div></div>
<div class="text-center mb-3"><div class="text-4xl font-extrabold text-white">${formatCurr(sum)}</div><div class="text-xs text-gray-400 mt-1">meta ${formatCurr(V.goal)} · ${sum >= V.goal ? 'meta alcançada!' : 'faltam ' + formatCurr(left)}</div></div>
<div class="h-3 rounded-full bg-dark-border overflow-hidden mb-1"><div style="width:${pct}%;height:100%;background:linear-gradient(90deg,rgb(var(--g6)),rgb(var(--g4)));transition:width .4s"></div></div>
<div class="text-[11px] text-gray-500 text-right mb-4">${pct.toFixed(1)}%</div>
<div class="flex gap-2 mb-2"><input id="vAmt" type="number" step="0.01" min="0.01" placeholder="Valor" class="${IN}"><input id="vNote" maxlength="30" placeholder="Anotação (opcional)" class="${IN}"></div>
<div class="flex gap-2 mb-4"><button class="flex-1 px-3 py-2 text-xs rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black font-bold" onclick="vaultAdd('d')"><i class="fa-solid fa-plus mr-1"></i>Guardar</button><button class="flex-1 px-3 py-2 text-xs rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold" onclick="vaultAdd('w')"><i class="fa-solid fa-minus mr-1"></i>Retirar</button></div>
<div>${list}</div>
<div class="flex flex-wrap gap-2 pt-4"><button class="${B1}" onclick="vaultGoal()">Meta/nome</button><button class="${B1}" onclick="vaultPin()">Trocar PIN</button><button class="${B1}" onclick="vaultExport()">Exportar</button><label class="${B1} cursor-pointer">Importar<input type="file" accept=".json" class="hidden" onchange="vaultImport(this)"></label></div>`);
  }
  window.vaultClose = close;
  window.vaultAdd = (t) => {
    const a = num(document.getElementById('vAmt').value);
    if (!(a > 0)) return showToast('Informe um valor maior que zero.', 'error');
    if (t === 'w' && a > total() + 0.001) return showToast('Valor maior que o saldo do cofre.', 'error');
    V.es.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      t,
      a,
      d: localToday(),
      n: document.getElementById('vNote').value.replace(/[<>"'&\\]/g, '')
    });
    save();
    render();
  };
  window.vaultDel = async (id) => {
    if (!(await ffAsk('Apagar este registro do cofre?'))) return;
    V.es = V.es.filter((e) => e.id !== id);
    save();
    render();
  };
  window.vaultGoal = async () => {
    const g = num(await ffInput('Meta do cofre (R$):', V.goal));
    if (g > 0) V.goal = g;
    const n = await ffInput('Nome do cofre:', V.name);
    if (n && n.trim())
      V.name = n
        .trim()
        .slice(0, 24)
        .replace(/[<>"'&\\]/g, '');
    save();
    render();
  };
  window.vaultPin = async () => {
    const o = await ffInput('PIN atual:');
    if (o === null || (await hash(o)) !== V.h) return showToast('PIN atual incorreto.', 'error');
    const n = await ffInput('Novo PIN (4 a 12 dígitos):');
    if (!n || !/^\d{4,12}$/.test(n)) return showToast('PIN inválido.', 'error');
    V.h = await hash(n);
    save();
    showToast('PIN alterado!');
  };
  window.vaultExport = () => {
    const a = document.createElement('a');
    a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(V));
    a.download = 'ff-extra-' + localToday() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  window.vaultImport = (inp) => {
    const f = inp.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = async () => {
      try {
        const o = JSON.parse(r.result);
        if (!o.h || !Array.isArray(o.es)) throw 0;
        if (!(await ffAsk('Substituir o cofre atual por este arquivo?'))) return;
        V = o;
        save();
        render();
        showToast('Cofre importado!');
      } catch (_) {
        showToast('Arquivo inválido.', 'error');
      }
    };
    r.readAsText(f);
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('.bg-gradient-to-tr.shadow-lg');
    if (!el) return;
    const n = Date.now();
    taps = taps.filter((t) => n - t < 900);
    taps.push(n);
    if (taps.length >= 3) {
      taps = [];
      gate();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      gate();
    }
  });
})();
