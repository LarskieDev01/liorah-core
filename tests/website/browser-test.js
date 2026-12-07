#!/usr/bin/env node
/* LIORAH website browser QA (Playwright, Chromium).
   Usage: node tests/website/browser-test.js [--screenshots DIR]
   Serves website/ on a local ephemeral port; nothing leaves the machine. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SITE = path.resolve(__dirname, '../../website');
const shotsIdx = process.argv.indexOf('--screenshots');
const SHOTS = shotsIdx > -1 ? process.argv[shotsIdx + 1] : null;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };
const PAGES = fs.readdirSync(SITE).filter(f => f.endsWith('.html')).sort();
const VIEWPORTS = { mobile: { width: 375, height: 812 }, tablet: { width: 820, height: 1180 }, desktop: { width: 1440, height: 900 } };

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
function record(name, ok, info) { results.push({ name, ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); }

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
      const ctx = await browser.newContext({ viewport: vp });
      for (const p of PAGES) {
        const page = await ctx.newPage();
        const errs = [], failed = [];
        page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
        page.on('pageerror', e => errs.push(e.message));
        page.on('requestfailed', r => failed.push(r.url()));
        page.on('response', r => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
        await page.goto(base + p, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        record(`${vpName} ${p} loads without console errors`, errs.length === 0, errs.join(' | '));
        record(`${vpName} ${p} has no failed requests`, failed.length === 0, failed.join(' | '));
        record(`${vpName} ${p} has no horizontal overflow`, overflow <= 0, overflow > 0 ? `${overflow}px` : '');
        if (SHOTS && ['index.html', 'whitepaper.html', 'status.html', 'monetary.html'].includes(p)) {
          fs.mkdirSync(SHOTS, { recursive: true });
          await page.screenshot({ path: path.join(SHOTS, `${vpName}-${p.replace('.html', '')}.png`), fullPage: vpName !== 'desktop' ? false : true });
        }
        await page.close();
      }
      await ctx.close();
    }

    // Mobile navigation
    const m = await (await browser.newContext({ viewport: VIEWPORTS.mobile })).newPage();
    await m.goto(base + 'index.html');
    const navHidden = !(await m.isVisible('#site-nav'));
    await m.click('.nav-toggle');
    const navShown = await m.isVisible('#site-nav a[href="whitepaper.html"]');
    const expanded = await m.getAttribute('.nav-toggle', 'aria-expanded');
    await m.keyboard.press('Escape');
    const closed = !(await m.isVisible('#site-nav'));
    record('mobile menu: hidden, opens, aria-expanded, closes on Escape', navHidden && navShown && expanded === 'true' && closed);
    await m.click('.nav-toggle');
    await m.click('#site-nav a[href="documentation.html"]');
    await m.waitForURL(/documentation\.html/);
    record('mobile menu link navigates', true);

    // Desktop navigation visible + all nav links resolve
    const d = await (await browser.newContext({ viewport: VIEWPORTS.desktop })).newPage();
    await d.goto(base + 'index.html');
    const links = await d.$$eval('#site-nav a', as => as.map(a => a.getAttribute('href')));
    const EXPECTED_NAV = 'index.html,whitepaper.html,technology.html,download.html,source.html,documentation.html,lab.html,status.html';
    record('desktop nav shows the 8 primary items in order without toggle', links.join() === EXPECTED_NAV && !(await d.isVisible('.nav-toggle')), links.join(', '));
    let navOk = true;
    for (const l of new Set(links.map(x => x.split('#')[0]))) { const r = await d.goto(base + l); if (!r || r.status() !== 200) navOk = false; }
    record('every navigation link returns 200', navOk);

    // Keyboard: first Tab focuses skip link, Enter moves to main
    await d.goto(base + 'index.html');
    await d.keyboard.press('Tab');
    const first = await d.evaluate(() => document.activeElement.className);
    record('keyboard: first Tab reaches skip link', first.includes('skip-link'), first);
    const focusable = await d.$$eval('a,button', els => els.filter(e => e.offsetParent !== null).length);
    record('keyboard: interactive elements present', focusable > 10, String(focusable));

    // Monetary values: browser BigInt computation equals build-time Python values
    await d.goto(base + 'monetary.html');
    const total = await d.textContent('[data-supply-total]');
    const spend = await d.textContent('[data-supply-spendable]');
    const rows = await d.$$eval('[data-halving-table] tr', r => r.length);
    record('monetary: browser total = 20,999,999.97690000 LIRH', total.trim() === '20,999,999.97690000 LIRH', total);
    record('monetary: browser spendable = 20,999,949.97690000 LIRH', spend.trim() === '20,999,949.97690000 LIRH', spend);
    record('monetary: 33 halving eras rendered', rows === 33, String(rows));
    record('monetary: chart svg rendered', await d.isVisible('[data-supply-chart] svg'));

    // Roadmap filter
    await d.goto(base + 'roadmap.html');
    // Each filter must show exactly the milestones with that status (data-driven; counts may be zero).
    let filterOk = true; const counts = [];
    for (const f of ['complete', 'progress', 'blocked', 'pending', 'all']) {
      await d.click(`button[data-filter="${f}"]`);
      const r = await d.$$eval('[data-roadmap] li[data-status]', (ls, f) => ({
        shown: ls.filter(l => !l.hidden).length,
        expected: ls.filter(l => f === 'all' || l.dataset.status === f).length,
        wrong: ls.filter(l => !l.hidden && f !== 'all' && l.dataset.status !== f).length }), f);
      counts.push(`${f}=${r.shown}`);
      if (r.shown !== r.expected || r.wrong) filterOk = false;
    }
    record('roadmap: every status filter shows exactly its milestones', filterOk, counts.join(' '));

    // Genesis values never fabricated
    await d.goto(base + 'index.html');
    const gtxt = await d.textContent('#genesis');
    record('genesis: no 64-hex hash present, values pending', !/[0-9a-f]{64}/i.test(gtxt) && /Not generated/.test(gtxt));

    // Print layout
    await d.goto(base + 'whitepaper.html');
    await d.emulateMedia({ media: 'print' });
    const printHidden = !(await d.isVisible('.site-header')) && !(await d.isVisible('.toc'));
    const bg = await d.evaluate(() => getComputedStyle(document.body).backgroundColor);
    record('whitepaper print: chrome hidden, white background', printHidden && bg === 'rgb(255, 255, 255)', bg);
    const pdf = await d.pdf({ format: 'A4' });
    record('whitepaper print: PDF generated', pdf.length > 20000, `${pdf.length} bytes`);
    if (SHOTS) fs.writeFileSync(path.join(SHOTS, 'whitepaper.pdf'), pdf);

    // Reduced motion
    const rm = await (await browser.newContext({ viewport: VIEWPORTS.desktop, reducedMotion: 'reduce' })).newPage();
    await rm.goto(base + 'index.html');
    const anim = await rm.evaluate(() => getComputedStyle(document.querySelector('.orbit')).animationName);
    record('reduced motion disables orbit animation', anim === 'none', anim);

    // No-JS fallback
    const nj = await (await browser.newContext({ viewport: VIEWPORTS.mobile, javaScriptEnabled: false })).newPage();
    await nj.goto(base + 'index.html');
    record('no-JS: navigation and content remain visible', await nj.isVisible('#site-nav a[href="whitepaper.html"]') && await nj.isVisible('#principles h2'));
  } finally {
    await browser.close();
    server.close();
  }
  const fails = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - fails}/${results.length} checks passed. RESULT: ${fails ? 'FAIL' : 'PASS'}`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
