'use strict';
/* Regression tests: failed verification must prevent promotion (no network, no credentials). */
const test = require('node:test');
const assert = require('node:assert');
const { spawnSync, spawn } = require('node:child_process');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const http = require('node:http');
const ROOT = path.resolve(__dirname, '../..');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'liorah-gate-'));
const run = (cmd, args, env) => spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', env: Object.assign({}, process.env, env) });

function stub(failOn) {
  const d = tmp(); const log = path.join(d, 'calls.log'); const f = path.join(d, 'deploy-stub.sh');
  fs.writeFileSync(f, `#!/usr/bin/env bash\necho "$2" >> "${log}"\n[ "$2" != "${failOn}" ]\n`, { mode: 0o755 });
  return { f, log };
}
const calls = (log) => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n') : []);

test('promotion stops at the first failed environment (UAT fails: PROD untouched)', () => {
  const s = stub('UAT');
  const r = run('scripts/studio/promote.sh', ['dist-unused'], { DEPLOY_SH: s.f });
  assert.notStrictEqual(r.status, 0);
  assert.deepStrictEqual(calls(s.log), ['TEST', 'UAT']);
  assert.match(r.stderr, /STOP: UAT failed/);
});

test('promotion stops when TEST fails (nothing promoted)', () => {
  const s = stub('TEST');
  const r = run('scripts/studio/promote.sh', ['dist-unused'], { DEPLOY_SH: s.f });
  assert.notStrictEqual(r.status, 0);
  assert.deepStrictEqual(calls(s.log), ['TEST']);
});

test('promotion runs TEST, UAT, PROD in order when every step passes', () => {
  const s = stub('NONE');
  const r = run('scripts/studio/promote.sh', ['dist-unused'], { DEPLOY_SH: s.f });
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(calls(s.log), ['TEST', 'UAT', 'PROD']);
});

test('promotion refuses an out-of-order request (PROD before UAT)', () => {
  const s = stub('NONE');
  const r = run('scripts/studio/promote.sh', ['dist-unused', 'PROD', 'UAT'], { DEPLOY_SH: s.f });
  assert.strictEqual(r.status, 2);
  assert.deepStrictEqual(calls(s.log), []);
});

function packaged() {
  const out = path.join(tmp(), 'dist');
  const r = run('python3', ['scripts/studio/package.py', '--out', out, '--commit', 'test']);
  assert.strictEqual(r.status, 0, r.stderr);
  return out;
}

test('deploy.sh refuses a tampered artifact before any network access', () => {
  const dist = packaged();
  fs.appendFileSync(path.join(dist, 'index.html'), '<!-- tampered -->');
  const r = run('scripts/studio/deploy.sh', [dist, 'TEST'], { VERCEL_AUTOMATION_BYPASS_SECRET: 'unused-for-this-test', HTTPS_PROXY: 'http://127.0.0.1:9' });
  assert.notStrictEqual(r.status, 0);
  assert.match(r.stderr + r.stdout, /artifact hash mismatch/);
});

test('deploy.sh is BLOCKED without the smoke-test secret', () => {
  const r = run('scripts/studio/deploy.sh', [packaged(), 'UAT'], { VERCEL_AUTOMATION_BYPASS_SECRET: '' });
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /BLOCKED/);
});

test('smoke test fails (exit 1) against an unprotected site', async () => {
  const site = path.join(ROOT, 'website');
  const server = http.createServer((req, res) => {
    const p = path.join(site, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    fs.readFile(p, (e, b) => { res.writeHead(e ? 404 : 200); res.end(e ? 'nf' : b); });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const child = spawn(process.execPath, ['tests/studio/remote-smoke.js', '--url', url, '--env', 'PROD'],
    { cwd: ROOT, env: Object.assign({}, process.env, { LIORAH_SMOKE_ALLOW_LOCAL: '1', VERCEL_AUTOMATION_BYPASS_SECRET: '' }) });
  let out = ''; child.stdout.on('data', (d) => { out += d; });
  const code = await new Promise((r) => child.on('close', r));
  server.close();
  assert.strictEqual(code, 1, out);
  assert.match(out, /FAIL\s+anonymous GET \/ is blocked/);
});
