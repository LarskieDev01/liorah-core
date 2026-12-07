# Changelog

## [lab-v1.2.0] — 2026-12-07 (zero-cost directive)
### Changed
- Provisional identity approved (ADR-020): Liorah Protocol, currency Liorah, ticker **LIRH**, unit Lumi, Liorah Core, Liorah Lab, "The Light of Tomorrow." Ticker LIO → LIRH across the website and Lab (v1.2.0).
- Primary URLs are the free project domains liorahprotocol(-test|-uat).vercel.app; old liorah-studio URLs kept. Domain purchase withdrawn (ADR-020 supersedes ADR-018). Rollback re-points both PROD aliases.
- Zero-cost policy recorded in CLAUDE.md (hard rule 0), DECISIONS.md, PROJECT_STATUS.md and HANDOVER.md.
### Added
- Free official Saudi sources listed for counsel in LEGAL_CLARIFICATION_REQUEST.md (no conclusion drawn).
### Fixed
- `deploy.sh`: in proxied sessions, export `NODE_USE_ENV_PROXY=1` so the smoke test's Node fetch uses the proxy.
### Results
- Local 22/22, 142/142, 28/28, 42/42; deployments TEST dpl_8PTGYUKGArhqA379a71ti7oMnqKD, UAT dpl_5QfE3C2at4ifVEafjRUYkqCAPaPu, PROD dpl_HX2iyd8irF59TT7XPSqL4pTmN5E5; smoke 28/28 ×3; remote UAT PROD 42/42; anonymous 60/60. No expensive CI dispatched (Actions allowance not verifiable from the session). Expenditure USD 0.00.

## [Unreleased → lab-v1.2.0] — 2026-12-07 (identity decisions, deployment gates, LIO-013.04 preparation)
### Added
- `scripts/studio/promote.sh` (TEST → UAT → PROD, validates the request first, stops at the first failure) and `tests/studio/deploy-gate.test.js` (7 regression tests: failed UAT/TEST stops promotion, out-of-order refused, tampered artifact refused, missing secret BLOCKED, smoke test fails on an unprotected site); run in `website.yml` and `studio-deploy.yml`.
- NETWORK_IDENTITY_SPEC §8: line references re-verified, IANA ports unassigned (PASS), ticker impact (display only), exact LIO-013.04 change list.
- ADR-019 provisional ticker LIRH (pending approval); ADR-018 domain reconfirmed.
### Fixed
- Root cause of the earlier "continued after failed smoke test": an ad-hoc session loop piped the deploy output into `grep`, so the loop saw grep's exit status. Promotion now runs only through `promote.sh`, which checks each exit status directly.
### Verification
- Anonymous access: latest generated deployment URLs 15/15 blocked (plus main and team aliases 30/30 on 2026-12-07).

## [lab-v1.1.0] — 2026-12-07 (permanent identity)
### Changed
- Research Studio renamed **Liorah Lab** (`lab.html`, v1.1.0); website title "LIORAH — Peer-to-Peer Digital Currency Research"; primary navigation simplified (ADR-018).
### Added
- Download page (no native release exists) and Source Code page; `scripts/studio/deploy.sh` (fail-closed promotion, skip unchanged artifacts, bounded retries and propagation wait).
- Domain availability and price check; preliminary naming-conflict notes (ADR-018).
### Results
- Local 15/15, 142/142, 28/28, 42/42; deployed dpl_GBrSHK4xyw8F3ve2MHicPyYBPciK, dpl_2QCRiYby5EPEWE9XBQiVrCEwss5p, dpl_HeqHwhzUpvf5tgNrdnfza7Z3vUMD; smoke 28/28 ×3; remote UAT PROD 42/42; anonymous 30/30.

