# LIO-013.04 — Independent Network Identity: Specification and Implementation Plan

Status: **Design values DECIDED (ADR-016, §7); NOT IMPLEMENTED.** Implementation is gated on recorded legal scope clarification (LIO-009, see `LEGAL_CLARIFICATION_REQUEST.md`). §7 supersedes the candidate values in §2 and §4.

Upstream foundation: Bitcoin Core v32.1 (commit `f0de87f040621468b956f01f526a43a010310501`). File and line references are to that revision.

## 1. Principles
- A LIORAH node must never connect to, accept, relay or validate Bitcoin network data, and Bitcoin nodes must reject LIORAH data.
- Change only identity parameters. Keep validation, script, cryptography and P2P logic unchanged unless a separate ADR approves a change.
- Two configurations are kept apart: **research** (experimental, disposable, non-redeemable units) and **future production** (placeholders only, never activated in this phase).
- Values that require randomness (network magic) are generated once with a documented, reproducible procedure and recorded with the generation command. They are never invented by hand.

## 2. Inventory of inherited Bitcoin identity values (v32.1)

| Item | Location | Bitcoin value (mainnet / regtest) | LIORAH action |
|---|---|---|---|
| Chain type names | `src/util/chaintype.*`, `src/chainparamsbase.cpp:40-60` | main, test, testnet4, signet, regtest | Keep `regtest` for upstream tests. Add the LIORAH research chain (`liorahresearch`, provisional). Remove testnet3, testnet4 and signet from LIORAH builds or make them unreachable |
| Network magic | `src/kernel/chainparams.cpp:149-152` | `f9 be b4 d9` / `fa bf b5 da` | New 4-byte values per chain. Rule: bytes not valid ASCII/UTF-8 and unlikely in normal data (as upstream). Must differ from Bitcoin, Litecoin, Dogecoin and other major Bitcoin-derived networks (checked against their source) |
| BIP324 v2 transport salt | `src/bip324.cpp:38` | `"bitcoin_v2_shared_secret"` + magic | The new magic already separates sessions. The string stays unless a separate ADR changes it (it is a protocol label, not branding) |
| P2P port | `chainparams.cpp:153` etc. | 8333 / 18444 | Candidate research ports in §4; review per ADR-006 |
| RPC port | `src/chainparamsbase.cpp` | 8332 / 18443 | Candidate research ports in §4. Bind to localhost only; never exposed |
| Genesis block | `chainparams.cpp:37-73,158` | Bitcoin 2009 genesis (timestamp text, nTime 1231006505, nonce 2083236893) | New experimental genesis per LIO-013.05 (separate spec). No Bitcoin history copied |
| Base58 prefixes | `chainparams.cpp:176-180` | P2PKH 0, P2SH 5, WIF 128, xpub `0488B21E`, xprv `0488ADE4` | New values chosen so that research addresses visibly differ from Bitcoin and from known chains. Extended-key prefixes must produce a distinct human-readable prefix |
| Bech32 HRP | `chainparams.cpp:182` | `bc` / `bcrt` | Research: `lior` candidate (provisional), regtest-like: `liorrt`. HRP must not collide with entries in SLIP-0173 |
| DNS seeds | `chainparams.cpp:168-174` | 7 Bitcoin community seeds | **Remove all.** Research network uses explicit `-addnode`/`-connect` only |
| Fixed seeds | `src/chainparamsseeds.h` | Bitcoin node addresses | **Remove all** (empty arrays) |
| Assume-valid | `chainparams.cpp:142` | block 966143 hash | Set to zero (validate everything) |
| Minimum chainwork | `chainparams.cpp:141` | Bitcoin cumulative work | Set to zero for the research chain |
| AssumeUTXO snapshots | `chainparams.cpp:189` | Bitcoin snapshot hashes | **Remove all** |
| ChainTxData | `chainparams.cpp:222` | Bitcoin tx statistics | Zero |
| Soft-fork activation heights | `chainparams.cpp:119-125` | BIP34 227931, BIP65 388381, BIP66 363725, CSV 419328, SegWit 481824; Taproot via deployment | Research chain: all active from height 1, Taproot always active (as regtest). No historical heights retained |
| Checkpoints / `MinBIP9WarningHeight` | `chainparams.cpp:125` | 711648 | 0 |
| Data directory | `src/common/args.cpp:865-886` | `~/.bitcoin`, `%LOCALAPPDATA%\Bitcoin` | `~/.liorah`, `%LOCALAPPDATA%\Liorah` |
| Config / PID files | `src/common/args.cpp:35` etc. | `bitcoin.conf`, `bitcoind.pid` | `liorah.conf`, `liorahd.pid` |
| Client name / copyright string | `CMakeLists.txt:29,66` | `Bitcoin Core` | `Liorah Core`. Upstream copyright notices are kept in COPYING and source headers |
| User agent | `src/clientversion.cpp:22` | `/Satoshi:32.1.0/` | `/LiorahCore:0.1.0/` (provisional; documents the upstream base in a comment, not in the UA) |
| Executables | `src/CMakeLists.txt`, `src/bitcoin*.cpp` | bitcoind, bitcoin-cli, bitcoin-wallet, bitcoin-tx, bitcoin-util, bitcoin | liorahd, liorah-cli, liorah-wallet, liorah-tx (§5) |
| Message signing magic | `src/common/signmessage.cpp` | `"Bitcoin Signed Message:\n"` | `"Liorah Signed Message:\n"`, so signed messages cannot be replayed between chains |
| URI scheme | wallet/GUI | `bitcoin:` | `liorah:` (GUI deferred) |

