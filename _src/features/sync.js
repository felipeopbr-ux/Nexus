(function () {
  'use strict';
  var SB_URL = 'https://gspbnnyqvlhqynklymiq.supabase.co',
    SB_KEY = 'sb_publishable_5P1SJu0H1JECRO-AQr9XrA__TIKjFbN';
  var LISTS = ['transactions', 'piggybanks', 'piggyLogs', 'accounts', 'transfers', 'templates'];
  let sb,
    user,
    ready = false,
    writing = false,
    reading = false,
    paused = false,
    lastOk = 0,
    timer,
    version = 0,
    base = '',
    meta = { dirty: false },
    retry,
    epoch = 0;

  function $(id) {
    return document.getElementById(id);
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m, t) {
    try {
      showToast(m, t || 'success');
    } catch (e) {}
  }
  function counts(s) {
    var n = function (k) {
      return s && Array.isArray(s[k]) ? s[k].length : 0;
    };
    return (
      n('transactions') + ' lançamentos, ' + n('piggybanks') + ' cofrinhos, ' + n('accounts') + ' contas'
    );
  }

  function fmtTime(ts) {
    try {
      return new Date(ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    } catch (e) {
      return '';
    }
  }
  function status(kind, txt) {
    const badge = document.getElementById('nxSync');
    if (badge) badge.hidden = false;
    var l = $('nvLabel'),
      b = $('nvBtn'),
      i = $('nvIcon');
    if (l) l.textContent = txt;
    if (b) b.setAttribute('data-nv', kind);
    if (i)
      i.className =
        'fa-solid ' +
        ({ ok: 'fa-cloud-arrow-up', busy: 'fa-cloud-arrow-up', err: 'fa-triangle-exclamation' }[kind] ||
          'fa-cloud');
  }
  function closeOv() {
    var o = $('nvOv');
    if (o) o.remove();
  }
  function openOv(html, closable, gate) {
    closeOv();
    var o = document.createElement('div');
    o.id = 'nvOv';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.innerHTML = '<div class="nv-card">' + html + '</div>';
    if (gate) o.className = 'nv-gate';
    if (closable)
      o.addEventListener('mousedown', function (e) {
        if (e.target === o) closeOv();
      });
    document.body.appendChild(o);
    return o;
  }
  function msg(t, bad) {
    var m = $('nvMsg');
    if (m) {
      m.textContent = t;
      m.style.color = bad ? '#FF453A' : '';
    }
  }
  function trad(e) {
    var m = (e && e.message) || String(e),
      c = (e && (e.code || e.error_code)) || '';
    if (/invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
    if (/not confirmed/i.test(m)) return 'Confirme seu e-mail (veja a caixa de entrada) e tente de novo.';
    if (/already registered/i.test(m)) return 'Este e-mail já tem conta. Clique em Entrar.';
    if (/at least 6|weak/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
    if (/rate limit|too many/i.test(m) || /rate_limit/.test(c))
      return 'Muitas tentativas. Aguarde alguns minutos.';
    if (/signups? (not allowed|disabled)/i.test(m)) return 'Novos cadastros estão desativados neste projeto.';
    if (/fetch|network/i.test(m)) return 'Sem conexão com a internet.';
    return m;
  }
  function showLogin() {
    openOv(
      '<h3><img src="./assets/nexus-mark.svg" alt="">Nexus</h3>' +
        '<p>Entre para acessar suas finanças.</p>' +
        '<form id="nxLogin" autocomplete="on" method="dialog"><input required name="username" enterkeyhint="next" id="nvEmail" class="nv-in" type="email" aria-label="E-mail" placeholder="E-mail" autocapitalize="none" autocomplete="username">' +
        '<input required name="password" enterkeyhint="go" aria-label="Senha" id="nvPass" class="nv-in" type="password" placeholder="Senha" autocomplete="current-password">' +
        '<label class="nx-remember"><input type="checkbox" id="nxKeep" checked>Manter conectado neste aparelho</label><div class="nv-row"><button class="nv-b p" id="nvIn">Entrar</button><button class="nv-b" type="button" id="nvForgot">Esqueci a senha</button></div></form>' +
        '<div class="nv-msg" role="status" id="nvMsg"></div>' +
        '<small>Em aparelhos compartilhados, desmarque esta opção.</small>',
      false,
      true
    );
    var v = function () {
      return { e: $('nvEmail').value.trim(), p: $('nvPass').value };
    };

    const form = $('nxLogin'),
      submit = $('nvIn');
    form.onsubmit = async function (ev) {
      ev.preventDefault();
      if (submit.disabled) return;
      var x = v();
      if (!x.e || !x.p) return msg('Preencha e-mail e senha.', true);
      keepSession = $('nxKeep').checked;
      submit.disabled = true;
      submit.textContent = 'Entrando…';
      form.setAttribute('aria-busy', 'true');
      try {
        var r = await sb.auth.signInWithPassword({ email: x.e, password: x.p });
        if (r.error) return msg(trad(r.error), true);
        closeOv();
      } catch {
        msg('Não foi possível entrar. Confira a conexão e tente novamente.', true);
      } finally {
        submit.disabled = false;
        submit.textContent = 'Entrar';
        form.removeAttribute('aria-busy');
      }
    };

    $('nvForgot').onclick = async function () {
      var x = v();
      if (!x.e) return msg('Digite seu e-mail primeiro.', true);
      var r = await sb.auth.resetPasswordForEmail(x.e, {
        redirectTo: (function () {
          try {
            var l = window.parent && window.parent !== window ? window.parent.location : location;
            return l.origin + l.pathname;
          } catch (e) {
            return location.origin + location.pathname;
          }
        })()
      });
      msg(r.error ? trad(r.error) : 'Enviei um e-mail para redefinir a senha.', !!r.error);
    };
    if (!navigator.onLine) msg('Sem internet. Reconecte para entrar.', true);
    if (!matchMedia('(pointer:coarse)').matches) $('nvEmail').focus();
  }
  function showNewPassword() {
    openOv(
      '<h3>Nova senha</h3><p>Digite a nova senha da sua conta.</p>' +
        '<input id="nvNew" class="nv-in" type="password" placeholder="Nova senha (mínimo 6 caracteres)" autocomplete="new-password">' +
        '<div class="nv-row"><button class="nv-b p" id="nvSave">Salvar senha</button></div><div class="nv-msg" id="nvMsg"></div>',
      false
    );
    $('nvSave').onclick = async function () {
      var p = $('nvNew').value;
      if (p.length < 6) return msg('Mínimo de 6 caracteres.', true);
      var r = await sb.auth.updateUser({ password: p });
      if (r.error) return msg(trad(r.error), true);
      closeOv();
      location.replace(location.pathname);
    };
  }
  function showAccount() {
    var when = lastOk ? fmtTime(lastOk) : meta.at ? fmtTime(meta.at) : '—';
    openOv(
      '<h3><i class="fa-solid fa-cloud"></i> Nuvem</h3>' +
        '<div class="nv-kv">Conta: <b>' +
        esc(user.email || '') +
        '</b><br>Nesta sessão: ' +
        esc(counts(appState)) +
        '<br>Última sincronização: ' +
        esc(when) +
        '<br>' +
        (meta.dirty
          ? '<span style="color:#FFD60A">Há alterações ainda não enviadas.</span>'
          : 'Tudo enviado.') +
        '<br><span style="opacity:.7">Envio automático após alterações e ao sair do app.</span></div>' +
        '<div class="nv-row"><button class="nv-b p" id="nvSync">Sincronizar agora</button><button class="nv-b" id="nvOut">Sair da conta</button><button class="nv-b" id="nvX">Fechar</button></div>' +
        '<div class="nv-msg" id="nvMsg"></div>',
      true
    );
    $('nvX').onclick = closeOv;
    $('nvSync').onclick = async function () {
      msg('Sincronizando…');
      await reconcile(true);
      msg(meta.dirty || $('nxSync').dataset.kind !== 'ok' ? 'Sincronização pendente.' : 'Pronto.');
    };
    $('nvOut').onclick = signOut;
  }
  window.__nvInfo = function () {
    return {
      logged: !!user,
      email: user ? user.email : '',
      at: lastOk || (meta && meta.at) || 0,
      dirty: !!(meta && meta.dirty)
    };
  };
  window.__nvSync = async function () {
    await reconcile(true);
  };
  window.__nvOut = signOut;
  window.nuvemMenu = function () {
    if (!sb) return toast('Não consegui carregar o serviço de nuvem (sem internet?).', 'error');
    if (user) showAccount();
    else showLogin();
  };
  function indicator(kind, txt) {
    status(kind, txt);
    const badge = $('nxSync');
    if (badge) {
      badge.dataset.kind = kind;
      badge.textContent = txt;
      badge.hidden = kind === 'ok' && (!ready || txt === 'Sincronizado');
    }
  }
  function install(row) {
    const next = row ? row.conteudo : { transactions: [], accounts: [], piggybanks: [], piggyLogs: [] };
    if (
      !next ||
      typeof next !== 'object' ||
      Array.isArray(next) ||
      LISTS.some((k) => next[k] != null && !Array.isArray(next[k])) ||
      (row && !row.atualizado_em)
    )
      throw Error('Dados inválidos');
    window.nexusReady = ready = false;
    volatileUI.reset();
    loadData(next);
    for (const k of LISTS) appState[k] ??= [];
    meta = { at: row?.atualizado_em || null, dirty: false };
    document.documentElement.classList.remove('locked');
    closeOv();
    if (!appState.settings) appState.settings = { theme: 'light' };
    applySettings(true);
    window.__applyTheme(appState.settings);
    fillAccSelects();
    initYearFilter();
    initPiggyMonthFilter();
    updateDashboard();
    const current = document.querySelector('main > .tab-content:not(.hidden)')?.id;
    const refresh = {
      'tab-accounts': renderAccounts,
      'tab-history': renderHistoryTable,
      'tab-piggybanks': renderPiggybanks,
      'tab-incomes': renderIncomesTable,
      'tab-expenses': renderExpensesTable,
      'tab-settings': renderSettings
    };
    refresh[current]?.();
    window.dispatchEvent(new CustomEvent('nexus:refresh-view', { detail: current }));
    window.dispatchEvent(new Event('resize'));
    base = JSON.stringify(appState);
    lastOk = Date.now();
    window.nexusReady = ready = true;
    indicator('ok', 'Sincronizado');
    window.dispatchEvent(new Event('nexus:loaded'));
  }
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(push, ms);
  }
  window.queueNexusSave = function () {
    if (!ready || !user) return;
    if (!writing && !meta.dirty && JSON.stringify(appState) === base) return;
    meta.dirty = true;
    version++;
    if (!paused) {
      indicator('busy', 'Salvando…');
      schedule(350);
    }
  };
  async function push() {
    if (!user || !ready || writing || reading || paused || !meta.dirty) return;
    if (!navigator.onLine) {
      indicator('err', 'Sem rede · salvamento pendente');
      return;
    }
    clearTimeout(timer);
    clearTimeout(retry);
    writing = true;
    const id = epoch,
      rev = version;
    try {
      indicator('busy', 'Salvando…');
      const serialized = JSON.stringify(appState);
      if (serialized === base) {
        meta.dirty = false;
        indicator('ok', 'Sincronizado');
        return;
      }
      const state = JSON.parse(serialized),
        table = sb.from('dados');
      const query = meta.at
        ? table
            .update({ conteudo: state, atualizado_em: new Date().toISOString() })
            .eq('user_id', user.id)
            .eq('atualizado_em', meta.at)
        : table.insert({ user_id: user.id, conteudo: state });
      const r = await query.select('atualizado_em');
      if (id !== epoch) return;
      if (r.error?.code === '23505' || (!r.error && !r.data?.length)) {
        paused = true;
        indicator('err', 'Conflito · resolver');
        return conflict();
      }
      if (r.error || !r.data[0].atualizado_em) throw Error();
      meta.at = r.data[0].atualizado_em;
      base = serialized;
      lastOk = Date.now();
      meta.dirty = rev !== version;
      if (meta.dirty) schedule(100);
      else indicator('ok', 'Salvo no banco');
    } catch {
      if (id === epoch) {
        indicator('err', 'Não salvo · tentar novamente');
        clearTimeout(retry);
        retry = setTimeout(push, 12000);
      }
    } finally {
      writing = false;
      if (id !== epoch && ready && meta.dirty && !paused) schedule(100);
    }
  }
  function conflict() {
    openOv(
      '<h3>Outra versão foi salva</h3><p>Suas alterações ainda não foram enviadas. Exporte uma cópia antes de carregar os dados do banco se quiser preservá-las.</p><button class="nv-b" id="nxCopy">Exportar JSON</button><button class="nv-b p" id="nxFetch">Descartar alterações e carregar do banco</button><button class="nv-b" id="nxStay">Voltar</button>',
      false
    );
    $('nxStay').onclick = closeOv;
    $('nxCopy').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(appState)], { type: 'application/json' }));
      a.download = 'Nexus-pendente.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    $('nxFetch').onclick = () => reconcile(true, true);
  }
  function editing() {
    // Um rascunho pode continuar aberto depois que o teclado do celular fecha.
    const drafts = document.querySelectorAll(
      'main > .tab-content:not(.hidden) :is(#obsTxt,#rbVal,#incDesc,#expDesc,#incAmount,#expAmount)'
    );
    if ([...drafts].some((field) => field.value.trim() && field.value !== field.defaultValue)) return true;
    return (
      [
        ...document.querySelectorAll(
          '#nvOv,#txEditModal,dialog[open],[role=dialog],.fixed.inset-0:not(.hidden)'
        )
      ].some(
        (modal) =>
          modal.getClientRects().length &&
          getComputedStyle(modal).visibility !== 'hidden' &&
          !modal.matches('#sidebarOverlay, #sidebar, [aria-hidden=true]')
      ) || document.activeElement?.matches('input,textarea,select,[contenteditable=true]')
    );
  }
  async function reconcile(manual = false, discard = false) {
    if (!user || reading || writing) return;
    if (paused && !discard) return conflict();
    if (meta.dirty && !discard) return push();
    if (!manual && ready && editing()) return;
    const id = epoch,
      rev = version;
    reading = true;
    try {
      const r = await sb.from('dados').select('conteudo,atualizado_em').eq('user_id', user.id).maybeSingle();
      if (id !== epoch || rev !== version) return;
      if (r.error) throw Error();
      if (ready && meta.at && !r.data) throw Error();
      if (!ready || discard || (meta.at !== r.data?.atualizado_em && r.data)) {
        if (!manual && ready && editing()) return;
        install(r.data);
        paused = false;
      } else {
        lastOk = Date.now();
        indicator('ok', 'Sincronizado');
      }
    } catch {
      if (id !== epoch) return;
      if (!ready) {
        document.documentElement.classList.add('locked');
        openOv(
          '<h3>Não foi possível carregar a conta</h3><p>Confira a conexão. Nenhum dado foi substituído.</p><button class="nv-b p" id="nxRetry">Tentar novamente</button><button class="nv-b" id="nxExit">Sair</button>',
          false,
          true
        );
        $('nxRetry').onclick = () => reconcile(true);
        $('nxExit').onclick = signOut;
      } else indicator('err', 'Falha ao consultar · repetir');
    } finally {
      reading = false;
      if (id !== epoch && user && !ready) reconcile(true);
      else if (meta.dirty && !paused && rev !== version) schedule(100);
    }
  }
  // Apenas a sessão do SDK. O estado financeiro não usa este repositório.
  let keepSession = true,
    authDb,
    ephemeral = null;
  const authKey = 'nexus-auth-v1';
  function connectAuth() {
    if (!authDb)
      authDb = new Promise((resolve, reject) => {
        const request = indexedDB.open('nexus-login', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('auth');
        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => {
            db.close();
            authDb = null;
          };
          db.onclose = () => {
            authDb = null;
          };
          resolve(db);
        };
        request.onerror = () => {
          authDb = null;
          reject(request.error);
        };
      });
    return authDb;
  }
  async function sessionOp(action, value) {
    const db = await connectAuth();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('auth', action === 'get' ? 'readonly' : 'readwrite');
      const table = tx.objectStore('auth');
      const op = action === 'put' ? table.put(value, authKey) : table[action](authKey);
      tx.oncomplete = () => resolve(op.result ?? null);
      tx.onabort = () => reject(tx.error);
    });
  }
  const sessionStore = {
    async getItem(key) {
      if (key !== authKey) return null;
      if (!keepSession) return ephemeral;
      try {
        return await sessionOp('get');
      } catch {
        return ephemeral;
      }
    },
    async setItem(key, value) {
      if (key !== authKey) return;
      ephemeral = value;
      if (!keepSession) return;
      try {
        await sessionOp('put', value);
      } catch {
        keepSession = false;
        toast('Não foi possível manter a sessão neste aparelho.', 'error');
      }
    },
    async removeItem(key) {
      if (key !== authKey) return;
      ephemeral = null;
      try {
        await sessionOp('delete');
      } catch {}
    }
  };
  async function signOut() {
    if (meta.dirty) await push();
    if (meta.dirty || writing || reading) {
      toast('Aguarde a confirmação do banco antes de sair.', 'error');
      return;
    }
    document.documentElement.classList.add('locked');
    window.nexusReady = ready = false;
    try {
      await sb.auth.signOut({ scope: 'local' });
    } finally {
      await sessionStore.removeItem(authKey);
      location.replace(location.pathname);
    }
  }
  function init() {
    if (!window.supabase) {
      $('waiting').prepend('Não foi possível conectar. ');
      return;
    }
    sb = window.supabase.createClient(SB_URL, SB_KEY, {
      auth: {
        persistSession: true,
        storageKey: authKey,
        storage: sessionStore,
        autoRefreshToken: true,
        detectSessionInUrl: true
      },
      global: { fetch: (url, opts) => fetch(url, { ...opts, cache: 'no-store' }) }
    });
    $('nxSync').onclick = () => (paused ? conflict() : meta.dirty ? push() : nuvemMenu());
    let recovery = false,
      owner;
    sb.auth.onAuthStateChange((ev, session) =>
      setTimeout(() => {
        if (ev === 'PASSWORD_RECOVERY') {
          recovery = true;
          keepSession = false;
          sessionOp('delete').catch(() => {});
          showNewPassword();
          return;
        }
        if (recovery) return;
        if (!session) {
          if (user) {
            epoch++;
            user = null;
            window.nexusReady = ready = false;
            document.documentElement.classList.add('locked');
            if (meta.dirty) {
              openOv(
                '<h3>Sessão expirada</h3><p>Entre de novo com a mesma conta para salvar as alterações pendentes.</p><button class="nv-b p" id="nxAgain">Entrar</button>',
                false,
                true
              );
              $('nxAgain').onclick = showLogin;
              return;
            }
            location.replace(location.pathname);
            return;
          }
          if (!$('nvEmail')) showLogin();
          return;
        }
        if (user && user.id === session.user.id) return;
        if (user) {
          location.replace(location.pathname);
          return;
        }
        if (owner && owner !== session.user.id) {
          showLogin();
          msg('Use a mesma conta para continuar.', true);
          return;
        }
        owner = session.user.id;
        user = session.user;
        epoch++;
        if (meta.dirty) {
          closeOv();
          document.documentElement.classList.remove('locked');
          ready = window.nexusReady = true;
          push();
          return;
        }
        reconcile(true);
      }, 0)
    );
    // Agrupa os eventos de retomada do Safari, inclusive ao restaurar a página.
    let resumeTimer;
    function resume() {
      clearTimeout(resumeTimer);
      if (!ready || !user || paused || document.hidden || !navigator.onLine) return;
      resumeTimer = setTimeout(() => {
        if (document.hidden || paused || !ready) return;
        if (meta.dirty) push();
        else reconcile();
      }, 250);
    }
    addEventListener('online', () => {
      if (meta.dirty) push();
      else if (!paused) reconcile();
    });
    addEventListener('pageshow', (event) => {
      if (event.persisted) resume();
    });
    addEventListener('pagehide', () => {
      clearTimeout(resumeTimer);
      if (meta.dirty) push();
    });
    addEventListener('beforeunload', (e) => {
      if (meta.dirty || writing) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        clearTimeout(resumeTimer);
        push();
      } else resume();
    });
    setInterval(() => {
      if (
        ready &&
        navigator.onLine &&
        !document.hidden &&
        !paused &&
        !meta.dirty &&
        Date.now() - lastOk >= 30000
      )
        reconcile();
    }, 15000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
