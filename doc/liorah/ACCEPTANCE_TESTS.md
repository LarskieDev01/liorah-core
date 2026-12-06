# LIORAH Acceptance Test Plan (LIO-013.04 to LIO-013.17)

Status: **PLAN. No LIORAH-specific test exists or has run yet**, except the independent monetary recomputation in `scripts/build-website.py` (integer arithmetic, asserted at every site build).

Execution: `.github/workflows/core.yml` runs upstream and LIORAH tests on every `src/` change (suites: full, targeted, sanitizers, fuzz); `release-candidate.yml` reruns them for an internal release.

Rules: upstream Bitcoin Core unit and functional tests must keep passing on every LIORAH change, and LIORAH tests are added beside them (`src/test/liorah_*_tests.cpp`, `test/functional/liorah_*.py`). Results use PASS / FAIL / BLOCKED / NOT EXECUTED. No test may be weakened or disabled to obtain a pass. Upstream tests passing is **not** evidence that LIORAH-specific code or the LIORAH network is correct.

| ID | Area | Test | Pass criterion | Gate |
|---|---|---|---|---|
| AT-CRY-01 | Cryptography | Upstream secp256k1, SHA-256, RIPEMD-160, BIP340 vectors | Upstream vector tests pass unchanged | none (upstream) |
| AT-NET-01 | Network isolation | LIORAH node vs Bitcoin regtest node on localhost | Connection rejected (magic mismatch); no peer entry; logged | LIO-013.04 |
| AT-NET-02 | Network isolation | LIORAH node started with no `-addnode` | Zero outbound attempts to DNS or fixed seeds | LIO-013.04 |
| AT-NET-03 | Identity | Address, WIF, xpub encodings | Decoding a Bitcoin address/key fails on LIORAH and vice versa | LIO-013.04 |
| AT-NET-04 | Identity | Signed message from Bitcoin | `verifymessage` fails (different message magic) | LIO-013.04 |
| AT-NET-05 | Replay | Bitcoin regtest transaction submitted to LIORAH | Rejected (missing inputs); documented reasoning in NETWORK_IDENTITY_SPEC §3 | LIO-013.04 |
| AT-NET-06 | RPC | RPC bind and access | RPC listens on 127.0.0.1 only; remote bind rejected without explicit `-rpcbind`/`-rpcallowip` | LIO-013.04 |
| AT-GEN-01 | Genesis | Rebuild genesis from spec inputs | Byte-identical header, Merkle root, hash; PoW ≤ target | LIO-013.05 |
| AT-GEN-02 | Genesis | Spend genesis coinbase | Rejected (not in UTXO set) | LIO-013.05 |
| AT-MON-01 | Monetary | `GetBlockSubsidy` at 0, 1, 209999, 210000, 6929999, 6930000, 10^7 | 50 LIO … 0 exactly per schedule | LIO-013.06 |
| AT-MON-02 | Monetary | Sum of subsidies over all heights | 2,099,999,997,690,000 Lumi incl. genesis; 2,099,994,997,690,000 spendable | LIO-013.06 |
| AT-MON-03 | Monetary | Coinbase paying subsidy + fees + 1 Lumi | Block rejected (`bad-cb-amount`) | LIO-013.06 |
| AT-MON-04 | Monetary | `MoneyRange` and overflow boundaries | Values > 21,000,000 LIO rejected; no signed overflow (UBSan) | LIO-013.06 |
| AT-MON-05 | Monetary | No mint path | Source review: no RPC or code path creates value outside the coinbase rule | LIO-013.06 |
| AT-VAL-01 | Validation | Invalid signature transaction | Rejected by mempool and in a block | LIO-013.07 |
| AT-VAL-02 | Validation | Double spend in competing blocks | Only one confirmed; conflicting block rejected | LIO-013.07 |
| AT-VAL-03 | PoW | Header with insufficient work / wrong bits | Rejected | LIO-013.07 |
| AT-VAL-04 | UTXO | Spend, change, fee accounting | UTXO set and balances match expected integers | LIO-013.11 |
| AT-MIN-01 | Mining | Template, coinbase, Merkle, submit | Block accepted by all three nodes | LIO-013.08 |
| AT-P2P-01 | Network | 3-node sync, propagation | Same tip hash on A, B, C | LIO-013.09 |
| AT-P2P-02 | Reorg | Partition, competing chains, heal | All nodes converge on most-work chain | LIO-013.09 |
| AT-P2P-03 | Founder independence | Stop node A | B and C continue validating and mining | LIO-013.09 |
| AT-WAL-01 | Wallet | Create, address, send 10 LIO A→B, history | Balances, change, fee exact | LIO-013.10 |
| AT-WAL-02 | Wallet | Encrypt, backup, restore on fresh node | Restored wallet shows identical UTXOs | LIO-013.10 |
| AT-PER-01 | Persistence | Restart all nodes | Chain, mempool policy and wallets persist | LIO-013.14 |
| AT-SEC-01 | Fuzz | Upstream fuzz targets + LIORAH chainparams | No crash in the agreed time budget | LIO-013.12 |
| AT-SEC-02 | Sanitizers | ASan/UBSan build, unit + functional tests | Clean | LIO-013.12 |
| AT-REP-01 | Reproducibility | Two independent builds of the release tag | Identical binary hashes (Guix) | LIO-013.15 |

The end-to-end demonstration (owner directive §15, steps 1–20) is assembled from AT-GEN, AT-MIN, AT-P2P, AT-WAL, AT-VAL and AT-PER into `test/functional/liorah_e2e_demo.py` and runs only after the operation gate is cleared.
