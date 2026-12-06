#!/usr/bin/env node
/* LIORAH Research Studio engine tests (node:test). SIMULATION ONLY. Run: node --test tests/sim/ */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const S = require('../../website/assets/js/sim/engine.js');

const REF = S.makeParams('reference', 4);
const L = S.LUMI_PER_LIO;
const newSim = (o) => new S.Simulation(Object.assign({ bits: 4, seed: 'test-seed' }, o));

test('SHA-256 matches node:crypto', () => {
  for (const s of ['', 'abc', 'x'.repeat(55), 'x'.repeat(56), 'y'.repeat(200)]) {
    assert.equal(S.toHex(S.sha256(S.utf8(s))), crypto.createHash('sha256').update(s).digest('hex'));
  }
});

test('monetary schedule: subsidies at halving boundaries (reference mode)', () => {
  const cases = [[0, 50n * L], [1, 50n * L], [209999, 50n * L], [210000, 25n * L], [419999, 25n * L], [420000, 1250000000n],
    [6929999, 1n], [6930000, 0n], [10000000, 0n]];
  for (const [h, v] of cases) assert.equal(S.subsidy(h, REF), v, `height ${h}`);
});

test('monetary schedule: total and spendable issuance, 33 eras, zero from 6,930,000', () => {
  const s = S.scheduledSupply(REF);
  assert.equal(s.total, 2099999997690000n);
  assert.equal(s.total - S.INITIAL_SUBSIDY, 2099994997690000n);
  assert.equal(s.eras, 33);
  assert.equal(s.zeroFrom, 6930000);
  assert.equal(S.scheduledToHeight(10000000, REF), s.total);
  assert.equal(S.scheduledToHeight(209999, REF), 210000n * 50n * L);
  assert.ok(s.total <= S.MAX_MONEY);
});

test('amount parsing is integer-exact and rejects bad precision', () => {
  assert.equal(S.parseLio('10').value, 1000000000n);
  assert.equal(S.parseLio('0.00000001').value, 1n);
  assert.equal(S.parseLio('20999999.97690000').value, 2099999997690000n);
  for (const bad of ['0.000000001', '-1', 'abc', '', '1e3', '21000000.00000001', '1,5']) assert.equal(S.parseLio(bad).ok, false, bad);
  assert.equal(S.formatLio(1n), '0.00000001');
  assert.equal(S.formatLio(2099999997690000n), '20999999.97690000');
  assert.throws(() => S.formatLio(1.5));
});

test('deterministic initialisation: same seed gives same genesis and wallets', () => {
  const a = newSim(), b = newSim(), c = newSim({ seed: 'other' });
  assert.equal(a.genesis.hash, b.genesis.hash);
  assert.deepEqual(a.wallets, b.wallets);
  assert.notEqual(a.wallets[0].address, c.wallets[0].address, 'wallet ids derive from the seed');
  assert.equal(a.genesis.txs[0].outputs[0].script, 'OP_RETURN');
  assert.equal(a.genesis.txs[0].coinbase.tag, S.GENESIS_TAG);
  assert.equal(a.nodes.A.utxo.size, 0, 'genesis output is not spendable');
  assert.ok(S.leadingZeroBits(S.fromHex(a.genesis.hash)) >= 4);
});

test('mining, maturity, transfer, fee, change, confirmation and conservation', () => {
  const sim = newSim(); const [A, B] = sim.wallets.map((w) => w.address);
  sim.mineBlocks('A', A, 99);
  let w = S.walletView(sim.nodes.A, A);
  assert.equal(w.spendable, 0n); assert.equal(w.immature, 99n * 50n * L);
  const early = sim.send('A', A, B, '10', '0.0001');
  assert.equal(early.ok, false); assert.equal(early.error, 'immature-funds');
  sim.mineBlocks('A', A, 1); // tip 100: coinbase at height 1 matures for spending in block 101
  w = S.walletView(sim.nodes.A, A);
  assert.equal(w.spendable, 50n * L); assert.equal(w.immature, 99n * 50n * L);
  const t = sim.send('A', A, B, '10', '0.0001');
  assert.equal(t.ok, true, JSON.stringify(t.checks));
  assert.equal(t.change, 50n * L - 10n * L - 10000n);
  for (const n of ['A', 'B', 'C']) assert.ok(sim.nodes[n].mempool.has(t.txid), `tx relayed to ${n}`);
  assert.equal(S.walletView(sim.nodes.A, B).pendingIn, 10n * L);
  const m = sim.mineBlock('B', B);
  assert.equal(m.ok, true);
  assert.equal(m.block.txs[0].outputs[0].value, 50n * L + 10000n, 'coinbase = subsidy + fee');
  for (const n of ['A', 'B', 'C']) { assert.equal(sim.nodes[n].tip, m.hash); assert.equal(sim.nodes[n].mempool.size, 0); }
  const info = sim.nodes.C.getTx(t.txid); assert.equal(info.confirmations, 1); assert.equal(info.height, 101);
  const hb = S.walletHistory(sim.nodes.A, B).find((r) => r.txid === t.txid); assert.equal(hb.received, 10n * L);
  const sup = sim.nodes.A.supply();
  assert.equal(sup.conserved, true); assert.equal(sup.withinSchedule, true);
  assert.equal(sup.utxoTotal, 101n * 50n * L);
  assert.deepEqual(sim.nodes.A.verifyChain(), { ok: true, height: 101 });
});

