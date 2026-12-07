# LIORAH Core — Engineering Handover

Read `CLAUDE.md` (rules) first, then this file. Detailed evidence lives in `doc/liorah/UPSTREAM_VERIFICATION.md`, status in `PROJECT_STATUS.md`, decisions in `DECISIONS.md`.

## Objective
A real, independently verifiable Layer 1 research blockchain derived from Bitcoin Core: PoW SHA-256d, UTXO, 21M LIO, 50 LIO subsidy, 210,000-block halving, 600 s blocks, 100-block maturity, 8 decimals (1 LIO = 100,000,000 Lumi), no premine or privileged allocation, no tail emission. Non-commercial. The website is informational only.

## Actual status (2026-12-06)
| Layer | Status |
|---|---|
| Architecture LIO-001..012 | Approved by owner (design). Repository holds summaries only |
| Upstream source | **Bitcoin Core v32.1 verified and adopted** (ADR-015); v31.3 is the documented fallback |
| LIORAH code | **NOT EXECUTED.** No Bitcoin Core file is modified. Network identity values decided (spec §7, ADR-016); acceptance tests specified; CI and release pipeline prepared |
| Release readiness | **BLOCKED** (no LIORAH protocol code; legal gate; independent review needed for v0.1.0) |
| Research network | NOT EXECUTED. No Genesis, no mining, no nodes running |
| Public network | NOT APPLICABLE in this phase |

## Upstream
- v32.1: tag object `94f59fa45ea443882655625f4a647608274453e2`, commit `f0de87f040621468b956f01f526a43a010310501`.
- v31.3 (fallback): tag object `2bf23fcd8003d84b9480e9620800e7b9d8d15a78`, commit `107ecee166a4ddf7acb8d9cc9b8627888becea91`. Both commits are ancestors of `main`. Tag refs are not on GitHub (the agent git proxy refuses tag pushes); fetch them from `https://github.com/bitcoin/bitcoin` when needed.

