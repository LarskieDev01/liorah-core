/* LIORAH Research Studio — Consensus & Security Lab scenarios.
   Every scenario builds fresh simulated state, performs the attack or check, and compares the
   observed outcome with the expected one. Nothing is hardcoded as PASS.
   SIMULATION ONLY. NO MONETARY VALUE. NOT A LIVE CRYPTOCURRENCY NETWORK. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.LiorahScenarios = factory(root.LiorahSim);
})(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';
  const L = S.LUMI_PER_LIO;
  const fresh = (mature) => {
    const sim = new S.Simulation({ mode: 'accelerated', bits: 4, seed: 'consensus-lab' });
    const [A, B] = sim.wallets.map((w) => w.address);
    if (mature) sim.mineBlocks('A', A, sim.params.maturity + 1);
    return { sim, A, B, node: sim.nodes.A };
  };
  const forge = (node, addr, mut) => {
    const t = node.template(addr, 4); mut(t);
    t.header.merkle = S.merkleRoot(t.txs.map(S.txid)); S.mineHeader(t.header);
    return S.finalizeBlock(t.header, t.txs);
  };
  const REF = S.makeParams('reference', 8);

  const SCENARIOS = [
    { id: 'CSL-01', name: 'Halving boundaries (reference mode)', expected: '50, 50, 25, 25, 0.00000001, 0 LIRH at heights 0, 209999, 210000, 419999, 6929999, 6930000',
      run: () => [0, 209999, 210000, 419999, 6929999, 6930000].map((h) => S.formatLio(S.subsidy(h, REF))).join(', '),
      check: (o) => o === '50.00000000, 50.00000000, 25.00000000, 25.00000000, 0.00000001, 0.00000000' },
    { id: 'CSL-02', name: 'Maximum scheduled issuance', expected: '2,099,999,997,690,000 Lumi total; 2,099,994,997,690,000 spendable',
      run: () => { const s = S.scheduledSupply(REF); return `${s.total} total; ${s.total - S.INITIAL_SUBSIDY} spendable; ${s.eras} eras`; },
      check: (o) => o === '2099999997690000 total; 2099994997690000 spendable; 33 eras' },
    { id: 'CSL-03', name: 'Coinbase paying subsidy + fees + 1 Lumi', expected: 'Block rejected (bad-cb-amount)',
      run: () => { const { A, node } = fresh(true); return node.acceptBlock(forge(node, A, (t) => { t.txs[0].outputs[0].value += 1n; })).error; },
      check: (o) => o === 'bad-cb-amount' },
    { id: 'CSL-04', name: 'Insufficient proof of work', expected: 'Block rejected (high-hash)',
      run: () => { const { A, node } = fresh(false); const t = node.template(A, 4); S.mineHeader(t.header); const b = S.finalizeBlock(t.header, t.txs); b.header.bits = 31; return node.acceptBlock(b).error; },
      check: (o) => o === 'high-hash' },
    { id: 'CSL-05', name: 'Tampered Merkle root', expected: 'Block rejected (bad-txnmrklroot)',
      run: () => { const { A, node } = fresh(false); const t = node.template(A, 4); t.header.merkle = 'ab'.repeat(32); S.mineHeader(t.header); return node.acceptBlock({ header: t.header, txs: t.txs }).error; },
      check: (o) => o === 'bad-txnmrklroot' },
    { id: 'CSL-06', name: 'Unknown previous block', expected: 'Not connected (prev-blk-not-found); stored as orphan',
      run: () => { const { A, node } = fresh(false); const t = node.template(A, 4); t.header.prev = 'cd'.repeat(32); S.mineHeader(t.header); const r = node.acceptBlock({ header: t.header, txs: t.txs }); return `${r.error}; height ${node.height}`; },
      check: (o) => o === 'prev-blk-not-found; height 0' },
    { id: 'CSL-07', name: 'Immature coinbase spend', expected: 'Rejected (bad-txns-premature-spend-of-coinbase)',
      run: () => { const { sim, A, B, node } = fresh(false); sim.mineBlocks('A', A, 2); const tip = node.tipEntry; const id = S.txid(tip.block.txs[0]);
        return node.acceptTx({ version: 1, inputs: [{ txid: id, vout: 0, owner: A }], outputs: [{ value: L, address: B }] }).error; },
      check: (o) => o === 'bad-txns-premature-spend-of-coinbase' },
    { id: 'CSL-08', name: 'Double spend against the mempool', expected: 'Second spend rejected (txn-mempool-conflict)',
      run: () => { const { sim, A, B, node } = fresh(true); const t = sim.send('A', A, B, '1', '0');
        return node.acceptTx({ version: 1, inputs: t.tx.inputs, outputs: [{ value: 2n * L, address: A }] }).error; },
      check: (o) => o === 'txn-mempool-conflict' },
    { id: 'CSL-09', name: 'Double spend inside one block', expected: 'Block rejected (bad-txns-inputs-missingorspent)',
      run: () => { const { A, B, node } = fresh(true); const t = S.createTransfer(node, A, B, '1', '0').tx;
        const t2 = { version: 1, inputs: t.inputs, outputs: [{ value: 3n * L, address: B }] };
        return node.acceptBlock(forge(node, A, (x) => x.txs.push(t, t2))).error; },
      check: (o) => o === 'bad-txns-inputs-missingorspent' },
    { id: 'CSL-10', name: 'Spend by a non-owner', expected: 'Rejected (bad-txns-owner-mismatch)',
      run: () => { const { A, B, node } = fresh(true); const t = S.createTransfer(node, A, B, '1', '0').tx; t.inputs.forEach((i) => { i.owner = B; }); return node.acceptTx(t).error; },
      check: (o) => o === 'bad-txns-owner-mismatch' },
    { id: 'CSL-11', name: 'Inflation: outputs exceed inputs', expected: 'Rejected (bad-txns-in-belowout)',
      run: () => { const { A, B, node } = fresh(true); const t = S.createTransfer(node, A, B, '1', '0').tx; t.outputs[0].value += 100n * L; return node.acceptTx(t).error; },
      check: (o) => o === 'bad-txns-in-belowout' },
    { id: 'CSL-12', name: 'Genesis output is unspendable', expected: 'Rejected (bad-txns-inputs-missingorspent)',
      run: () => { const { sim, A, B, node } = fresh(true); const id = S.txid(sim.genesis.txs[0]);
        return node.acceptTx({ version: 1, inputs: [{ txid: id, vout: 0, owner: A }], outputs: [{ value: L, address: B }] }).error; },
      check: (o) => o === 'bad-txns-inputs-missingorspent' },
    { id: 'CSL-13', name: 'Partition and heal: most-work chain wins, losing branch tx returns to mempool', expected: 'All nodes converge; tx unconfirmed again',
      run: () => { const { sim, A, B } = fresh(true); const n = sim.network; n.disconnect('A', 'B'); n.disconnect('A', 'C');
        const t = sim.send('A', A, B, '2', '0'); sim.mineBlocks('A', A, 1); sim.mineBlocks('B', B, 2);
        n.connect('A', 'B'); n.connect('A', 'C'); n.flush();
        return `converged=${n.converged()}; confirmations=${sim.nodes.A.getTx(t.txid).confirmations}`; },
      check: (o) => o === 'converged=true; confirmations=0' },
    { id: 'CSL-14', name: 'Excess precision amount (9 decimals)', expected: 'Rejected before construction',
      run: () => S.parseLio('1.000000001').error, check: (o) => /8 decimal/.test(o || '') },
    { id: 'CSL-15', name: 'Independent chain re-validation and supply conservation', expected: 'verifyChain ok; UTXO total = new money; within schedule',
      run: () => { const { sim, A, B, node } = fresh(true); sim.send('A', A, B, '4', '0.001'); sim.mineBlock('B', B);
        const v = node.verifyChain(); const s = node.supply(); return `verify=${v.ok}; conserved=${s.conserved}; within=${s.withinSchedule}`; },
      check: (o) => o === 'verify=true; conserved=true; within=true' },
  ];

  function runAll() {
    return SCENARIOS.map((s) => {
      const t0 = Date.now(); let observed, status;
      try { observed = String(s.run()); status = s.check(observed) ? 'PASS' : 'FAIL'; }
      catch (e) { observed = 'error: ' + e.message; status = 'FAIL'; }
      return { id: s.id, name: s.name, expected: s.expected, observed, status, ms: Date.now() - t0 };
    });
  }
  return { SCENARIOS, runAll };
});