test('invalid transfers are rejected and balances unchanged', () => {
  const sim = newSim({ mode: 'accelerated' }); const [A, B] = sim.wallets.map((w) => w.address);
  sim.mineBlocks('A', A, 11);
  const before = S.walletView(sim.nodes.A, A);
  for (const [amt, err] of [['0', 'invalid-amount'], ['-1', 'invalid-amount'], ['0.000000001', 'invalid-amount'], ['1000', 'insufficient-funds']])
    assert.equal(sim.send('A', A, B, amt, '0').error, err, amt);
  assert.equal(sim.send('A', A, 'not-an-address', '1', '0').error, 'invalid-recipient');
  assert.deepEqual(S.walletView(sim.nodes.A, A), before);
});

test('duplicate spend: mempool conflict and replay of a confirmed tx are rejected', () => {
  const sim = newSim({ mode: 'accelerated' }); const [A, B, ] = sim.wallets.map((w) => w.address);
  sim.mineBlocks('A', A, 11);
  const t = sim.send('A', A, B, '10', '0.0001'); assert.ok(t.ok);
  const conflict = { version: 1, inputs: t.tx.inputs, outputs: [{ value: 49n * L, address: A }] };
  assert.equal(sim.nodes.A.acceptTx(conflict).error, 'txn-mempool-conflict');
  sim.mineBlock('A', A);
  assert.equal(sim.nodes.A.acceptTx(t.tx).error, 'bad-txns-inputs-missingorspent');
  const u = S.walletView(sim.nodes.A, A).utxos.find((x) => x.mature && !x.reserved); const [id, vout] = u.outpoint.split(':');
  const inp = { txid: id, vout: Number(vout), owner: A };
  const dup = { version: 1, inputs: [inp, inp], outputs: [{ value: L, address: B }] };
  assert.equal(sim.nodes.A.acceptTx(dup).error, 'bad-txns-inputs-duplicate');
});

test('block validation rejects overpaying coinbase, bad PoW, bad Merkle, double spend in block, non-owner spend', () => {
  const sim = newSim({ mode: 'accelerated' }); const [A, B] = sim.wallets.map((w) => w.address);
  sim.mineBlocks('A', A, 11);
  const node = sim.nodes.A;
  const mk = (mut) => { const t = node.template(A, 4); mut(t); t.header.merkle = S.merkleRoot(t.txs.map(S.txid)); S.mineHeader(t.header); return S.finalizeBlock(t.header, t.txs); };
  assert.equal(node.acceptBlock(mk((t) => { t.txs[0].outputs[0].value += 1n; })).error, 'bad-cb-amount');
  const b = mk(() => {}); const bad = structuredClone(b); bad.header.merkle = '00'.repeat(32); S.mineHeader(bad.header);
  assert.equal(node.acceptBlock(bad).error, 'bad-txnmrklroot');
  const weak = structuredClone(b); weak.header.bits = 30; assert.equal(node.acceptBlock(weak).error, 'high-hash');
  const spend = S.createTransfer(node, A, B, '1', '0').tx;
  const spend2 = { version: 1, inputs: spend.inputs, outputs: [{ value: 2n * L, address: B }] };
  assert.equal(node.acceptBlock(mk((t) => { t.txs.push(spend, spend2); })).error, 'bad-txns-inputs-missingorspent');
  const theft = { version: 1, inputs: spend.inputs.map((i) => Object.assign({}, i, { owner: B })), outputs: [{ value: L, address: B }] };
  assert.equal(node.acceptBlock(mk((t) => { t.txs.push(theft); })).error, 'bad-txns-owner-mismatch');
  assert.equal(node.height, 11, 'no invalid block connected');
});