## Branches
| Branch | Purpose |
|---|---|
| `main` | Website, docs, LIORAH records, CI + Bitcoin Core history (v31.3 via PR #2, v32.1 via PR #3, release readiness via PR #4 and the CI fix PR). The verified commit is recorded in PROJECT_STATUS / git log |
| `integration/bitcoin-core-v32.1` | v32.1 upgrade (merged in PR #3) |
| `feature/release-readiness`, `fix/core-ci-targeted` | merged; kept for provenance |
| `integration/bitcoin-core-baseline` | v31.3 import (merged in PR #2; kept for provenance) |
| `feature/website` | Website workstream (merged in PR #1) |
| Planned | `feature/network-identity`, `feature/monetary-policy`, `feature/core-validation`, `feature/research-wallet`, `feature/research-network`, `feature/explorer`, `release/v0.1` |

## Completed milestones
- LIO-013.01 cloud development environment (cloud-first, ADR-009).
- LIO-013.02 upstream baseline verification (v31.3, then v32.1).
- LIO-013.03 repository foundation: private repo, CI (website workflow), upstream history imported. Upstream CI is intentionally disabled (ADR-014).
- Preparation (not a milestone): core CI (`core.yml`), internal RC pipeline (`release-candidate.yml`, `RELEASE_PROCESS.md`), identity values (ADR-016), legal summary for counsel.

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
CI: `gh api -X POST repos/LarskieDev01/liorah-core/actions/workflows/core.yml/dispatches -f ref=main -f 'inputs[suite]=full'` (suites: targeted, full, sanitizers, fuzz).

Last results (v32.1, unmodified):
- Unit tests: 376/376 PASS.
- Functional tests, combined: 286 pass, 0 fail, 15 skip (optional or N/A). This combines 279 passes from the container run with 7/7 from CI targeted run 47641016363.
- Website: all PASS.
- CI 2026-12-06: full PASS (unit 376/0/0, functional 285/0/17); sanitizers unit 376/0/0, functional 3 RPC timeouts resolved with timeout factor 4 (targeted re-run 47692169191: 3/3 PASS, no sanitizer findings); fuzz smoke 237/237 PASS. See UPSTREAM_VERIFICATION.md.

## Zero-cost policy (ADR-020)
Total additional budget USD 0.00. Do not buy domains, subscribe, upgrade, start trials, enter payment details or create usage charges; defer anything that costs money. The GitHub Actions allowance could not be verified from the session (billing API blocked), so no expensive workflows are dispatched; the owner sets a USD 0 budget with "stop usage" in GitHub Settings → Billing.

## Liorah Lab v1.2.0 (deployed privately, 2026-12-07; ticker LIRH)
- PROD https://liorahprotocol.vercel.app/ · UAT https://liorahprotocol-uat.vercel.app/ · TEST https://liorahprotocol-test.vercel.app/ (Vercel login required; free project domains). Old `liorah-studio*.vercel.app` URLs still serve the same deployments.
- Release commit `5049298` (artifact `0c01322be62d…`), deployments TEST `dpl_8PTGYUKGArhqA379a71ti7oMnqKD`, UAT `dpl_5QfE3C2at4ifVEafjRUYkqCAPaPu`, PROD `dpl_HX2iyd8irF59TT7XPSqL4pTmN5E5`. Promote with `BYPASS_TEST=… BYPASS_UAT=… BYPASS_PROD=… scripts/studio/promote.sh <dist>` (stops at the first failure; regression-tested). Automated: local 42/42, PROD remote UAT 42/42, smoke 28/28 ×3, anonymous 60/60 (12 hosts). Owner UAT sign-off pending. GitHub deploy automation BLOCKED until the owner adds environment secrets (RELEASE_PROCESS). No custom domain (ADR-020). In proxied sessions `deploy.sh` sets `NODE_USE_ENV_PROXY=1` (Node fetch otherwise ignores the proxy).
- Redeploy from a session: build, `python3 scripts/studio/package.py --out dist --commit <sha> ...`, write `assets/data/environment.json`, `vercel deploy --prod` with the project id; then `tests/studio/remote-smoke.js`.

## Known defects and limitations
- The agent container has no IPv6, so bind tests must run in CI (they pass there).
- 15 functional tests skipped by design (USDT, previous Bitcoin releases, bench, chainstate, GUI).
- A Cloudflare Workers & Pages GitHub app is attached to the repository (check suites stay `queued`, never run, so no Cloudflare build exists). LIORAH does not use it (ADR-017); the owner can remove its access to `liorah-core` in GitHub Settings → Applications without affecting the portfolio.
- CVE-2026-117346 remains unfixed upstream for 32-bit systems and FAT32 block storage.
- Signer keys: partial second-channel check only (keyserver + trusted-keys, 7/8 good with keyserver copies); no full out-of-band certification.
- LIO-001..013 manuscripts are not imported; the whitepaper is a generated draft awaiting the approved LIO-011.

## Blockers
1. **Legal scope (LIO-009)**: open. Request drafted in `doc/liorah/LEGAL_CLARIFICATION_REQUEST.md`. It gates LIO-013.04 implementation, Genesis, mining and any network.
2. Name, ticker and logo trademark clearance (LIORAH, LIRH).
3. Release signing keys do not exist yet (owner action, `RELEASE_PROCESS.md`).

## Exact next engineering task
LIO-013.04 on `feature/network-identity`: apply the change list in `NETWORK_IDENTITY_SPEC.md` §8 (chain types
`liorahresearch`/`liorahregtest`, §7 values, executables and names), add the AT-NET/AT-REP/AT-MON tests, build and run
unit + functional tests. Starts only when the written LIO-009 scope and owner authorization are recorded in
PROJECT_STATUS.md. Ticker display: `CURRENCY_UNIT` "LIRH", `CURRENCY_ATOM` "lumi" (ADR-020).

## Recovery
- The repository is the source of truth: `git clone https://github.com/LarskieDev01/liorah-core` (private; the session needs repo access).
- `liorah-core.bundle` (git-ignored, in the working copy root) is a local backup: `git clone liorah-core.bundle`.
- Build artifacts are not committed; rebuild with the commands above.
