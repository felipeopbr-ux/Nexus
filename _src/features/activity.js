(function () {
  'use strict';
  var LOGK = STORAGE_KEY + '_log',
    B1 = 'px-3 py-2 text-xs rounded-xl bg-dark-border hover:bg-gray-800 text-gray-300 transition',
    BP = 'px-3 py-2 text-xs rounded-xl bg-gold-500 text-black font-bold',
    BD =
      'px-3 py-2 text-xs rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition';
  function A(k) {
    return Array.isArray(appState[k]) ? appState[k] : [];
  }
  function fm(v) {
    try {
      return formatCurr(v);
    } catch (e) {
      return 'R$ ' + Number(v).toFixed(2);
    }
  }
  function dt(s) {
    return String(s || '')
      .split('-')
      .reverse()
      .join('/');
  }
  function hora(t) {
    try {
      return new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    } catch (e) {
      return '';
    }
  }
  function backup() {
    try {
      volatileUI.setItem(STORAGE_KEY + '_prev', JSON.stringify(appState));
    } catch (e) {}
    try {
      snapVersion('Antes de ajustar dados', true);
    } catch (e) {}
  }
  function atualizar() {
    saveData();
    try {
      fillAccSelects();
    } catch (e) {}
    try {
      refreshAll();
    } catch (e) {}
    try {
      renderAccounts();
    } catch (e) {}
    try {
      renderSettings();
    } catch (e) {}
  }
  function modal(html) {
    var o = document.getElementById('ffDadosModal');
    if (o) o.remove();
    o = document.createElement('div');
    o.id = 'ffDadosModal';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.className = 'fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm';
    o.innerHTML =
      '<div class="bg-dark-card border border-dark-border rounded-2xl p-5 w-full max-w-lg max-h-[90vh] overflow-y-auto text-xs text-gray-300 space-y-3">' +
      html +
      '</div>';
    o.addEventListener('mousedown', function (e) {
      if (e.target === o) o.remove();
    });
    document.body.appendChild(o);
    return o;
  }
  function fecha() {
    var o = document.getElementById('ffDadosModal');
    if (o) o.remove();
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') fecha();
  });
  function head(t, s) {
    return (
      '<div class="flex justify-between items-start"><div><h3 class="font-bold text-white text-base">' +
      t +
      '</h3>' +
      (s ? '<p class="text-gray-400">' + s + '</p>' : '') +
      '</div><button data-x aria-label="Fechar" class="text-gray-500 hover:text-white"><i class="fa-solid fa-xmark"></i></button></div>'
    );
  }
  function ligaX(m) {
    m.querySelectorAll('[data-x]').forEach(function (b) {
      b.onclick = fecha;
    });
  }
  function achar() {
    var acc = {},
      pg = {},
      r = { txOrf: [], tfOrf: [], lgOrf: [], idDup: [], inval: [] };
    A('accounts').forEach(function (a) {
      acc[a.id] = 1;
    });
    A('piggybanks').forEach(function (p) {
      pg[p.id] = 1;
    });
    var seen = {};
    A('transactions').forEach(function (t) {
      if (t.account && !acc[t.account]) r.txOrf.push(t);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date || '') || !isFinite(t.amount) || !(t.amount > 0))
        r.inval.push(t);
      if (seen[t.id]) r.idDup.push(t);
      else seen[t.id] = 1;
    });
    var ok = function (id) {
      id = String(id);
      return id.indexOf('pg:') === 0 ? !!pg[id.slice(3)] : !!acc[id];
    };
    A('transfers').forEach(function (f) {
      if (!ok(f.from) || !ok(f.to)) r.tfOrf.push(f);
    });
    A('piggyLogs').forEach(function (l) {
      if (!pg[l.piggyId]) r.lgOrf.push(l);
    });
    return r;
  }
  function verIntegridade() {
    var r = achar(),
      n = r.txOrf.length + r.tfOrf.length + r.lgOrf.length + r.idDup.length + r.inval.length;
    var li = function (c, t) {
      return c ? '<li><b class="text-white">' + c + '</b> ' + t + '</li>' : '';
    };
    var m = modal(
      head('Verificar integridade', 'Procura ligações quebradas nos seus dados.') +
        (n
          ? '<ul class="list-disc pl-5 space-y-1">' +
            li(
              r.txOrf.length,
              'lançamento(s) ligado(s) a uma conta que não existe mais (a ligação será removida; o lançamento fica)'
            ) +
            li(r.tfOrf.length, 'transferência(s) com conta ou cofrinho inexistente (serão removidas)') +
            li(r.lgOrf.length, 'registro(s) de cofrinho sem cofrinho (serão removidos)') +
            li(r.idDup.length, 'lançamento(s) com ID repetido (ganham um ID novo)') +
            li(r.inval.length, 'lançamento(s) com data ou valor inválido (só listados, não mexo)') +
            '</ul>' +
            (r.inval.length
              ? '<div class="text-gray-500">Inválidos: ' +
                r.inval
                  .slice(0, 5)
                  .map(function (t) {
                    return esc(t.desc || '?') + ' (' + esc(t.date) + ')';
                  })
                  .join('; ') +
                '</div>'
              : '') +
            '<div class="flex justify-end gap-2"><button data-x class="' +
            B1 +
            '">Fechar</button><button id="ffFix" class="' +
            BP +
            '">Corrigir</button></div>'
          : '<p class="text-emerald-400"><i class="fa-solid fa-circle-check mr-1"></i>Tudo certo: nenhuma ligação quebrada.</p><div class="flex justify-end"><button data-x class="' +
            B1 +
            '">Fechar</button></div>')
    );
    ligaX(m);
    var fx = m.querySelector('#ffFix');
    if (fx)
      fx.onclick = function () {
        if (!(r.txOrf.length + r.tfOrf.length + r.lgOrf.length + r.idDup.length)) return fecha();
        backup();
        r.txOrf.forEach(function (t) {
          delete t.account;
        });
        var f = {};
        r.tfOrf.forEach(function (x) {
          f[x.id] = 1;
        });
        appState.transfers = A('transfers').filter(function (x) {
          return !f[x.id];
        });
        var l = {};
        r.lgOrf.forEach(function (x) {
          l[x.id] = 1;
        });
        appState.piggyLogs = A('piggyLogs').filter(function (x) {
          return !l[x.id];
        });
        r.idDup.forEach(function (t) {
          t.id = uid();
        });
        fecha();
        atualizar();
        showToast('Dados corrigidos. Uma cópia anterior foi guardada.');
      };
  }
  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
  }
  function grupos() {
    var ex = {},
      pr = {};
    A('transactions').forEach(function (t) {
      var k = [t.date, t.type, Math.round(t.amount * 100)].join('|');
      (pr[k] = pr[k] || []).push(t);
      var ke = k + '|' + norm(t.desc);
      (ex[ke] = ex[ke] || []).push(t);
    });
    var out = [],
      usados = {};
    Object.keys(ex).forEach(function (k) {
      if (ex[k].length > 1) {
        out.push({ tipo: 'exato', itens: ex[k] });
        ex[k].forEach(function (t) {
          usados[t.id] = 1;
        });
      }
    });
    Object.keys(pr).forEach(function (k) {
      var rest = pr[k].filter(function (t) {
        return !usados[t.id];
      });
      if (
        rest.length > 1 &&
        new Set(
          rest.map(function (t) {
            return norm(t.desc);
          })
        ).size > 1
      )
        out.push({ tipo: 'provavel', itens: rest });
    });
    return out.sort(function (a, b) {
      return (b.itens[0].date || '').localeCompare(a.itens[0].date || '');
    });
  }
  function melhor(it) {
    return it.slice().sort(function (a, b) {
      return (b.bankId ? 1 : 0) - (a.bankId ? 1 : 0) || (b.account ? 1 : 0) - (a.account ? 1 : 0);
    })[0];
  }
  function verDuplicados() {
    var g = grupos();
    var lista = g
      .slice(0, 40)
      .map(function (x, i) {
        var t = x.itens[0];
        return (
          '<label class="flex gap-2 items-start py-1 border-b border-dark-border/40"><input type="checkbox" data-g="' +
          i +
          '" class="mt-0.5 w-4 h-4"' +
          (x.tipo === 'exato' ? ' checked' : '') +
          '><span><span class="text-white">' +
          dt(t.date) +
          ' · ' +
          fm(t.amount) +
          ' · ' +
          (t.type === 'income' ? 'entrada' : 'gasto') +
          '</span> <span class="' +
          (x.tipo === 'exato' ? 'text-amber-400' : 'text-gray-500') +
          '">(' +
          x.itens.length +
          ' ' +
          (x.tipo === 'exato' ? 'iguais' : 'parecidos') +
          ')</span><br><span class="text-gray-500">' +
          x.itens
            .map(function (y) {
              return esc(y.desc);
            })
            .join(' | ') +
          '</span></span></label>'
        );
      })
      .join('');
    var m = modal(
      head(
        'Achar duplicados',
        g.length ? g.length + ' grupo(s). "Iguais" já vêm marcados; "parecidos" você decide.' : ''
      ) +
        (g.length
          ? '<div class="max-h-72 overflow-y-auto">' +
            lista +
            '</div>' +
            (g.length > 40 ? '<p class="text-gray-500">Mostrando os 40 mais recentes.</p>' : '') +
            '<p class="text-gray-500">Em cada grupo marcado fica só um (o que tem ID do banco ou conta). Uma cópia é guardada antes.</p><div class="flex justify-end gap-2"><button data-x class="' +
            B1 +
            '">Fechar</button><button id="ffMerge" class="' +
            BP +
            '">Juntar marcados</button></div>'
          : '<p class="text-emerald-400"><i class="fa-solid fa-circle-check mr-1"></i>Nenhum lançamento duplicado.</p><div class="flex justify-end"><button data-x class="' +
            B1 +
            '">Fechar</button></div>')
    );
    ligaX(m);
    var bt = m.querySelector('#ffMerge');
    if (bt)
      bt.onclick = function () {
        var rem = {},
          n = 0;
        m.querySelectorAll('input[data-g]:checked').forEach(function (c) {
          var x = g[+c.getAttribute('data-g')],
            keep = melhor(x.itens);
          x.itens.forEach(function (t) {
            if (t !== keep) {
              rem[t.id + '|' + A('transactions').indexOf(t)] = t;
              n++;
            }
          });
        });
        if (!n) return showToast('Nada marcado.', 'error');
        backup();
        var del = new Set(
          Object.keys(rem).map(function (k) {
            return rem[k];
          })
        );
        appState.transactions = A('transactions').filter(function (t) {
          return !del.has(t);
        });
        fecha();
        atualizar();
        showToast(n + ' lançamento(s) duplicado(s) removido(s).');
      };
  }
  function rLog() {
    try {
      return JSON.parse(volatileUI.getItem(LOGK)) || [];
    } catch (e) {
      return [];
    }
  }
  var idx = null;
  function indice() {
    var o = { t: {}, p: {}, a: {}, f: {} };
    A('transactions').forEach(function (t) {
      o.t[t.id] = t.amount + '|' + t.desc + '|' + t.category + '|' + t.date;
    });
    A('piggybanks').forEach(function (p) {
      o.p[p.id] = { n: p.name, v: p.amount };
    });
    A('accounts').forEach(function (a) {
      o.a[a.id] = a.name;
    });
    A('transfers').forEach(function (f) {
      o.f[f.id] = 1;
    });
    return o;
  }
  function registra() {
    var n = indice();
    if (idx) {
      var s = [];
      function cnt(k, nome, plural) {
        var ad = Object.keys(n[k]).filter(function (i) {
            return !(i in idx[k]);
          }).length,
          rm = Object.keys(idx[k]).filter(function (i) {
            return !(i in n[k]);
          });
        if (ad) s.push('+' + ad + ' ' + (ad > 1 ? plural : nome));
        if (rm.length)
          s.push(
            '−' +
              rm.length +
              ' ' +
              (rm.length > 1 ? plural : nome) +
              (k === 'p' || k === 'a'
                ? ' (' +
                  rm
                    .slice(0, 3)
                    .map(function (i) {
                      return k === 'p' ? idx.p[i].n : idx.a[i];
                    })
                    .join(', ') +
                  ')'
                : '')
          );
      }
      cnt('t', 'lançamento', 'lançamentos');
      cnt('p', 'cofrinho', 'cofrinhos');
      cnt('a', 'conta', 'contas');
      cnt('f', 'transferência', 'transferências');
      var ed = Object.keys(n.t).filter(function (i) {
        return i in idx.t && idx.t[i] !== n.t[i];
      }).length;
      if (ed) s.push(ed + ' editado' + (ed > 1 ? 's' : ''));
      var vp = Object.keys(n.p).filter(function (i) {
        return i in idx.p && idx.p[i].v !== n.p[i].v;
      }).length;
      if (vp) s.push('valor de ' + vp + ' cofrinho' + (vp > 1 ? 's' : '') + ' alterado');
      if (s.length) {
        var l = rLog();
        l.unshift({ t: Date.now(), s: s.join(' · ') });
        try {
          volatileUI.setItem(LOGK, JSON.stringify(l.slice(0, 150)));
        } catch (e) {}
      }
    }
    idx = n;
  }
  afterEdit(registra, 900);
  window.addEventListener('load', function () {
    setTimeout(function () {
      try {
        idx = indice();
      } catch (e) {}
    }, 3500);
  });
  function verLog() {
    var l = rLog();
    var m = modal(
      head(
        'Registro de alterações',
        'Últimas ' +
          Math.min(l.length, 60) +
          ' de ' +
          l.length +
          '. Mostra o que mudou nos seus dados nesta sessão.'
      ) +
        (l.length
          ? '<div class="max-h-72 overflow-y-auto">' +
            l
              .slice(0, 60)
              .map(function (x) {
                return (
                  '<div class="py-1.5 border-b border-dark-border/40"><span class="text-gray-500">' +
                  hora(x.t) +
                  '</span><br><span class="text-gray-200">' +
                  esc(x.s) +
                  '</span></div>'
                );
              })
              .join('') +
            '</div>'
          : '<p class="text-gray-500">Ainda sem alterações registradas. A partir de agora, tudo que mudar aparece aqui.</p>') +
        '<div class="flex justify-end gap-2"><button id="ffLlimpa" class="' +
        BD +
        '">Limpar registro</button><button data-x class="' +
        B1 +
        '">Fechar</button></div>'
    );
    ligaX(m);
    m.querySelector('#ffLlimpa').onclick = function () {
      try {
        volatileUI.removeItem(LOGK);
      } catch (e) {}
      fecha();
      showToast('Registro limpo.');
    };
  }
  window.ffDados = { integ: verIntegridade, dup: verDuplicados, log: verLog };
  function cartao() {
    var row = function (l, c, h) {
      return (
        '<div class="flex items-center justify-between gap-3 py-2 border-b border-dark-border/40 last:border-0"><div class="min-w-0"><div class="text-xs text-gray-200">' +
        l +
        '</div>' +
        (h ? '<div class="text-[10px] text-gray-500 mt-0.5">' + h + '</div>' : '') +
        '</div><div class="shrink-0">' +
        c +
        '</div></div>'
      );
    };
    var inf = typeof window.__nvInfo === 'function' ? window.__nvInfo() : null,
      nuv;
    if (!inf) nuv = row('Nuvem', '<button onclick="nuvemMenu()" class="' + B1 + '">Abrir</button>');
    else if (!inf.logged)
      nuv =
        row('Nuvem', '<span class="text-xs text-gray-500">Não conectada</span>') +
        '<div class="flex gap-2 pt-2"><button onclick="nuvemMenu()" class="' +
        BP +
        '"><i class="fa-solid fa-right-to-bracket mr-1"></i>Entrar</button></div>';
    else
      nuv =
        row('Conta conectada', '<span class="text-xs text-gray-300">' + esc(inf.email) + '</span>') +
        row(
          'Última sincronização',
          '<span class="text-xs text-gray-300">' + (inf.at ? hora(inf.at) : '—') + '</span>',
          inf.dirty ? 'Há alterações ainda não enviadas' : 'Tudo enviado'
        ) +
        '<div class="flex flex-wrap gap-2 pt-2"><button id="ffNvSync" class="' +
        B1 +
        '"><i class="fa-solid fa-rotate mr-1"></i>Sincronizar agora</button><button id="ffNvOut" class="' +
        B1 +
        '"><i class="fa-solid fa-right-from-bracket mr-1"></i>Sair da conta</button></div>';
    return (
      '<div id="ffDadosCard" class="bg-dark-card border border-dark-border rounded-2xl p-5"><div class="flex items-center gap-2 mb-3"><span class="w-7 h-7 rounded-lg bg-gold-500/10 text-gold-500 flex items-center justify-center text-xs"><i class="fa-solid fa-shield-halved"></i></span><h3 class="text-sm font-bold text-white">Dados e confiança</h3></div>' +
      nuv +
      row(
        'Verificar integridade',
        '<button onclick="ffDados.integ()" class="' + B1 + '">Verificar</button>',
        'Acha ligações quebradas entre contas, cofrinhos e transferências'
      ) +
      row(
        'Achar duplicados',
        '<button onclick="ffDados.dup()" class="' + B1 + '">Procurar</button>',
        'Útil depois de várias importações'
      ) +
      row(
        'Registro de alterações',
        '<button onclick="ffDados.log()" class="' + B1 + '">Ver</button>',
        'O que mudou e quando, nesta sessão'
      ) +
      '</div>'
    );
  }
  (window.ffCards = window.ffCards || {}).cloud = cartao;
  (window.ffCards.hooks = window.ffCards.hooks || []).push(function () {
    var s = document.getElementById('ffNvSync'),
      o = document.getElementById('ffNvOut');
    if (s)
      s.onclick = async function () {
        s.disabled = true;
        try {
          await window.__nvSync();
        } catch (e) {}
        renderSettings();
      };
    if (o) o.onclick = () => window.__nvOut();
  });
})();
