(function () {
  const EXP_CATS = [
    'Alimentação',
    'Transporte',
    'Lazer',
    'Compras',
    'Compras Online',
    'Assinaturas',
    'Estudos',
    'Saúde',
    'Família',
    'Contas',
    'Outros'
  ];
  const INC_CATS = ['Salário', 'YouTube', 'Serviços Extras', 'Presentes', 'Reembolsos', 'Outros'];
  const KW = {
    Alimentação:
      /ifood|restaurante|lanchonete|lanche|padaria|mercado|supermerc|a[çc]ougue|pizza|burger|rappi|a[çc]a[ií]|caf[ée]|sorvete/i,
    Transporte:
      /uber|99 ?app|99pop|posto |combust|estacionamento|sem parar|ped[áa]gio|metr[ôo]|[ôo]nibus|bilhete/i,
    Assinaturas:
      /netflix|spotify|youtube ?premium|prime ?video|disney|hbo|apple\.com|google ?(one|play)|icloud|assinatura/i,
    Lazer: /cinema|ingresso|steam|playstation|xbox|teatro|show /i,
    Compras: /loja/i,
    Estudos: /curso|udemy|alura|faculdade|escola|livro/i,
    Saúde:
      /farm[áa]cia|farma|drog|rem[ée]dio|m[ée]dic|consulta|cl[ií]nica|dentista|hospital|exame|laborat[óo]rio|plano de sa/i,
    Família: /\bm[ãa]e\b|\bpai\b|irm[ãa]o?|filh[oa]|fam[ií]lia|mesada/i,
    Contas:
      /energia|cpfl|enel|[áa]gua|sabesp|internet|vivo|claro|aluguel|condom[íi]nio|boleto|fatura|seguro|iptu|ipva/i
  };
  const INC_KW = {
    Salário: /sal[áa]rio|folha|proventos/i,
    YouTube: /youtube|adsense/i
  };
  const pad = (n) => String(n).padStart(2, '0');
  let S = { rows: [], flip: false, acc: '', file: '' };
  // Uma devolução enviada continua sendo débito. A descrição não substitui o sinal do banco.
  const refundPattern =
    /\b(?:estornos?|estornad[oa]s?|reembolsos?|reembolsad[oa]s?|devolucao|devolucoes|devolvid[oa]s?|ressarcimentos?|restituicao|refund(?:ed|s)?|chargeback|reversal|cancelamento (?:de |da )?compra)\b/;
  function refundText(text) {
    const value = normalizeSearchText(text);
    return (
      refundPattern.test(value) &&
      !/\b(?:estorno|reembolso|devolucao|ressarcimento) (?:nao (?:realizado|aprovado|efetuado)|negad[oa]|recusad[oa]|cancelad[oa]|pendente|em analise)\b/.test(
        value
      ) &&
      !/\b(?:estorno (?:de |do )?(?:reembolso|estorno)|cancelamento (?:de |do )?reembolso|nao reembolsavel)\b/.test(
        value
      )
    );
  }
  function guessCat(desc, type, hint) {
    if (type === 'income' && refundText((hint || '') + ' ' + desc)) return 'Reembolsos';
    if (type !== 'income' && isOnlinePurchase(desc)) return 'Compras Online';
    try {
      const c = suggestCat(desc, type);
      if (c && c !== 'Reembolsos') return c;
    } catch (_) {}
    const map = type === 'income' ? INC_KW : KW;
    for (const k in map) if (map[k].test(desc)) return k;
    return 'Outros';
  }
  function pDate(s) {
    s = String(s || '').trim();
    let m;
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return chk(m[1], m[2], m[3]);
    if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/)))
      return chk(m[3].length === 2 ? '20' + m[3] : m[3], m[2], m[1]);
    return null;
  }
  function chk(y, mo, d) {
    const iso = String(y) + '-' + pad(+mo) + '-' + pad(+d);
    const date = new Date(iso + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null;
  }
  function parseOFX(text) {
    const rows = [],
      tag = (b, t) => {
        const m = b.match(new RegExp('<' + t + '>([^<\\r\\n]*)', 'i'));
        return m ? m[1].trim() : '';
      };
    (text.match(/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>|$)/gi) || []).forEach((b) => {
      const raw = tag(b, 'DTPOSTED'),
        date = raw ? chk(raw.slice(0, 4), raw.slice(4, 6), raw.slice(6, 8)) : null;
      const a = Number(tag(b, 'TRNAMT').replace(',', '.'));
      if (!date || !isFinite(a) || a === 0) return;
      rows.push({
        date,
        desc: tag(b, 'MEMO') || tag(b, 'NAME') || 'Sem descrição',
        a,
        id: tag(b, 'FITID'),
        hint: [tag(b, 'TRNTYPE'), tag(b, 'NAME')].join(' ')
      });
    });
    return rows;
  }
  function splitCSV(text) {
    const first = text.split(/\r?\n/).find((l) => l.trim()) || '';
    const cnt = (c) => (first.match(new RegExp(c === '\t' ? '\\t' : '\\' + c, 'g')) || []).length;
    const d = [';', '\t', ','].sort((a, b) => cnt(b) - cnt(a))[0];
    const out = [];
    let row = [],
      cur = '',
      q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            cur += '"';
            i++;
          } else q = false;
        } else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === d) {
        row.push(cur);
        cur = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cur);
        cur = '';
        if (row.some((c) => c.trim())) out.push(row);
        row = [];
      } else cur += ch;
    }
    row.push(cur);
    if (row.some((c) => c.trim())) out.push(row);
    return out;
  }
  function parseCSV(text) {
    const T = splitCSV(text.replace(/^\ufeff/, ''));
    let hi = -1,
      map = {};
    for (let i = 0; i < Math.min(T.length, 20); i++) {
      const m = { desc: [] };
      T[i].forEach((c, j) => {
        const h = c.trim().toLowerCase();
        if (/^(data|date)/.test(h) && m.date === undefined) m.date = j;
        else if (/^(?:tipo|type|natureza|d\/c|c\/d|tipo de movimento|tipo de transa[çc][ãa]o)$/.test(h))
          m.kind = j;
        else if (
          /^(identificador|id da operacao|id da transacao|transaction id|fitid)$/.test(normalizeSearchText(h))
        )
          m.id = j;
        else if (/saldo/.test(h)) {
        } else if (/d[ée]bito|sa[ií]da/.test(h)) m.debit = j;
        else if (/cr[ée]dito|entrada/.test(h)) m.credit = j;
        else if (/^(valor|amount|montante)/.test(h)) m.amount = j;
        else if (
          /descri|hist[óo]rico|lan[çc]amento|estabelecimento|t[íi]tulo|detalhe|memo|nome|title|merchant/.test(
            h
          )
        )
          m.desc.push(j);
      });
      if (
        m.date !== undefined &&
        (m.amount !== undefined || m.debit !== undefined || m.credit !== undefined)
      ) {
        hi = i;
        map = m;
        break;
      }
    }
    if (hi < 0) {
      // sem cabeçalho: adivinha pelas colunas
      const s = T.find((r) => r.some((c) => pDate(c)));
      if (!s) return [];
      map = { date: s.findIndex((c) => pDate(c)), desc: [], amount: -1 };
      s.forEach((c, j) => {
        if (j !== map.date && map.amount < 0 && /^[-R$\s().\d]+,\d{2}$|^-?\d+\.\d{2}$/.test(c.trim()))
          map.amount = j;
      });
      const l = s
        .map((c, j) => [c.length, j])
        .filter(([, j]) => j !== map.date && j !== map.amount)
        .sort((a, b) => b[0] - a[0])[0];
      if (map.amount < 0 || !l) return [];
      map.desc = [l[1]];
    }
    const rows = [];
    T.slice(hi + 1).forEach((r) => {
      const date = pDate(r[map.date]);
      if (!date) return;
      let a;
      if (map.amount !== undefined && map.amount >= 0) {
        const raw = (r[map.amount] || '').trim();
        a = parseBR(raw.replace(/\s*[CD]$/i, ''));
        if (/D$/i.test(raw)) a = -Math.abs(a);
        if (/C$/i.test(raw)) a = Math.abs(a);
      } else {
        const cr = map.credit !== undefined ? Math.abs(parseBR(r[map.credit])) || 0 : 0,
          db = map.debit !== undefined ? Math.abs(parseBR(r[map.debit])) || 0 : 0;
        a = cr - db;
      }
      if (!isFinite(a) || a === 0) return;
      const direction = normalizeSearchText(r[map.kind]).trim();
      if (/^(gasto|saida|despesa|d|debito|debit)$/.test(direction)) a = -Math.abs(a);
      if (/^(entrada|receita|c|credito|credit)$/.test(direction)) a = Math.abs(a);
      const desc =
        [...new Set(map.desc.map((j) => (r[j] || '').trim()).filter(Boolean))].join(' - ') || 'Sem descrição';
      if (/^saldo\b/i.test(desc)) return;
      const code = (r[map.id] || '').trim();
      const id =
        /^[a-z0-9][a-z0-9_-]{2,127}$/i.test(code) && !/^(?:0+|null|undefined)$/i.test(code)
          ? 'csv:' + code
          : '';
      rows.push({ date, desc: desc.slice(0, 80), a, id, hint: direction + ' ' + desc });
    });
    return rows;
  }
  const MONTHS = {
    jan: 1,
    fev: 2,
    mar: 3,
    abr: 4,
    mai: 5,
    jun: 6,
    jul: 7,
    ago: 8,
    set: 9,
    out: 10,
    nov: 11,
    dez: 12
  };
  async function pdfLines(buf) {
    const lib = await import('./assets/pdf-6.5.438.mjs');
    lib.GlobalWorkerOptions.workerSrc = new URL('./assets/pdf-worker-6.5.438.mjs', document.baseURI).href;
    const task = lib.getDocument({
      data: buf,
      isEvalSupported: false,
      useWorkerFetch: false,
      useWasm: false
    });
    try {
      const pdf = await task.promise,
        lines = [];
      for (let p = 1; p <= pdf.numPages; p++) {
        const items = (await (await pdf.getPage(p)).getTextContent()).items.filter(
          (i) => i.str && i.str.trim()
        );
        const groups = [];
        items.forEach((i) => {
          const y = i.transform[5],
            g = groups.find((g) => Math.abs(g.y - y) < 3);
          if (g) g.it.push(i);
          else groups.push({ y, it: [i] });
        });
        groups
          .sort((a, b) => b.y - a.y)
          .forEach((g) =>
            lines.push(
              g.it
                .sort((a, b) => a.transform[4] - b.transform[4])
                .map((i) => i.str.trim())
                .join(' ')
                .replace(/\s+/g, ' ')
            )
          );
      }
      return lines;
    } finally {
      await task.destroy();
    }
  }
  function parsePdfLines(lines) {
    const all = lines.join(' '),
      ym = all.match(/\b(20\d{2})\b/),
      docYear = ym ? +ym[1] : new Date().getFullYear(),
      nowM = new Date().getMonth() + 1;
    const MONEY = /-?\s?(?:R\$\s*)?-?\s?(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}(?:\s?[CD]\b)?/g;
    const yearFor = (mo, y) =>
      y ? (y.length === 2 ? 2000 + +y : +y) : mo > nowM + 1 ? docYear - 1 : docYear;
    const rows = [];
    let cur = null;
    lines.forEach((line) => {
      if (
        /\b\d{1,2}\s+de\s+[a-zç]+\s+de\s+\d{4}\s+a\s+\d{1,2}\s+de\s/i.test(line) ||
        /extrato gerado|valores em r\$|^\s*p[áa]gina\s+\d/i.test(line)
      )
        return;
      let m,
        date = null,
        rest = line;
      if ((m = line.match(/^(\d{1,2})[\/.-](\d{2})(?:[\/.-](\d{2,4}))?\s+(.*)$/))) {
        date = chk(yearFor(+m[2], m[3]), m[2], m[1]);
        rest = m[4];
        if (!date) {
          cur = null;
          return;
        }
      } else if (
        (m = line.match(
          /^(\d{1,2})\s+(?:de\s+)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\.?(?:\s+(?:de\s+)?(\d{4}))?/i
        ))
      ) {
        cur = chk(yearFor(MONTHS[m[2].toLowerCase()], m[3]), MONTHS[m[2].toLowerCase()], m[1]);
        rest = line.slice(m[0].length);
        if (!cur || !rest.match(MONEY)) return;
      }
      if (!date) date = cur;
      else cur = date;
      if (!date) return;
      const toks = rest.match(MONEY);
      if (!toks) return;
      const tok = toks[0],
        num = parseBR(tok.replace(/\s?[CD]$/, ''));
      if (!isFinite(num) || num === 0) return;
      let desc = rest
        .replace(MONEY, ' ')
        .replace(/\s+/g, ' ')
        .replace(/^[-–·\s]+|[-–·\s]+$/g, '')
        .slice(0, 80);
      if (!desc || /saldo|total d|limite|vencimento|\brdb\b/i.test(desc)) return;
      let a;
      if (/D$/.test(tok)) a = -Math.abs(num);
      else if (/C$/.test(tok)) a = Math.abs(num);
      else if (/-/.test(tok)) a = -Math.abs(num);
      else if (/devolu[cç][aã]o.*enviad|pix devolvido (?:por mim|ao pagador)/i.test(desc)) a = -Math.abs(num);
      else if (refundText(desc) || /recebid[ao]|\breceb\./i.test(desc)) a = Math.abs(num);
      else if (/enviad[ao]|compra no (d[ée]bito|cr[ée]dito)|pagamento de boleto|saque/i.test(desc))
        a = -Math.abs(num);
      else
        a = /recebid|dep[óo]sito|cr[ée]dito|sal[áa]rio|rendimento/i.test(desc)
          ? Math.abs(num)
          : -Math.abs(num);
      rows.push({ date, desc, a, id: '', guess: !/-/.test(tok) && !/[CD]$/.test(tok) });
    });
    return rows;
  }
  const typeOf = (r) => ((r.a >= 0 !== S.flip) !== !!r.o ? 'income' : 'expense');
  const normDesc = (v) =>
    String(v || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');

  const dayNumber = (v) => {
    const m = String(v || '')
      .slice(0, 10)
      .match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : NaN;
  };
  const sameCents = (a, b) => Math.round((Number(a) || 0) * 100) === Math.round((Number(b) || 0) * 100);
  const compatibleAccount = (account) => !account || !S.acc || String(account) === String(S.acc);
  const descriptionSimilarity = (a, b) => {
    const x = normDesc(a),
      y = normDesc(b);
    if (!x || !y || x === 'sem descricao' || y === 'sem descricao') return 0;
    if (x === y) return 1;
    const ignore = new Set([
      'pix',
      'compra',
      'pagamento',
      'transferencia',
      'ted',
      'doc',
      'debito',
      'credito',
      'cartao',
      'saque',
      'tarifa',
      'lancamento'
    ]);
    const words = (s) =>
      new Set(s.split(' ').filter((w) => w.length > 1 && !/^\d+$/.test(w) && !ignore.has(w)));
    const X = words(x),
      Y = words(y);
    if (!X.size || !Y.size) return 0;
    let common = 0;
    X.forEach((w) => {
      if (Y.has(w)) common++;
    });
    return (2 * common) / (X.size + Y.size);
  };
  const sameMovement = (a, b) => {
    const ta = a.type || typeOf(a),
      tb = b.type || typeOf(b);
    const aa = a.a !== undefined ? Math.abs(Number(a.a) || 0) : Math.abs(Number(a.amount) || 0);
    const ab = b.a !== undefined ? Math.abs(Number(b.a) || 0) : Math.abs(Number(b.amount) || 0);
    const da = normDesc(a.desc),
      db = normDesc(b.desc);
    return (
      String(a.date || '').slice(0, 10) === String(b.date || '').slice(0, 10) &&
      ta === tb &&
      sameCents(aa, ab) &&
      !!da &&
      da !== 'sem descricao' &&
      da === db
    );
  };
  const similarMovement = (a, b, account) => {
    if (!compatibleAccount(account)) return false;
    const ta = a.type || typeOf(a),
      tb = b.type || typeOf(b);
    const aa = a.a !== undefined ? Math.abs(Number(a.a) || 0) : Math.abs(Number(a.amount) || 0);
    const ab = b.a !== undefined ? Math.abs(Number(b.a) || 0) : Math.abs(Number(b.amount) || 0);
    const da = dayNumber(a.date),
      db = dayNumber(b.date),
      delta = Math.abs(da - db);
    if (ta !== tb || !sameCents(aa, ab) || !isFinite(delta) || delta > 3) return false;
    const na = normDesc(a.desc),
      nb = normDesc(b.desc);
    if (!na || !nb || na === 'sem descricao' || nb === 'sem descricao') return delta === 0;
    return descriptionSimilarity(na, nb) >= 0.55;
  };
  // Indexa por dia, valor e tipo. A comparação de descrições e a
  // tolerância de três dias permanecem as mesmas.
  function refundCandidates(row) {
    const amount = Math.round(Math.abs(row.a) * 100);
    return (S.pending.get(amount) || []).filter((t) => t.date <= row.date && !t.reimbDone);
  }
  function refundControl(row, i) {
    if (typeOf(row) !== 'income') return '';
    const matches = refundCandidates(row);
    if (row.cat !== 'Reembolsos' && !matches.length) return '';
    if (!matches.length) return '<small class="st-refund">Crédito de reembolso</small>';
    const label = document.createElement('label');
    label.className = 'st-refund';
    label.append(
      row.cat === 'Reembolsos'
        ? 'Vincular e marcar como recebido'
        : 'Mesmo valor de reembolso pendente. Vincular?'
    );
    const select = document.createElement('select');
    select.dataset.link = String(i);
    select.setAttribute('aria-label', 'Reembolso da linha ' + (i + 1));
    select.add(new Option('Só importar a entrada', ''));
    for (const t of matches) {
      const option = new Option(formatDate(t.date) + ' · ' + t.desc, t.id);
      option.defaultSelected = row.link === t.id;
      select.add(option);
    }
    label.append(select);
    return label.outerHTML;
  }
  function classify() {
    S.pending = new Map();
    for (const t of appState.transactions) {
      if (t.type !== 'expense' || !t.id || t.reimbDone || !(t.reimbAmt > 0) || !compatibleAccount(t.account))
        continue;
      const key = Math.round(t.reimbAmt * 100);
      if (!S.pending.has(key)) S.pending.set(key, []);
      S.pending.get(key).push(t);
    }
    const buckets = new Map(),
      ids = new Set();
    function key(t) {
      return (t.type || typeOf(t)) + '|' + Math.round(Math.abs(t.a ?? t.amount) * 100) + '|';
    }
    function add(t, id) {
      if (id) ids.add(String(id));
      const k = key(t) + dayNumber(t.date);
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(t);
    }
    for (const t of appState.transactions) if (compatibleAccount(t.account)) add(t, t.bankId);
    for (const row of S.rows) {
      const type = typeOf(row);
      if (row.lastType !== type) {
        row.cat = null;
        row.link = null;
        row.lastType = type;
      }
      if (row.link && !refundCandidates(row).some((t) => t.id === row.link)) row.link = null;
      const prefix = key(row),
        day = dayNumber(row.date);
      const duplicate =
        (row.id && ids.has(String(row.id))) || buckets.get(prefix + day)?.some((t) => sameMovement(t, row));
      let similar = false;
      for (let delta = -3; !duplicate && !similar && delta <= 3; delta++) {
        similar = buckets
          .get(prefix + (day + delta))
          ?.some(
            (t) =>
              similarMovement(t, row, S.acc) ||
              (t.type === 'income' &&
                t.category === 'Reembolsos' &&
                refundText((row.hint || '') + ' ' + row.desc))
          );
      }
      row.kind = duplicate ? 'dup' : similar ? 'sim' : 'new';
      row.sel = row.kind === 'new';
      add(row, row.id);
    }
  }
  function close() {
    document.getElementById('stmtModal')?.remove();
    S = { rows: [], file: '', acc: '', flip: false };
  }
  window.openStatement = function () {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.pdf,.csv,.ofx,.qfx,.txt,application/pdf,text/csv';
    inp.onchange = async () => {
      const f = inp.files[0];
      if (!f) return;
      let buf;
      try {
        buf = await f.arrayBuffer();
      } catch {
        return showToast('Não foi possível abrir o arquivo.', 'error');
      }
      let rows = [];
      if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
        showToast('Lendo o PDF...');
        try {
          rows = parsePdfLines(await pdfLines(buf));
        } catch (e) {
          return showToast('Não consegui ler o PDF (PDF com senha precisa ser desbloqueado antes).', 'error');
        }
        if (!rows.length)
          return showToast(
            'Não encontrei lançamentos. O PDF pode ser escaneado (imagem), sem texto.',
            'error'
          );
        return review(rows, f.name);
      }
      let text = new TextDecoder('utf-8').decode(buf);
      if (text.includes('\ufffd')) text = new TextDecoder('windows-1252').decode(buf);
      try {
        rows = /<OFX|<STMTTRN/i.test(text) ? parseOFX(text) : parseCSV(text);
      } catch (e) {
        console.error(e);
      }
      if (!rows.length)
        return showToast('Não encontrei lançamentos. Use um extrato em PDF, CSV ou OFX.', 'error');
      review(rows, f.name);
    };
    inp.click();
  };
  function review(rows, file) {
    if (!window.nexusReady || document.getElementById('stmtModal')) return;
    const preferred = appState.prefs?.acc;
    const acc = appState.accounts.some((a) => a.id === preferred) ? preferred : '';
    S = { rows, flip: false, acc, file };
    classify();
    build();
  }
  function build() {
    const modal = document.createElement('dialog');
    modal.id = 'stmtModal';
    modal.className = 'nx-detail';
    modal.setAttribute('aria-labelledby', 'stmtTitle');
    modal.innerHTML = `<header><div><h2 id="stmtTitle">Revisar extrato</h2><small></small></div><button aria-label="Fechar">×</button></header>
 <div class="statement-options"><label>Conta<select id="stAcc">${accOpts(S.acc)}</select></label>
 <label><input type="checkbox" id="stFlip"> Inverter sinais</label></div>
 <div class="grid grid-cols-3 gap-2" id="stSum" aria-live="polite"></div>
 <div class="statement-list"><table><thead><tr><th><input id="stAll" aria-label="Marcar todos os registros exibidos" type="checkbox"></th><th>Data</th><th>Descrição</th><th>Categoria</th><th>Valor</th></tr></thead><tbody id="stBody"></tbody></table></div>
 <footer><small id="stNotice" role="status"></small><button id="stSave">Importar selecionados</button></footer>`;
    modal.querySelector('small').textContent = S.file;
    modal.querySelector('header button').onclick = close;
    modal.oncancel = close;
    modal.querySelector('#stSave').onclick = save;
    modal.onchange = (e) => {
      const el = e.target,
        r = S.rows[el.dataset.i];
      document.getElementById('stNotice').textContent = '';
      if (el.id === 'stAcc' || el.id === 'stFlip') {
        S.acc = modal.querySelector('#stAcc').value;
        S.view = 'all';
        S.flip = modal.querySelector('#stFlip').checked;
        classify();
        draw();
      } else if (el.id === 'stAll') {
        for (const item of S.rows) if (visible(item)) item.sel = el.checked;
        draw();
      } else if (el.dataset.link !== undefined) {
        const item = S.rows[el.dataset.link];
        item.link = el.value || null;
        if (item.link) {
          item.sel = true;
          item.cat = 'Reembolsos';
        }
        draw();
      } else if (r && el.tagName === 'SELECT') {
        r.cat = el.value;
        r.link = null;
        draw();
      } else if (r) {
        r.sel = el.checked;
        el.closest('tr').classList.toggle('opacity-50', !r.sel);
        sum();
      }
    };
    modal.querySelector('#stBody').onclick = (e) => {
      const button = e.target.closest('[data-t]');
      if (!button) return;
      const row = S.rows[button.dataset.t];
      const previous = S.rows.map((t) => [t.kind, t.sel]);
      row.o = !row.o;
      row.cat = null;
      classify();
      S.rows.forEach((t, i) => {
        if (t.kind === previous[i][0]) t.sel = previous[i][1];
      });
      draw();
    };
    document.body.append(modal);
    draw();
    modal.showModal();
  }
  function visible(r) {
    if (S.view === 'refund') return r.cat === 'Reembolsos';
    return !S.view || S.view === 'all' || S.view === r.kind;
  }
  function sum() {
    const cnt = { new: 0, sim: 0, dup: 0 };
    let inc = 0,
      exp = 0,
      n = 0,
      refunds = 0,
      linked = 0,
      shown = 0,
      checked = 0;
    for (const r of S.rows) {
      cnt[r.kind]++;
      if (r.cat === 'Reembolsos') refunds++;
      if (visible(r)) {
        shown++;
        if (r.sel) checked++;
      }
      if (!r.sel) continue;
      n++;
      if (r.link) linked++;
      if (typeOf(r) === 'income') inc += Math.abs(r.a);
      else exp += Math.abs(r.a);
    }
    const all = document.getElementById('stAll');
    all.checked = shown > 0 && checked === shown;
    all.indeterminate = checked > 0 && checked < shown;
    const box = (l, v, c) =>
      `<div class="rounded-xl bg-dark-bg border border-dark-border p-2.5"><div class="text-gray-400">${l}</div><div class="font-bold ${c}">${v}</div></div>`;
    document.getElementById('stSum').innerHTML =
      box('Selecionados', n + ' de ' + S.rows.length, 'text-white') +
      box('Entradas', formatCurr(inc), 'text-emerald-400') +
      box('Gastos', formatCurr(exp), 'text-rose-400');
    document.getElementById('stSave').textContent = linked
      ? 'Importar e confirmar ' + linked + (linked === 1 ? ' reembolso' : ' reembolsos')
      : 'Importar selecionados';
    const fb = (k, l, c) =>
      `<button type="button" data-v="${k}" class="px-2.5 py-1 rounded-lg border ${(S.view || 'all') === k ? 'border-gold-500 text-gold-500' : 'border-dark-border text-gray-400'}">${l}${c == null ? '' : ' · ' + c}</button>`;
    document
      .getElementById('stSum')
      .insertAdjacentHTML(
        'beforeend',
        `<div class="col-span-3 flex flex-wrap items-center gap-2" id="stConc">${fb('all', 'Todos', S.rows.length)}${fb('new', 'Novos', cnt.new)}${fb('sim', 'Parecidos', cnt.sim)}${fb('dup', 'Já existem', cnt.dup)}${refunds ? fb('refund', 'Reembolsos', refunds) : ''}<button type="button" data-only="1" class="px-2.5 py-1 rounded-lg bg-dark-border text-gray-300 ml-auto">Marcar só novos</button></div>`
      );
    document.getElementById('stConc').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.only)
        S.rows.forEach((row) => {
          row.sel = row.kind === 'new';
        });
      else S.view = b.dataset.v;
      draw();
    };
    document.getElementById('stSave').disabled = !n;
  }
  function draw() {
    const body = document.getElementById('stBody');
    document.getElementById('stNotice').textContent = '';
    if (S.view === 'refund' && !S.rows.some(visible)) S.view = 'all';
    body.innerHTML = S.rows
      .map((r, i) => {
        const t = typeOf(r),
          inc = t === 'income',
          cats = inc ? INC_CATS : EXP_CATS,
          cat = r.cat && cats.includes(r.cat) ? r.cat : guessCat(r.desc, t, r.hint);
        r.cat = cats.includes(cat) ? cat : 'Outros';
        const dupe = r.kind === 'dup';
        const kd = r.kind;
        if (!visible(r)) return '';
        return `<tr class="${r.sel ? '' : 'opacity-50'}"><td class="p-2"><input type="checkbox" aria-label="Selecionar linha ${i + 1}" data-i="${i}" ${r.sel ? 'checked' : ''}></td><td class="p-2 text-gray-400 whitespace-nowrap">${formatDate(r.date)}</td><td class="p-2 text-white">${esc(r.desc)}${dupe ? ' <span class="ml-1 px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[10px]">já existe</span>' : kd === 'sim' ? ' <span class="ml-1 px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[10px]">parecido (±3 dias)</span>' : ' <span class="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px]">novo</span>'}</td><td class="p-2"><select aria-label="Categoria da linha ${i + 1}" data-i="${i}" class="bg-dark-bg border border-dark-border rounded-lg px-1.5 py-1 text-white">${cats.map((c) => `<option ${c === r.cat ? 'selected' : ''}>${c}</option>`).join('')}</select>${refundControl(r, i)}</td><td class="p-2 text-right font-semibold whitespace-nowrap ${inc ? 'text-emerald-400' : 'text-rose-400'}">${inc ? '+' : '-'} ${formatCurr(Math.abs(r.a))} <button type="button" data-t="${i}" title="Trocar entre entrada e gasto" aria-label="Trocar tipo" class="ml-1 text-gray-500 hover:text-gold-500"><i class="fa-solid fa-right-left"></i></button></td></tr>`;
      })
      .join('');
    sum();
  }
  function save() {
    const picked = S.rows.filter((r) => r.sel);
    if (!picked.length) return;
    const imported = new Set(
      appState.transactions
        .filter((t) => t.bankId && compatibleAccount(t.account))
        .map((t) => String(t.bankId))
    );
    for (const row of picked) {
      if (!row.id) continue;
      if (imported.has(row.id)) {
        document.getElementById('stNotice').textContent =
          'Operação repetida em ' +
          formatDate(row.date) +
          ' · ' +
          row.desc +
          '. Desmarque a linha repetida antes de importar.';
        return;
      }
      imported.add(row.id);
    }
    const links = new Map();
    for (const r of picked) {
      if (!r.link) continue;
      const expense = refundCandidates(r).find((t) => t.id === r.link);
      if (
        !expense ||
        links.has(r.link) ||
        r.cat !== 'Reembolsos' ||
        typeOf(r) !== 'income' ||
        !appState.transactions.includes(expense) ||
        !sameCents(Math.abs(r.a), expense.reimbAmt)
      ) {
        document.getElementById('stNotice').textContent =
          'Revise os vínculos. Cada pendência pode receber apenas uma entrada do mesmo valor.';
        return;
      }
      links.set(r.link, expense);
    }
    picked.forEach((r) => {
      const type = typeOf(r),
        t = {
          id: uid(),
          type,
          desc: r.desc,
          amount: Math.abs(r.a),
          date: r.date,
          category: r.cat || 'Outros'
        };
      if (type === 'expense') t.method = 'Extrato';
      if (S.acc) t.account = S.acc;
      if (r.id) t.bankId = r.id;
      if (r.link) {
        const expense = links.get(r.link);
        expense.reimbDone = true;
        expense.reimbCredit = t.id;
        t.reimbFor = r.link;
      }
      appState.transactions.push(t);
    });
    saveData();
    close();
    updateDashboard();
    const current = document.querySelector('main > .tab-content:not(.hidden)')?.id;
    if (current === 'tab-accounts') renderAccounts();
    window.dispatchEvent(new CustomEvent('nexus:refresh-view', { detail: current }));
    showToast(`${picked.length} lançamentos importados!`);
  }
})();
