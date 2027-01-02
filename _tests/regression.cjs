const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const pw = require('playwright');
const root = path.join(__dirname, '..');
const types = {
  mjs: 'text/javascript',
  js: 'text/javascript',
  css: 'text/css',
  html: 'text/html',
  png: 'image/png',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  webmanifest: 'application/manifest+json'
};
function serve(req, res) {
  const file = req.url.split('?')[0].slice(1) || 'index.html';
  if (
    !/^(?:index.html|[a-z0-9-]+\.(?:js|css|png|webmanifest)|assets\/[a-z0-9.-]+\.(?:woff2|png|mjs|js|svg))$/.test(
      file
    ) ||
    !fs.existsSync(path.join(root, file))
  ) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader('Content-Type', types[file.split('.').pop()]);
  res.end(fs.readFileSync(path.join(root, file)));
}
for (const engine of ['chromium', 'webkit'])
  test(engine, async (t) => {
    const server = http.createServer(serve);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    t.after(() => server.close());
    const app = await pw[engine].launch(engine === 'chromium' ? { channel: 'chrome' } : {});
    t.after(() => app.close());
    const p = await app.newPage({
      hasTouch: engine === 'webkit',
      viewport: engine === 'webkit' ? { width: 375, height: 667 } : { width: 1366, height: 850 }
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    let row = {
      conteudo: {
        settings: { name: 'Teste' },
        transactions: [],
        piggybanks: [{ id: 'goal', name: 'Reserva', amount: 50, target: 500 }],
        piggyLogs: [],
        accounts: [
          { id: 'a', name: 'A', initial: 100, color: '#112233' },
          { id: 'b', name: 'B', initial: 0, color: '#004455' }
        ],
        transfers: []
      },
      atualizado_em: '2025-01-01T00:00:00Z'
    };
    let gate;
    let writes = 0,
      reads = 0,
      conflict = false;
    const site = 'http://127.0.0.1:' + server.address().port + '/';
    await p.route('**/*', async (r) => {
      const req = r.request(),
        url = req.url();
      if (url.startsWith(site)) return r.continue();
      if (url.includes('/auth/v1/token'))
        return r.fulfill({
          json: {
            access_token: 'mock',
            refresh_token: 'mock',
            expires_in: 3600,
            token_type: 'bearer',
            user: { id: 'demo', email: 'demo@example.invalid' }
          }
        });
      if (!url.includes('/rest/v1/dados')) return r.abort();
      if (req.method() === 'GET') {
        reads++;
        return r.fulfill({ json: [row] });
      }
      if (conflict) return r.fulfill({ json: [] });
      assert.equal(req.method(), 'PATCH');
      assert.equal(new URL(url).searchParams.get('atualizado_em'), 'eq.' + row.atualizado_em);
      if (gate) {
        const current = gate;
        gate = null;
        current.started.resolve();
        await current.release.promise;
      }
      row = req.postDataJSON();
      writes++;
      return r.fulfill({ json: [{ atualizado_em: row.atualizado_em }] });
    });
    p.setDefaultTimeout(5000);
    await p.goto(site);
    await p.waitForSelector('#nvEmail');
    assert.equal(await p.locator('#ffD > *').count(), 0, 'O painel aguarda a sessão antes de renderizar');
    await p.fill('#nvEmail', 'demo@example.invalid');
    await p.fill('#nvPass', 'test-only');
    await p.press('#nvPass', 'Enter');
    await p.waitForFunction(() => window.nexusReady);
    const tab = (id) => p.evaluate((id) => switchTab(id), id);
    const saved = () => p.waitForFunction(() => !__nvInfo().dirty);
    assert.equal(reads, 1);
    await p.waitForSelector('#ng-0 #nav-analysis', { state: 'attached' });
    assert.equal(
      await p.locator('#nav-analysis').evaluate((b) => b.previousElementSibling.id),
      'nav-history'
    );
    await p.waitForSelector('#ffD .nx-none');
    for (const [id, prefix, amount] of [
      ['incomes', 'inc', 120],
      ['expenses', 'exp', 35]
    ]) {
      await tab(id);
      await p.evaluate(
        ({ prefix, amount }) => {
          const f = (s) => document.getElementById(prefix + s);
          f('Desc').value = prefix === 'inc' ? 'Receita de teste' : '=1+2';
          f('Amount').value = amount;
          f('Tags').value = prefix + ', teste';
          f('Account').value = 'a';
          f('Date').value = localToday();
          f('Desc').form.requestSubmit();
        },
        { prefix, amount }
      );
    }
    await saved();
    assert.equal(row.conteudo.transactions.length, 2);
    assert.deepEqual(
      row.conteudo.transactions.map((x) => x.tags),
      [
        ['inc', 'teste'],
        ['exp', 'teste']
      ]
    );
    assert.equal(writes, 1);
    const balances = () =>
      p.evaluate(() => [...appState.accounts.map(accBalance), appState.piggybanks[0].amount]);
    assert.deepEqual(await balances(), [185, 0, 50]);
    await tab('accounts');
    await p.locator('#accBody .ac-hero-act button').first().click();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'acName');
    await p.locator('#accBody .ac-hero-act button').last().click();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'tfFrom');
    await p.fill('#tfDesc', 'Rascunho');
    await p.evaluate(() => window.dispatchEvent(new Event('resize')));
    await p.waitForTimeout(300);
    assert.equal(await p.inputValue('#tfDesc'), 'Rascunho');
    const chart = await p.locator('#acLine').elementHandle();
    const accountButton = await p.locator('#accountStatement .ac-switch button').last().elementHandle();
    await accountButton.click();
    assert.ok(
      await accountButton.evaluate(
        (button) => button.isConnected && button.getAttribute('aria-pressed') === 'true'
      )
    );
    assert.match(await p.innerText('#accountStatement .ac-head'), /Extrato .* B/);
    assert.equal(await p.inputValue('#tfDesc'), 'Rascunho');
    assert.equal(await p.evaluate(() => window._accSel), 'b');
    assert.equal(await p.locator('.ac-card.sel .ac-name button').innerText(), 'B');
    await p.locator('#accBody .ac-name button').first().click();
    assert.equal(await p.evaluate(() => window._accSel), 'a');
    assert.ok(await chart.evaluate((canvas) => canvas.isConnected));
    assert.equal(await p.inputValue('#tfDesc'), 'Rascunho');
    const transfer = (from, to, amount) =>
      p.evaluate(
        ([from, to, amount]) => {
          for (const [id, val] of Object.entries({ tfFrom: from, tfTo: to, tfAmt: amount }))
            document.getElementById(id).value = val;
          addTransfer();
        },
        [from, to, amount]
      );
    await transfer('a', 'b', 20);
    assert.deepEqual(await balances(), [165, 20, 50]);
    await transfer('b', 'pg:goal', 12);
    assert.deepEqual(await balances(), [165, 8, 62]);
    await transfer('pg:goal', 'b', 1000);
    assert.deepEqual(await balances(), [165, 8, 62]);
    await p.evaluate(() => delTransfer(appState.transfers.at(-1).id));
    assert.deepEqual(await balances(), [165, 20, 50]);
    await saved();
    assert.equal(row.conteudo.piggyLogs.length, 0);
    await tab('dashboard');
    assert.equal(await p.locator('#ffIns').count(), 0);
    await p.locator('#ffRecBtn').click();
    await p.locator('#ffRecOv #ffrX').click();
    await p.locator('#ffRecOv').waitFor({ state: 'detached' });
    const secondary = await p
      .locator('#ffD .r2 > .cd')
      .evaluateAll((cards) => cards.map((card) => [card.offsetHeight, card.scrollWidth - card.clientWidth]));
    assert.equal(secondary.length, 2);
    assert.ok(secondary.every(([, overflow]) => overflow <= 1));
    // Os painéis agora terminam com o conteúdo, sem esticar o vizinho.
    assert.equal(await p.locator('#ffD .r2').evaluate(e => getComputedStyle(e).alignItems), 'start');
    assert.ok(secondary.every(([height]) => height > 0));
    // Medir a grade após a entrada dos painéis, sem incluir a translação da animação.
    await p
      .locator('#ffD .r1 > .cd')
      .evaluateAll((cards) =>
        Promise.allSettled(cards.flatMap((card) => card.getAnimations().map((a) => a.finished)))
      );
    const panels = await p
      .locator('#ffD .r1 > .cd')
      .evaluateAll((cards) =>
        cards.map((card) => [
          Math.round(card.getBoundingClientRect().top),
          card.scrollWidth - card.clientWidth
        ])
      );
    assert.equal(panels.length, 3);
    assert.ok(panels.every(([, overflow]) => overflow <= 1));
    assert.equal(new Set(panels.map(([top]) => top)).size, engine === 'webkit' ? 3 : 1);
    assert.match(await p.innerText('.nx-net'), /85,00/);
    await p.waitForFunction(() => {
      const text = document.querySelector('.nx-funds b').innerText;
      if (text.includes('-')) throw Error('Saldo negativo durante a animação');
      return text.includes('185,00');
    });
    assert.equal(await p.innerText('.nx-rate'), 'Poupança 71%');
    assert.equal(await p.locator('#ffD .ex-card, #ffDs').count(), 0);
    await p.click('.nx-step [data-step="1"]');
    assert.match(await p.innerText('.nx-net'), /0,00/);
    assert.equal(await p.innerText('.nx-rate'), '');
    await p.click('.nx-step [data-step="-1"]');
    assert.match(await p.innerText('.nx-net'), /85,00/);
    await p.click('.ctot');
    assert.ok(await p.isVisible('#tab-accounts'));
    await tab('dashboard');
    assert.equal(await p.locator('.nx-goal-title b').innerText(), '10%');
    assert.match(await p.locator('.nx-saved b').innerText(), /50,00/);
    await p.click('.nx-open-goals');
    assert.ok(await p.locator('#tab-piggybanks').isVisible());
    await tab('dashboard');
    await p.click('.nx-statement[data-account="b"]');
    assert.ok(await p.locator('#tab-accounts').isVisible());
    assert.equal(await p.evaluate(() => window._accSel), 'b');
    await tab('dashboard');
    await p.click('.nx-comparison summary');
    assert.ok(await p.locator('#barChartCanvas').isVisible());
    await p.waitForFunction(() => document.querySelector('#barChartCanvas').height > 150);
    assert.equal(await p.locator('#ffD, #tab-dashboard .nx-comparison').count(), 2);
    const canvasCheck = await p.evaluate(() => {
      const canvas = document.getElementById('barChartCanvas');
      const observer = new MutationObserver(() => {});
      observer.observe(canvas, { attributeFilter: ['width', 'height'] });
      renderBarChart();
      renderBarChart();
      const resets = observer.takeRecords().length;
      observer.disconnect();
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      return { resets, painted: pixels.data.some((v, i) => i % 4 === 3 && v > 0) };
    });
    assert.deepEqual(canvasCheck, { resets: 0, painted: true });
    const untouched = await p.evaluate(() => {
      const observer = new MutationObserver(() => {});
      for (const id of ['incomeTableBody', 'expenseTableBody', 'historyTableBody'])
        observer.observe(document.getElementById(id), { childList: true, subtree: true });
      updateDashboard();
      const count = observer.takeRecords().length;
      observer.disconnect();
      return count;
    });
    assert.equal(untouched, 0);
    await p.click('.nx-comparison summary');
    await p.locator('.nx-bank').first().click();
    assert.equal(await p.locator('.nx-bank').first().getAttribute('aria-pressed'), 'true');
    await p.click('button[data-mode=lines]');
    await p.click('.nx-inspect');
    assert.equal(await p.locator('.nx-detail li').count(), 2);
    await p.click('[data-kind=expense]');
    assert.equal(await p.locator('.nx-detail li').count(), 1);
    await p.click('.nx-detail footer button');
    assert.ok(await p.locator('#tab-history').isVisible());
    await p.fill('#histSearch', 'Receita de teste');
    assert.ok((await p.locator('#tab-history').innerText()).includes('Receita de teste'));
    await p.evaluate(() => exportCSV());
    const dl = p.waitForEvent('download');
    await p.click('#ffGo');
    const csv = fs.readFileSync(await (await dl).path(), 'utf8');
    assert.ok(csv.includes("'=1+2"));
    await p.evaluate(() => exportData());
    const download = p.waitForEvent('download');
    await p.click('#ffGo');
    const data = JSON.parse(fs.readFileSync(await (await download).path(), 'utf8'));
    assert.equal(data.transactions.length, 2);
    const file = (payload) =>
      p.setInputFiles('#importFileInput', {
        name: 'test.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(payload))
      });
    await saved();
    const oldWrites = writes;
    await file({ transactions: {} });
    await p
      .getByText(/Estrutura inválida/)
      .first()
      .waitFor();
    assert.equal(await p.locator('#ffSelModal').count(), 0);
    await file({
      transactions: [...data.transactions, { ...data.transactions[0], id: 'bad', date: '2025-02-30' }]
    });
    await p.check('input[name=ffModo][value=substituir]');
    assert.ok(await p.isDisabled('#ffGo'));
    await p.click('#ffC');
    assert.equal(writes, oldWrites);
    await file(data);
    await p.click('#ffGo');
    await saved();
    assert.deepEqual(await balances(), [165, 20, 50]);
    await file({
      transactions: [
        { id: 'x', date: '2025-12-01', desc: 'A', amount: 1, type: 'income' },
        { id: 'x', date: '2025-12-01', desc: 'A', amount: 1, type: 'income' }
      ]
    });
    await p.click('#ffGo');
    await saved();
    assert.equal(row.conteudo.transactions.length, 3);
    const statement = async (name, mimeType, buffer) => {
      const chooser = p.waitForEvent('filechooser');
      await p.evaluate(() => openStatement());
      await (await chooser).setFiles({ name, mimeType, buffer });
      await p.waitForSelector('#stBody tr');
    };
    for (const idColumn of ['ID da operação', 'Identificador']) {
      await statement(
        'banco.csv',
        'text/csv',
        Buffer.from(
          'Data;Descrição;' +
            idColumn +
            ';Valor;Saldo\n01/02/2025;Reembolso loja;0012345;20,50;30,00\n02/02/2025;Outra descrição;0012345;20,50;50,50\n03/02/2025;Reembolso recusado;0012346;15,00;65,50'
        )
      );
      assert.equal(await p.inputValue('#stBody select[data-i="0"]'), 'Reembolsos');
      assert.notEqual(await p.inputValue('#stBody select[data-i="2"]'), 'Reembolsos');
      assert.equal(await p.isChecked('#stBody input[data-i="1"]'), false);
      await p.check('#stBody input[data-i="1"]');
      await p.click('#stSave');
      assert.match(await p.innerText('#stNotice'), /Operação repetida/);
      await p.click('#stmtModal header button');
    }
    await statement(
      'teste.csv',
      'text/csv',
      Buffer.from(
        'Data;Tipo;Descrição;Valor\n31/02/2025;Gasto;Inválido;20,00\n01/02/2025;Gasto;Café;19,90\n01/02/2025;Gasto;Café;19,90'
      )
    );
    assert.equal(await p.locator('#stBody tr').count(), 2);
    assert.equal(await p.locator('#stBody input:checked').count(), 1);
    await p.selectOption('#stAcc', 'b');
    await p.click('#stSave');
    await saved();
    assert.equal(row.conteudo.transactions.at(-1).type, 'expense');
    assert.equal(row.conteudo.transactions.at(-1).amount, 19.9);
    assert.deepEqual(await balances(), [165, 0.1, 50]);
    await p.evaluate(() => {
      const expense = appState.transactions.at(-1);
      expense.reimbAmt = expense.amount;
      expense.reimbDone = false;
    });
    await statement(
      'estornos.csv',
      'text/csv',
      Buffer.from(
        'Data;Tipo;Descrição;Valor\n02/02/2025;Crédito;Estorno Café;19,90\n03/02/2025;D;Devolução enviada;19,90\n04/02/2025;C;PIX recebido;19,90'
      )
    );
    await p.selectOption('#stAcc', 'b');
    assert.equal(await p.inputValue('#stBody select[data-i="0"]'), 'Reembolsos');
    assert.notEqual(await p.inputValue('#stBody select[data-i="1"]'), 'Reembolsos');
    assert.notEqual(await p.inputValue('#stBody select[data-i="2"]'), 'Reembolsos');
    await p.check('#stFlip');
    assert.notEqual(await p.inputValue('#stBody select[data-i="0"]'), 'Reembolsos');
    await p.uncheck('#stFlip');
    await p.selectOption('#stAcc', 'a');
    assert.equal(await p.locator('#stBody [data-link]').count(), 0);
    await p.selectOption('#stAcc', 'b');
    await p.click('#stConc [data-v=refund]');
    assert.equal(await p.locator('#stBody tr').count(), 1);
    await p.click('#stConc [data-only]');
    await p.click('#stConc [data-v=all]');
    await p.selectOption('#stBody [data-link="0"]', { index: 1 });
    await p.selectOption('#stBody [data-link="2"]', { index: 1 });
    await p.click('#stSave');
    assert.match(await p.innerText('#stNotice'), /apenas uma/);
    assert.equal(await p.evaluate(() => appState.transactions.at(-1).reimbDone), false);
    await p.uncheck('#stBody input[data-i="1"]');
    await p.uncheck('#stBody input[data-i="2"]');
    await p.click('#stSave');
    await saved();
    assert.equal(row.conteudo.transactions.at(-2).reimbDone, true);
    assert.equal(row.conteudo.transactions.at(-1).reimbFor, row.conteudo.transactions.at(-2).id);
    assert.deepEqual(await balances(), [165, 20, 50]);
    await p.evaluate(() => deleteTransaction(appState.transactions.at(-1).id));
    assert.equal(await p.evaluate(() => appState.transactions.at(-1).reimbDone), false);
    await p.evaluate(() => undoDelete());
    assert.equal(await p.evaluate(() => appState.transactions.at(-2).reimbDone), true);
    await statement(
      'credito.ofx',
      'application/octet-stream',
      Buffer.from('<OFX><STMTTRN><DTPOSTED>20250202<TRNAMT>19.90<NAME>Refund<MEMO>Cafeteria</STMTTRN></OFX>')
    );
    assert.equal(await p.inputValue('#stBody select'), 'Reembolsos');
    assert.equal(await p.locator('#stBody input:checked').count(), 0);
    await p.click('#stmtModal header button');
    await statement(
      'teste.ofx',
      'application/octet-stream',
      Buffer.from('<OFX><STMTTRN><DTPOSTED>20250201<TRNAMT>-19.90<FITID>1<MEMO>Café</STMTTRN></OFX>')
    );
    assert.equal(await p.locator('#stBody input:checked').count(), 0);
    await p.click('#stmtModal header button');
    if (engine === 'chromium') {
      await p.evaluate(() => exportPDF());
      const file = p.waitForEvent('download', { timeout: 14000 });
      await p.click('#pvDl');
      const bytes = fs.readFileSync(await (await file).path());
      assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
      await p.click('#pvX');
    }
    const printer = await pw.chromium.launch({ channel: 'chrome' });
    const doc = await printer.newPage();
    await doc.setContent(
      '<p>03/02/2025 Padaria -1234,50</p><p>04/02/2025 Estorno de compra no debito 19,90</p>'
    );
    const pdf = await doc.pdf();
    await printer.close();
    await statement('teste.pdf', 'application/pdf', pdf);
    assert.equal(await p.locator('#stBody tr').count(), 2);
    assert.equal(await p.inputValue('#stBody tr:nth-child(2) select'), 'Reembolsos');
    assert.match(await p.locator('#stBody').innerText(), /1\.234,50/);
    await p.click('#stmtModal header button');
    await tab('settings');
    assert.equal(await p.locator('.nf-bell:visible').count(), 1);
    await p.click('.nf-bell:visible');
    await p.click('#nfPanel [data-a="cfg"]');
    assert.equal(await p.locator('.prefs-menu [aria-current]').getAttribute('data-page'), 'avisos');
    const daily = p.locator('.toggle').filter({ hasText: 'Lembrete diário' }).locator('input');
    await daily.check();
    await p.selectOption('.prefs-card select', '17');
    assert.equal(await p.evaluate(() => ffNfPrefs().dailyHour), 17);
    await daily.uncheck();
    await p.fill('.prefs-search input', 'aparencia');
    assert.equal(await p.locator('.prefs-menu button:visible').count(), 1);
    await p.press('.prefs-search input', 'Enter');
    await p.click('[data-mode-key=dark]');
    await p.click('[data-swatch=mono]');
    assert.equal(await p.getAttribute('html', 'data-theme'), 'dark');
    await p.click('[data-mode-key=light]');
    await p.click('[data-swatch=graphite]');
    assert.equal(await p.getAttribute('html', 'data-theme'), 'light');
    await p.click('[data-swatch=mint]');
    await p.locator('.prefs-row.toggle input').check();
    await p.click('.prefs-menu [data-page=geral]');
    await p.selectOption('select[onchange*="startTab"]', 'history');
    await p.selectOption('select[onchange*="startPeriod"]', 'all');
    await saved();
    assert.equal(row.conteudo.settings.noAnim, true);
    assert.equal(row.conteudo.settings.accent, 'mint');
    await p.reload();
    await p.waitForFunction(() => window.nexusReady);
    assert.equal(await p.getAttribute('html', 'data-theme'), 'light');
    assert.equal(await p.getAttribute('html', 'data-accent'), 'mint');
    await p.waitForSelector('#tab-history', { state: 'visible' });
    assert.equal(await p.inputValue('#filterMonth'), 'all');
    await tab('settings');
    for (const page of ['geral', 'visual', 'pers', 'avisos', 'seg', 'dados']) {
      await p.click('.prefs-menu [data-page=' + page + ']');
      assert.ok((await p.locator('.prefs-card').count()) > 0, page);
      assert.ok(await p.evaluate(() => document.querySelector('main').scrollWidth <= innerWidth + 1), page);
    }
    await tab('analysis');
    for (const section of ['evo', 'pad', 'cat', 'cmp', 'ov']) {
      await p.click('#ffAn .an-seg [data-v=' + section + ']');
      await p.waitForFunction((v) => document.getElementById('tab-analysis').dataset.v === v, section);
      if (section === 'evo') {
        const bars = p.locator('.an-chart svg').first().locator('rect[data-t]');
        assert.equal(await bars.count(), 12);
        await bars.first().focus();
        await p.keyboard.press('End');
        assert.equal(await bars.last().getAttribute('tabindex'), '0');
        assert.equal(await p.locator('#anTip').textContent(), await bars.last().getAttribute('data-t'));
      }
    }
    await tab('dashboard');

    const pending = { started: Promise.withResolvers(), release: Promise.withResolvers() };
    gate = pending;
    const rename = (name) =>
      p.evaluate((name) => {
        appState.settings.name = name;
        saveData();
      }, name);
    await rename('A');
    await Promise.race([pending.started.promise, p.waitForTimeout(4000)]);
    try {
      assert.equal(gate, null);
      await rename('B');
    } finally {
      pending.release.resolve();
    }
    await saved();
    assert.equal(row.conteudo.settings.name, 'B');
    await p.context().setOffline(true);
    const before = writes;
    await p.evaluate(() => {
      appState.settings.name = 'Offline';
      saveData();
    });
    await p.waitForTimeout(490);
    assert.equal(writes, before);
    await p.context().setOffline(false);
    await saved();
    assert.equal(row.conteudo.settings.name, 'Offline');
    conflict = true;
    await p.evaluate(() => {
      appState.settings.name = 'Conflito';
      saveData();
    });
    await p.click('#nxFetch');
    await saved();
    assert.equal(await p.evaluate(() => appState.settings.name), 'Offline');
    assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    await p.reload();
    await p.waitForFunction(() => window.nexusReady);
    // A conta B recebeu o estorno de 19,90 após a compra.
    assert.deepEqual(await balances(), [165, 20, 50]);
    assert.equal(await p.evaluate(() => appState.transactions.filter((t) => t.reimbFor).length), 1);
    assert.equal(await p.evaluate(() => appState.transactions.find((t) => t.reimbAmt)?.reimbDone), true);
    for (const id of [
      'dashboard',
      'incomes',
      'expenses',
      'history',
      'analysis',
      'accounts',
      'piggybanks',
      'settings',
      'obs',
      'reimb',
      'fxnw',
      'fxcr'
    ]) {
      await tab(id);
      await p.locator('#tab-' + id).waitFor({ state: 'visible' });
      await p.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      );
      assert.ok(await p.evaluate(() => document.querySelector('main').scrollWidth <= innerWidth + 1), id);
      if (id === 'fxnw') {
        const wealth = p.locator('#nb-fxnw');
        const views = wealth.locator('.ff-sub button');
        const goal = wealth.locator('#fxGo');
        const saveGoal = wealth.getByRole('button', { name: 'Salvar meta' });
        await goal.fill('1.234,56');
        await wealth.locator('#nwChart button').first().click();
        assert.equal(await goal.inputValue(), '1.234,56');
        await saveGoal.click();
        await goal.fill('inválido');
        await saveGoal.click();
        const target = () => p.evaluate(() => appState.pro.fx.goal);
        assert.equal(await target(), 1234.56);
        for (const confirm of [false, true]) {
          await wealth.locator('.nw-remove').click();
          await p.locator('.ffd-b[data-k="' + Number(confirm) + '"]').click();
          assert.equal(await target(), confirm ? 0 : 1234.56);
        }
        await views.last().click();
        assert.ok(await wealth.locator('#fxAn').isVisible());
        assert.ok(await wealth.locator('#fxDb').isVisible());
        assert.ok(await wealth.locator('#fxGo').isHidden());
        await wealth.locator('#fxDn').fill('Exemplo');
        await wealth.locator('#fxDb').fill('120,10');
        const addDebt = wealth.getByRole('button', { name: 'Adicionar dívida' });
        for (const field of ['#fxDr', '#fxDp']) {
          await wealth.locator(field).fill('-1');
          await addDebt.click();
          assert.equal(await p.evaluate(() => appState.pro.fx.debts.length), 0);
          await wealth.locator(field).fill('');
        }
        await addDebt.click();
        assert.equal(await p.evaluate(() => appState.pro.fx.debts[0].balance), 120.1);
        await wealth.locator('#fxAn').fill('A'.repeat(40));
        await wealth.locator('#fxAv').fill('123.456,78');
        await wealth.getByRole('button', { name: 'Adicionar bem' }).click();
        assert.equal(await p.evaluate(() => appState.pro.fx.assets[0].value), 123456.78);
        assert.ok(
          await wealth
            .locator('.fx-g2 .fx-wrap')
            .evaluateAll(
              (tables) =>
                tables.length === 2 && tables.every((table) => table.scrollWidth <= table.clientWidth + 1)
            )
        );
        await views.first().click();
        assert.ok(await wealth.locator('#fxGo').isVisible());
        assert.ok(await wealth.locator('#fxDb').isHidden());
      }
      const globalPeriod = ['dashboard', 'incomes', 'expenses', 'history', 'accounts'].includes(id);
      assert.equal(await p.isVisible('#ffFilterRow'), globalPeriod, 'Período em ' + id);
      const missing = await p.locator('#tab-' + id).evaluate((root) => {
        const issues = new Set();
        for (const el of root.querySelectorAll('[onclick],[oninput],[onchange],[onsubmit]')) {
          if (!el.getClientRects().length) continue;
          for (const attr of ['onclick', 'oninput', 'onchange', 'onsubmit']) {
            const code = el.getAttribute(attr);
            if (!code) continue;
            if (typeof el[attr] !== 'function') issues.add(attr);
            const call = code.trim().match(/^(?:return\s+)?([a-zA-Z_$][\w$]*)\s*\(/);
            if (call && call[1] !== 'if' && typeof window[call[1]] !== 'function') issues.add(call[1]);
          }
        }
        return [...issues];
      });
      assert.deepEqual(missing, [], id + ' · ações indisponíveis: ' + missing.join(', '));
    }
    const themes = await p.evaluate(() => {
      const root = document.documentElement;
      const results = [];
      for (const theme of ['light', 'dark', 'system']) {
        for (const accent of [
          'blue',
          'green',
          'purple',
          'pink',
          'orange',
          'mint',
          'neon',
          'mono',
          'graphite',
          'laranja'
        ]) {
          const settings = { theme, accent };
          window.__applyTheme(settings);
          results.push([
            theme,
            accent,
            root.dataset.theme,
            root.dataset.accent,
            settings.theme,
            getComputedStyle(root).getPropertyValue('--g5').trim()
          ]);
        }
      }
      window.__applyTheme(appState.settings);
      return results;
    });
    for (const [theme, accent, actual, color, savedTheme, primary] of themes) {
      assert.ok(['light', 'dark'].includes(actual));
      if (theme !== 'system') assert.equal(actual, theme);
      assert.equal(color, accent);
      assert.equal(savedTheme, theme);
      assert.ok(primary);
    }
    assert.deepEqual(errors, []);
  });

