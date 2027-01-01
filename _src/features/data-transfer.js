(function () {
  'use strict';
  var PARTS = [
    { k: 'transactions', label: 'Lançamentos (extrato)', hint: 'entradas e gastos' },
    { k: 'piggybanks', label: 'Cofrinhos', hint: 'com o histórico de cada um' },
    { k: 'accounts', label: 'Contas', hint: 'bancos e carteiras' },
    { k: 'transfers', label: 'Transferências', hint: 'entre contas e cofrinhos' },
    { k: 'templates', label: 'Modelos de um toque' },
    { k: 'settings', label: 'Configurações', hint: 'tema, nome etc. (o PIN nunca entra no backup)' }
  ];
  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
  }
  function arr(x) {
    return Array.isArray(x) ? x : [];
  }
  function cnt(s, k) {
    if (k === 'settings')
      return s && s.settings && typeof s.settings === 'object' && Object.keys(s.settings).length ? 1 : 0;
    return arr(s && s[k]).length;
  }
  function clone(o) {
    return JSON.parse(JSON.stringify(o));
  }
  function toast(m, t) {
    try {
      showToast(m, t || 'success');
    } catch (e) {}
  }
  function E(s) {
    try {
      return esc(s);
    } catch (e) {
      return String(s).replace(/[&<>"']/g, '');
    }
  }
  function noPeriodo(d, per) {
    if (!per) return true;
    d = String(d || '').slice(0, 10);
    return (!per.de || d >= per.de) && (!per.ate || d <= per.ate);
  }
  function montarExport(state, sel, per) {
    var all = PARTS.every(function (p) {
      return sel[p.k];
    });
    if (all && !per) return { obj: state, parcial: false };
    var o = {
      _parcial: true,
      _partes: PARTS.filter(function (p) {
        return sel[p.k];
      }).map(function (p) {
        return p.k;
      }),
      _exportadoEm: new Date().toISOString()
    };
    if (per) o._periodo = { de: per.de || null, ate: per.ate || null };
    PARTS.forEach(function (p) {
      if (!sel[p.k]) return;
      var v = p.k === 'settings' ? state.settings || {} : arr(state[p.k]);
      if (per && (p.k === 'transactions' || p.k === 'transfers'))
        v = v.filter(function (x) {
          return noPeriodo(x.date, per);
        });
      o[p.k] = clone(v);
      if (p.k === 'piggybanks')
        o.piggyLogs = clone(
          arr(state.piggyLogs).filter(function (l) {
            return noPeriodo(l.date, per);
          })
        );
    });
    return { obj: o, parcial: true };
  }
  function pad(n) {
    return String(n).padStart(2, '0');
  }
  function iso(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function periodoHTML() {
    return (
      '<div class="border-t border-dark-border pt-2 space-y-2"><label class="text-white block">Período</label>' +
      '<select id="ffPer" class="w-full bg-dark-bg border border-dark-border rounded-xl px-3 py-2 text-xs text-white">' +
      '<option value="tudo">Tudo (sem filtro)</option><option value="mes">Mês atual</option><option value="mesAnt">Mês passado</option>' +
      '<option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="ano">Este ano</option><option value="custom">Personalizado…</option></select>' +
      '<div id="ffPerCustom" class="grid grid-cols-2 gap-2" style="display:none"><label>De<input type="date" id="ffDe" class="w-full bg-dark-bg border border-dark-border rounded-xl px-2 py-2 text-xs text-white"></label>' +
      '<label>Até<input type="date" id="ffAte" class="w-full bg-dark-bg border border-dark-border rounded-xl px-2 py-2 text-xs text-white"></label></div>' +
      '<p id="ffPerInfo" class="text-gray-500"></p></div>'
    );
  }
  function lerPeriodo(m) {
    var v = m.querySelector('#ffPer').value,
      h = new Date(),
      y = h.getFullYear(),
      mo = h.getMonth();
    if (v === 'tudo') return null;
    if (v === 'mes') return { de: iso(new Date(y, mo, 1)), ate: iso(new Date(y, mo + 1, 0)) };
    if (v === 'mesAnt') return { de: iso(new Date(y, mo - 1, 1)), ate: iso(new Date(y, mo, 0)) };
    if (v === '30' || v === '90') {
      var d0 = new Date(h);
      d0.setDate(d0.getDate() - (Number(v) - 1));
      return { de: iso(d0), ate: iso(h) };
    }
    if (v === 'ano') return { de: y + '-01-01', ate: y + '-12-31' };
    var de = m.querySelector('#ffDe').value,
      ate = m.querySelector('#ffAte').value;
    return { de: de || '', ate: ate || '', custom: true };
  }
  function ligarPeriodo(m, onChange) {
    function upd() {
      var v = m.querySelector('#ffPer').value,
        per = lerPeriodo(m);
      m.querySelector('#ffPerCustom').style.display = v === 'custom' ? '' : 'none';
      var info = m.querySelector('#ffPerInfo');
      if (!per) info.textContent = 'Exporta todos os lançamentos.';
      else if (per.de && per.ate && per.de > per.ate) info.textContent = 'A data inicial é depois da final.';
      else {
        var n = arr(appState.transactions).filter(function (t) {
          return noPeriodo(t.date, per);
        }).length;
        info.textContent =
          n +
          ' lançamento(s) no período' +
          (per.de ? ' de ' + per.de.split('-').reverse().join('/') : '') +
          (per.ate ? ' até ' + per.ate.split('-').reverse().join('/') : '') +
          '.';
      }
      if (onChange) onChange(per);
    }
    m.addEventListener('change', function (e) {
      if (e.target.id === 'ffPer' || e.target.id === 'ffDe' || e.target.id === 'ffAte') upd();
    });
    upd();
  }
  function perValido(per) {
    return !per || ((per.de || per.ate) && !(per.de && per.ate && per.de > per.ate));
  }
  function perNome(per) {
    return per ? '_' + (per.de || 'inicio') + '_a_' + (per.ate || 'hoje') : '';
  }
  function mesclar(st, c, sel, o) {
    var rep = { add: {}, skip: {}, sem: 0 };
    function inc(m, k, n) {
      m[k] = (m[k] || 0) + (n ?? 1);
    }
    ['transactions', 'piggybanks', 'piggyLogs', 'accounts', 'transfers', 'templates'].forEach(function (k) {
      st[k] = st[k] || [];
    });
    if (o.modo === 'substituir') {
      PARTS.forEach(function (p) {
        if (!sel[p.k]) return;
        if (p.k === 'settings') {
          st.settings = Object.assign({}, st.settings, c.settings);
          inc(rep.add, 'settings');
          return;
        }
        st[p.k] = clone(arr(c[p.k]));
        inc(rep.add, p.k, st[p.k].length);
        if (p.k === 'piggybanks') st.piggyLogs = clone(arr(c.piggyLogs));
      });
      return rep;
    }
    const accMap = Object.create(null),
      pgMap = Object.create(null),
      novosPg = Object.create(null);
    if (sel.accounts)
      arr(c.accounts).forEach(function (a) {
        var m =
          st.accounts.filter(function (x) {
            return x.id === a.id;
          })[0] ||
          st.accounts.filter(function (x) {
            return norm(x.name) === norm(a.name);
          })[0];
        if (m) {
          accMap[a.id] = m.id;
          inc(rep.skip, 'accounts');
        } else {
          st.accounts.push(clone(a));
          accMap[a.id] = a.id;
          inc(rep.add, 'accounts');
        }
      });
    if (sel.piggybanks) {
      arr(c.piggybanks).forEach(function (p) {
        var m =
          st.piggybanks.filter(function (x) {
            return x.id === p.id;
          })[0] ||
          st.piggybanks.filter(function (x) {
            return norm(x.name) === norm(p.name);
          })[0];
        if (m) {
          pgMap[p.id] = m.id;
          inc(rep.skip, 'piggybanks');
        } else {
          st.piggybanks.push(clone(p));
          pgMap[p.id] = p.id;
          novosPg[p.id] = 1;
          inc(rep.add, 'piggybanks');
        }
      });
      arr(c.piggyLogs).forEach(function (l) {
        if (!novosPg[l.piggyId]) return;
        if (
          st.piggyLogs.some(function (x) {
            return x.id === l.id;
          })
        ) {
          inc(rep.skip, 'piggyLogs');
          return;
        }
        st.piggyLogs.push(clone(l));
        inc(rep.add, 'piggyLogs');
      });
    }
    function mapAcc(id) {
      if (!id) return '';
      if (accMap[id]) return accMap[id];
      return st.accounts.some(function (a) {
        return a.id === id;
      })
        ? id
        : '';
    }
    function mapEnd(id) {
      id = String(id);
      if (id.indexOf('pg:') === 0) {
        var r = id.slice(3),
          x = pgMap[r] || r;
        return st.piggybanks.some(function (p) {
          return p.id === x;
        })
          ? 'pg:' + x
          : '';
      }
      return mapAcc(id);
    }
    if (sel.transactions) {
      const byId = Object.create(null),
        byBank = Object.create(null),
        buckets = new Map(),
        used = new Set();
      function bucketKey(t) {
        return t.type + '|' + t.date;
      }
      st.transactions.forEach(function (t) {
        const key = bucketKey(t);
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(t);
        byId[t.id] = t;
        if (t.bankId) byBank[t.bankId] = t;
      });
      arr(c.transactions).forEach(function (t) {
        var ex = byId[t.id] || (t.bankId && byBank[t.bankId]);
        if (ex) {
          if (t._de && ex.category === t._de && t.category !== t._de) {
            ex.category = t.category;
            inc(rep.add, 'recat');
          }
          inc(rep.skip, 'transactions');
          return;
        }
        const hit = buckets
          .get(bucketKey(t))
          ?.find(
            (p) =>
              !used.has(p) &&
              Math.abs((Number(p.amount) || 0) - t.amount) < 0.005 &&
              (o.aprox || p.desc === t.desc)
          );
        if (hit) {
          used.add(hit);
          if (!hit.bankId && t.bankId) {
            hit.bankId = t.bankId;
            byBank[t.bankId] = hit;
          }
          inc(rep.skip, 'transactions');
          return;
        }
        var n = clone(t);
        delete n._de;
        if (n.account) {
          var a = mapAcc(n.account);
          if (a) n.account = a;
          else delete n.account;
        }
        st.transactions.push(n);
        byId[n.id] = n;
        if (n.bankId) byBank[n.bankId] = n;
        inc(rep.add, 'transactions');
      });
    }
    if (sel.transfers)
      arr(c.transfers).forEach(function (f) {
        var from = mapEnd(f.from),
          to = mapEnd(f.to);
        if (!from || !to) {
          rep.sem++;
          return;
        }
        var ja = st.transfers.some(function (x) {
          return (
            x.id === f.id ||
            (x.date === f.date && x.from === from && x.to === to && Math.abs(x.amount - f.amount) < 0.005)
          );
        });
        if (ja) {
          inc(rep.skip, 'transfers');
          return;
        }
        var n = clone(f);
        n.from = from;
        n.to = to;
        st.transfers.push(n);
        inc(rep.add, 'transfers');
      });
    if (sel.templates)
      arr(c.templates).forEach(function (t) {
        if (
          st.templates.some(function (x) {
            return norm(x.label) === norm(t.label) && Math.abs(x.amount - t.amount) < 0.005;
          })
        ) {
          inc(rep.skip, 'templates');
          return;
        }
        st.templates.push(clone(t));
        inc(rep.add, 'templates');
      });
    if (sel.settings) {
      st.settings = Object.assign({}, st.settings, c.settings);
      inc(rep.add, 'settings');
    }
    return rep;
  }
  function fechar() {
    var m = document.getElementById('ffSelModal');
    if (m) m.remove();
  }
  function abrir(html) {
    fechar();
    var m = document.createElement('div');
    m.id = 'ffSelModal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.className = 'fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm';
    m.innerHTML =
      '<div class="bg-dark-card border border-dark-border rounded-2xl p-5 w-full max-w-md max-h-[90vh] overflow-y-auto text-xs text-gray-300 space-y-3">' +
      html +
      '</div>';
    m.addEventListener('mousedown', function (e) {
      if (e.target === m) fechar();
    });
    document.body.appendChild(m);
    return m;
  }
  function checks(src, onlyPresent, defaults) {
    return PARTS.map(function (p) {
      var n = cnt(src, p.k),
        dis = onlyPresent && !n;
      var det = p.k === 'settings' ? '' : ' <span class="text-gray-500">(' + n + ')</span>';
      return (
        '<label class="flex items-start gap-2 py-1' +
        (dis ? ' opacity-40' : '') +
        '"><input type="checkbox" data-p="' +
        p.k +
        '" class="mt-0.5 w-4 h-4"' +
        (dis ? ' disabled' : defaults(p.k, n) ? ' checked' : '') +
        '><span><span class="text-white">' +
        p.label +
        '</span>' +
        det +
        (p.hint ? '<br><span class="text-gray-500">' + p.hint + '</span>' : '') +
        '</span></label>'
      );
    }).join('');
  }
  function lerSel(m) {
    var s = {};
    PARTS.forEach(function (p) {
      var i = m.querySelector('input[data-p="' + p.k + '"]');
      s[p.k] = !!(i && i.checked && !i.disabled);
    });
    return s;
  }
  window.exportData = function () {
    var m = abrir(
      '<div class="flex justify-between items-start"><div><h3 class="font-bold text-white text-base">Exportar</h3><p class="text-gray-400">Escolha o que vai no arquivo.</p></div><button id="ffX" aria-label="Fechar" class="text-gray-500 hover:text-white"><i class="fa-solid fa-xmark"></i></button></div>' +
        '<div>' +
        checks(appState, false, function () {
          return true;
        }) +
        '</div>' +
        periodoHTML() +
        '<div class="flex justify-end gap-2 pt-1"><button id="ffC" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button id="ffGo" class="px-4 py-2 text-xs rounded-xl bg-gold-500 text-black font-bold">Exportar</button></div>'
    );
    m.querySelector('#ffX').onclick = m.querySelector('#ffC').onclick = fechar;
    ligarPeriodo(m);
    m.querySelector('#ffGo').onclick = function () {
      var sel = lerSel(m);
      if (
        !PARTS.some(function (p) {
          return sel[p.k];
        })
      )
        return toast('Marque pelo menos uma parte.', 'error');
      var per = lerPeriodo(m);
      if (!perValido(per)) return toast('Confira o período escolhido.', 'error');
      var r = montarExport(appState, sel, per);
      var nome = r.parcial ? '_' + r.obj._partes.join('-') + perNome(per) : '';
      var url = URL.createObjectURL(new Blob([JSON.stringify(r.obj, null, 2)], { type: 'application/json' }));
      var a = document.createElement('a');
      a.href = url;
      a.download = 'backup_felipe_fernandes' + nome + '_' + localToday() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 4000);
      if (!r.parcial) {
        try {
          volatileUI.setItem(STORAGE_KEY + '_last', Date.now());
        } catch (e) {}
        try {
          snapVersion('Ao exportar');
        } catch (e) {}
      }
      fechar();
      toast(
        r.parcial
          ? 'Exportado: ' +
              PARTS.filter(function (p) {
                return sel[p.k];
              })
                .map(function (p) {
                  return p.label.split(' (')[0].toLowerCase();
                })
                .join(', ') +
              '.'
          : 'Backup JSON completo exportado!'
      );
      try {
        renderSettings();
      } catch (e) {}
    };
  };
  window.exportCSV = function () {
    var m = abrir(
      '<div class="flex justify-between items-start"><div><h3 class="font-bold text-white text-base">Exportar CSV</h3><p class="text-gray-400">Escolha o período dos lançamentos.</p></div><button id="ffX" aria-label="Fechar" class="text-gray-500 hover:text-white"><i class="fa-solid fa-xmark"></i></button></div>' +
        periodoHTML() +
        '<div class="flex justify-end gap-2 pt-1"><button id="ffC" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button id="ffGo" class="px-4 py-2 text-xs rounded-xl bg-gold-500 text-black font-bold">Exportar</button></div>'
    );
    m.querySelector('#ffX').onclick = m.querySelector('#ffC').onclick = fechar;
    ligarPeriodo(m);
    m.querySelector('#ffGo').onclick = function () {
      var per = lerPeriodo(m);
      if (!perValido(per)) return toast('Confira o período escolhido.', 'error');
      var q = function (v, index) {
        if (index !== 5 && /^[\s]*[=+@-]/.test(String(v))) v = "'" + v;
        return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      };
      var rows = [['Data', 'Tipo', 'Descrição', 'Categoria', 'Forma', 'Valor'].map(q).join(';')];
      arr(appState.transactions)
        .filter(function (t) {
          return noPeriodo(t.date, per);
        })
        .sort(function (a, b) {
          return a.date.localeCompare(b.date);
        })
        .forEach(function (t) {
          rows.push(
            [
              formatDate(t.date),
              t.type === 'income' ? 'Entrada' : 'Gasto',
              t.desc,
              t.category,
              t.method || '',
              String(t.amount).replace('.', ',')
            ]
              .map(q)
              .join(';')
          );
        });
      if (rows.length === 1) return toast('Nenhum lançamento nesse período.', 'error');
      var url = URL.createObjectURL(
        new Blob(['\ufeff' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' })
      );
      var a = document.createElement('a');
      a.href = url;
      a.download = 'lancamentos' + perNome(per) + '_' + localToday() + '.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 4000);
      fechar();
      toast('CSV exportado: ' + (rows.length - 1) + ' lançamentos.');
    };
  };
  window.importData = function (event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;
    var rd = new FileReader();
    rd.onload = function (e) {
      var raw;
      try {
        raw = JSON.parse(e.target.result);
      } catch (err) {
        event.target.value = '';
        return toast('Erro ao ler o arquivo JSON.', 'error');
      }
      event.target.value = '';
      if (
        !raw ||
        typeof raw !== 'object' ||
        !PARTS.some(function (p) {
          return raw[p.k] !== undefined;
        })
      )
        return toast('Formato de arquivo JSON inválido.', 'error');
      const lists = ['transactions', 'piggybanks', 'piggyLogs', 'accounts', 'transfers', 'templates'];
      if (
        lists.some((key) => raw[key] != null && !Array.isArray(raw[key])) ||
        (raw.settings != null && (typeof raw.settings !== 'object' || Array.isArray(raw.settings)))
      ) {
        return toast('Estrutura inválida. Confira as listas do arquivo.', 'error');
      }
      var clean;
      try {
        clean = sanitizeState(raw);
      } catch {
        return toast('Não foi possível validar o arquivo.', 'error');
      }
      var src = {
        transactions: clean.transactions,
        piggybanks: clean.piggybanks,
        piggyLogs: clean.piggyLogs,
        accounts: clean.accounts,
        transfers: clean.transfers,
        templates: clean.templates,
        settings: raw.settings && typeof raw.settings === 'object' ? clean.settings : null
      };
      var de = Object.create(null);
      arr(raw.transactions).forEach(function (t) {
        if (t && t._de) de[t.id] = t._de;
      });
      src.transactions.forEach(function (t) {
        var k = String(t.id);
        if (de[k]) t._de = de[k];
      });
      var m = abrir(
        '<div class="flex justify-between items-start"><div><h3 class="font-bold text-white text-base">Importar</h3><p class="text-gray-400">' +
          E(file.name) +
          '</p></div><button id="ffX" aria-label="Fechar" class="text-gray-500 hover:text-white"><i class="fa-solid fa-xmark"></i></button></div>' +
          '<p class="text-gray-400">Marque o que deseja trazer. O que você não marcar não é tocado.</p><div>' +
          checks(src, true, function (k, n) {
            return k !== 'settings' && n > 0;
          }) +
          '</div>' +
          '<div class="space-y-1 border-t border-dark-border pt-2"><label class="flex gap-2"><input type="radio" name="ffModo" value="juntar" checked class="mt-0.5"><span><span class="text-white">Juntar ao que já tenho</span><br><span class="text-gray-500">Não duplica. Só entra o que ainda não existe.</span></span></label>' +
          '<label class="flex gap-2"><input type="radio" name="ffModo" value="substituir" class="mt-0.5"><span><span class="text-white">Substituir as partes marcadas</span><br><span class="text-gray-500">Apaga o que há hoje nessas partes e coloca o do arquivo.</span></span></label>' +
          '<label class="flex gap-2 pt-1" id="ffAproxBox"><input type="checkbox" id="ffAprox" checked class="mt-0.5"><span class="text-gray-300">Tratar como repetido o lançamento com mesma data, tipo e valor<br><span class="text-gray-500">Evita duplicar o que veio de outro app, como o Plenyos.</span></span></label></div>' +
          '<div id="ffPrev" class="rounded-xl bg-dark-bg border border-dark-border p-3 text-gray-300"></div>' +
          '<div class="flex justify-end gap-2"><button id="ffC" class="px-4 py-2 text-xs rounded-xl bg-dark-border text-gray-300">Cancelar</button><button id="ffGo" class="px-4 py-2 text-xs rounded-xl bg-gold-500 text-black font-bold">Importar</button></div>'
      );
      var nomes = {
        transactions: 'lançamentos',
        piggybanks: 'cofrinhos',
        piggyLogs: 'registros de cofrinho',
        accounts: 'contas',
        transfers: 'transferências',
        templates: 'modelos',
        settings: 'configurações',
        recat: 'categorias corrigidas'
      };
      function opts() {
        return {
          modo: m.querySelector('input[name="ffModo"]:checked').value,
          aprox: m.querySelector('#ffAprox').checked
        };
      }
      function lista(o) {
        return (
          Object.keys(o)
            .map(function (k) {
              return '<b class="text-white">' + o[k] + '</b> ' + nomes[k];
            })
            .join(', ') || 'nada'
        );
      }
      function atualizar() {
        var sel = lerSel(m),
          o = opts(),
          box = m.querySelector('#ffPrev'),
          go = m.querySelector('#ffGo');
        m.querySelector('#ffAproxBox').style.display = o.modo === 'juntar' && sel.transactions ? '' : 'none';
        if (
          !PARTS.some(function (p) {
            return sel[p.k];
          })
        ) {
          box.textContent = 'Marque pelo menos uma parte.';
          go.disabled = true;
          return;
        }
        go.disabled = false;
        if (
          o.modo === 'substituir' &&
          lists.some(
            (k) => sel[k === 'piggyLogs' ? 'piggybanks' : k] && arr(raw[k]).length !== clean[k].length
          )
        ) {
          go.disabled = true;
          box.textContent = 'Há registros inválidos. Corrija o arquivo antes de substituir os dados.';
          return;
        }
        var r = mesclar(clone(appState), src, sel, o);
        if (o.modo === 'substituir')
          box.innerHTML =
            '<span class="text-rose-400">Vai substituir:</span> ' +
            lista(r.add) +
            '. Uma cópia do estado atual é guardada antes.';
        else
          box.innerHTML =
            'Vão entrar: ' +
            lista(r.add) +
            '.<br><span class="text-gray-500">Já existiam e serão ignorados: ' +
            lista(r.skip) +
            (r.sem ? '; ' + r.sem + ' transferências sem conta ou cofrinho correspondente' : '') +
            '.</span>';
      }
      m.addEventListener('change', function (ev) {
        if (ev.target.getAttribute && ev.target.getAttribute('data-p') === 'transfers' && ev.target.checked) {
          ['accounts', 'piggybanks'].forEach(function (k) {
            var i = m.querySelector('input[data-p="' + k + '"]');
            if (i && !i.disabled) i.checked = true;
          });
        }
        atualizar();
      });
      m.querySelector('#ffX').onclick = m.querySelector('#ffC').onclick = fechar;
      m.querySelector('#ffGo').onclick = async function () {
        var sel = lerSel(m),
          o = opts();
        if (
          o.modo === 'substituir' &&
          !(await ffAsk(
            'Substituir ' +
              PARTS.filter(function (p) {
                return sel[p.k];
              })
                .map(function (p) {
                  return p.label.split(' (')[0].toLowerCase();
                })
                .join(', ') +
              ' pelo que está no arquivo? O que há hoje nessas partes será apagado (uma cópia fica guardada).'
          ))
        )
          return;
        try {
          volatileUI.setItem(STORAGE_KEY + '_prev', JSON.stringify(appState));
        } catch (e) {}
        try {
          snapVersion('Antes de importar', true);
        } catch (e) {}
        const staged = clone(appState);
        var r = mesclar(staged, src, sel, o);
        Object.assign(appState, staged);
        saveData();
        try {
          fillAccSelects();
        } catch (e) {}
        try {
          updateDashboard();
        } catch (e) {}
        try {
          renderAccounts();
        } catch (e) {}
        try {
          applySettings();
          if (window.renderSettingsIfOpen) renderSettingsIfOpen();
        } catch (e) {}
        fechar();
        toast(
          o.modo === 'substituir'
            ? 'Importado: ' +
                Object.keys(r.add)
                  .map(function (k) {
                    return nomes[k];
                  })
                  .join(', ') +
                '.'
            : (r.add.transactions || 0) +
                ' lançamentos e ' +
                (r.add.piggybanks || 0) +
                ' cofrinhos novos importados.'
        );
      };
      atualizar();
    };
    rd.onerror = () => {
      event.target.value = '';
      toast('Não foi possível ler o arquivo.', 'error');
    };
    rd.readAsText(file);
  };
  window.__ffSel = { mesclar: mesclar, montarExport: montarExport, PARTS: PARTS };
})();