## 3. Replay and cross-chain safety
- The LIORAH chain starts from its own genesis with no shared UTXOs. A Bitcoin transaction spends Bitcoin outpoints that do not exist on LIORAH (and vice versa), so it is invalid there. Transaction replay is therefore prevented by **disjoint history**, not by address prefixes or magic bytes.
- Signature digests (legacy, BIP143, BIP341) do **not** commit to a chain ID. Key reuse across chains does not by itself allow replay while histories stay disjoint, but the test plan includes a replay assessment (ACCEPTANCE_TESTS.md, AT-NET-05) and an explicit wallet warning against key reuse.
- Network magic and the BIP324 salt prevent accidental P2P cross-connection. This is tested, not assumed (AT-NET-01..04).

## 4. Port candidates (to be confirmed, ADR-006)
The earlier research proposal 19444/19443 equals Litecoin's regtest defaults and is withdrawn. Candidates below must pass a check against the default ports of Bitcoin, Litecoin, Dogecoin, Bitcoin Cash, Zcash and Monero, and the IANA registry, before adoption:

| Chain | P2P | RPC |
|---|---|---|
| Research | candidate 27444 | candidate 27443 (localhost only) |
| Research regtest | candidate 27544 | candidate 27543 |
| Future production | placeholder, not allocated | placeholder |

## 5. Executables and versioning
- First priority: `liorahd`, `liorah-cli`; then `liorah-wallet`, `liorah-tx`. `liorah-qt` and `liorah-miner` are deferred.
- Version `0.1.0` (LIORAH) with the upstream base recorded in `--version` output as "based on Bitcoin Core v32.1".
- Renaming is done in the build system only after the identity parameters above are changed. A renamed binary with Bitcoin parameters is not acceptable.

## 6. Implementation steps (when gates are cleared)
1. Branch `feature/network-identity` from `main`.
2. Add a `LIORAH_RESEARCH` chain type and parameters; keep upstream `regtest` intact for the upstream test suite.
3. Generate network magic with the documented procedure; record the command and output.
4. Apply §2 changes; build; run all upstream unit and functional tests (regtest) to show nothing else changed.
5. Add LIORAH tests AT-NET-01..06 (ACCEPTANCE_TESTS.md).
6. Review diff: identity-only. ADR records every adopted value.

## 7. Decided values (ADR-016, 2026-12-06)
Derivations are reproducible with `python3 contrib/liorah/derive-identity.py`. Conflict checks used chain parameters read from source: Bitcoin Core v32.1, Litecoin (`litecoin-project/litecoin` 9fe73a4) and Dogecoin (`dogecoin/dogecoin` 138f7a8). Bech32 prefixes were checked against SLIP-0173, and extended-key prefixes against SLIP-0132 (`satoshilabs/slips` 5daa374). The IANA port registry could not be reached from the cloud environment, so that check is NOT EXECUTED.

| Item | Research network (`liorahresearch`) | Research regtest (`liorahregtest`, automated tests only) | Future production |
|---|---|---|---|
| Chain type / `-chain=` | `liorahresearch` | `liorahregtest` | not allocated |
| Network magic | `f5 df b4 8d` (n=64) | `fb 9d ae ee` (n=121) | not allocated (derived the same way, label `production`, when approved) |
| P2P port | 27444 | 27544 | not allocated |
| RPC port (127.0.0.1 only) | 27443 | 27543 | not allocated |
| Base58 P2PKH / P2SH / secret key | 127 (`t…`) / 125 (`s…`) / 254 | same as research | not allocated |
| Extended public / private key | `02042A33` (`Rpub…`) / `020425F9` (`Rprv…`) | same as research | not allocated |
| Bech32 HRP | `tlio` | `rlio` | `lio` (reserved, unused) |
| Data directory | `~/.liorah/research/` | `~/.liorah/regtest/` | `~/.liorah/` |
| Config / PID | `liorah.conf` / `liorahd.pid` | same | same |
| Client name / UA | `Liorah Core` / `/LiorahCore:0.1.0/` | same | same |
| Executables | `liorahd`, `liorah-cli`, `liorah-wallet`, `liorah-tx` | same | same |
| Signed-message magic | `"Liorah Signed Message:\n"` | same | same |
| DNS seeds / fixed seeds | none / none | none / none | decided at production approval |
| Assume-valid / min chainwork / AssumeUTXO / checkpoints | zero / zero / none / none | same | same at genesis |
| Soft forks (BIP34/65/66, CSV, SegWit, Taproot) | active from height 1; Taproot `ALWAYS_ACTIVE`; `MinBIP9WarningHeight` 0 | same | same |
| PoW | SHA-256d; `powLimit` = 2^224−1 (`0x1d00ffff`); retarget every 2016 blocks, 600 s target (Bitcoin rules) | `powLimit` 0x207fffff, no retargeting (**accelerated PoW for tests only**) | Bitcoin rules |
| Monetary | 50 LIO, halving 210,000, maturity 100, `MAX_MONEY` 21,000,000 LIO | **identical** (the regtest halving 150 is NOT inherited) | identical |