test('Retomada de sessão, dois aparelhos e conflito de versões', async (t) => {
  const server = http.createServer(serve);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const site = 'http://127.0.0.1:' + server.address().port + '/';
  const chrome = await pw.chromium.launch({ channel: 'chrome' });
  t.after(() => chrome.close());
  const webkit = await pw.webkit.launch();
  t.after(() => webkit.close());
  let row = {
    atualizado_em: '2026-01-01T00:00:00Z',
    conteudo: {
      settings: { name: 'Teste' },
      transactions: [],
      accounts: [],
      piggyLogs: [],
      piggybanks: [
        { id: 'g', name: 'Reserva', amount: 40, target: 100 },
        { id: 'free', name: 'Livre', amount: 35, target: 0 },
        { id: 'done', name: 'Concluído', amount: 30, target: 20 }
      ]
    }
  };
  let writes = 0,
    logins = 0;
  async function device(browser, width) {
    const context = await browser.newContext({ viewport: { width, height: 820 }, hasTouch: width < 600 });
    context.setDefaultTimeout(5000);
    await context.route('**/*', async (route) => {
      const request = route.request(),
        url = new URL(request.url());
      if (request.url().startsWith(site)) return route.continue();
      if (url.pathname === '/auth/v1/token') {
        logins++;
        return route.fulfill({
          json: {
            access_token: 'mock',
            refresh_token: 'mock',
            expires_in: 3600,
            token_type: 'bearer',
            user: { id: 'demo', email: 'demo@example.invalid' }
          }
        });
      }
      if (url.pathname !== '/rest/v1/dados') return route.abort();
      if (request.method() === 'GET') return route.fulfill({ json: [row] });
      assert.equal(request.method(), 'PATCH');
      if (url.searchParams.get('atualizado_em') !== 'eq.' + row.atualizado_em)
        return route.fulfill({ json: [] });
      row = request.postDataJSON();
      writes++;
      return route.fulfill({ json: [{ atualizado_em: row.atualizado_em }] });
    });
    return context;
  }
  async function open(context, login) {
    const p = await context.newPage();
    await p.goto(site);
    if (login) {
      await p.fill('#nvEmail', 'demo@example.invalid');
      await p.fill('#nvPass', 'test-only');
      await p.press('#nvPass', 'Enter');
    }
    await p.waitForFunction(() => window.nexusReady);
    return p;
  }
  const edit = (p, name) =>
    p.evaluate((name) => {
      appState.piggybanks[0].name = name;
      saveData();
    }, name);
  const desktop = await device(chrome, 1366);
  const mobile = await device(webkit, 390);
  const a = await open(desktop, true);
  const first = await open(mobile, true);
  await first.close();
  const b = await open(mobile, false);
  assert.equal(logins, 2);
  assert.equal(await b.locator('.nx-dial strong').innerText(), '50%');
  assert.match(await b.locator('.nx-saved b').innerText(), /105,00/);
  await b.click('.nx-open-goals');
  assert.match(await b.locator('.pg-hero .s').innerText(), /50%/);
  assert.equal(await b.locator('.pg-card').nth(1).locator('.pg-chip').count(), 0);
  await b.evaluate(() => switchTab('dashboard'));
  await edit(a, 'Viagem');
  await a.waitForFunction(() => !__nvInfo().dirty);
  await b.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await b.waitForFunction(() => document.querySelector('.nx-goal-title strong')?.textContent === 'Viagem');
  await b.setViewportSize({ width: 844, height: 390 });
  await b.evaluate(() => switchTab('accounts'));
  await b.waitForSelector('.ac-hero');
  assert.ok(await b.locator('#ffTop .nx-quick-wide').isVisible());
  assert.ok(await b.locator('#bottomNav').isHidden());
  await b.click('#ffTop .nx-quick-wide');
  await b.waitForSelector('#txEditModal');
  await b.keyboard.press('Escape');
  assert.ok(await b.evaluate(() => document.querySelector('main').scrollWidth <= innerWidth + 1));
  await mobile.setOffline(true);
  await edit(b, 'Edição sem rede');
  await b.waitForFunction(() => document.querySelector('#nxSync').dataset.kind === 'err');
  await edit(a, 'Versão do computador');
  await a.waitForFunction(() => !__nvInfo().dirty);
  await mobile.setOffline(false);
  await b.waitForSelector('#nxStay');
  assert.equal(writes, 2);
  assert.equal(row.conteudo.piggybanks[0].name, 'Versão do computador');
  assert.equal(await b.evaluate(() => appState.piggybanks[0].name), 'Edição sem rede');
  await b.click('#nxFetch');
  await b.waitForFunction(() => !__nvInfo().dirty);
  assert.equal(await b.evaluate(() => appState.piggybanks[0].name), 'Versão do computador');
});

