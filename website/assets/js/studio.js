/* Liorah Lab (formerly LIORAH Research Studio) — user interface.
   SIMULATION ONLY. NO MONETARY VALUE. NOT A LIVE CRYPTOCURRENCY NETWORK.
   No network calls other than reading same-origin JSON metadata. No wallets, keys,
   seed phrases, payments, exchange or external wallet connections. */
(function () {
  'use strict';
  const S = window.LiorahSim, SC = window.LiorahScenarios;
  if (!S) return;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lio = (v) => S.formatLio(v) + ' LIRH';
  const short = (h, n = 12) => (h ? h.slice(0, n) + '…' : '—');
  const NODES = ['A', 'B', 'C'];
  const MODULES = ['dashboard', 'simulator', 'mining', 'wallets', 'transactions', 'explorer', 'network', 'consensus', 'testing', 'release', 'history'];

  // ------------------------------------------------------------ environment
  function detectEnv() {
    const h = location.hostname.toLowerCase();
    if (location.protocol === 'file:' || h === '' || h === 'localhost' || h === '127.0.0.1') return 'LOCAL';
    // Hosting map (Vercel, one private project per environment):
    //   liorah-studio-test.vercel.app -> TEST, liorah-studio-uat.vercel.app -> UAT, liorah-studio.vercel.app -> PROD.
    // Generated deployment URLs keep the project prefix (liorah-studio-test-<hash>-<scope>.vercel.app).
    const first = h.split('.')[0];
    if (first === 'test' || /^(liorah-studio|liorahprotocol)-test(-|$)/.test(first)) return 'TEST';
    if (first === 'uat' || /^(liorah-studio|liorahprotocol)-uat(-|$)/.test(first)) return 'UAT';
    return 'PROD';
  }
  // Deployment metadata (assets/data/environment.json, written per environment at deploy time) takes
  // precedence; the hostname is the fallback for local runs and aliases.
  let ENV = detectEnv();
  let build = { version: '1.2.0', commit: null, builtAt: null, artifact: null, tests: null, uat: null, provider: null };

  // ------------------------------------------------------------ persistence (IndexedDB, per environment)
  const Store = {
    db: null, get name() { return 'liorah-studio:' + ENV.toLowerCase(); },
    open() {
      return new Promise((resolve) => {
        if (!('indexedDB' in window)) return resolve(false);
        let r;
        try { r = indexedDB.open(this.name, 1); } catch (e) { return resolve(false); }
        r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('snapshots', { keyPath: 'id', autoIncrement: true }); };
        r.onsuccess = () => { this.db = r.result; resolve(true); };
        r.onerror = () => resolve(false);
      });
    },
    req(store, mode, fn) {
      return new Promise((resolve, reject) => {
        if (!this.db) return resolve(null);
        const t = this.db.transaction(store, mode); const q = fn(t.objectStore(store));
        t.oncomplete = () => resolve(q && q.result); t.onerror = () => reject(t.error);
      });
    },
    get: (k) => Store.req('kv', 'readonly', (s) => s.get(k)),
    put: (k, v) => Store.req('kv', 'readwrite', (s) => s.put(v, k)),
    snapshots: () => Store.req('snapshots', 'readonly', (s) => s.getAll()),
    addSnapshot: (v) => Store.req('snapshots', 'readwrite', (s) => s.add(v)),
    delSnapshot: (id) => Store.req('snapshots', 'readwrite', (s) => s.delete(id)),
    clearAll: () => Promise.all([Store.req('kv', 'readwrite', (s) => s.clear()), Store.req('snapshots', 'readwrite', (s) => s.clear())]),
  };

  // ------------------------------------------------------------ state
  let sim = null;
  let consensus = null;
  let lastTx = null;
  let saveTimer = null;
  const ui = { node: 'A', mining: null, lastMine: null, txResult: null, search: '' };

  function newSim(opts) { sim = new S.Simulation(opts); consensus = null; lastTx = null; ui.txResult = null; }
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      Store.put('current', { savedAt: new Date().toISOString(), env: ENV, session: S.exportSession(sim, ENV), consensus })
        .then(() => setStatus('Session saved to this browser (' + Store.name + ').'))
        .catch(() => setStatus('Could not save the session in this browser.'));
    }, 250);
  }
  function changed(msg) { if (msg) setStatus(msg); persist(); render(); }
  function setStatus(msg) { const s = $('#studio-status'); if (s) s.textContent = msg; }

  // ------------------------------------------------------------ mining (Web Worker with main-thread fallback)
  let worker = null, workerSeq = 0;
  const pending = new Map();
  function getWorker() {
    if (worker !== null) return worker;
    try {
      worker = new Worker('assets/js/sim/worker.js');
      worker.onmessage = (e) => { const p = pending.get(e.data.id); if (p) { pending.delete(e.data.id); p(e.data); } };
      worker.onerror = () => { worker = false; pending.forEach((p) => p(null)); pending.clear(); };
    } catch (e) { worker = false; }
    return worker;
  }
  function search(header, start, max) {
    const w = getWorker();
    if (w) return new Promise((resolve) => { const id = ++workerSeq; pending.set(id, (r) => resolve(r || S.searchNonce(header, start, max))); w.postMessage({ id, header, start, max }); });
    return new Promise((resolve) => setTimeout(() => resolve(S.searchNonce(header, start, Math.min(max, 1 << 16))), 0));
  }
  const CHUNK = 1 << 18;
  async function mineOne(nodeName, minerAddr) {
    const node = sim.nodes[nodeName];
    if (!node.online) return { ok: false, error: 'node-offline' };
    const t = node.template(minerAddr, sim.params.bits); const t0 = performance.now();
    let start = 0, tries = 0;
    for (;;) {
      if (ui.mining && ui.mining.stop) return { ok: false, error: 'stopped' };
      const r = await search(t.header, start, CHUNK); tries += r.tries;
      if (r.found) { t.header.nonce = r.nonce; break; }
      start = r.nonce + 1;
      if (start > 0xffffffff) return { ok: false, error: 'nonce-space-exhausted' };
    }
    const block = S.finalizeBlock(t.header, t.txs);
    const res = sim.submitBlock(nodeName, block);
    if (res.ok) sim.record('block', `Node ${nodeName} mined block ${res.height} (${block.txs.length} tx, ${tries} hashes)`);
    ui.lastMine = { height: res.height, hash: block.hash, tries, ms: Math.round(performance.now() - t0), node: nodeName, ok: res.ok, error: res.error };
    return res;
  }
  async function runMining(count, auto) {
    if (ui.mining) return;
    const nodeName = $('#mine-node').value, addr = $('#mine-wallet').value;
    const bits = Number($('#mine-bits').value);
    if (bits !== sim.params.bits) { try { sim.setBits(bits); } catch (e) { setStatus('Difficulty must be 1–24 bits.'); return; } }
    ui.mining = { stop: false, paused: false, done: 0, target: auto ? 10000 : count, auto };
    renderMiningControls();
    while (ui.mining.done < ui.mining.target && !ui.mining.stop) {
      if (ui.mining.paused) { await new Promise((r) => setTimeout(r, 150)); continue; }
      const r = await mineOne(nodeName, addr);
      if (!r.ok) { if (r.error !== 'stopped') setStatus('Mining stopped: ' + r.error); break; }
      ui.mining.done++;
      if (ui.mining.done % 5 === 0 || ui.mining.done === ui.mining.target) { persist(); render(); }
    }
    const done = ui.mining.done; ui.mining = null;
    changed(`Mined ${done} block(s) on node ${nodeName}.`);
  }

  // ------------------------------------------------------------ rendering helpers
  const badge = (status) => {
    const cls = { PASS: 'pass', FAIL: 'fail', BLOCKED: 'blocked', 'NOT EXECUTED': 'pending', PENDING: 'pending', 'NOT RECORDED': 'pending' }[status] || 'pending';
    return `<span class="badge badge--${cls}">${esc(status)}</span>`;
  };
  const walletOptions = (sel) => sim.wallets.map((w) => `<option value="${w.address}"${w.address === sel ? ' selected' : ''}>${esc(w.name)} (${short(w.address, 14)})</option>`).join('');
  const nodeOptions = (sel) => NODES.map((n) => `<option value="${n}"${n === sel ? ' selected' : ''}>Node ${n}</option>`).join('');
  const kv = (rows) => '<dl class="kv">' + rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('') + '</dl>';
  const table = (head, rows, empty) => rows.length
    ? `<div class="table-wrap" tabindex="0" role="group" aria-label="Scrollable table"><table><thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<p class="muted">${esc(empty)}</p>`;
  const checksList = (checks) => '<ul class="checks">' + checks.map((c) => `<li class="${c.ok ? 'ok' : 'bad'}"><strong>${c.ok ? 'PASS' : 'FAIL'}</strong> ${esc(c.name)}: ${esc(c.detail || '')}</li>`).join('') + '</ul>';
  const txLink = (id) => `<button type="button" class="linkish mono" data-search="${id}">${short(id, 16)}</button>`;
  const blockLink = (h, label) => `<button type="button" class="linkish mono" data-search="${h}">${esc(label || short(h, 16))}</button>`;

  // ------------------------------------------------------------ modules
  const R = {};
  R.dashboard = () => {
    const n = sim.nodes.A, s = n.supply();
    const lab = consensus ? `${consensus.filter((r) => r.status === 'PASS').length}/${consensus.length} ${badge(consensus.every((r) => r.status === 'PASS') ? 'PASS' : 'FAIL')}` : badge('NOT EXECUTED');
    const tests = build.tests ? `${esc(build.tests.summary)} ${badge(build.tests.status)}` : `${badge('NOT EXECUTED')} <span class="muted">no CI results attached to this build</span>`;
    return `<div class="grid grid--2">
      <article class="card"><h3>Environment</h3>${kv([['Environment', `<span class="env-badge env-${ENV.toLowerCase()}">${ENV}</span>`], ['Storage namespace', `<code>${esc(Store.name)}</code>`], ['Hosting', esc(build.provider || 'Not recorded in this build')]])}</article>
      <article class="card"><h3>Build</h3>${kv([['Lab version', 'v' + esc(build.version)], ['Commit', build.commit ? `<code>${esc(build.commit.slice(0, 12))}</code>` : '<span class="pending">Not generated (source build)</span>'], ['Deployed / built', build.builtAt ? esc(build.builtAt) : '<span class="pending">Not generated</span>'], ['Engine', 'v' + S.ENGINE_VERSION]])}</article>
      <article class="card"><h3>Simulation</h3>${kv([['Mode', esc(sim.params.label)], ['Height (node A)', String(n.height)], ['Transactions', String(s.txCount)], ['Spendable issued', lio(s.utxoTotal)], ['Scheduled to height', lio(s.scheduledSpendable) + ' <span class="muted">+ 50 LIRH unspendable simulated genesis</span>'], ['Conservation', badge(s.conserved && s.withinSchedule ? 'PASS' : 'FAIL')]])}</article>
      <article class="card"><h3>Nodes</h3>${table(['Node', 'Status', 'Height', 'Tip', 'Mempool'], NODES.map((x) => { const d = sim.nodes[x]; return [x, d.online ? 'online' : '<span class="warn">outage</span>', String(d.height), `<code>${short(d.tip)}</code>`, String(d.mempool.size)]; }), '')}<p>${sim.network.converged() ? badge('PASS') + ' online nodes agree on the tip' : '<span class="warn">Nodes disagree on the tip — sync or deliver messages</span>'}</p></article>
      <article class="card"><h3>Verification</h3>${kv([['Consensus &amp; Security Lab', lab], ['Automated tests (CI)', tests], ['Owner UAT sign-off', badge('NOT RECORDED')]])}</article>
      <article class="card"><h3>Release</h3>${kv([['Product', 'Liorah Lab v' + esc(build.version)], ['Separate from', 'LIORAH Core v0.1.0 Research Edition (not released)'], ['Release status', esc(build.release || 'Not recorded in this build')]])}</article>
    </div>`;
  };

  R.simulator = () => {
    const n = sim.nodes[ui.node], s = n.supply();
    const chain = n.chain().slice(-15).reverse().map((h) => { const e = n.index.get(h); return [String(e.height), blockLink(h), `<code>${short(e.block.header.prev)}</code>`, String(e.block.txs.length), String(e.block.header.bits), String(e.block.header.nonce), new Date(e.block.header.time * 1000).toISOString().slice(0, 16).replace('T', ' ')]; });
    return `<div class="grid grid--2">
      <form class="card" id="init-form"><h3>Initialise simulation</h3>
        <label for="init-mode">Monetary mode</label><select id="init-mode"><option value="reference">Reference (halving 210,000; maturity 100)</option><option value="accelerated">Accelerated (halving 100; maturity 10) — non-reference</option></select>
        <label for="init-bits">Difficulty (leading zero bits, 1–24)</label><input id="init-bits" type="number" min="1" max="24" value="8" required>
        <label for="init-seed">Deterministic seed</label><input id="init-seed" type="text" maxlength="64" value="liorah-research-studio" required>
        <button class="btn btn--primary" type="submit">Initialise new simulation</button>
        <p class="muted small">Same seed and parameters give the same simulated genesis and wallet identifiers. Replaces the current session after confirmation.</p></form>
      <article class="card"><h3>Supply tracking (node ${ui.node})</h3>${kv([['Mode', esc(sim.params.label)], ['Height', String(s.height)], ['Subsidy at next block', lio(S.subsidy(s.height + 1, sim.params))], ['Simulated genesis output', '50 LIRH, OP_RETURN, not in UTXO set'], ['UTXO total', lio(s.utxoTotal)], ['Coinbase outputs', lio(s.coinbaseOut)], ['Fees paid', lio(s.fees)], ['Scheduled (spendable) to height', lio(s.scheduledSpendable)], ['Conservation (UTXO = coinbase − fees)', badge(s.conserved ? 'PASS' : 'FAIL')], ['Within schedule', badge(s.withinSchedule ? 'PASS' : 'FAIL')]])}
        <div class="btn-row"><button type="button" class="btn" data-act="validate">Validate all chains</button></div><div id="validate-out" aria-live="polite">${ui.validate || ''}</div></article>
    </div>
    <article class="card"><h3>Chain of node <select id="sim-node" aria-label="Node">${nodeOptions(ui.node)}</select></h3>${table(['Height', 'Hash', 'Previous', 'Txs', 'Bits', 'Nonce', 'Simulated time (UTC)'], chain, 'No blocks')}
      <p class="muted small">Simulated genesis ${blockLink(sim.genesis.hash)} — not the LIORAH Genesis Block, which has not been generated.</p></article>`;
  };

  function renderMiningControls() {
    const m = ui.mining;
    $$('[data-mine]').forEach((b) => { b.disabled = !!m; });
    const p = $('#mine-pause'), st = $('#mine-stop');
    if (p) { p.disabled = !m || !m.auto; p.textContent = m && m.paused ? 'Resume' : 'Pause'; }
    if (st) st.disabled = !m;
    const pr = $('#mine-progress'); if (pr) pr.textContent = m ? `Mining… ${m.done}${m.auto ? '' : '/' + m.target} block(s)${m.paused ? ' (paused)' : ''}` : 'Idle';
  }
  R.mining = () => {
    const lm = ui.lastMine; const n = sim.nodes[ui.node];
    return `<div class="grid grid--2"><div class="card"><h3>Miner</h3>
      <label for="mine-node">Node</label><select id="mine-node">${nodeOptions(ui.node)}</select>
      <label for="mine-wallet">Coinbase recipient</label><select id="mine-wallet">${walletOptions(sim.wallets[0].address)}</select>
      <label for="mine-bits">Difficulty (leading zero bits, 1–24)</label><input id="mine-bits" type="number" min="1" max="24" value="${sim.params.bits}">
      <label for="mine-count">Batch size (1–1000)</label><input id="mine-count" type="number" min="1" max="1000" value="10">
      <div class="btn-row"><button type="button" class="btn btn--primary" data-mine="1">Mine 1 block</button><button type="button" class="btn" data-mine="batch">Mine batch</button><button type="button" class="btn" data-mine="auto">Auto start</button>
      <button type="button" class="btn" id="mine-pause" disabled>Pause</button><button type="button" class="btn" id="mine-stop" disabled>Stop</button></div>
      <p id="mine-progress" aria-live="polite">Idle</p>
      <p class="muted small">Hashing runs in a Web Worker in bounded chunks of ${CHUNK.toLocaleString('en')} nonces. Auto mode stops after 10,000 blocks. Simulated SHA-256d over an 80-byte header; difficulty is a leading-zero-bit target, not Bitcoin's 2016-block retarget.</p></div>
      <div class="card"><h3>Last block mined</h3>${lm ? kv([['Node', lm.node], ['Result', lm.ok ? badge('PASS') + ' accepted' : badge('FAIL') + ' ' + esc(lm.error)], ['Height', String(lm.height)], ['Hash', blockLink(lm.hash)], ['Hashes tried', lm.tries.toLocaleString('en')], ['Time', lm.ms + ' ms']]) : '<p class="muted">No block mined in this page session.</p>'}
      <h3>Template preview (node ${ui.node})</h3>${kv([['Next height', String(n.height + 1)], ['Subsidy', lio(S.subsidy(n.height + 1, sim.params))], ['Pending transactions', String(n.mempool.size)]])}</div></div>`;
  };

  R.wallets = () => {
    const n = sim.nodes[ui.node];
    const cards = sim.wallets.map((w, i) => {
      const v = S.walletView(n, w.address); const hist = S.walletHistory(n, w.address).slice(0, 12);
      return `<article class="card wallet"><h3>${esc(w.name)}</h3><p class="mono small break">${w.address}</p>
        ${kv([['Spendable (mature)', lio(v.spendable)], ['Immature coinbase', lio(v.immature)], ['Reserved by pending', lio(v.reserved)], ['Pending incoming', lio(v.pendingIn)], ['UTXOs', String(v.utxos.length)]])}
        <details><summary>History (latest ${hist.length})</summary>${table(['Tx', 'Height', 'Conf.', 'Net'], hist.map((r) => [txLink(r.txid), r.height == null ? 'pending' : String(r.height), String(r.confirmations), (r.net >= 0n ? '+' : '') + S.formatLio(r.net) + (r.coinbase ? ' (coinbase)' : '')]), 'No transactions')}</details>
        <details><summary>UTXOs</summary>${table(['Outpoint', 'Value', 'State'], v.utxos.slice(0, 30).map((u) => [`<code>${short(u.outpoint, 14)}</code>`, S.formatLio(u.value), u.reserved ? 'reserved' : u.mature ? 'mature' : 'immature']), 'No UTXOs')}</details>
        <button type="button" class="btn" data-export-wallet="${i}">Export history (JSON)</button></article>`;
    }).join('');
    return `<p>View from node <select id="wallet-node" aria-label="Node">${nodeOptions(ui.node)}</select>. Simulated wallets have identifiers only: no private keys, seed phrases or signatures exist. Real wallets cannot be connected.</p>
      <div class="grid grid--2">${cards}</div><div class="btn-row"><button type="button" class="btn" data-act="add-wallet"${sim.wallets.length >= 8 ? ' disabled' : ''}>Add simulated wallet</button><button type="button" class="btn" data-act="reset">Reset simulation</button></div>`;
  };

  R.transactions = () => {
    const n = sim.nodes[ui.node]; const r = ui.txResult;
    const pendingRows = [...n.mempool.values()].map((tx) => { const id = S.txid(tx); const total = tx.outputs.reduce((a, o) => a + o.value, 0n); return [txLink(id), esc(sim.walletName(tx.inputs[0].owner) || short(tx.inputs[0].owner)), S.formatLio(total), 'pending']; });
    return `<div class="grid grid--2"><form class="card" id="tx-form" novalidate><h3>New simulated transfer</h3>
      <label for="tx-node">Submit to node</label><select id="tx-node">${nodeOptions(ui.node)}</select>
      <label for="tx-from">From</label><select id="tx-from">${walletOptions(sim.wallets[0].address)}</select>
      <label for="tx-to">To (wallet or simulated identifier)</label><input id="tx-to" type="text" list="tx-to-list" value="${sim.wallets[1].address}" autocomplete="off" spellcheck="false">
      <datalist id="tx-to-list">${sim.wallets.map((w) => `<option value="${w.address}">${esc(w.name)}</option>`).join('')}</datalist>
      <label for="tx-amount">Amount (LIRH, up to 8 decimals)</label><input id="tx-amount" type="text" inputmode="decimal" value="10" autocomplete="off">
      <label for="tx-fee">Fee (LIRH)</label><input id="tx-fee" type="text" inputmode="decimal" value="0.0001" autocomplete="off">
      <div class="btn-row"><button class="btn btn--primary" type="submit">Validate and submit</button><button class="btn" type="button" data-act="double-spend"${lastTx ? '' : ' disabled'}>Attempt duplicate spend of last tx</button><button class="btn" type="button" data-act="confirm">Confirm: mine 1 block</button></div></form>
      <div class="card" id="tx-result" aria-live="polite"><h3>Validation</h3>${r ? `<p>${r.ok ? badge('PASS') + ' Pending in mempool: ' + txLink(r.txid) : badge('FAIL') + ' Rejected: <code>' + esc(r.error) + '</code>'}</p>${checksList(r.checks)}${r.ok ? kv([['Amount', lio(r.amount)], ['Fee', lio(r.fee)], ['Change', lio(r.change)]]) : ''}` : '<p class="muted">Submit a transfer to see each validation step.</p>'}</div></div>
      <article class="card"><h3>Pending on node ${ui.node} (${n.mempool.size})</h3>${table(['Txid', 'From', 'Outputs total', 'State'], pendingRows, 'No pending transactions')}</article>`;
  };

  function renderTxDetail(n, id, info) {
    const tx = info.tx;
    const ins = tx.coinbase ? [[`coinbase (height ${tx.coinbase.height})`, esc(tx.coinbase.tag), '']] : tx.inputs.map((i) => [`<code>${short(i.txid)}:${i.vout}</code>`, esc(sim.walletName(i.owner) || i.owner), '']);
    const outs = tx.outputs.map((o, k) => [String(k), o.script ? 'OP_RETURN (unspendable)' : esc(sim.walletName(o.address) || o.address), S.formatLio(o.value)]);
    return `<h3>Transaction</h3>${kv([['Txid', `<code class="break">${id}</code>`], ['Status', info.confirmations ? `${info.confirmations} confirmation(s), block ${blockLink(info.block, String(info.height))}` : 'pending (mempool)']])}${table(['Input', 'Owner / tag', ''], ins, '')}${table(['#', 'Recipient', 'Value (LIRH)'], outs, '')}`;
  }
  R.explorer = () => {
    const n = sim.nodes[ui.node]; const res = sim.search(ui.node, ui.search); let out = '';
    if (res.kind === 'empty') out = '<p class="muted">Enter a block height, block hash, transaction id or simulated wallet identifier.</p>';
    else if (res.kind === 'invalid') out = `<p class="warn" role="alert">Invalid query “${esc(res.query)}”. Use a height (digits), a 64-character hash or txid, or an lsim1… identifier.</p>`;
    else if (res.kind === 'notfound') out = `<p class="warn" role="alert">Nothing found for “${esc(res.query)}” on node ${ui.node}.</p>`;
    else if (res.kind === 'block') {
      const e = res.entry, h = e.block.header; const active = n.chain().includes(e.hash);
      out = `<h3>Block ${e.height}${active ? '' : ' (not on active chain)'}</h3>${kv([['Hash', `<code class="break">${e.hash}</code>`], ['Previous', h.prev === '0'.repeat(64) ? 'none (simulated genesis)' : blockLink(h.prev)], ['Merkle root', `<code class="break">${h.merkle}</code>`], ['Bits / nonce', `${h.bits} / ${h.nonce}`], ['Confirmations', active ? String(n.height - e.height + 1) : '0'], ['Fees', lio(e.fees)]])}
        ${table(['Txid', 'Kind', 'Outputs (LIRH)'], e.block.txs.map((t) => [txLink(S.txid(t)), t.coinbase ? (e.height === 0 ? 'simulated genesis coinbase' : 'coinbase') : 'transfer', S.formatLio(t.outputs.reduce((a, o) => a + o.value, 0n))]), '')}`;
    } else if (res.kind === 'tx') out = renderTxDetail(n, res.txid, res.info);
    else if (res.kind === 'wallet') {
      const v = S.walletView(n, res.address); const hist = S.walletHistory(n, res.address).slice(0, 20);
      out = `<h3>${esc(sim.walletName(res.address) || 'Simulated identifier')}</h3><p class="mono small break">${res.address}</p>${kv([['Spendable', lio(v.spendable)], ['Immature', lio(v.immature)], ['Pending incoming', lio(v.pendingIn)]])}${table(['Tx', 'Height', 'Net (LIRH)'], hist.map((r) => [txLink(r.txid), r.height == null ? 'pending' : String(r.height), S.formatLio(r.net)]), 'No transactions for this identifier')}`;
    }
    const recent = n.chain().slice(-8).reverse().map((h) => { const e = n.index.get(h); return [blockLink(h, String(e.height)), `<code>${short(h)}</code>`, String(e.block.txs.length)]; });
    return `<form class="card search-form" id="explorer-form" role="search"><div class="btn-row"><label for="explorer-node">Node</label><select id="explorer-node">${nodeOptions(ui.node)}</select></div>
      <label for="explorer-q">Search</label><div class="btn-row"><input id="explorer-q" type="search" value="${esc(ui.search)}" placeholder="height, hash, txid or lsim1…" autocomplete="off" spellcheck="false"><button class="btn btn--primary" type="submit">Search</button></div></form>
      <div class="grid grid--2"><article class="card" id="explorer-result" aria-live="polite">${out}</article><article class="card"><h3>Recent blocks</h3>${table(['Height', 'Hash', 'Txs'], recent, '')}</article></div>`;
  };

  R.network = () => {
    const net = sim.network;
    const nodeCards = NODES.map((x) => { const d = sim.nodes[x]; return `<article class="card"><h3>Node ${x} ${d.online ? '' : '<span class="warn">(outage)</span>'}</h3>${kv([['Height', String(d.height)], ['Tip', `<code>${short(d.tip)}</code>`], ['Mempool', String(d.mempool.size)], ['Known blocks', String(d.index.size)], ['Invalid seen', String(d.invalid.size)], ['Peers', net.peers(x).join(', ') || 'none']])}
      <div class="btn-row"><button type="button" class="btn" data-outage="${x}">${d.online ? 'Simulate outage' : 'Restore node'}</button><button type="button" class="btn" data-mine-node="${x}"${d.online ? '' : ' disabled'}>Mine 1 block here</button></div></article>`; }).join('');
    const pairs = [['A', 'B'], ['B', 'C'], ['A', 'C']].map(([a, b]) => { const l = net.links.get(net.key(a, b)); return [`${a} ↔ ${b}`, l ? 'connected' : 'disconnected',
      `<button type="button" class="btn btn--small" data-link="${a}-${b}">${l ? 'Disconnect' : 'Connect'}</button>`,
      l ? `<label class="visually-hidden" for="delay-${a}${b}">Delay ${a}-${b}</label><input class="delay" id="delay-${a}${b}" data-delay="${a}-${b}" type="number" min="0" max="100" value="${l.delay}"> ticks` : '—']; });
    return `<div class="grid grid--3">${nodeCards}</div>
      <div class="grid grid--2"><article class="card"><h3>Links</h3>${table(['Link', 'State', 'Action', 'Delay'], pairs, '')}
        <div class="btn-row"><button type="button" class="btn" data-act="sync">Sync all</button><button type="button" class="btn" data-act="tick">Advance 1 tick</button><button type="button" class="btn" data-act="deliver">Deliver all queued</button></div>
        ${kv([['Simulated clock', 't' + net.tick], ['Messages in flight', String(net.queue.length)], ['Tips agree', net.converged() ? badge('PASS') : '<span class="warn">no</span>']])}
        <p class="muted small">Each node keeps its own block index, UTXO set and mempool. Messages are cloned, delayed per link and dropped during outages or disconnection. Nodes select the valid chain with the most cumulative work.</p></article>
      <article class="card"><h3>Network log</h3><ol class="log" reversed tabindex="0" aria-label="Event log">${net.log.slice(-25).reverse().map((l) => `<li>${esc(l)}</li>`).join('') || '<li>No events</li>'}</ol></article></div>`;
  };

  R.consensus = () => `<p>Each scenario creates fresh simulated state, performs the attack or check, and compares the observed outcome with the expected outcome. Results are computed in this browser at run time.</p>
    <div class="btn-row"><button type="button" class="btn btn--primary" data-act="run-consensus">Run all scenarios</button></div>
    <div aria-live="polite">${consensus ? `<p>${consensus.filter((r) => r.status === 'PASS').length}/${consensus.length} passed.</p>` + table(['ID', 'Scenario', 'Expected', 'Observed', 'Result'], consensus.map((r) => [r.id, esc(r.name), esc(r.expected), `<code class="break">${esc(r.observed)}</code>`, badge(r.status)]), '') : '<p class="muted">Not run in this session.</p>'}</div>`;

  const UAT = ['Authorized load works', 'Anonymous access is blocked', 'Clean simulator state', 'Mine to maturity gives a correct balance', 'Send 10 LIRH A→B; it goes pending',
    'Confirm; amounts, fee and change are correct', 'Invalid or duplicate spend rejected with balances unchanged', 'Explorer finds the transaction', 'Node disconnect and reconnect',
    'Refresh keeps the session', 'Mobile works', 'TEST/UAT/PROD metadata and storage are separated'];
  // Owner UAT checklist: steps and expected outcomes match the automated suite (tests/studio/studio-uat.js).
  const OWNER_UAT = [
    ['Owner login', 'Open the PROD URL in a signed-out browser, then sign in with your Vercel account.', 'Signed out: Vercel login page, no LIORAH content. Signed in: Liorah Lab loads with the PROD badge.'],
    ['Dashboard', 'Open Dashboard.', 'Version 1.0.0, environment PROD, source commit and build time shown; simulated height 0 on a clean session; the simulation label is visible.'],
    ['Block generation', 'Mining Lab: set batch to 100, choose "Mine batch".', 'Height 100 on nodes A, B and C; each block shows previous hash, Merkle root, nonce and target.'],
    ['Coinbase maturity', 'Wallet Lab after 100 blocks.', 'Wallet A: spendable 50.00000000 LIRH, immature 4950.00000000 LIRH (a reward matures after 100 blocks).'],
    ['Wallet creation', 'Wallet Lab: "Add simulated wallet".', 'Wallet C appears with a simulated identifier and 0 balance (identifiers are not real addresses).'],
    ['Transfer of 10 simulated LIRH', 'Transaction Lab: Wallet A to Wallet B, amount 10, fee 0.0001, submit.', 'Accepted, "Pending in mempool" on all nodes; change 39.99990000 LIRH; fee 0.00010000 LIRH.'],
    ['Transaction confirmation', '"Confirm: mine 1 block".', 'Block 101 contains the transaction; Wallet B +10 LIRH; coinbase 50.0001 LIRH; supply conserved.'],
    ['Invalid transaction rejection', 'Submit amount 0, an amount above the balance, or "Attempt duplicate spend of last tx".', 'Rejected with a reason code; balances unchanged.'],
    ['Explorer search', 'Block Explorer: search the txid, then height 101, then "zzz".', 'Transaction with 1 confirmation; Block 101; "Invalid query" for bad input.'],
    ['Node synchronization', 'Network Lab: disconnect A-B and A-C, mine on C, reconnect.', 'While split A stays at 101 and C reaches 102; after reconnect all nodes converge on 102.'],
    ['Session persistence', 'Reload the page.', 'Same height and history restored and re-validated; Export gives a JSON file; Reset returns to height 0.'],
    ['Mobile usability', 'Open PROD on a phone (signed in).', 'All modules reachable from the menu, no sideways scrolling, mining and transfers work.'],
  ];
  R.testing = () => {
    const t = build.tests; const u = build.uat || {};
    const auto = t ? table(['Suite', 'Result'], (t.suites || []).map((s) => [esc(s.name), `${esc(s.summary)} ${badge(s.status)}`]), 'No suites recorded') : `<p>${badge('NOT EXECUTED')} No CI results are attached to this build. CI records them in <code>build-info.json</code> at deployment.</p>`;
    return `<article class="card"><h3>Automated tests (this build)</h3>${auto}</article>
      <article class="card"><h3>UAT scenarios</h3>${table(['#', 'Scenario', 'Automated', 'Owner sign-off'], UAT.map((s, i) => [String(i + 1), esc(s), badge(u[i + 1] || 'NOT EXECUTED'), badge('NOT RECORDED')]), '')}
      <p class="muted small">Automated results come from the browser UAT suite (tests/studio). Owner sign-off is recorded only by the owner in PROJECT_STATUS.md; this page never marks it as passed.</p></article>
      <article class="card" id="owner-uat"><h3>Owner UAT checklist</h3>${table(['Check', 'Steps', 'Expected outcome', 'Owner result'], OWNER_UAT.map(([c, st, ex]) => [esc(c), esc(st), esc(ex), badge('NOT RECORDED')]), '')}
      <p class="muted small">Every expected outcome is also checked automatically. Record your own result (PASS or FAIL per check, with date) in PROJECT_STATUS.md; this page cannot record approval.</p></article>`;
  };

  R.release = () => `<div class="grid grid--2"><article class="card"><h3>Liorah Lab</h3>${kv([['Version', 'v' + esc(build.version)], ['Environment', `<span class="env-badge env-${ENV.toLowerCase()}">${ENV}</span>`], ['Commit', build.commit ? `<code>${esc(build.commit)}</code>` : '<span class="pending">Not generated</span>'], ['Artifact SHA-256', build.artifact ? `<code class="break">${esc(build.artifact)}</code>` : '<span class="pending">Not generated</span>'], ['Built', esc(build.builtAt || 'Not generated')], ['Hosting', esc(build.provider || 'Not recorded')], ['Release status', esc(build.release || 'Not recorded')]])}</article>
    <article class="card"><h3>Promotion and rollback</h3><ol><li>One artifact is built and tested once.</li><li>The same artifact is deployed to TEST, then UAT, then promoted to PROD.</li><li>Rollback re-activates the previous production deployment (see doc/liorah/RELEASE_PROCESS.md).</li></ol>
    <p>LIORAH Core v0.1.0 Research Edition is a separate product and is <strong>not released</strong>; its native protocol work is gated (LIO-009).</p></article></div>`;

  R.history = () => `<div class="grid grid--2"><article class="card"><h3>Session controls</h3>
      <div class="btn-row"><button type="button" class="btn" data-act="save">Save now</button><button type="button" class="btn" data-act="snapshot">Save snapshot</button><button type="button" class="btn" data-act="export">Export session (JSON)</button>
      <label class="btn" for="import-file">Import session</label><input id="import-file" class="visually-hidden" type="file" accept="application/json,.json"><button type="button" class="btn" data-act="reset">Reset simulation</button><button type="button" class="btn" data-act="wipe">Delete stored data</button></div>
      <p class="muted small">Stored only in this browser under <code>${esc(Store.name)}</code>. No credentials or personal data are stored. Imported files are re-validated block by block.</p>
      <h3>Snapshots</h3><div id="snapshots"><p class="muted">Loading…</p></div></article>
    <article class="card"><h3>Research session history</h3><ol class="log" reversed tabindex="0" aria-label="Event log">${sim.history.slice(-40).reverse().map((h) => `<li><span class="muted">#${h.n} ${esc(h.type)}</span> ${esc(h.text)}</li>`).join('')}</ol></article></div>`;

  async function renderSnapshots() {
    const box = $('#snapshots'); if (!box) return;
    const list = (await Store.snapshots().catch(() => [])) || [];
    box.innerHTML = table(['Saved', 'Height', 'Action'], list.slice(-10).reverse().map((s) => [esc(s.savedAt), String(s.height), `<button type="button" class="btn btn--small" data-restore="${s.id}">Restore</button> <button type="button" class="btn btn--small" data-delsnap="${s.id}">Delete</button>`]), 'No snapshots saved');
  }

  // ------------------------------------------------------------ render and routing
  let current = 'dashboard';
  function render() {
    const bar = $('#studio-bar');
    if (bar) bar.innerHTML = `<span class="env-badge env-${ENV.toLowerCase()}">${ENV}</span> <span>${esc(sim.params.label)}</span> <span>Height ${sim.nodes.A.height}</span> <span>Difficulty ${sim.params.bits} bits</span>`;
    const box = $('#module-' + current);
    const focused = document.activeElement && document.activeElement.id;
    box.innerHTML = R[current]();
    if (current === 'mining') renderMiningControls();
    if (current === 'history') renderSnapshots();
    if (focused) { const el = document.getElementById(focused); if (el && box.contains(el)) el.focus(); }
  }
  function route() {
    const h = (location.hash || '#dashboard').slice(1);
    current = MODULES.includes(h) ? h : 'dashboard';
    MODULES.forEach((m) => { $('#module-' + m).closest('section').hidden = m !== current; });
    $$('.studio-nav a').forEach((a) => { if (a.getAttribute('href') === '#' + current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    render();
  }

  function download(name, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function goSearch(q) { ui.search = q; location.hash = '#explorer'; if (current === 'explorer') render(); }

  // ------------------------------------------------------------ events
  document.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button'); if (!t || !t.closest('.studio')) return;
    const d = t.dataset;
    if (d.search) return goSearch(d.search);
    if (d.mine) { const c = d.mine === '1' ? 1 : Math.max(1, Math.min(1000, Number($('#mine-count').value) || 1)); return runMining(c, d.mine === 'auto'); }
    if (t.id === 'mine-pause' && ui.mining) { ui.mining.paused = !ui.mining.paused; return renderMiningControls(); }
    if (t.id === 'mine-stop' && ui.mining) { ui.mining.stop = true; return; }
    if (d.mineNode) { t.disabled = true; const r = await mineOne(d.mineNode, sim.wallets[0].address); return changed(r.ok ? `Node ${d.mineNode} mined block ${r.height}.` : 'Mining failed: ' + r.error); }
    if (d.outage) { sim.network.setOnline(d.outage, !sim.nodes[d.outage].online); sim.network.flush(); sim.record('network', `Node ${d.outage} ${sim.nodes[d.outage].online ? 'restored' : 'outage'}`); return changed(); }
    if (d.link) { const [a, b] = d.link.split('-'); if (sim.network.linked(a, b)) sim.network.disconnect(a, b); else { sim.network.connect(a, b); sim.network.flush(); } sim.record('network', `Link ${a}-${b} ${sim.network.linked(a, b) ? 'connected' : 'disconnected'}`); return changed(); }
    if (d.exportWallet) { const w = sim.wallets[Number(d.exportWallet)]; const n = sim.nodes[ui.node]; const v = S.walletView(n, w.address);
      return download(`liorah-sim-wallet-${w.name.replace(/\W+/g, '-').toLowerCase()}.json`, { label: S.LABEL, environment: ENV, node: ui.node, height: n.height, wallet: w, spendable: v.spendable.toString(), immature: v.immature.toString(), history: S.walletHistory(n, w.address).map((r) => ({ txid: r.txid, height: r.height, confirmations: r.confirmations, received: r.received.toString(), sent: r.sent.toString() })) }); }
    if (d.restore) { const s = (await Store.snapshots()).find((x) => x.id === Number(d.restore)); if (s) { try { sim = S.importSession(s.session); return changed('Snapshot restored and re-validated.'); } catch (e) { return setStatus('Snapshot invalid: ' + e.message); } } return; }
    if (d.delsnap) { await Store.delSnapshot(Number(d.delsnap)); return renderSnapshots(); }
    switch (d.act) {
      case 'validate': ui.validate = NODES.map((x) => { const r = sim.nodes[x].verifyChain(); return `<p>Node ${x}: ${badge(r.ok ? 'PASS' : 'FAIL')} ${r.ok ? 'height ' + r.height + ' re-validated from the simulated genesis' : esc(r.error)}</p>`; }).join(''); sim.record('validate', 'Chains re-validated'); return changed();
      case 'add-wallet': if (sim.wallets.length < 8) { const i = sim.wallets.length; sim.wallets.push({ name: 'Wallet ' + String.fromCharCode(65 + i), address: S.walletAddress(sim.seed, i) }); sim.record('wallet', 'Added Wallet ' + String.fromCharCode(65 + i)); } return changed();
      case 'reset': if (!confirm('Reset the simulation? The current session is replaced by a clean state with the same parameters.')) return; newSim({ mode: sim.params.mode, bits: sim.genesis.header.bits, seed: sim.seed }); ui.validate = ''; return changed('Simulation reset to a clean state.');
      case 'double-spend': { if (!lastTx) return; const n = sim.nodes[ui.node]; const before = S.walletView(n, lastTx.from);
        const conflict = { version: 1, inputs: lastTx.tx.inputs, outputs: [{ value: lastTx.amount, address: lastTx.from }] }; const r = n.acceptTx(conflict);
        const after = S.walletView(n, lastTx.from); const unchanged = before.spendable === after.spendable && before.reserved === after.reserved;
        ui.txResult = { ok: false, error: r.ok ? 'ACCEPTED (unexpected)' : r.error, checks: [{ name: 'duplicate spend', ok: !r.ok, detail: r.ok ? 'Conflicting spend was accepted' : 'Conflicting spend rejected: ' + (r.detail || r.error) }, { name: 'balances unchanged', ok: unchanged, detail: `Spendable ${lio(after.spendable)}` }] };
        sim.record('tx', 'Duplicate spend attempt ' + (r.ok ? 'accepted' : 'rejected: ' + r.error)); return changed(); }
      case 'confirm': { const r = await mineOne(ui.node, ($('#tx-from') || {}).value || sim.wallets[0].address); return changed(r.ok ? `Block ${r.height} mined on node ${ui.node}; pending transactions confirmed.` : 'Mining failed: ' + r.error); }
      case 'sync': NODES.forEach((a) => NODES.forEach((b) => { if (a < b) sim.network.syncPair(a, b); })); sim.network.flush(); sim.record('network', 'Sync all'); return changed();
      case 'tick': sim.network.advance(1); return changed();
      case 'deliver': { let i = 0; while (sim.network.queue.length && i++ < 200) sim.network.advance(1); return changed(); }
      case 'run-consensus': consensus = SC.runAll(); sim.record('consensus', `Consensus lab: ${consensus.filter((r) => r.status === 'PASS').length}/${consensus.length} PASS`); return changed();
      case 'save': persist(); return;
      case 'snapshot': await Store.addSnapshot({ savedAt: new Date().toISOString(), height: sim.nodes.A.height, session: S.exportSession(sim, ENV) }); sim.record('snapshot', 'Snapshot saved'); return changed('Snapshot saved.');
      case 'export': return download(`liorah-studio-session-${ENV.toLowerCase()}.json`, S.exportSession(sim, ENV));
      case 'wipe': if (!confirm('Delete all Liorah Lab data stored in this browser for ' + ENV + '?')) return; await Store.clearAll(); newSim({}); return changed('Stored data deleted; a clean simulation was started.');
    }
  });
  document.addEventListener('submit', (ev) => {
    const f = ev.target; if (!f.closest('.studio')) return; ev.preventDefault();
    if (f.id === 'init-form') {
      if (!confirm('Start a new simulation? The current session is replaced.')) return;
      try { newSim({ mode: $('#init-mode').value, bits: Math.min(24, Number($('#init-bits').value)), seed: $('#init-seed').value || 'liorah-research-studio' }); ui.validate = ''; changed('New simulation initialised.'); }
      catch (e) { setStatus('Invalid parameters: ' + e.message); }
    } else if (f.id === 'tx-form') {
      ui.node = $('#tx-node').value;
      const from = $('#tx-from').value, to = $('#tx-to').value.trim().toLowerCase();
      const r = sim.send(ui.node, from, to, $('#tx-amount').value, $('#tx-fee').value);
      ui.txResult = r; if (r.ok) lastTx = { tx: r.tx, from, amount: r.amount };
      if (!r.ok) sim.record('tx', 'Rejected transfer: ' + r.error);
      changed(r.ok ? 'Transaction pending.' : 'Transaction rejected: ' + r.error);
    } else if (f.id === 'explorer-form') { ui.search = $('#explorer-q').value; render(); }
  });
  document.addEventListener('change', async (ev) => {
    const t = ev.target; if (!t.closest('.studio')) return;
    if (['sim-node', 'wallet-node', 'explorer-node', 'mine-node', 'tx-node'].includes(t.id)) {
      ui.node = t.value;
      if (t.id !== 'mine-node' && t.id !== 'tx-node') render();
    }
    if (t.dataset.delay) { const [a, b] = t.dataset.delay.split('-'); sim.network.setDelay(a, b, Number(t.value)); sim.record('network', `Delay ${a}-${b} = ${t.value} ticks`); changed(); }
    if (t.id === 'import-file' && t.files[0]) {
      const file = t.files[0];
      if (file.size > 20 * 1024 * 1024) return setStatus('Import rejected: file larger than 20 MB.');
      try { sim = S.importSession(JSON.parse(await file.text())); consensus = null; changed('Session imported and re-validated.'); }
      catch (e) { setStatus('Import rejected: ' + e.message); }
    }
  });
  window.addEventListener('hashchange', route);

  // ------------------------------------------------------------ boot
  async function boot() {
    if (location.protocol !== 'file:') {
      try { const r = await fetch('assets/data/build-info.json', { cache: 'no-store' }); if (r.ok) build = Object.assign(build, await r.json()); } catch (e) { /* metadata optional */ }
    }
    if (location.protocol !== 'file:') {
      try { const r = await fetch('assets/data/environment.json', { cache: 'no-store' }); if (r.ok) { const e = (await r.json()).environment; if (['TEST', 'UAT', 'PROD'].includes(e)) ENV = e; } } catch (e) { /* hostname fallback */ }
    }
    const ok = await Store.open();
    let restored = false;
    if (ok) {
      try { const cur = await Store.get('current'); if (cur && cur.session) { sim = S.importSession(cur.session); consensus = cur.consensus || null; restored = true; } }
      catch (e) { setStatus('Stored session could not be validated and was not loaded: ' + e.message); }
    }
    if (!sim) newSim({});
    document.documentElement.dataset.studioEnv = ENV;
    route();
    $('.studio').dataset.ready = 'true';
    setStatus(restored ? `Session restored from this browser (${Store.name}).` : ok ? 'New simulation started.' : 'Browser storage unavailable: the session will not persist.');
    if (!restored && ok) persist();
  }
  window.LiorahStudio = { get sim() { return sim; }, get env() { return ENV; }, store: Store };
  boot();
})();
