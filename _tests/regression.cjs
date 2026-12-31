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
    await p.fill('#nvEmail', 'demo@example.invalid');
    await p.fill('#nvPass', 'test-only');
    await p.press('#nvPass', 'Enter');
    await p.waitForFunction(() => window.nexusReady);
    const tab = (id) => p.evaluate((id) => switchTab(id), id);
    const saved = () => p.waitForFunction(() => !__nvInfo().dirty);
    assert.equal(reads, 1);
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
    await doc.setContent('<p>03/02/2025 Padaria -1234,50</p>');
    const pdf = await doc.pdf();
    await printer.close();
    await statement('teste.pdf', 'application/pdf', pdf);
    assert.equal(await p.locator('#stBody tr').count(), 1);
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
    assert.deepEqual(await balances(), [165, 0.1, 50]);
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