for (const engine of ['chromium', 'webkit']) {
  test('Período e ciclo de contas, lançamentos e metas · ' + engine, async (t) => {
    const server = http.createServer(serve);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    t.after(() => server.close());
    const site = 'http://127.0.0.1:' + server.address().port + '/';
    const mobile = engine === 'webkit';
    const browser = await pw[engine].launch(mobile ? {} : { channel: 'chrome' });
    t.after(() => browser.close());
    const p = await browser.newPage({
      hasTouch: mobile,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 }
    });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (e) => {
      if (e.type() === 'error' && !e.text().includes('Failed to load resource')) errors.push(e.text());
    });
    let row = {
      atualizado_em: '2026-01-01T00:00:00Z',
      conteudo: { transactions: [], accounts: [], piggybanks: [], piggyLogs: [], settings: { name: 'Teste' } }
    };
    await p.route('**/*', async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.url().startsWith(site)) return route.continue();
      if (url.pathname === '/auth/v1/token')
        return route.fulfill({
          json: {
            access_token: 'mock',
            refresh_token: 'mock',
            token_type: 'bearer',
            expires_in: 3600,
            user: { id: 'demo', email: 'demo@example.invalid' }
          }
        });
      if (url.pathname !== '/rest/v1/dados') return route.abort();
      if (req.method() === 'GET') return route.fulfill({ json: [row] });
      assert.equal(req.method(), 'PATCH');
      assert.equal(url.searchParams.get('atualizado_em'), 'eq.' + row.atualizado_em);
      row = req.postDataJSON();
      return route.fulfill({ json: [{ atualizado_em: row.atualizado_em }] });
    });
    await p.goto(site);
    await p.fill('#nvEmail', 'demo@example.invalid');
    await p.fill('#nvPass', 'test-only');
    await p.press('#nvPass', 'Enter');
    await p.waitForFunction(() => window.nexusReady);
    const tab = (id) => p.evaluate((id) => switchTab(id), id);
    const persisted = async () => {
      await p.waitForFunction(() => !__nvInfo().dirty);
      await p.reload();
      await p.waitForFunction(() => window.nexusReady);
    };
    const confirm = () => p.click('.ffd-b[data-k="1"]');
    const year = await p.inputValue('#filterYear');
    await p.selectOption('#filterYear', { index: 0 });
    await p.selectOption('#filterYear', year);
    await p.click('#nxPeriod');
    await p.keyboard.press('Escape');
    await p.locator('#monthBar').waitFor({ state: 'hidden' });
    await p.click('#nxPeriod');
    assert.equal(await p.locator('#monthBar button:visible').count(), 13);
    await p.click('#monthBar [data-m="1"]');
    assert.equal(await p.inputValue('#filterMonth'), '1');
    await p.click('#ffFilterRow .sk-arr:last-child');
    assert.equal(await p.inputValue('#filterMonth'), '2');
    await p.click('#ffFilterRow .sk-arr:first-of-type');
    assert.equal(await p.inputValue('#filterMonth'), '1');
    await p.click('#nxPeriod');
    await p.click('#monthBar [data-m="all"]');
    await p.click('.nx-accounts .tl button');
    await p.fill('#acName', 'Banco inicial');
    await p.fill('#acInit', '120,25');
    await p.click('button[onclick="addAccount()"]');
    assert.equal(await p.evaluate(() => accBalance(appState.accounts[0])), 120.25);
    await p.click('.ac-card button[aria-label="Editar conta"]');
    await p.fill('#eaName', 'Banco final');
    await p.click('#txEditModal form button:last-child');
    await persisted();
    assert.equal(await p.evaluate(() => appState.accounts[0].name), 'Banco final');
    await tab('expenses');
    if (!(await p.isVisible('#expAmount'))) await p.click('#tab-expenses .vf-card > div:first-child');
    if (mobile) {
      const toggle = p.locator('#tab-expenses .vf-card > div:first-child');
      await toggle.press('Enter');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      await toggle.press('Space');
      assert.ok(await p.isVisible('#expDesc'));
    }
    await p.fill('#expDesc', 'Mercado');
    await p.fill('#expTags', 'compras, essencial');
    await p.fill('#expAmount', '25.25');
    await p.selectOption('#expAccount', { index: 1 });
    await p.click('#expenseForm button[type=submit]');
    assert.equal(await p.evaluate(() => accBalance(appState.accounts[0])), 95);
    await p.waitForFunction(() => document.querySelector('#vsET').innerText.includes('25,25'));
    assert.equal(await p.locator('#tab-expenses .vs-s:visible').count(), 0);
    assert.match(await p.innerText('#expenseCountBadge'), /1 Registro/);
    await tab('history');
    await p.fill('#histSearch', 'inexistente');
    assert.match(await p.innerText('#vsHE'), /25,25/);
    assert.ok(!(await p.innerText('#historyTableBody')).includes('Mercado'));
    await p.selectOption('#histTagFilter', { index: 1 });
    assert.match(await p.innerText('#historyTableBody'), /Nenhum registro/);
    const tagOption = await p.locator('#histTagFilter option').nth(1).elementHandle();
    await p.fill('#histSearch', '  MÉRC  ');
    assert.ok(await tagOption.evaluate((option) => option.isConnected && option.selected));
    assert.match(await p.innerText('#historyTableBody'), /Mercado/);
    const matchingRow = await p.locator('#historyTableBody tr[data-tx-id]').first().elementHandle();
    await p.fill('#histSearch', 'Merc');
    assert.ok(await matchingRow.evaluate((tr) => tr.isConnected), 'Busca equivalente deve preservar a linha');
    await matchingRow.evaluate((tr) => {
      const cell = tr.cells[1];
      for (const [type, x] of [
        ['touchstart', 250],
        ['touchmove', 20],
        ['touchcancel', 20]
      ]) {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'touches', { value: [{ clientX: x, clientY: 30 }] });
        cell.dispatchEvent(event);
      }
    });
    assert.ok(await matchingRow.evaluate((tr) => tr.isConnected && !tr.classList.contains('sw')));
    assert.equal(await p.evaluate(() => accBalance(appState.accounts[0])), 95);
    await p.selectOption('#histCatFilter', { index: 1 });
    assert.ok((await p.innerText('#historyTableBody')).includes('Mercado'));
    await p.fill('#histSearch', '');
    await p.selectOption('#histTagFilter', 'all');
    await p.selectOption('#histCatFilter', 'all');
    await tab('obs');
    await p.fill('#obsTxt', 'Conferir recibo');
    await p.click('.hx-editor [onclick="ffNoteAdd()"]');
    await p.click('#tab-obs button[onclick^="ffNoteDone"]');
    await p.locator('#tab-obs button[onclick^="ffNoteTab"]').nth(1).click();
    assert.ok((await p.innerText('#tab-obs')).includes('Conferir recibo'));
    await p.click('#tab-obs button[onclick^="ffNoteDel"]');
    await tab('reimb');
    await p.fill('#rbVal', '40%');
    await p.click('.hx-editor [onclick="ffRbAdd()"]');
    assert.ok((await p.innerText('#tab-reimb')).includes('10,10'));
    await p.click('#tab-reimb button[onclick^="ffRbDel"]');
    assert.equal(await p.evaluate(() => accBalance(appState.accounts[0])), 95);
    await tab('history');
    await p.click('#historyTableBody button[data-tx-action="edit"]');
    await p.fill('#teDesc', 'Compra revisada');
    await p.fill('#teAmount', '20.25');
    await p.click('#txEditModal form button:last-child');
    assert.equal(await p.evaluate(() => accBalance(appState.accounts[0])), 100);
    await p.click('.vc-seg [data-v=income]');
    assert.ok(!(await p.innerText('#historyTableBody')).includes('Compra revisada'));
    await p.click('.vc-seg [data-v=expense]');
    assert.ok((await p.innerText('#historyTableBody')).includes('Compra revisada'));
    await p.click('#historyTableBody button[data-tx-action="delete"]');
    assert.equal(await p.evaluate(() => accBalance(appState.accounts[0])), 120.25);
    await tab('piggybanks');
    await p.click('.pg-new');
    assert.equal(await p.locator('#tab-piggybanks > *').count(), 1);
    await p.evaluate(() => document.activeElement.blur());
    for (const key of ['2', 'Alt+3', 'n', 'Control+k']) await p.keyboard.press(key);
    assert.ok(await p.isVisible('#tab-piggybanks'));
    assert.equal(await p.locator('#txEditModal, #ffSearchOv').count(), 0);
    await p.fill('#piggyName', 'Fundo');
    await p.fill('#piggyInitial', '50');
    await p.click('#piggyForm button[type=submit]');
    assert.equal(await p.locator('#nb-pig2 .pg-hero').count(), 0);
    await p.click('#nb-pig2 .nb-tabs button:nth-child(2)');
    assert.ok(await p.isVisible('.pg-hero'));
    await p.click('#nb-pig2 .nb-tabs button:nth-child(3)');
    await p.waitForSelector('#nb-pig2 .pg-ev');
    await p.click('#nb-pig2 .nb-tabs button:first-child');
    await p.click('.pg-act button[aria-label="Editar"]');
    await p.fill('#piggyName', 'Reserva');
    await p.fill('#piggyTarget', '200');
    await p.click('#piggyForm button[type=submit]');
    // A sessão atravessa a virada de ano sem recarregar o app.
    await p.clock.setFixedTime(new Date(2031, 11, 31, 12));
    for (const [type, amount] of [
      ['deposit', 20],
      ['withdraw', 5]
    ]) {
      await p.click('.pg-act .p');
      await p.selectOption('#piggyTxType', type);
      await p.fill('#piggyTxAmount', String(amount));
      if (type === 'withdraw') await p.clock.setFixedTime(new Date(2032, 0, 1, 12));
      await p.click('#piggyTxForm button[type=submit]');
      assert.equal(
        await p.evaluate(() => appState.piggyLogs.at(-1).date),
        type === 'deposit' ? '2031-12-31' : '2032-01-01'
      );
    }
    await persisted();
    assert.deepEqual(
      await p.evaluate(() => {
        const g = appState.piggybanks[0];
        return [g.name, g.amount, g.target];
      }),
      ['Reserva', 65, 200]
    );
    await tab('piggybanks');
    await p.click('.pg-act button[aria-label="Histórico"]');
    await p.waitForSelector('#piggyHistModal');
    await p.keyboard.press('Escape');
    await p.click('.pg-act button[aria-label="Excluir"]');
    await confirm();
    await tab('accounts');
    await p.click('.ac-card button[aria-label="Excluir conta"]');
    await confirm();
    await persisted();
    assert.deepEqual(
      await p.evaluate(() => [
        appState.transactions.length,
        appState.accounts.length,
        appState.piggybanks.length
      ]),
      [0, 0, 0]
    );
    assert.deepEqual(errors, []);
  });
}
