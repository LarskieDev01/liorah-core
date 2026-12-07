#!/usr/bin/env node
/* LIORAH Research Studio — automated UAT and browser tests (Playwright, Chromium).
   Drives the real UI. Serves website/ on 127.0.0.1 and maps test./uat./prod hostnames to it,
   so each environment is a separate origin with separate storage, as in deployment.
   Usage: node tests/studio/studio-uat.js [--json results.json]
   Remote mode (deployed, protected hosts): set STUDIO_PRIMARY=UAT (or TEST/PROD) and, per environment,
   STUDIO_URL_<ENV>=https://host/ and BYPASS_<ENV>=<Vercel automation bypass secret>. Secrets are sent only
   as request headers to their own host and are never printed.
   Requires: playwright@1.63.0, axe-core@4.10.3. Scenarios 1–2 (authentication) need the
   deployed site and are covered by tests/studio/remote-smoke.js. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const SITE = path.resolve(__dirname, '../../website');
const jsonIdx = process.argv.indexOf('--json');
const JSON_OUT = jsonIdx > -1 ? process.argv[jsonIdx + 1] : null;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };
// Same response headers (CSP etc.) as Vercel applies from website/vercel.json.
const HEADERS = JSON.parse(fs.readFileSync(path.join(SITE, 'vercel.json'), 'utf8')).headers[0].headers.map((h) => [h.key, h.value]);
const server = http.createServer((req, res) => {
  HEADERS.forEach(([k, v]) => res.setHeader(k, v));
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(SITE, url === '/' ? 'index.html' : url);
  if (!file.startsWith(SITE) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const results = [];
const uat = {};
function record(name, ok, info, uatNo) {
  results.push({ name, ok, info: info || '' });
  if (uatNo) uat[uatNo] = uat[uatNo] === 'FAIL' || !ok ? 'FAIL' : 'PASS';
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${uatNo ? `[UAT-${uatNo}] ` : ''}${name}${info ? '  — ' + info : ''}`);
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const REMOTE = !!process.env.STUDIO_PRIMARY;
  const PRIMARY = REMOTE ? process.env.STUDIO_PRIMARY : 'TEST';
  const OTHERS = ['TEST', 'UAT', 'PROD'].filter((e) => e !== PRIMARY && (!REMOTE || process.env['STUDIO_URL_' + e]));
  const local = { TEST: 'test.', UAT: 'uat.', PROD: '' };
  const urlOf = (E) => (REMOTE ? process.env['STUDIO_URL_' + E].replace(/\/?$/, '/') + 'lab.html' : `http://${local[E]}studio.example:${port}/lab.html`);
  const host = (e) => urlOf(e === 'test' ? PRIMARY : e === 'uat' ? OTHERS[0] : e === null ? OTHERS[1] : e);
  const bypass = {};
  if (REMOTE) for (const E of ['TEST', 'UAT', 'PROD']) if (process.env['STUDIO_URL_' + E]) bypass[new URL(process.env['STUDIO_URL_' + E]).hostname] = process.env['BYPASS_' + E];
  const newCtx = async (opts) => {
    const c = await browser.newContext(opts);
    if (REMOTE) await c.route('**/*', (route) => { const h = bypass[new URL(route.request().url()).hostname];
      route.continue(h ? { headers: Object.assign({}, route.request().headers(), { 'x-vercel-protection-bypass': h, 'x-vercel-set-bypass-cookie': 'true' }) } : undefined); });
    return c;
  };
  console.log(`Target: ${REMOTE ? 'deployed hosts' : 'local server'}; primary environment ${PRIMARY}`);
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP studio.example 127.0.0.1, MAP *.studio.example 127.0.0.1'] });
  const errors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(e.message)); };
  const sim = (page, fn, arg) => page.evaluate(fn, arg);
  const ready = (page) => page.waitForSelector('.studio[data-ready="true"]');
  const go = async (page, mod) => { await page.click(`.studio-nav a[href="#${mod}"]`); await page.waitForSelector(`#module-${mod} > *`); };
  try {
    const ctx = await newCtx({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await ctx.newPage(); watch(page);
    page.on('dialog', (d) => d.accept());
    await page.goto(host('test')); await ready(page);

    // UAT-3 clean state
    const clean = await sim(page, () => { const s = window.LiorahStudio.sim; return { env: window.LiorahStudio.env, heights: ['A', 'B', 'C'].map((n) => s.nodes[n].height), utxo: s.nodes.A.utxo.size, label: s.params.label, wallets: s.wallets.length }; });
    record('clean simulator state: height 0 on A/B/C, empty UTXO set, reference mode, 2 wallets', clean.heights.join() === '0,0,0' && clean.utxo === 0 && clean.label === 'Reference monetary mode' && clean.wallets === 2, JSON.stringify(clean), 3);
    record(`${PRIMARY} environment detected from hostname`, clean.env === PRIMARY, clean.env, 12);
    record('simulation label visible', await page.isVisible('text=SIMULATION ONLY. NO MONETARY VALUE. NOT A LIVE CRYPTOCURRENCY NETWORK.'));

    // UAT-4 mine to maturity via the Mining Lab
    await go(page, 'mining');
    await page.fill('#mine-count', '100');
    const t0 = Date.now();
    await page.click('[data-mine="batch"]');
    await page.waitForFunction(() => window.LiorahStudio.sim.nodes.A.height === 100 && !document.querySelector('[data-mine="1"]').disabled, null, { timeout: 120000 });
    record('bounded mining: 100 blocks at 8 bits through the Web Worker', true, `${Date.now() - t0} ms`);
    await go(page, 'wallets');
    const wA = await page.textContent('#module-wallets .wallet:nth-of-type(1)');
    record('mine to maturity: Wallet A spendable 50.00000000 LIRH, immature 4950.00000000 LIRH', wA.includes('Spendable (mature)50.00000000 LIRH') && wA.includes('Immature coinbase4950.00000000 LIRH'), wA.match(/Spendable \(mature\)[\d.]+ LIRH/)?.[0], 4);

    await page.click('[data-act="add-wallet"]');
    record('wallet creation: Wallet C added with a simulated identifier and zero balance', await sim(page, () => { const s = window.LiorahStudio.sim; return s.wallets.length === 3 && s.wallets[2].name === 'Wallet C' && window.LiorahSim.walletView(s.nodes.A, s.wallets[2].address).spendable === 0n; }));
    // UAT-5 send 10 LIRH A→B, pending
    await go(page, 'transactions');
    await page.fill('#tx-amount', '10'); await page.fill('#tx-fee', '0.0001');
    await page.click('#tx-form button[type=submit]');
    await page.waitForSelector('#tx-result .badge--pass');
    const pend = await sim(page, () => { const s = window.LiorahStudio.sim; return ['A', 'B', 'C'].map((n) => s.nodes[n].mempool.size).join(); });
    const resTxt = await page.textContent('#tx-result');
    record('send 10 LIRH A→B: accepted as pending and relayed to all nodes', pend === '1,1,1' && resTxt.includes('Pending in mempool'), pend, 5);
    record('change computed exactly (50 − 10 − 0.0001)', resTxt.includes('Change39.99990000 LIRH') && resTxt.includes('Fee0.00010000 LIRH'), '', 6);

    // UAT-7 invalid and duplicate spends, balances unchanged
    const balBefore = await sim(page, () => { const S = window.LiorahSim, s = window.LiorahStudio.sim; return S.walletView(s.nodes.A, s.wallets[0].address).spendable.toString(); });
    for (const [amt, code] of [['0.000000001', 'invalid-amount'], ['0', 'invalid-amount'], ['-5', 'invalid-amount'], ['100', 'immature-funds'], ['100000', 'insufficient-funds']]) {
      await page.fill('#tx-amount', amt); await page.click('#tx-form button[type=submit]');
      await page.waitForSelector('#tx-result .badge--fail');
      const t = await page.textContent('#tx-result');
      record(`invalid amount "${amt}" rejected (${code})`, t.includes(code), '', 7);
    }
    await page.fill('#tx-to', 'not-an-identifier'); await page.fill('#tx-amount', '1'); await page.click('#tx-form button[type=submit]');
    record('invalid recipient rejected', (await page.textContent('#tx-result')).includes('invalid-recipient'), '', 7);
    await page.click('[data-act="double-spend"]');
    const ds = await page.textContent('#tx-result');
    record('duplicate spend of pending tx rejected (txn-mempool-conflict)', ds.includes('txn-mempool-conflict') && ds.includes('PASS balances unchanged'), '', 7);
    const balAfter = await sim(page, () => { const S = window.LiorahSim, s = window.LiorahStudio.sim; return S.walletView(s.nodes.A, s.wallets[0].address).spendable.toString(); });
    record('balances unchanged after rejected transfers', balBefore === balAfter, `${balBefore} Lumi`, 7);

    // UAT-6 confirm
    await page.click('[data-act="confirm"]');
    await page.waitForFunction(() => window.LiorahStudio.sim.nodes.C.height === 101, null, { timeout: 60000 });
    const conf = await sim(page, () => {
      const S = window.LiorahSim, s = window.LiorahStudio.sim; const [A, B] = s.wallets.map((w) => w.address); const n = s.nodes.B;
      const tip = n.tipEntry.block; const tx = tip.txs[1];
      return { pool: n.mempool.size, txs: tip.txs.length, cb: tip.txs[0].outputs[0].value.toString(), b: S.walletView(n, B).spendable.toString(),
        a: S.walletView(n, A).spendable.toString(), out: tx.outputs.map((o) => o.value.toString()).join(), conf: n.getTx(S.txid(tx)).confirmations, sup: n.supply().conserved };
    });
    record('confirmation: tx in block 101 on every node, mempools empty', conf.pool === 0 && conf.txs === 2 && conf.conf === 1, JSON.stringify(conf), 6);
    record('confirmation: B +10 LIRH; outputs 10 + 39.9999; coinbase 50.0001; supply conserved',
      conf.b === '1000000000' && conf.out === '1000000000,3999990000' && conf.cb === '5000010000' && conf.a === '8999990000' && conf.sup, '', 6);

    // UAT-8 explorer
    const txid = await sim(page, () => window.LiorahSim.txid(window.LiorahStudio.sim.nodes.A.tipEntry.block.txs[1]));
    await go(page, 'explorer');
    await page.fill('#explorer-q', txid); await page.click('#explorer-form button[type=submit]');
    const ex = await page.textContent('#explorer-result');
    record('explorer finds the transaction by txid with 1 confirmation', ex.includes(txid) && ex.includes('1 confirmation'), '', 8);
    await page.fill('#explorer-q', '101'); await page.click('#explorer-form button[type=submit]');
    record('explorer finds block by height', (await page.textContent('#explorer-result')).includes('Block 101'), '', 8);
    await page.fill('#explorer-q', 'zz-not-valid'); await page.click('#explorer-form button[type=submit]');
    record('explorer reports an invalid query', (await page.textContent('#explorer-result')).includes('Invalid query'), '', 8);
    await page.fill('#explorer-q', '99999'); await page.click('#explorer-form button[type=submit]');
    record('explorer reports not found', (await page.textContent('#explorer-result')).includes('Nothing found'), '', 8);
    await page.fill('#explorer-q', ''); await page.click('#explorer-form button[type=submit]');
    record('explorer empty state', (await page.textContent('#explorer-result')).includes('Enter a block height'), '', 8);

    // UAT-9 network disconnect / reconnect
    await go(page, 'network');
    await page.click('[data-link="A-B"]'); await page.click('[data-link="A-C"]');
    await page.click('[data-mine-node="C"]');
    await page.waitForFunction(() => window.LiorahStudio.sim.nodes.C.height === 102);
    const split = await sim(page, () => { const s = window.LiorahStudio.sim; return [s.nodes.A.height, s.nodes.B.height, s.nodes.C.height].join(); });
    record('partition: C mines while A is disconnected (A stays at 101)', split === '101,102,102', split, 9);
    await page.click('[data-outage="B"]');
    record('outage: node B offline', await sim(page, () => !window.LiorahStudio.sim.nodes.B.online), '', 9);
    await page.click('[data-outage="B"]');
    await page.click('[data-link="A-B"]'); await page.click('[data-link="A-C"]');
    const healed = await sim(page, () => { const s = window.LiorahStudio.sim; return { h: s.nodes.A.height, conv: s.network.converged() }; });
    record('reconnect: all nodes converge on the most-work chain', healed.h === 102 && healed.conv, JSON.stringify(healed), 9);

    // Consensus lab (live)
    await go(page, 'consensus');
    await page.click('[data-act="run-consensus"]');
    await page.waitForSelector('#module-consensus table');
    const cl = await page.textContent('#module-consensus');
    record('Consensus & Security Lab: 15/15 scenarios computed and PASS', cl.includes('15/15 passed') && !cl.includes('FAIL'), '');

    // keyboard navigation
    await page.focus('.studio-nav a[href="#dashboard"]');
    await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    let kb = true; try { await page.waitForSelector('#init-form', { timeout: 5000 }); } catch (e) { kb = false; }
    record('keyboard: Tab + Enter opens the next module', kb, await page.evaluate(() => location.hash));

    // validate chains, export
    await page.click('[data-act="validate"]');
    await go(page, 'testing');
    record('owner UAT checklist shown with 12 checks, owner results not recorded', await page.evaluate(() => { const r = document.querySelectorAll('#owner-uat tbody tr'); return r.length === 12 && [...r].every((x) => x.textContent.includes('NOT RECORDED')); }));
    record('chain re-validation PASS on all nodes', (await page.textContent('#validate-out')).match(/PASS/g)?.length === 3);
    await go(page, 'history');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="export"]')]);
    const exported = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    record('export: versioned session file with label and no credentials', exported.format === 'liorah-studio-session' && exported.version === 1 && exported.environment === PRIMARY && !/password|secret|token|privkey|mnemonic/i.test(JSON.stringify(exported)));

    // a11y per module (axe). axe is injected as an inline script, which the production CSP blocks,
    // so the audit uses a separate context with CSP bypass; all other checks run under the CSP.
    {
      const ac = await newCtx({ viewport: { width: 1440, height: 900 }, bypassCSP: true });
      const ap = await ac.newPage(); await ap.goto(host('test')); await ready(ap);
      const a11yBad = [];
      for (const m of ['dashboard', 'simulator', 'mining', 'wallets', 'transactions', 'explorer', 'network', 'consensus', 'testing', 'release', 'history']) {
        await go(ap, m);
        if (m === 'consensus') { await ap.click('[data-act="run-consensus"]'); await ap.waitForSelector('#module-consensus table'); }
        await ap.addScriptTag({ content: axeSource });
        const r = await ap.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }));
        if (r.violations.length) a11yBad.push(`${m}: ${r.violations.map((v) => v.id).join(',')}`);
      }
      record('axe WCAG 2.1 A/AA clean on all 11 modules (fresh session, consensus results rendered)', a11yBad.length === 0, a11yBad.join(' | '));
      await ac.close();
    }

    // UAT-10 refresh keeps the session
    await page.waitForTimeout(600);
    await page.reload(); await ready(page);
    const after = await sim(page, () => { const s = window.LiorahStudio.sim; return { h: s.nodes.A.height, hist: s.history.length, conv: s.network.converged() }; });
    record('refresh restores and re-validates the session (height 102)', after.h === 102 && after.hist > 5, JSON.stringify(after), 10);

    // import validation
    const bad = path.join(path.dirname(await dl.path()), 'tampered.json');
    exported.nodes.A.blocks[5].txs[0].outputs[0].value = '999900000000'; fs.writeFileSync(bad, JSON.stringify(exported));
    await go(page, 'history'); await page.setInputFiles('#import-file', bad);
    await page.waitForFunction(() => /Import rejected/.test(document.querySelector('#studio-status').textContent));
    record('tampered import rejected; current session kept', await sim(page, () => window.LiorahStudio.sim.nodes.A.height === 102));

    // UAT-12 environment isolation
    const envs = {};
    for (const E of OTHERS) {
      const p = await ctx.newPage(); watch(p); await p.goto(urlOf(E)); await ready(p);
      envs[E] = await sim(p, () => ({ env: window.LiorahStudio.env, ns: window.LiorahStudio.store.name, h: window.LiorahStudio.sim.nodes.A.height, badge: document.querySelector('#studio-bar .env-badge').textContent }));
      await p.close();
      const v = envs[E];
      record(`${E} host: env ${E}, namespace liorah-studio:${E.toLowerCase()}, no data from ${PRIMARY}`, v.env === E && v.ns === 'liorah-studio:' + E.toLowerCase() && v.badge === E && v.h !== 102, JSON.stringify(v), 12);
    }

    // reset
    await go(page, 'history'); await page.click('#module-history [data-act="reset"]');
    record('reset returns to a clean state', await sim(page, () => window.LiorahStudio.sim.nodes.A.height === 0 && window.LiorahStudio.sim.nodes.A.utxo.size === 0));
    await ctx.close();

    // UAT-11 mobile and tablet
    for (const [name, vp] of [['mobile', { width: 375, height: 812 }], ['tablet', { width: 820, height: 1180 }]]) {
      const c = await newCtx({ viewport: vp, isMobile: name === 'mobile', hasTouch: true });
      const p = await c.newPage(); watch(p); await p.goto(host('test')); await ready(p);
      const overflow = [];
      for (const m of ['dashboard', 'mining', 'wallets', 'transactions', 'explorer', 'network', 'consensus', 'history']) {
        await go(p, m);
        const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (o > 0) overflow.push(`${m}:${o}px`);
      }
      record(`${name}: no horizontal overflow on studio modules`, overflow.length === 0, overflow.join(' '), 11);
      await go(p, 'mining'); await p.click('[data-mine="1"]');
      await p.waitForFunction(() => window.LiorahStudio.sim.nodes.A.height >= 1, null, { timeout: 30000 });
      record(`${name}: mining works`, true, '', 11);
      await c.close();
    }
    record('no console errors across the run', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) {
    record('test harness', false, e.stack);
  } finally {
    await browser.close(); server.close();
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} studio checks passed. RESULT: ${failed ? 'FAIL' : 'PASS'}`);
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ passed: results.length - failed, total: results.length, uat, results }, null, 2));
  process.exit(failed ? 1 : 0);
})();
