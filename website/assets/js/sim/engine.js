/* LIORAH Research Studio — simulation engine (browser, Web Worker and Node).
   SIMULATION ONLY. NO MONETARY VALUE. NOT A LIVE CRYPTOCURRENCY NETWORK.
   This is an educational model of Bitcoin-derived rules written in JavaScript. It is not
   LIORAH Core, it does not use Bitcoin Core code, it never touches a network, and its
   "simulated genesis" is not the LIORAH Genesis Block (LIO-013.05, gated).
   All amounts are BigInt Lumi (1 LIRH = 100,000,000 Lumi). No floating-point arithmetic.
   Simplifications (documented, deliberate): ownership is a simulated owner field, not a
   digital signature; difficulty is a leading-zero-bit target chosen per block (minimum
   enforced) instead of Bitcoin's 2016-block retarget; timestamps are a simulated clock. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LiorahSim = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LABEL = 'SIMULATION ONLY. NO MONETARY VALUE. NOT A LIVE CRYPTOCURRENCY NETWORK.';
  const ENGINE_VERSION = '1.0.0';
  const LUMI_PER_LIO = 100000000n;
  const INITIAL_SUBSIDY = 50n * LUMI_PER_LIO;
  const MAX_MONEY = 21000000n * LUMI_PER_LIO;
  const GENESIS_TAG = 'From a single light, a thousand generations shall rise.';
  const SIM_EPOCH = 1767225600; // 2026-01-01T00:00:00Z, simulated clock origin
  const MIN_BITS = 1;           // simulated proof-of-work limit (leading zero bits)
  const MAX_BITS = 32;
  const ADDRESS_RE = /^lsim1[0-9a-f]{38}$/;

  const MODES = {
    reference: { mode: 'reference', label: 'Reference monetary mode', halvingInterval: 210000, maturity: 100, accelerated: false },
    accelerated: { mode: 'accelerated', label: 'ACCELERATED MODE — non-reference schedule for demonstration only', halvingInterval: 100, maturity: 10, accelerated: true },
  };

  // ---------------------------------------------------------------- SHA-256
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const W = new Uint32Array(64);

  function sha256(msg) {
    const len = msg.length;
    const total = ((len + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(total);
    buf.set(msg);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 4, (len * 8) >>> 0);
    dv.setUint32(total - 8, Math.floor(len / 0x20000000));
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a,
      h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const x = W[i - 15], y = W[i - 2];
        const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
      h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
    }
    const out = new Uint8Array(32);
    const o = new DataView(out.buffer);
    [h0, h1, h2, h3, h4, h5, h6, h7].forEach((v, i) => o.setUint32(i * 4, v >>> 0));
    return out;
  }
  const sha256d = (b) => sha256(sha256(b));
  const enc = new TextEncoder();
  const utf8 = (s) => enc.encode(s);
  const toHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  function fromHex(h) {
    if (!/^([0-9a-f]{2})*$/.test(h)) throw new Error('bad hex');
    const out = new Uint8Array(h.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(h.substr(i * 2, 2), 16);
    return out;
  }
  const sha256Hex = (s) => toHex(sha256(utf8(s)));
  const ZERO_HASH = '0'.repeat(64);

  function leadingZeroBits(b) {
    let n = 0;
    for (let i = 0; i < b.length; i++) {
      if (b[i] === 0) { n += 8; continue; }
      return n + Math.clz32(b[i]) - 24;
    }
    return n;
  }

  // ---------------------------------------------------------------- Amounts
  function formatLio(v) {
    if (typeof v !== 'bigint') throw new TypeError('amount must be BigInt');
    const neg = v < 0n; const a = neg ? -v : v;
    return (neg ? '-' : '') + (a / LUMI_PER_LIO).toString() + '.' + (a % LUMI_PER_LIO).toString().padStart(8, '0');
  }
  function parseLio(input) {
    const s = String(input == null ? '' : input).trim();
    if (s === '') return { ok: false, error: 'Amount is required' };
    if (/^-/.test(s)) return { ok: false, error: 'Amount must be positive' };
    const m = /^(\d{1,8})(?:\.(\d+))?$/.exec(s);
    if (!m) return { ok: false, error: 'Amount must be a decimal number of LIRH' };
    const frac = m[2] || '';
    if (frac.length > 8) return { ok: false, error: 'At most 8 decimal places (1 Lumi = 0.00000001 LIRH)' };
    const v = BigInt(m[1]) * LUMI_PER_LIO + BigInt((frac + '00000000').slice(0, 8));
    if (v > MAX_MONEY) return { ok: false, error: 'Amount exceeds the 21,000,000 LIRH money range' };
    return { ok: true, value: v };
  }

  // ---------------------------------------------------------------- Monetary policy
  function makeParams(mode, bits) {
    const m = MODES[mode];
    if (!m) throw new Error('unknown mode ' + mode);
    const b = Number(bits);
    if (!Number.isInteger(b) || b < MIN_BITS || b > MAX_BITS) throw new Error('difficulty bits out of range');
    return Object.assign({}, m, { bits: b, minBits: MIN_BITS });
  }
  function subsidy(height, params) {
    const halvings = Math.floor(height / params.halvingInterval);
    if (halvings >= 64) return 0n;
    return INITIAL_SUBSIDY >> BigInt(halvings);
  }
  /** Sum of subsidy(h) for h = 0..∞ (includes the unspendable genesis output). */
  function scheduledSupply(params) {
    let total = 0n, era = 0;
    for (;;) {
      const s = subsidy(era * params.halvingInterval, params);
      if (s === 0n) return { total, eras: era, zeroFrom: era * params.halvingInterval };
      total += s * BigInt(params.halvingInterval); era++;
    }
  }
  /** Sum of subsidy(h) for h = 0..height inclusive. */
  function scheduledToHeight(height, params) {
    let total = 0n, h = 0;
    while (h <= height) {
      const s = subsidy(h, params);
      if (s === 0n) break;
      const eraEnd = Math.min(height, (Math.floor(h / params.halvingInterval) + 1) * params.halvingInterval - 1);
      total += s * BigInt(eraEnd - h + 1); h = eraEnd + 1;
    }
    return total;
  }

  // ---------------------------------------------------------------- Transactions and blocks
  function txSerialize(tx) {
    return JSON.stringify([tx.version, tx.coinbase ? [tx.coinbase.height, tx.coinbase.tag] : null,
      tx.inputs.map((i) => [i.txid, i.vout, i.owner]),
      tx.outputs.map((o) => [o.value.toString(), o.address || null, o.script || null])]);
  }
  const txid = (tx) => toHex(sha256d(utf8(txSerialize(tx))));
  function merkleRoot(ids) {
    let level = ids.map(fromHex);
    if (!level.length) return ZERO_HASH;
    while (level.length > 1) {
      if (level.length % 2) level.push(level[level.length - 1]);
      const next = [];
      for (let i = 0; i < level.length; i += 2) {
        const c = new Uint8Array(64); c.set(level[i]); c.set(level[i + 1], 32); next.push(sha256d(c));
      }
      level = next;
    }
    return toHex(level[0]);
  }
  function headerBytes(h) {
    const b = new Uint8Array(80); const dv = new DataView(b.buffer);
    dv.setUint32(0, h.version, true); b.set(fromHex(h.prev), 4); b.set(fromHex(h.merkle), 36);
    dv.setUint32(68, h.time >>> 0, true); dv.setUint32(72, h.bits, true); dv.setUint32(76, h.nonce >>> 0, true);
    return b;
  }
  const blockHash = (h) => toHex(sha256d(headerBytes(h)));
  const workOf = (bits) => 1n << BigInt(bits);

  /** Bounded nonce search. Returns {found, nonce, hash, tries}. */
  function searchNonce(header, startNonce, maxTries) {
    const b = headerBytes(header); const dv = new DataView(b.buffer);
    const end = Math.min(0xffffffff, startNonce + maxTries - 1);
    for (let n = startNonce; n <= end; n++) {
      dv.setUint32(76, n, true);
      const d = sha256d(b);
      if (leadingZeroBits(d) >= header.bits) return { found: true, nonce: n, hash: toHex(d), tries: n - startNonce + 1 };
    }
    return { found: false, nonce: end, tries: end - startNonce + 1 };
  }
  function mineHeader(header, maxTries = 1 << 26) {
    const r = searchNonce(header, 0, maxTries);
    if (!r.found) throw new Error('nonce space exhausted within bound');
    header.nonce = r.nonce; return r;
  }
  function finalizeBlock(header, txs) {
    const ids = txs.map(txid);
    header.merkle = merkleRoot(ids);
    return { header, txs, hash: blockHash(header) };
  }

  function makeGenesis(params) {
    const cb = { version: 1, coinbase: { height: 0, tag: GENESIS_TAG }, inputs: [],
      outputs: [{ value: INITIAL_SUBSIDY, address: null, script: 'OP_RETURN' }] };
    const header = { version: 1, prev: ZERO_HASH, merkle: ZERO_HASH, time: SIM_EPOCH, bits: params.bits, nonce: 0 };
    header.merkle = merkleRoot([txid(cb)]);
    mineHeader(header);
    return { header, txs: [cb], hash: blockHash(header) };
  }

  const outKey = (id, vout) => id + ':' + vout;
  const isAmount = (v) => typeof v === 'bigint' && v > 0n && v <= MAX_MONEY;

  /** Contextual transaction check against a UTXO view. Does not mutate the view. */
  function checkTx(tx, view, spendHeight, params, extraSpent) {
    const checks = [];
    const fail = (code, detail) => { checks.push({ name: code, ok: false, detail }); return { ok: false, error: code, detail, checks }; };
    if (tx.coinbase) return fail('bad-txns-coinbase-not-allowed', 'Coinbase only as the first transaction of a block');
    if (!tx.inputs.length) return fail('bad-txns-vin-empty', 'No inputs');
    if (!tx.outputs.length) return fail('bad-txns-vout-empty', 'No outputs');
    let outSum = 0n;
    for (const o of tx.outputs) {
      if (!isAmount(o.value)) return fail('bad-txns-vout-range', 'Each output must be a positive integer amount within the money range');
      if (!ADDRESS_RE.test(o.address || '')) return fail('bad-txns-vout-address', 'Invalid simulated recipient identifier');
      outSum += o.value;
    }
    if (outSum > MAX_MONEY) return fail('bad-txns-txouttotal-toolarge', 'Output total exceeds the money range');
    checks.push({ name: 'outputs', ok: true, detail: 'Outputs are positive BigInt Lumi amounts within range' });
    const seen = new Set(); let inSum = 0n;
    for (const i of tx.inputs) {
      const k = outKey(i.txid, i.vout);
      if (seen.has(k)) return fail('bad-txns-inputs-duplicate', 'The same output is spent twice in one transaction');
      seen.add(k);
      if (extraSpent && extraSpent.has(k)) return fail('txn-mempool-conflict', 'Duplicate spend: output already spent by a pending transaction');
      const u = view.get(k);
      if (!u) return fail('bad-txns-inputs-missingorspent', 'Input does not exist or is already spent');
      if (u.address !== i.owner) return fail('bad-txns-owner-mismatch', 'Simulated owner does not match the output being spent');
      if (u.coinbase && spendHeight - u.height < params.maturity)
        return fail('bad-txns-premature-spend-of-coinbase', `Coinbase from height ${u.height} matures at height ${u.height + params.maturity}`);
      inSum += u.value;
    }
    checks.push({ name: 'inputs', ok: true, detail: 'All inputs exist, are unspent, owned and mature' });
    if (inSum < outSum) return fail('bad-txns-in-belowout', 'Outputs exceed inputs');
    const fee = inSum - outSum;
    checks.push({ name: 'balance', ok: true, detail: `Inputs ${formatLio(inSum)} = outputs ${formatLio(outSum)} + fee ${formatLio(fee)}` });
    return { ok: true, fee, inSum, outSum, checks };
  }

  /** Full contextual block validation. Does not mutate the view. */
  function validateBlock(block, parent, view, params) {
    const bad = (error, detail) => ({ ok: false, error, detail });
    const h = block.header;
    if (!h || h.version !== 1 || !Number.isInteger(h.time) || !Number.isInteger(h.bits) || !Number.isInteger(h.nonce)) return bad('bad-header', 'Malformed header');
    const hash = blockHash(h);
    if (h.bits < params.minBits || h.bits > MAX_BITS) return bad('bad-diffbits', 'Difficulty below the simulated proof-of-work limit');
    if (leadingZeroBits(fromHex(hash)) < h.bits) return bad('high-hash', 'Proof of work does not meet the declared target');
    if (h.prev !== parent.hash) return bad('bad-prevblk', 'Previous-block reference mismatch');
    if (h.time <= parent.block.header.time) return bad('time-too-old', 'Timestamp not after parent');
    if (!Array.isArray(block.txs) || !block.txs.length) return bad('bad-blk-length', 'Block has no transactions');
    const ids = block.txs.map(txid);
    if (new Set(ids).size !== ids.length) return bad('bad-txns-duplicate', 'Duplicate transaction in block');
    if (merkleRoot(ids) !== h.merkle) return bad('bad-txnmrklroot', 'Merkle root mismatch');
    const height = parent.height + 1;
    const cb = block.txs[0];
    if (!cb.coinbase) return bad('bad-cb-missing', 'First transaction is not a coinbase');
    if (cb.coinbase.height !== height) return bad('bad-cb-height', 'Coinbase height mismatch');
    if (cb.inputs.length) return bad('bad-cb-inputs', 'Coinbase must not spend inputs');
    const spent = new Set(); const created = []; let fees = 0n;
    const overlay = { get: (k) => (spent.has(k) ? undefined : (createdMap.get(k) || view.get(k))) };
    const createdMap = new Map();
    for (let t = 1; t < block.txs.length; t++) {
      const tx = block.txs[t];
      if (tx.coinbase) return bad('bad-cb-multiple', 'More than one coinbase');
      const r = checkTx(tx, overlay, height, params);
      if (!r.ok) return bad(r.error, r.detail);
      fees += r.fee;
      tx.inputs.forEach((i) => spent.add(outKey(i.txid, i.vout)));
      tx.outputs.forEach((o, n) => createdMap.set(outKey(ids[t], n), { value: o.value, address: o.address, height, coinbase: false }));
    }
    let cbOut = 0n;
    for (const o of cb.outputs) {
      if (!(typeof o.value === 'bigint' && o.value >= 0n && o.value <= MAX_MONEY)) return bad('bad-txns-vout-range', 'Coinbase output out of range');
      if (!ADDRESS_RE.test(o.address || '')) return bad('bad-cb-address', 'Coinbase must pay a simulated identifier');
      cbOut += o.value;
    }
    const allowed = subsidy(height, params) + fees;
    if (cbOut > allowed) return bad('bad-cb-amount', `Coinbase pays ${formatLio(cbOut)} but subsidy + fees is ${formatLio(allowed)}`);
    cb.outputs.forEach((o, n) => created.push([outKey(ids[0], n), { value: o.value, address: o.address, height, coinbase: true }]));
    for (const [k, v] of createdMap) if (!spent.has(k)) created.push([k, v]);
    return { ok: true, hash, height, fees, coinbaseValue: cbOut, delta: { spent: [...spent].filter((k) => !createdMap.has(k)), created } };
  }
  function applyDelta(view, delta) {
    for (const k of delta.spent) view.delete(k);
    for (const [k, v] of delta.created) view.set(k, v);
  }
  const clone = (x) => structuredClone(x);

  // ---------------------------------------------------------------- Node
  class Node {
    constructor(name, params, genesis) {
      this.name = name; this.params = params; this.online = true;
      this.index = new Map(); this.invalid = new Map(); this.orphans = new Map();
      this.mempool = new Map(); this.utxo = new Map(); this.events = [];
      const g = clone(genesis); g.hash = blockHash(g.header);
      this.genesisHash = g.hash;
      this.index.set(g.hash, { block: g, hash: g.hash, height: 0, work: workOf(g.header.bits), parent: null, delta: { spent: [], created: [] }, fees: 0n });
      this.tip = g.hash;
    }
    get tipEntry() { return this.index.get(this.tip); }
    get height() { return this.tipEntry.height; }
    chain(hash = this.tip) { const out = []; for (let h = hash; h; h = this.index.get(h).parent) out.push(h); return out.reverse(); }
    replay(hash) { const v = new Map(); for (const h of this.chain(hash)) applyDelta(v, this.index.get(h).delta); return v; }
    mempoolSpent() { const s = new Set(); for (const tx of this.mempool.values()) tx.inputs.forEach((i) => s.add(outKey(i.txid, i.vout))); return s; }
    note(msg) { this.events.push(msg); if (this.events.length > 200) this.events.shift(); }

    acceptBlock(input) {
      const block = clone(input);
      block.hash = blockHash(block.header);
      if (this.index.has(block.hash)) return { ok: true, duplicate: true, hash: block.hash };
      if (this.invalid.has(block.hash)) return { ok: false, error: this.invalid.get(block.hash), hash: block.hash };
      const parent = this.index.get(block.header.prev);
      if (!parent) {
        const list = this.orphans.get(block.header.prev) || [];
        if (list.length < 50 && !list.some((b) => b.hash === block.hash)) list.push(block);
        this.orphans.set(block.header.prev, list);
        return { ok: false, orphan: true, error: 'prev-blk-not-found', hash: block.hash };
      }
      const view = block.header.prev === this.tip ? this.utxo : this.replay(block.header.prev);
      const r = validateBlock(block, parent, view, this.params);
      if (!r.ok) { this.invalid.set(block.hash, r.error); this.note(`rejected block ${block.hash.slice(0, 12)}: ${r.error}`); return { ok: false, error: r.error, detail: r.detail, hash: block.hash }; }
      const entry = { block, hash: block.hash, height: r.height, work: parent.work + workOf(block.header.bits), parent: parent.hash, delta: r.delta, fees: r.fees };
      this.index.set(block.hash, entry);
      const res = { ok: true, hash: block.hash, height: r.height, tipChanged: false, reorg: false, disconnected: 0 };
      if (entry.work > this.tipEntry.work) {
        if (parent.hash === this.tip) { applyDelta(this.utxo, r.delta); this.tip = block.hash; this.refreshMempool([]); }
        else {
          const oldChain = this.chain(); this.tip = block.hash;
          const keep = new Set(this.chain());
          const gone = oldChain.filter((h) => !keep.has(h));
          this.utxo = this.replay(this.tip);
          const back = []; gone.forEach((h) => this.index.get(h).block.txs.slice(1).forEach((tx) => back.push(tx)));
          this.refreshMempool(back);
          res.reorg = true; res.disconnected = gone.length;
          this.note(`reorganised: ${gone.length} block(s) disconnected, new tip height ${r.height}`);
        }
        res.tipChanged = true;
      }
      const waiting = this.orphans.get(block.hash);
      if (waiting) { this.orphans.delete(block.hash); waiting.forEach((b) => this.acceptBlock(b)); }
      return res;
    }
    refreshMempool(extra) {
      const txs = [...extra, ...this.mempool.values()];
      this.mempool = new Map();
      for (const tx of txs) this.acceptTx(tx, true);
    }
    acceptTx(input, quiet) {
      const tx = clone(input); const id = txid(tx);
      if (this.mempool.has(id)) return { ok: false, error: 'txn-already-in-mempool', txid: id, checks: [] };
      const spentByPool = this.mempoolSpent();
      const r = checkTx(tx, this.utxo, this.height + 1, this.params, spentByPool);
      if (!r.ok && r.error === 'bad-txns-inputs-missingorspent' &&
        tx.inputs.some((i) => this.mempool.has(i.txid))) { r.error = 'bad-txns-unconfirmed-input'; r.detail = 'Simulation policy: spend only confirmed outputs'; }
      if (!r.ok) { if (!quiet) this.note(`rejected tx ${id.slice(0, 12)}: ${r.error}`); return Object.assign({ txid: id }, r); }
      this.mempool.set(id, tx);
      return Object.assign({ txid: id }, r);
    }
    template(minerAddress, bits, maxTxs = 500) {
      const tip = this.tipEntry; const height = tip.height + 1;
      const view = new Map(this.utxo); const txs = []; let fees = 0n;
      for (const tx of this.mempool.values()) {
        if (txs.length >= maxTxs) break;
        const r = checkTx(tx, view, height, this.params);
        if (!r.ok) continue;
        fees += r.fee; const id = txid(tx);
        tx.inputs.forEach((i) => view.delete(outKey(i.txid, i.vout)));
        tx.outputs.forEach((o, n) => view.set(outKey(id, n), { value: o.value, address: o.address, height, coinbase: false }));
        txs.push(clone(tx));
      }
      const cb = { version: 1, coinbase: { height, tag: 'LIORAH Research Studio simulated coinbase' }, inputs: [],
        outputs: [{ value: subsidy(height, this.params) + fees, address: minerAddress }] };
      const all = [cb, ...txs];
      const header = { version: 1, prev: tip.hash, merkle: merkleRoot(all.map(txid)), time: tip.block.header.time + 600, bits, nonce: 0 };
      return { header, txs: all, height, fees };
    }
    getTx(id) {
      const chain = this.chain();
      for (let i = chain.length - 1; i >= 0; i--) {
        const e = this.index.get(chain[i]);
        const n = e.block.txs.findIndex((t) => txid(t) === id);
        if (n >= 0) return { tx: e.block.txs[n], height: e.height, block: e.hash, index: n, confirmations: this.height - e.height + 1 };
      }
      if (this.mempool.has(id)) return { tx: this.mempool.get(id), height: null, block: null, confirmations: 0 };
      return null;
    }
    blockAt(height) { const c = this.chain(); return height >= 0 && height < c.length ? this.index.get(c[height]) : null; }
    /** Independent re-validation of the active chain from the simulated genesis. */
    verifyChain() {
      const fresh = new Node(this.name + '-verify', this.params, this.index.get(this.genesisHash).block);
      const chain = this.chain();
      for (let i = 1; i < chain.length; i++) {
        const r = fresh.acceptBlock(this.index.get(chain[i]).block);
        if (!r.ok) return { ok: false, height: i, error: r.error };
      }
      const same = fresh.tip === this.tip && fresh.utxo.size === this.utxo.size && [...fresh.utxo.keys()].every((k) => this.utxo.has(k));
      return same ? { ok: true, height: this.height } : { ok: false, error: 'utxo-mismatch' };
    }
    supply() {
      let utxoTotal = 0n; for (const u of this.utxo.values()) utxoTotal += u.value;
      let coinbaseOut = 0n, fees = 0n, txCount = 0;
      for (const h of this.chain()) {
        const e = this.index.get(h); txCount += e.block.txs.length;
        if (e.height === 0) continue;
        e.block.txs[0].outputs.forEach((o) => { coinbaseOut += o.value; });
        fees += e.fees;
      }
      const scheduled = scheduledToHeight(this.height, this.params);
      const newMoney = coinbaseOut - fees;
      return { height: this.height, txCount, utxoTotal, coinbaseOut, fees, scheduled, scheduledSpendable: scheduled - INITIAL_SUBSIDY,
        genesisUnspendable: INITIAL_SUBSIDY, conserved: utxoTotal === newMoney, withinSchedule: newMoney <= scheduled - INITIAL_SUBSIDY };
    }
  }

  // ---------------------------------------------------------------- Wallet helpers (simulated, no keys)
  function walletAddress(seed, i) { return 'lsim1' + sha256Hex(`LIORAH-SIM|${seed}|wallet|${i}`).slice(0, 38); }
  function walletView(node, address) {
    const reserved = node.mempoolSpent(); const spendHeight = node.height + 1;
    const utxos = []; let mature = 0n, immature = 0n, reservedSum = 0n;
    for (const [k, u] of node.utxo) {
      if (u.address !== address) continue;
      const isMature = !u.coinbase || spendHeight - u.height >= node.params.maturity;
      const isReserved = reserved.has(k);
      utxos.push({ outpoint: k, value: u.value, height: u.height, coinbase: u.coinbase, mature: isMature, reserved: isReserved, confirmations: node.height - u.height + 1 });
      if (isReserved) reservedSum += u.value; else if (isMature) mature += u.value; else immature += u.value;
    }
    let pendingIn = 0n;
    for (const tx of node.mempool.values()) tx.outputs.forEach((o) => { if (o.address === address) pendingIn += o.value; });
    utxos.sort((a, b) => a.height - b.height || (a.outpoint < b.outpoint ? -1 : 1));
    return { address, utxos, spendable: mature, immature, reserved: reservedSum, pendingIn, confirmed: mature + immature + reservedSum };
  }
  function walletHistory(node, address) {
    const outs = new Map(); const rows = [];
    const visit = (tx, height, confs) => {
      const id = txid(tx); let recv = 0n, sent = 0n;
      tx.inputs.forEach((i) => { const o = outs.get(outKey(i.txid, i.vout)); if (o && o.address === address) sent += o.value; });
      tx.outputs.forEach((o, n) => { outs.set(outKey(id, n), o); if (o.address === address) recv += o.value; });
      if (recv || sent) rows.push({ txid: id, height, confirmations: confs, coinbase: !!tx.coinbase, received: recv, sent, net: recv - sent });
    };
    for (const h of node.chain()) { const e = node.index.get(h); e.block.txs.forEach((tx) => visit(tx, e.height, node.height - e.height + 1)); }
    for (const tx of node.mempool.values()) visit(tx, null, 0);
    return rows.reverse();
  }
  /** Builds a simulated transfer with explicit validation steps. */
  function createTransfer(node, from, to, amountInput, feeInput) {
    const checks = []; const add = (name, ok, detail) => { checks.push({ name, ok, detail }); return ok; };
    const result = (ok, extra) => Object.assign({ ok, checks }, extra || {});
    if (!add('sender', ADDRESS_RE.test(from || ''), 'Sender is a simulated wallet identifier')) return result(false, { error: 'invalid-sender' });
    if (!add('recipient', ADDRESS_RE.test(to || ''), 'Recipient is a simulated wallet identifier (lsim1…)')) return result(false, { error: 'invalid-recipient' });
    const a = typeof amountInput === 'bigint' ? (amountInput > 0n ? { ok: true, value: amountInput } : { ok: false, error: 'Amount must be positive' }) : parseLio(amountInput);
    if (!add('amount', a.ok && a.value > 0n, a.ok ? (a.value > 0n ? `${formatLio(a.value)} LIRH (${a.value} Lumi, integer)` : 'Amount must be positive') : a.error)) return result(false, { error: 'invalid-amount' });
    const f = typeof feeInput === 'bigint' ? { ok: feeInput >= 0n, value: feeInput } : (String(feeInput).trim() === '0' ? { ok: true, value: 0n } : parseLio(feeInput));
    if (!add('fee', f.ok && f.value <= LUMI_PER_LIO, f.ok ? (f.value <= LUMI_PER_LIO ? `${formatLio(f.value)} LIRH` : 'Fee above 1 LIRH rejected by simulation policy') : f.error)) return result(false, { error: 'invalid-fee' });
    const w = walletView(node, from); const need = a.value + f.value;
    if (w.spendable < need) {
      const maturity = w.spendable + w.immature >= need;
      add(maturity ? 'maturity' : 'balance', false, maturity
        ? `Only ${formatLio(w.spendable)} LIRH is mature; ${formatLio(w.immature)} LIRH coinbase rewards are immature (maturity ${node.params.maturity} blocks)`
        : `Spendable ${formatLio(w.spendable)} LIRH is less than amount + fee ${formatLio(need)} LIRH`);
      return result(false, { error: maturity ? 'immature-funds' : 'insufficient-funds' });
    }
    add('balance', true, `Spendable ${formatLio(w.spendable)} LIRH covers ${formatLio(need)} LIRH`);
    const inputs = []; let got = 0n;
    for (const u of w.utxos) { if (!u.mature || u.reserved) continue; const [id, vout] = u.outpoint.split(':'); inputs.push({ txid: id, vout: Number(vout), owner: from }); got += u.value; if (got >= need) break; }
    const change = got - need;
    const outputs = [{ value: a.value, address: to }];
    if (change > 0n) outputs.push({ value: change, address: from });
    add('change', true, `Change ${formatLio(change)} LIRH returned to sender`);
    const tx = { version: 1, inputs, outputs };
    return result(true, { tx, txid: txid(tx), amount: a.value, fee: f.value, change });
  }

  // ---------------------------------------------------------------- Network of independent nodes
  class Network {
    constructor(nodes) { this.nodes = nodes; this.links = new Map(); this.queue = []; this.tick = 0; this.log = []; this.seq = 0; }
    key(a, b) { return [a, b].sort().join('-'); }
    linked(a, b) { return this.links.has(this.key(a, b)); }
    peers(n) { return Object.keys(this.nodes).filter((p) => p !== n && this.linked(n, p)); }
    note(m) { this.log.push(`t${this.tick} ${m}`); if (this.log.length > 300) this.log.shift(); }
    connect(a, b, delay = 0) { this.links.set(this.key(a, b), { delay }); this.note(`connect ${a}↔${b}`); this.syncPair(a, b); }
    disconnect(a, b) { this.links.delete(this.key(a, b)); this.note(`disconnect ${a}↔${b}`); }
    setDelay(a, b, d) { const l = this.links.get(this.key(a, b)); if (l) l.delay = Math.max(0, Math.min(100, d | 0)); }
    setOnline(n, on) {
      this.nodes[n].online = on; this.note(`${n} ${on ? 'back online' : 'outage'}`);
      if (on) this.peers(n).forEach((p) => this.syncPair(n, p));
    }
    send(from, to, type, payload) {
      const l = this.links.get(this.key(from, to));
      this.queue.push({ id: ++this.seq, at: this.tick + (l ? l.delay : 0), from, to, type, payload: clone(payload) });
    }
    relay(from, type, payload, except) {
      if (!this.nodes[from].online) return;
      for (const p of this.peers(from)) if (p !== except && this.nodes[p].online) this.send(from, p, type, payload);
    }
    syncPair(a, b) {
      if (!this.linked(a, b) || !this.nodes[a].online || !this.nodes[b].online) return;
      const push = (src, dst) => {
        const S = this.nodes[src], D = this.nodes[dst];
        for (const h of S.chain()) if (!D.index.has(h)) this.send(src, dst, 'block', S.index.get(h).block);
        for (const tx of S.mempool.values()) this.send(src, dst, 'tx', tx);
      };
      push(b, a); push(a, b);
    }
    deliver(m) {
      const to = this.nodes[m.to];
      if (!to.online || !this.nodes[m.from].online || !this.linked(m.from, m.to)) { this.note(`dropped ${m.type} ${m.from}→${m.to}`); return; }
      if (m.type === 'block') {
        const r = to.acceptBlock(m.payload);
        if (r.ok && !r.duplicate) { this.note(`${m.to} accepted block ${r.height} from ${m.from}${r.reorg ? ' (reorg)' : ''}`); this.relay(m.to, 'block', m.payload, m.from); }
        else if (r.orphan) this.syncPair(m.to, m.from);
        else if (!r.ok) this.note(`${m.to} rejected block from ${m.from}: ${r.error}`);
      } else {
        const r = to.acceptTx(m.payload, true);
        if (r.ok) this.relay(m.to, 'tx', m.payload, m.from);
      }
    }
    flush(limit = 200000) {
      let n = 0;
      for (;;) {
        const due = this.queue.filter((m) => m.at <= this.tick);
        if (!due.length || n > limit) return n;
        this.queue = this.queue.filter((m) => m.at > this.tick);
        for (const m of due) { this.deliver(m); n++; }
      }
    }
    advance(ticks = 1) { for (let i = 0; i < ticks; i++) { this.tick++; this.flush(); } }
    converged() { const tips = Object.values(this.nodes).filter((x) => x.online).map((x) => x.tip); return new Set(tips).size <= 1; }
  }

  // ---------------------------------------------------------------- Simulation session
  const NODE_NAMES = ['A', 'B', 'C'];
  class Simulation {
    constructor(opts = {}) {
      this.seed = String(opts.seed || 'liorah-research-studio').slice(0, 64);
      this.params = makeParams(opts.mode || 'reference', opts.bits == null ? 8 : opts.bits);
      this.genesis = makeGenesis(this.params);
      this.nodes = {}; NODE_NAMES.forEach((n) => { this.nodes[n] = new Node(n, this.params, this.genesis); });
      this.network = new Network(this.nodes);
      if (opts.links !== false) { this.network.connect('A', 'B'); this.network.connect('B', 'C'); this.network.connect('A', 'C'); }
      const count = Math.max(2, Math.min(8, opts.wallets || 2));
      this.wallets = Array.from({ length: count }, (_, i) => ({ name: 'Wallet ' + String.fromCharCode(65 + i), address: walletAddress(this.seed, i) }));
      this.history = []; this.record('init', `Simulation initialised (${this.params.label}, ${this.params.bits} bits, seed "${this.seed}")`);
    }
    record(type, text) { this.history.push({ n: this.history.length + 1, type, text, tick: this.network ? this.network.tick : 0 }); if (this.history.length > 1000) this.history.shift(); }
    setBits(bits) { this.params.bits = makeParams(this.params.mode, bits).bits; this.record('difficulty', `Difficulty set to ${bits} leading zero bits`); }
    submitBlock(nodeName, block) {
      const r = this.nodes[nodeName].acceptBlock(block);
      if (r.ok && !r.duplicate) { this.network.relay(nodeName, 'block', block); this.network.flush(); }
      return r;
    }
    mineBlock(nodeName, minerAddress, maxTries) {
      const node = this.nodes[nodeName];
      if (!node.online) return { ok: false, error: 'node-offline' };
      const t = node.template(minerAddress, this.params.bits);
      const m = mineHeader(t.header, maxTries);
      const block = finalizeBlock(t.header, t.txs);
      const r = this.submitBlock(nodeName, block);
      if (r.ok) this.record('block', `Node ${nodeName} mined block ${r.height} (${block.txs.length} tx, fees ${formatLio(t.fees)} LIRH)`);
      return Object.assign({ tries: m.tries, block }, r);
    }
    mineBlocks(nodeName, minerAddress, count) {
      const n = Math.max(0, Math.min(1000, count | 0)); let last = null;
      for (let i = 0; i < n; i++) { last = this.mineBlock(nodeName, minerAddress); if (!last.ok) break; }
      return last;
    }
    send(nodeName, from, to, amount, fee) {
      const node = this.nodes[nodeName];
      const t = createTransfer(node, from, to, amount, fee);
      if (!t.ok) return t;
      const r = node.acceptTx(t.tx);
      if (!r.ok) return Object.assign(t, { ok: false, error: r.error, checks: t.checks.concat([{ name: 'mempool', ok: false, detail: r.detail || r.error }]) });
      t.checks.push({ name: 'mempool', ok: true, detail: 'Accepted into node ' + nodeName + ' mempool (pending)' });
      this.network.relay(nodeName, 'tx', t.tx); this.network.flush();
      this.record('tx', `Tx ${t.txid.slice(0, 12)} ${formatLio(t.amount)} LIRH pending on node ${nodeName}`);
      return t;
    }
    walletName(address) { const w = this.wallets.find((x) => x.address === address); return w ? w.name : null; }
    search(nodeName, q) {
      const node = this.nodes[nodeName]; const s = String(q || '').trim().toLowerCase();
      if (!s) return { kind: 'empty' };
      if (/^\d{1,9}$/.test(s)) { const e = node.blockAt(Number(s)); return e ? { kind: 'block', entry: e } : { kind: 'notfound', query: s }; }
      if (/^[0-9a-f]{64}$/.test(s)) {
        if (node.index.has(s)) return { kind: 'block', entry: node.index.get(s) };
        const t = node.getTx(s); return t ? { kind: 'tx', txid: s, info: t } : { kind: 'notfound', query: s };
      }
      if (ADDRESS_RE.test(s)) return { kind: 'wallet', address: s };
      return { kind: 'invalid', query: s };
    }
  }

  // ---------------------------------------------------------------- Session export / import
  const FORMAT = 'liorah-studio-session';
  const FORMAT_VERSION = 1;
  const encTx = (tx) => ({ version: tx.version, coinbase: tx.coinbase || undefined, inputs: tx.inputs, outputs: tx.outputs.map((o) => ({ value: o.value.toString(), address: o.address, script: o.script })) });
  const encBlock = (b) => ({ header: b.header, txs: b.txs.map(encTx) });
  function decAmount(s) { if (typeof s !== 'string' || !/^\d{1,16}$/.test(s)) throw new Error('invalid amount encoding'); return BigInt(s); }
  function decTx(t) {
    if (!t || t.version !== 1 || !Array.isArray(t.inputs) || !Array.isArray(t.outputs) || t.inputs.length > 1000 || t.outputs.length > 1000) throw new Error('invalid transaction');
    const tx = { version: 1, inputs: t.inputs.map((i) => ({ txid: String(i.txid), vout: Number(i.vout), owner: String(i.owner) })),
      outputs: t.outputs.map((o) => { const out = { value: decAmount(o.value), address: o.address == null ? null : String(o.address) }; if (o.script) out.script = String(o.script); return out; }) };
    if (t.coinbase) tx.coinbase = { height: Number(t.coinbase.height), tag: String(t.coinbase.tag).slice(0, 200) };
    return tx;
  }
  function decBlock(b) {
    const h = b && b.header;
    if (!h || typeof h.prev !== 'string' || typeof h.merkle !== 'string' || !/^[0-9a-f]{64}$/.test(h.prev) || !/^[0-9a-f]{64}$/.test(h.merkle)) throw new Error('invalid block header');
    if (!Array.isArray(b.txs) || b.txs.length > 1001) throw new Error('invalid block');
    const header = { version: Number(h.version), prev: h.prev, merkle: h.merkle, time: Number(h.time), bits: Number(h.bits), nonce: Number(h.nonce) };
    return { header, txs: b.txs.map(decTx), hash: blockHash(header) };
  }
  function exportSession(sim, env) {
    const nodes = {};
    for (const [n, node] of Object.entries(sim.nodes)) {
      const blocks = [...node.index.values()].filter((e) => e.height > 0).sort((a, b) => a.height - b.height).map((e) => encBlock(e.block));
      nodes[n] = { online: node.online, tip: node.tip, blocks, mempool: [...node.mempool.values()].map(encTx) };
    }
    return { format: FORMAT, version: FORMAT_VERSION, engine: ENGINE_VERSION, label: LABEL, environment: env || null,
      params: { mode: sim.params.mode, bits: sim.params.bits, seed: sim.seed, genesisBits: sim.genesis.header.bits }, genesis: sim.genesis.hash,
      wallets: sim.wallets, links: [...sim.network.links].map(([k, v]) => ({ link: k, delay: v.delay })), tick: sim.network.tick,
      nodes, history: sim.history };
  }
  /** Rebuilds a session by re-validating every block on every node. Throws on any invalid content. */
  function importSession(data) {
    if (!data || data.format !== FORMAT) throw new Error('Not a LIORAH Research Studio session file');
    if (data.version !== FORMAT_VERSION) throw new Error('Unsupported session version ' + data.version);
    const p = data.params || {};
    if (!MODES[p.mode]) throw new Error('Unknown monetary mode');
    const sim = new Simulation({ mode: p.mode, bits: p.genesisBits, seed: p.seed, wallets: Array.isArray(data.wallets) ? data.wallets.length : 2, links: false });
    if (sim.genesis.hash !== data.genesis) throw new Error('Simulated genesis does not match (seed or parameters altered)');
    sim.params.bits = makeParams(p.mode, p.bits).bits;
    (data.wallets || []).forEach((w, i) => { if (sim.wallets[i] && typeof w.name === 'string') sim.wallets[i].name = w.name.slice(0, 40); if (sim.wallets[i] && w.address !== sim.wallets[i].address) throw new Error('Wallet identifiers do not match the seed'); });
    let total = 0;
    for (const n of NODE_NAMES) {
      const nd = data.nodes && data.nodes[n]; if (!nd) throw new Error('Missing node ' + n);
      if (!Array.isArray(nd.blocks) || nd.blocks.length > 20000) throw new Error('Too many blocks');
      total += nd.blocks.length; if (total > 40000) throw new Error('Session too large');
      for (const b of nd.blocks) { const r = sim.nodes[n].acceptBlock(decBlock(b)); if (!r.ok) throw new Error(`Node ${n}: invalid block (${r.error})`); }
      if (nd.tip && sim.nodes[n].index.has(nd.tip)) {
        // keep the most-work tip chosen by validation; recorded tip must agree
        if (sim.nodes[n].tip !== nd.tip && sim.nodes[n].index.get(nd.tip).work >= sim.nodes[n].tipEntry.work) throw new Error(`Node ${n}: tip mismatch`);
      }
      (nd.mempool || []).slice(0, 5000).forEach((t) => sim.nodes[n].acceptTx(decTx(t), true));
      sim.nodes[n].online = nd.online !== false;
    }
    (data.links || []).forEach((l) => { const [a, b] = String(l.link).split('-'); if (sim.nodes[a] && sim.nodes[b] && a !== b) sim.network.links.set(sim.network.key(a, b), { delay: Math.max(0, Math.min(100, l.delay | 0)) }); });
    sim.network.tick = Number(data.tick) || 0;
    sim.history = Array.isArray(data.history) ? data.history.slice(-1000).map((h, i) => ({ n: i + 1, type: String(h.type).slice(0, 20), text: String(h.text).slice(0, 300), tick: Number(h.tick) || 0 })) : [];
    sim.record('import', 'Session restored and re-validated');
    return sim;
  }

  return { LABEL, ENGINE_VERSION, LUMI_PER_LIO, INITIAL_SUBSIDY, MAX_MONEY, MODES, GENESIS_TAG, ADDRESS_RE, MIN_BITS, MAX_BITS,
    sha256, sha256d, toHex, fromHex, utf8, leadingZeroBits, formatLio, parseLio, makeParams, subsidy, scheduledSupply, scheduledToHeight,
    txid, merkleRoot, headerBytes, blockHash, searchNonce, mineHeader, finalizeBlock, makeGenesis, checkTx, validateBlock,
    Node, Network, Simulation, walletAddress, walletView, walletHistory, createTransfer, exportSession, importSession, FORMAT, FORMAT_VERSION };
});