## [studio-v1.0.0 final] — 2026-12-06 (stabilization)
### Added
- Owner UAT checklist (12 checks with expected outcomes) in Testing & UAT; UAT suite checks wallet creation and the checklist (42 checks).
- `core.yml`: optional functional-test selection for the sanitizer suite. `studio-deploy.yml`: promotion only from a successful studio-deploy run.
### Results
- Sanitizer targeted re-run (run 47692169191): feature_fee_estimation, wallet_importdescriptors, wallet_taproot PASS with timeout factor 4; no sanitizer findings.
- Released commit c0dffc9 to TEST/UAT/PROD (dpl_C3CcxD67wSXEPuXKVJ7QawXhx3yJ, dpl_C1GYRkYJo8CJ96EEFzxRXtJM5LM7, dpl_4jbJ872U7EqRyWEJAfPdfqjqLBHG); smoke 25/25 each; remote UAT 42/42 on UAT and PROD; anonymous 60/60 blocked; rollback drill PASS on TEST.
- studio-deploy CI test job PASS; deploy BLOCKED (GitHub environment secrets not configured).

## [studio-v1.0.0] — 2026-12-06 (LIORAH Research Studio, website application)
### Added
- `website/studio.html` with dashboard, blockchain simulator, mining, wallet, transaction, explorer, network and consensus labs, testing/UAT, release status and session history; BigInt engine (`assets/js/sim/engine.js`), Web Worker mining, IndexedDB sessions per environment, versioned export/import.
- Tests: `tests/sim/engine.test.js`, `tests/studio/studio-uat.js` (local and remote mode), `tests/studio/remote-smoke.js`; `studio-deploy.yml`; `scripts/studio/package.py`.
- Private hosting on Vercel, three projects with All Deployments protection (ADR-017).
### Upstream CI (unmodified v32.1)
- full PASS (run 47667745945); fuzz smoke 237/237 PASS (47667750374); sanitizers: unit 376/0/0, functional 3 RPC timeouts, no sanitizer findings (47667748109); `core.yml` sanitizer timeout factor 4.
### Test results
- 15/15 engine, 115/115 browser, 22/22 a11y, 40/40 studio UAT (local); remote UAT 39/39; smoke TEST/UAT/PROD 25/25 each; anonymous alias checks 27/27.
- Release commit 77f43e7; PROD deployment dpl_E44gCXkqRbUSPF7ncHqUKTsiw58n. Tag not created (proxy refuses tag pushes).

## [Unreleased] — 2026-12-06 (release readiness)
### Added
- `core.yml` (native CI: targeted, full, sanitizers, fuzz), `release-candidate.yml` (internal RC, private artifacts), `scripts/release/sbom.py`, `doc/liorah/RELEASE_PROCESS.md`.
- Network identity values decided (NETWORK_IDENTITY_SPEC §7, ADR-016), with `contrib/liorah/derive-identity.py`.
- Classification of the skipped and failed upstream tests; partial second-channel signer-key check; one-page summary for counsel.
### Fixed
- `core.yml`: `pipefail` was missing (a failing test was masked in run 47639052360). Routable-address bind tests now use upstream's setup on a dummy interface.
### Test results
- CI targeted run 47641016363: 7/7 PASS (rpc_bind ×3, feature_bind_extra, feature_bind_port_externalip, feature_bind_port_discover, interface_zmq).
- Combined v32.1 functional: 286 passed, 0 failed, 15 skipped.

## [Unreleased] — 2026-12-03 (Bitcoin Core v32.1 foundation)
### Changed
- PR #2 merged: Bitcoin Core v31.3 baseline with complete history on `main` (b9510b9).
- Upstream foundation upgraded to Bitcoin Core v32.1 via `integration/bitcoin-core-v32.1` (true merge; v31.3 retained as fallback, ADR-015).
- Website status data: v32.1 foundation, LIO-013.03 complete, LIO-013.04 specification complete and implementation blocked.
### Added
- `HANDOVER.md`; `doc/liorah/NETWORK_IDENTITY_SPEC.md`, `ACCEPTANCE_TESTS.md`, `LEGAL_CLARIFICATION_REQUEST.md`.
### Test results (v32.1, unmodified)
- Authenticity: tag signature PASS; SHA256SUMS 8/8; Guix 16/16; tarball = tag.
- Build PASS (778 s). Unit tests 376 passed, 0 failed, 0 skipped. Functional 279 passed, 19 skipped, 3 failed (no IPv6 in container).

