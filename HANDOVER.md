# LIORAH Core — Engineering Handover

Read `CLAUDE.md` (rules) first, then this file. Detailed evidence lives in `doc/liorah/UPSTREAM_VERIFICATION.md`, status in `PROJECT_STATUS.md`, decisions in `DECISIONS.md`.

## Objective
A real, independently verifiable Layer 1 research blockchain derived from Bitcoin Core: PoW SHA-256d, UTXO, 21M LIO, 50 LIO subsidy, 210,000-block halving, 600 s blocks, 100-block maturity, 8 decimals (1 LIO = 100,000,000 Lumi), no premine or privileged allocation, no tail emission. Non-commercial. The website is informational only.

## Actual status (2026-12-03)
| Layer | Status |
|---|---|
| Architecture LIO-001..012 | Approved by owner (design). Repository holds summaries only |
| Upstream source | **Bitcoin Core v32.1 verified and adopted** (ADR-015); v31.3 is the documented fallback |
| LIORAH code | **NOT EXECUTED.** No Bitcoin Core file is modified. Specifications exist (network identity, acceptance tests) |
| Research network | NOT EXECUTED. No Genesis, no mining, no nodes running |
| Public network | NOT APPLICABLE in this phase |

## Upstream
- v32.1: tag object `94f59fa45ea443882655625f4a647608274453e2`, commit `f0de87f040621468b956f01f526a43a010310501`.
- v31.3 (fallback): tag object `2bf23fcd8003d84b9480e9620800e7b9d8d15a78`, commit `107ecee166a4ddf7acb8d9cc9b8627888becea91`. Both commits are ancestors of `main`. Tag refs are not on GitHub (the agent git proxy refuses tag pushes); fetch them from `https://github.com/bitcoin/bitcoin` when needed.

## Branches
| Branch | Purpose |
|---|---|
| `main` | Website, docs, LIORAH records + Bitcoin Core history (v31.3 merged via PR #2, v32.1 via the integration PR once merged) |
| `integration/bitcoin-core-v32.1` | v32.1 upgrade merge, specs (PR to `main`) |
| `integration/bitcoin-core-baseline` | v31.3 import (merged in PR #2; kept for provenance) |
| `feature/website` | Website workstream (merged in PR #1) |
| Planned | `feature/network-identity`, `feature/monetary-policy`, `feature/core-validation`, `feature/research-wallet`, `feature/research-network`, `feature/explorer`, `release/v0.1` |

## Completed milestones
- LIO-013.01 cloud development environment (cloud-first, ADR-009).
- LIO-013.02 upstream baseline verification (v31.3, then v32.1).
- LIO-013.03 repository foundation: private repo, CI (website workflow), upstream history imported. Upstream CI is intentionally disabled (ADR-014).

## Build (cloud container, Ubuntu 24.04)
```bash
sudo apt-get install -y build-essential cmake pkgconf libevent-dev libboost-dev libsqlite3-dev libzmq3-dev libcapnp-dev capnproto
cmake -B build -DCMAKE_BUILD_TYPE=RelWithDebInfo
cmake --build build -j4        # about 13 minutes on 4 vCPU
```

## Tests
```bash
# unit tests; script_assets needs bitcoin-core/qa-assets unit_test_data (sparse clone)
DIR_UNIT_TEST_DATA=/path/qa-assets/unit_test_data ctest --test-dir build -j4
# functional tests (regtest, localhost only); IPC tests need: pip install pycapnp
python3 build/test/functional/test_runner.py -j4
# website
python3 scripts/build-website.py && python3 scripts/check-website.py
node tests/website/browser-test.js && node tests/website/a11y-test.js   # needs playwright, axe-core@4.10.3
```
Last results: v32.1 unit 376/376 PASS; functional 279 pass / 19 skip / 3 fail (no IPv6 in container); website all PASS.

## Known defects and limitations
- 3 upstream functional tests fail in this container because it has no IPv6 (`/proc/net/tcp6` missing); they are not code defects.
- Skipped functional tests need USDT, ZMQ, bench, previous-release binaries or routable addresses.
- CVE-2026-117346 remains unfixed upstream for 32-bit systems and FAT32 block storage.
- Signer keys were not certified out-of-band.
- LIO-001..013 manuscripts are not imported; the whitepaper is a generated draft awaiting the approved LIO-011.

## Blockers
1. **Legal scope (LIO-009)**: open. Request drafted in `doc/liorah/LEGAL_CLARIFICATION_REQUEST.md`. It gates LIO-013.04 implementation, Genesis, mining and any network.
2. Name, symbol and logo clearance (LIORAH, LIO).
3. Port allocation review (ADR-006; candidates in `NETWORK_IDENTITY_SPEC.md` §4).

## Exact next engineering task
When the legal answer is recorded and permits it: branch `feature/network-identity` from `main` and implement `doc/liorah/NETWORK_IDENTITY_SPEC.md` §6, with tests AT-NET-01..06 from `ACCEPTANCE_TESTS.md`. Until then: only non-operational preparation (specs, test plans, build infrastructure).

## Recovery
- The repository is the source of truth: `git clone https://github.com/LarskieDev01/liorah-core` (private; the session needs repo access).
- `liorah-core.bundle` (git-ignored, in the working copy root) is a local backup: `git clone liorah-core.bundle`.
- Build artifacts are not committed; rebuild with the commands above.