test('network: disconnect, independent mining, reconnect, most-work chain, reorg returns txs to mempool', () => {
  const sim = newSim({ mode: 'accelerated' }); const [A, B] = sim.wallets.map((w) => w.address); const net = sim.network;
  sim.mineBlocks('A', A, 11);
  net.disconnect('A', 'B'); net.disconnect('A', 'C');
  const t = sim.send('A', A, B, '5', '0'); assert.ok(t.ok);
  assert.equal(sim.nodes.B.mempool.has(t.txid), false, 'isolated');
  sim.mineBlocks('A', A, 1);
  sim.mineBlocks('C', B, 3);
  assert.equal(sim.nodes.B.tip, sim.nodes.C.tip);
  assert.notEqual(sim.nodes.A.tip, sim.nodes.C.tip);
  net.connect('A', 'B'); net.flush();
  assert.ok(net.converged()); assert.equal(sim.nodes.A.height, 14);
  assert.ok(sim.nodes.A.mempool.has(t.txid), 'disconnected tx back in mempool');
  assert.equal(sim.nodes.A.getTx(t.txid).confirmations, 0);
});

test('network: outage, delay and recovery', () => {
  const sim = newSim({ mode: 'accelerated' }); const [A] = sim.wallets.map((w) => w.address); const net = sim.network;
  net.setOnline('C', false); sim.mineBlocks('A', A, 3);
  assert.equal(sim.nodes.C.height, 0); assert.equal(sim.mineBlock('C', A).error, 'node-offline');
  net.setOnline('C', true); net.flush(); assert.equal(sim.nodes.C.height, 3);
  net.setDelay('A', 'B', 3); net.disconnect('A', 'C'); net.disconnect('B', 'C');
  sim.mineBlock('A', A); assert.equal(sim.nodes.B.height, 3);
  net.advance(3); assert.equal(sim.nodes.B.height, 4);
});

test('export/import round trip re-validates; tampering is rejected', () => {
  const sim = newSim({ mode: 'accelerated' }); const [A, B] = sim.wallets.map((w) => w.address);
  sim.mineBlocks('A', A, 12); sim.send('A', A, B, '3', '0.001');
  const data = JSON.parse(JSON.stringify(S.exportSession(sim, 'TEST')));
  const back = S.importSession(data);
  for (const n of ['A', 'B', 'C']) { assert.equal(back.nodes[n].tip, sim.nodes[n].tip); assert.equal(back.nodes[n].mempool.size, 1); }
  const bad = JSON.parse(JSON.stringify(data)); bad.nodes.B.blocks[3].txs[0].outputs[0].value = '999999999999';
  assert.throws(() => S.importSession(bad), /invalid block/);
  assert.throws(() => S.importSession(Object.assign({}, data, { version: 99 })), /Unsupported/);
  assert.throws(() => S.importSession({ format: 'x' }), /Not a LIORAH/);
  const forged = JSON.parse(JSON.stringify(data)); forged.wallets[0].address = 'lsim1' + 'a'.repeat(38);
  assert.throws(() => S.importSession(forged), /Wallet identifiers/);
});

test('explorer search by height, hash, txid, wallet; empty and invalid', () => {
  const sim = newSim({ mode: 'accelerated' }); const [A, B] = sim.wallets.map((w) => w.address);
  sim.mineBlocks('A', A, 11); const t = sim.send('A', A, B, '1', '0'); sim.mineBlock('A', A);
  assert.equal(sim.search('A', '0').entry.hash, sim.genesis.hash);
  assert.equal(sim.search('A', sim.nodes.A.tip).kind, 'block');
  assert.equal(sim.search('A', t.txid).info.height, 12);
  assert.equal(sim.search('A', B).kind, 'wallet');
  assert.equal(sim.search('A', '').kind, 'empty');
  assert.equal(sim.search('A', 'zzz').kind, 'invalid');
  assert.equal(sim.search('A', '999').kind, 'notfound');
});

test('bounded performance: 200 reference-mode blocks at 8 bits under 10 s', () => {
  const t0 = Date.now(); const sim = newSim({ bits: 8 }); sim.mineBlocks('A', sim.wallets[0].address, 200);
  assert.equal(sim.nodes.C.height, 200); assert.ok(Date.now() - t0 < 10000, `${Date.now() - t0} ms`);
});

test('Consensus & Security Lab: every scenario computes its result and passes', () => {
  const R = require('../../website/assets/js/sim/scenarios.js').runAll();
  assert.equal(R.length, 15);
  for (const r of R) assert.equal(r.status, 'PASS', `${r.id} ${r.name}: observed ${r.observed}`);
});
