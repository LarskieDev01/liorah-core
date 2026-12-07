#!/usr/bin/env node
/* Liorah Lab — post-deployment smoke and authentication check.
   Usage: node tests/studio/remote-smoke.js --url https://<host>/ --env TEST|UAT|PROD [--commit SHA] [--json out.json]
   Anonymous checks need no secrets. Authorized checks use the project's Vercel "Protection Bypass
   for Automation" secret from the environment (VERCEL_AUTOMATION_BYPASS_SECRET); NOT EXECUTED if absent.
   Secrets are sent only as request headers to the target host and are never printed. */
'use strict';
const fs = require('fs');
const arg = (k) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : null; };
const BASE = (arg('--url') || '').replace(/\/?$/, '/');
const ENV = arg('--env'); const COMMIT = arg('--commit'); const OUT = arg('--json');
const VERSION = arg('--version') || '1.2.0';
// After a deployment or alias change the edge can serve the previous build for a few seconds:
// wait (bounded) until the expected commit is served before running the checks.
const WAIT_S = Number(arg('--wait') || 120);
// http://127.0.0.1 is accepted only for the deployment-gate regression tests (LIORAH_SMOKE_ALLOW_LOCAL=1).
const localOk = process.env.LIORAH_SMOKE_ALLOW_LOCAL === '1' && /^http:\/\/127\.0\.0\.1:\d+\//.test(BASE);
if (!(/^https:\/\//.test(BASE) || localOk) || !ENV) { console.error('usage: --url https://host/ --env TEST|UAT|PROD'); process.exit(2); }
const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const results = [];
const rec = (name, status, info) => { results.push({ name, status, info: info || '' }); console.log(`${status.padEnd(12)} ${name}${info ? '  — ' + info : ''}`); };
// Vercel Authentication answers unauthenticated requests with 401 (login page) or a redirect to vercel.com/sso.
const accessBlocked = (r) => r.status === 401 || r.status === 403 || ((r.status === 302 || r.status === 307) && /vercel\.com\/(sso|login)/.test(r.headers.get('location') || ''));

(async () => {
  for (const p of ['', 'lab.html', 'assets/js/studio.js', 'assets/data/build-info.json', 'index.html']) {
    const r = await fetch(BASE + p, { redirect: 'manual' });
    rec(`anonymous GET /${p} is blocked by Vercel Authentication`, accessBlocked(r) ? 'PASS' : 'FAIL', `HTTP ${r.status}`);
  }
  if (!secret) { rec('authorized checks', 'NOT EXECUTED', 'no bypass secret in environment'); return; }
  const H = { 'x-vercel-protection-bypass': secret };
  const get = (p) => fetch(BASE + p, { headers: H, redirect: 'manual' });
  if (COMMIT) {
    const until = Date.now() + WAIT_S * 1000; let seen = null;
    while (Date.now() < until) {
      try { const r = await fetch(BASE + 'assets/data/build-info.json?wait=' + Date.now(), { headers: H, redirect: 'manual' }); if (r.ok) seen = (await r.json()).commit; } catch (e) { seen = String(e); }
      if (seen === COMMIT) break;
      await new Promise((r) => setTimeout(r, 5000));
    }
    rec(`expected commit served within ${WAIT_S} s`, seen === COMMIT ? 'PASS' : 'FAIL', String(seen));
  }
  for (const p of ['', 'lab.html', 'download.html', 'source.html', 'assets/js/sim/engine.js', 'assets/js/sim/worker.js', 'assets/js/studio.js', 'assets/css/studio.css', 'whitepaper.html', 'status.html']) {
    // Bounded tolerance for edge propagation of new paths: up to 3 attempts, 5 s apart; a persistent error still fails.
    let r, tries = 0;
    do { if (tries) await new Promise((res) => setTimeout(res, 5000)); r = await get(p); tries++; } while (r.status !== 200 && tries < 3);
    rec(`authorized GET /${p}`, r.status === 200 ? 'PASS' : 'FAIL', `HTTP ${r.status}${tries > 1 ? ` after ${tries} attempts` : ''}`);
  }
  const studio = await (await get('lab.html')).text();
  rec('simulation label present', studio.includes('SIMULATION ONLY. NO MONETARY VALUE. NOT A LIVE CRYPTOCURRENCY NETWORK.') ? 'PASS' : 'FAIL');
  const info = await (await get('assets/data/build-info.json')).json();
  rec(`version ${VERSION}`, info.version === VERSION ? 'PASS' : 'FAIL', info.version);
  if (COMMIT) rec('commit matches', info.commit === COMMIT ? 'PASS' : 'FAIL', info.commit);
  const first = new URL(BASE).hostname.split('.')[0];
  const detected = /^(liorah-studio|liorahprotocol)-test(-|$)/.test(first) ? 'TEST' : /^(liorah-studio|liorahprotocol)-uat(-|$)/.test(first) ? 'UAT' : 'PROD';
  rec(`hostname maps to ${ENV}`, detected === ENV ? 'PASS' : 'FAIL', detected);
  const envMeta = await (await get('assets/data/environment.json')).json();
  rec(`deployment metadata says ${ENV}`, envMeta.environment === ENV ? 'PASS' : 'FAIL', String(envMeta.environment));
  for (const p of ['.git/config', '.env', 'wallet.dat', '../CLAUDE.md', 'scripts/build-website.py']) {
    const r = await get(p); const t = r.status === 200 ? await r.text() : '';
    rec(`no sensitive file /${p}`, r.status !== 200 || /<!DOCTYPE html>/i.test(t) ? 'PASS' : 'FAIL', `HTTP ${r.status}`);
  }
  let all = '';
  for (const p of ['assets/js/studio.js', 'assets/js/sim/engine.js', 'assets/js/sim/scenarios.js', 'lab.html']) all += await (await get(p)).text();
  const leaks = [/gh[pousr]_[A-Za-z0-9]{30,}/, /x-vercel-protection-bypass\s*[:=]\s*['"][A-Za-z0-9]{16,}/i, /-----BEGIN [A-Z ]*PRIVATE KEY/, /api[_-]?token\s*[:=]\s*['"][A-Za-z0-9_-]{20,}/i];
  rec('no credentials in delivered assets', leaks.some((re) => re.test(all)) ? 'FAIL' : 'PASS');
  rec('no RPC, wallet-connect or payment features', /ethereum\.request|walletconnect|window\.ethereum|stripe|rpcuser|:2744[34]/i.test(all) ? 'FAIL' : 'PASS');
})().catch((e) => rec('smoke harness', 'FAIL', e.message)).finally(() => {
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ url: BASE, env: ENV, results }, null, 2));
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`\nRESULT: ${failed ? 'FAIL' : 'PASS'} (${results.filter((r) => r.status === 'PASS').length} pass, ${failed} fail, ${results.filter((r) => r.status === 'NOT EXECUTED').length} not executed)`);
  process.exitCode = failed ? 1 : 0;
});
