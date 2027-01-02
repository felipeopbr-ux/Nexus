const pw = require('playwright'),
  fs = require('fs'),
  root = __dirname + '/../';
const server = require('http')
  .createServer((req, res) => {
    const f = req.url.split('?')[0].slice(1) || 'index.html';
    if (
      !/^(?:index\.html|[a-z0-9-]+\.(?:js|css|png|webmanifest)|assets\/[a-z0-9-]+(?:\.[a-z0-9]+)+)$/.test(
        f
      ) ||
      !fs.existsSync(root + f)
    ) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      'Content-Type',
      { js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', html: 'text/html', png: 'image/png' }[
        f.split('.').pop()
      ] || 'application/json'
    );
    res.end(fs.readFileSync(root + f));
  })
  .listen(0, '127.0.0.1');
(async () => {
  for (let engine of ['chromium']) {
    let b = await pw[engine].launch(engine === 'webkit' ? {} : { channel: 'chrome' }),
      p = await b.newPage({
        hasTouch: engine === 'webkit',
        viewport: { width: engine === 'webkit' ? 320 : 1300, height: 650 }
      });
    let row = {
        conteudo: {
          transactions: ['income', 'expense'].map((type, i) => ({
            type,
            id: 't' + i,
            date: '2026-12-01',
            amount: i ? 53 : 120,
            desc: 'Exemplo',
            category: 'Outros',
            account: 'a0'
          })),
          settings: { name: 'Teste' },
          accounts: ['Mercado Pago', 'Nubank (Cofrinho)', 'Nubank'].map((name, i) => ({
            name,
            id: 'a' + i,
            color: i ? '#8700cb' : '#00b9ec',
            initial: [1234, 452, 35][i]
          })),
          piggybanks: [],
          piggyLogs: []
        },
        atualizado_em: '2026-12-01T12:00:00Z'
      },
      writes = 0;
    p.on('pageerror', (e) => {
      throw e;
    });
    await p.route('https://**/*', (r) => {
      let q = r.request(),
        u = q.url();
      if (u.includes('/auth/v1/token'))
        return r.fulfill({
          json: {
            access_token: 'test',
            refresh_token: 'test',
            token_type: 'bearer',
            expires_in: 3600,
            user: { id: 'test', email: 'test@example.com' }
          }
        });
      if (u.includes('/rest/v1/dados')) {
        if (q.method() === 'GET') return r.fulfill({ json: [row] });
        writes++;
        row = q.postDataJSON();
        return r.fulfill({ json: [{ atualizado_em: row.atualizado_em }] });
      }
      return r.abort();
    });
    await p.addInitScript(() => {
      window.changes = { nav: 0, panel: 0 };
      new MutationObserver((batch) => {
        for (let m of batch) {
          if (m.target.id === 'ffTop') changes.nav++;
          if (m.target.id === 'ffD') changes.panel++;
        }
      }).observe(document, { childList: true, subtree: true });
    });
    p.setDefaultTimeout(2700);
    await p.goto('http://127.0.0.1:' + server.address().port + '/');
    await p.waitForTimeout(450);
    await p.fill('#nvEmail', 'demo@example.invalid');
    await p.fill('#nvPass', 'test-only');
    await p.press('#nvPass', 'Enter');
    await p.waitForFunction(() => window.nexusReady, null, { timeout: 3500 });
    await p.waitForTimeout(1900);
    console.log(
      'load',
      await p.evaluate(() => ({
        ...changes,
        bytes: [
          ...performance.getEntriesByType('navigation'),
          ...performance.getEntriesByType('resource')
        ].reduce((n, r) => n + r.decodedBodySize, 0)
      }))
    );
    console.log(
      'refresh',
      await p.evaluate(async () => {
        const tx = appState.transactions;
        appState.transactions = Array.from({ length: 1500 }, (_, i) => ({
          ...tx[i % 2],
          date: localToday(),
          id: String(i)
        }));
        window.ffRefRender();
        await new Promise((r) => setTimeout(r, 300));
        changes.nav = changes.panel = 0;
        let times = [];
        for (let j = 0; j < 5; j++) {
          let start = performance.now();
          for (let k = 0; k < 20; k++) window.ffRefRender();
          times.push(performance.now() - start);
        }
        await new Promise((r) => setTimeout(r, 200));
        return { ...changes, median: times.sort((a, b) => a - b)[2] };
      })
    );
    // Mede o fluxo de atualização completo, com as tabelas de outras abas ocultas.
    console.log(
      'dashboard',
      await p.evaluate(() => {
        appState.piggybanks = Array.from({ length: 15 }, (_, i) => ({
          id: 'g' + i,
          name: 'Meta ' + i,
          amount: 50,
          target: 500
        }));
        window.updateDashboard();
        const times = [];
        for (let j = 0; j < 5; j++) {
          const start = performance.now();
          for (let k = 0; k < 5; k++) window.updateDashboard();
          times.push(performance.now() - start);
        }
        return { medianMsPerFive: times.sort((a, b) => a - b)[2] };
      })
    );
    console.log(
      'history',
      await p.evaluate(() => {
        const search = document.getElementById('histSearch');
        const table = document.getElementById('historyTableBody');
        const samples = [];
        for (const term of ['', 'ex', 'exem', 'exemplo', 'EXEMPLO']) {
          search.value = term;
          const start = performance.now();
          renderHistoryTable();
          samples.push(performance.now() - start);
          if (table.rows.length !== 1500)
            throw Error('Quantidade de linhas inesperada: ' + table.rows.length);
        }
        const sorted = samples.slice(1).sort((a, b) => a - b);
        switchTab('accounts');
        if (table.rows.length) throw Error('Tabela oculta não foi liberada');
        switchTab('history');
        if (table.rows.length !== 1500 || search.value !== 'EXEMPLO')
          throw Error('Falha ao restaurar histórico');
        return { firstRenderMs: samples[0], repeatMedianMs: (sorted[1] + sorted[2]) / 2 };
      })
    );
    console.log(
      'accounts',
      await p.evaluate(() => {
        const date = localToday();
        appState.accounts = Array.from({ length: 30 }, (_, i) => ({
          id: 'a' + i,
          initial: 100,
          name: 'Banco ' + i,
          color: '#348ace'
        }));
        const seed = appState.transactions.slice(0, 2);
        appState.transactions = Array.from({ length: 10000 }, (_, i) => ({
          ...seed[i % 2],
          id: 't' + i,
          date,
          account: 'a' + (i % 30)
        }));
        appState.transfers = Array.from({ length: 1000 }, (_, i) => ({
          id: 'x' + i,
          date,
          amount: 1.25,
          from: 'a' + (i % 30),
          to: 'a' + ((i + 1) % 30)
        }));
        switchTab('accounts');
        // Inclui o custo de layout em ambas as medições, sem aguardar a pintura.
        const layout = () => document.getElementById('accBody').getBoundingClientRect();
        layout();
        const samples = [];
        for (let i = 0; i < 9; i++) {
          const start = performance.now();
          renderAccounts();
          layout();
          samples.push(performance.now() - start);
        }
        if (document.querySelectorAll('#accBody .ac-name button').length !== 30)
          throw Error('Contas ausentes');
        const switches = [];
        for (let i = 1; i <= 9; i++) {
          const button = document.querySelectorAll('#accBody .ac-switch button')[i];
          const start = performance.now();
          button.click();
          layout();
          switches.push(performance.now() - start);
          if (window._accSel !== 'a' + i) throw Error('Extrato incorreto');
        }
        return {
          renderMedianMs: samples.sort((a, b) => a - b)[4],
          switchMedianMs: switches.sort((a, b) => a - b)[4]
        };
      })
    );
    if (process.argv.includes('--stress')) {
      const session = await p.context().newCDPSession(p);
      await session.send('Runtime.enable');
      await p.evaluate(() => {
        appState.accounts = appState.accounts.slice(0, 3);
        appState.transfers = [];
        appState.transactions.forEach((t, i) => {
          t.type = i % 3 === 0 ? 'income' : 'expense';
          t.amount = ((i * 53) % 401) + 1;
          t.category = 'Teste ' + (i % 8);
        });
        appState.piggyLogs = appState.transactions.slice(0, 3000).map((t, i) => ({
          date: t.date,
          type: i % 3 ? 'deposit' : 'withdraw',
          amount: t.amount,
          piggyId: 'g' + (i % 15),
          id: 'l' + i
        }));
        switchTab('analysis');
      });
      await p.waitForSelector('#ffAnBody');
      console.log(
        'analysis',
        await p.evaluate(() => {
          function time(fn) {
            const samples = [];
            for (let i = 0; i < 9; i++) {
              const start = performance.now();
              fn();
              samples.push(performance.now() - start);
            }
            return samples.sort((a, b) => a - b)[4];
          }
          const overview = time(() => document.querySelector('#ffAn [data-v=ov]').click());
          switchTab('piggybanks');
          const savings = time(() => ffPg('view', 'evo'));
          return { overview, savings };
        })
      );
      for (let cycle = 0; cycle < 3; cycle++) {
        for (let i = 0; i < 10; i++) {
          await p.evaluate(() => switchTab('analysis'));
          await p.evaluate(() => {
            switchTab('piggybanks');
            ffPg('view', 'evo');
          });
        }
        await p.waitForTimeout(400);
        await session.send('HeapProfiler.collectGarbage');
        const heap = await session.send('Runtime.getHeapUsage');
        const dom = await session.send('Memory.getDOMCounters');
        console.log((cycle + 1) * 10, { heapMB: +(heap.usedSize / 1048576).toFixed(2), ...dom });
      }
      await session.detach();
    }
    await b.close();
  }
  server.close();
})().catch((e) => {
  console.log(e.message);
  process.exit(1);
});