## [Unreleased] — 2026-12-02 (LIO-013.02 complete, upstream import)
### Added
- `integration/bitcoin-core-baseline`: Bitcoin Core v31.3 with complete history merged into LIORAH `main` (ADR-014). Upstream README/CONTRIBUTING/SECURITY preserved as `*.bitcoin-core.md`; upstream CI moved to `.github/upstream-workflows-disabled/`.
- ADR-013 (upstream selection: v31.3 now; latest verified 32.x recommended before LIO-013.04) and ADR-014 (import method).
- Roadmap status "Complete"; status card for continuous integration; repository address shown as text.
### Changed
- PR #1 merged into `main` (aee0587) after green CI.
- `check-website.py` scans LIORAH-owned paths only.
- Status data: LIO-013.02 Complete; current milestone LIO-013.03.
### Test results
- Upstream unit tests: 155 passed, 0 failed, 0 skipped (`script_assets_tests`: 141,917/141,917 assertions with qa-assets file sha256 cd789a58…).
- Upstream functional tests (regtest, isolated): 267 passed, 16 skipped, 3 failed (no IPv6 in the container: `/proc/net/tcp6` missing).
- Website on the integration branch: static PASS, html-validate PASS, build deterministic PASS, browser PASS, axe 20/20 PASS.

## [Unreleased] — 2026-12-02 (LIO-013.02 baseline)
- Bitcoin Core v31.3 release verified (signatures, attestations, tarball/tag equality, support, advisories).
- Unmodified upstream build PASS (GCC 13.3, 10m33s); ctest 154 passed, 0 failed, 1 skipped. Functional tests not run (owner decision pending).
- Network: session moved to the owner's LIORAH environment; `bitcoincore.org` allowed there.

## [Unreleased] — 2026-12-02 (repository live)
- Private repository created by the owner; `main` and `feature/website` pushed, remote refs verified; PR #1 opened.
- GitHub Actions run 46924643101 on `130b7a4`: Static checks success, Browser QA success.
- Status data updated (LIO-013.03 in progress; repository blocker cleared).
- Test fix: the roadmap filter test was data-dependent (it assumed at least one blocked milestone). It now checks every filter against the actual data.
- Local re-run: static PASS, html-validate PASS, browser 106/106 PASS, axe 20/20 PASS.

## [Unreleased] — 2026-12-01 (recovery update)
### Changed
- Development model is now cloud-first (ADR-009); owner workstation inspection removed from all plans.
- Status data: LIO-013.02 in progress (v31.3 tag signature verified); repository blocker restated (repository does not exist yet).
### Added
- `.devcontainer/devcontainer.json`: Codespaces private preview on port 8080.
- `doc/liorah/UPSTREAM_VERIFICATION.md`: upstream authenticity record.
- Outstanding requirement recorded: replace the whitepaper draft with the approved LIO-011 manuscript.
### Test results (recovery re-run)
- Build determinism PASS · static checks PASS (359 references, 66 files secret-scanned) · html-validate PASS (10 pages)
- JS syntax PASS · JSON PASS · monetary recompute PASS (2,099,999,997,690,000 Lumi; zero subsidy at 6,930,000; boundary heights checked)
- Browser suite PASS 106/106 · axe-core WCAG 2.1 A/AA PASS 20/20 (after fixing keyboard access to scrollable regions)
- Previous results (first build) are preserved below unchanged.

## [Unreleased] — 2026-12-01
### Added
- Static research website (10 pages): home, about, technology, monetary policy, whitepaper (print-ready), roadmap, documentation, development status, legal, 404.
- Original provisional SVG logo, coin illustration, architecture and genesis diagrams.
- Interactive halving chart and full 33-era schedule computed with integer (BigInt) arithmetic.
- Data files: `project-status.json`, `monetary-policy.json`, `roadmap.json`.
- Project documentation: README, CLAUDE, REQUIREMENTS, ARCHITECTURE, PROJECT_STATUS, DECISIONS, SECURITY, CONTRIBUTING, WHITEPAPER, LICENSE; LIO-001…013 summaries.
- QA: `scripts/check-website.py`, `tests/website/browser-test.js`; GitHub Actions website workflow.
### Not done
- No Bitcoin Core import, no blockchain changes, no Genesis, no mining, no network, no public deployment, no push (repository not accessible).