**Discovery policy.** No DNS or fixed seeds. Peers come only from explicit `-addnode`/`-connect`. Defaults are `-dnsseed=0`, `-fixedseeds=0`, `-listenonion=0`, `-i2pacceptincoming=0` and `-natpmp=0`. RPC binds 127.0.0.1 only.

**Genesis parameters (LIO-013.05; generation is gated).**
- Header and fields: version 1, `hashPrevBlock` = 0, Merkle root = the hash of the single coinbase transaction, `nBits` = the chain's `powLimit`.
- `nTime`: the actual UTC time of generation, recorded with the command output.
- `nNonce`: found by search and recorded, never chosen by hand.
- Coinbase input `scriptSig`: `0x04ffff001d`, push(4) + push("From a single light, a thousand generations shall rise.").
- One output of 50 LIO with an **`OP_RETURN` script** (provably unspendable, no key exists). The output is also not added to the UTXO set, as in upstream.
- Verification: AT-GEN-01/02.

**Replay assessment.** See §3. Histories are disjoint; the signed-message magic and network magic differ; the BIP324 salt includes the magic. AT-NET-05 confirms rejection by test.

## 8. Pre-implementation review (2026-12-07; no source changed)
**Line references.** Every `file:line` in §2 was re-checked against `main` (v32.1 tree). Short `chainparams.cpp`
references mean `src/kernel/chainparams.cpp` (mainnet class): magic 149-152, port 153, genesis 158, DNS seeds 168-174,
Base58/extended keys 176-180, HRP 182, AssumeUTXO 189, chain data 222. All match.

**IANA ports.** `service-names-port-numbers.csv` retrieved from www.iana.org on 2026-12-07: 27443 and 27444 lie in the
unassigned range 27443-27503; 27543 and 27544 in the unassigned range 27505-27781. Status: PASS (was NOT EXECUTED).

**Ticker decision impact (ADR-019).** The ticker is display text only. In code it is `CURRENCY_UNIT` (`"BTC"`,
`src/policy/feerate.h:19`), used in RPC help and fee-rate strings; `CURRENCY_ATOM` (`"sat"`, line 20) becomes `"lumi"`.
Neither is serialized or hashed. Network magic (derived from `LIORAH|<chain>|network-magic|n`), Bech32 HRPs
(`tlio`/`rlio`/reserved `lio`, from the project name), Base58 and extended-key versions do not depend on the ticker,
so a ticker change causes no address-format, serialization or consensus change. The HRPs stay as decided.

**Exact source changes for LIO-013.04 (to apply only after the LIO-009 gate is recorded).**
| File | Change |
|---|---|
| `src/util/chaintype.h`, `src/util/chaintype.cpp` | Add `ChainType::LIORAH_RESEARCH`, `ChainType::LIORAH_REGTEST`; names `liorahresearch`, `liorahregtest` |
| `src/kernel/chainparams.cpp` / `.h` | New `CLiorahResearchParams`, `CLiorahRegTestParams` with §7 values (magic, ports, prefixes, HRP, no seeds, zero chainwork/assume-valid, no AssumeUTXO/checkpoints, soft forks from height 1); genesis fields left to LIO-013.05 |
| `src/chainparams.cpp`, `src/chainparamsbase.cpp` | Factory cases; RPC ports 27443/27543; data directories `research`/`regtest` |
| `src/common/args.cpp` (35, 865-886) | `liorah.conf`; `-chain=liorahresearch|liorahregtest` selection |
| `src/clientversion.cpp:22`, `CMakeLists.txt` (29, 66), `src/CMakeLists.txt` | Client name `Liorah Core`, UA `/LiorahCore:0.1.0/`, executables `liorahd`, `liorah-cli`, `liorah-wallet`, `liorah-tx` |
| `src/common/signmessage.cpp` | `"Liorah Signed Message:\n"` |
| `src/policy/feerate.h:19-20` | Display unit = approved ticker; atom `lumi` |
| `test/functional/test_framework/` | Chain selection and ports for `liorahregtest`; new tests per `ACCEPTANCE_TESTS.md` AT-NET-*, AT-REP-* and AT-MON-* |

Upstream `main`/`testnet`/`signet`/`regtest` remain compiled but are rejected at start-up for LIORAH binaries
(replay safety, §3). Monetary constants are untouched (consensus regression tests must keep 2,099,999,997,690,000 Lumi).
