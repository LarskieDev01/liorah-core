# PROJECT STATUS — last verified 2026-12-07 (foundation on Bitcoin Core v32.1; Liorah Lab v1.2.0 deployed privately; zero-cost policy ADR-020; LIO-013.04 prepared, gated)

**Budget: USD 0.00 (ADR-020).** No purchases, subscriptions, upgrades, trials, payment details or usage charges. Anything that costs money is deferred. Additional expenditure to date: USD 0.00.

**Development model: cloud-first.** All LIORAH work runs in Claude's managed cloud development environment. The owner's personal computer is not used, inspected or required. No local installation of WSL2, Ubuntu, Docker, Python or Git is needed. (Supersedes the earlier requirement to inspect the owner's workstation.)

| Area | Status | Evidence |
|---|---|---|
| Architecture LIO-001…012 | Owner-approved (design) | Owner statement. The repository holds **summaries only**; full approved texts are awaiting import |
| Current milestone | LIO-013.04 Independent Network Identity: **design values decided (ADR-016), implementation BLOCKED by legal scope** | LIO-013.01–.03 complete. `doc/liorah/NETWORK_IDENTITY_SPEC.md` §7, `ACCEPTANCE_TESTS.md` |
| Upstream functional coverage (v32.1) | PASS: 286 passed, 0 failed, 15 skipped (optional or not applicable) | Container run + CI `core.yml` targeted run 47641016363 (7/7 bind/ZMQ tests). Classification in UPSTREAM_VERIFICATION |
| Core CI and release pipeline | PREPARED | `core.yml` (targeted verified; full, sanitizers and fuzz suites NOT EXECUTED), `release-candidate.yml` (NOT EXECUTED; refuses unchanged upstream), `RELEASE_PROCESS.md` |
| Release readiness (v0.1.0-rc1) | BLOCKED | No LIORAH protocol code; legal gate; independent review required for v0.1.0 |
| Cloud workspace | PASS | Original workspace intact; both branches present; `liorah-core.bundle` verified ("complete history") |
| Bitcoin Core baseline (LIO-013.02) | PASS (with documented environment limits) | v31.3 fully verified: tag sig, SHA256SUMS 11/11, Guix 14/14, tarball = tag, 31.x maintained, advisories fixed. Unmodified build PASS. Unit tests 155 passed / 0 failed / 0 skipped (`script_assets_tests` run with the authentic qa-assets file). Functional tests (regtest, isolated): 267 passed, 16 skipped (optional components), 3 FAIL caused only by the container lacking IPv6. See `doc/liorah/UPSTREAM_VERIFICATION.md` |
| Upstream import (LIO-013.03) | PASS (merged: PR #2 v31.3, then v32.1 integration PR) | `integration/bitcoin-core-baseline` = LIORAH `main` + Bitcoin Core v31.3 with complete history (48,350 commits). Only README/CONTRIBUTING/SECURITY/.gitignore were resolved and `ci.yml` moved to a disabled folder; upstream texts preserved (ADR-014). Website QA passes on the branch |
| Upstream selection | **v32.1 adopted** (ADR-015); v31.3 fallback | v32.1: sig PASS, SHA256SUMS 8/8, Guix 16/16, tarball = tag, advisories fixed, build PASS, unit 376/0/0, functional 279 pass / 19 skip / 3 fail (no IPv6). `doc/liorah/UPSTREAM_VERIFICATION.md` |
| LIORAH blockchain implementation | NOT EXECUTED | No Bitcoin Core file modified; no LIORAH consensus, identity or monetary code |
| Genesis Block | NOT EXECUTED | Not generated |
| Mining / network | NOT EXECUTED | Nothing running |
| Website prototype | PASS | Recovery re-run: static checks PASS, html-validate PASS, browser 106/106 PASS, axe-core WCAG 2.1 A/AA 20/20 PASS, monetary recompute PASS (see CHANGELOG) |
| Repository `LarskieDev01/liorah-core` | PASS | Created by the owner (private, verified via API). https://github.com/LarskieDev01/liorah-core. PR #1 merged (`main` = `aee0587`, Actions run 46987807967 success). `integration/bitcoin-core-baseline` pushed and verified with `git ls-remote`. Tag `v31.3` push BLOCKED (session git proxy HTTP 403) |
| Website preview | Private | A private claude.ai Artifact preview (owner-only) and a Codespaces config (`.devcontainer/`, port 8080, private). No public deployment |

## Separate release statuses
| Product | Status |
|---|---|
| LIORAH website (informational pages, new navigation) | PASS, deployed privately (TEST/UAT/PROD on Vercel); no custom domain (purchase withdrawn, ADR-020); free URLs https://liorahprotocol.vercel.app/ (PROD), https://liorahprotocol-uat.vercel.app/, https://liorahprotocol-test.vercel.app/ |
| Liorah Lab v1.2.0 (ticker LIRH) | PASS (automated 2026-12-07, commit `5049298`, artifact `0c01322be62d…`: local 22/22, 142/142, 28/28, 42/42; smoke 28/28 ×3; remote UAT on PROD via liorahprotocol.vercel.app 42/42; anonymous 60/60 blocked on 12 hosts); owner UAT sign-off: NOT EXECUTED |
| Liorah Lab GitHub deploy automation (`deploy.sh`) | build/test PASS in CI; deploy BLOCKED until owner adds GitHub environment secrets |
| LIORAH Core v0.1.0 Research Edition (native protocol) | NOT IMPLEMENTED; LIO-013.04 preparation complete (NETWORK_IDENTITY_SPEC §8: IANA ports PASS, exact change list), implementation BLOCKED by legal gate LIO-009 |
| Mainnet readiness | NOT APPLICABLE (no network authorized) |

## Owner UAT sign-off (to be filled in by the owner only)
| Check | Result | Date |
|---|---|---|
| Owner UAT checklist (Liorah Lab → Testing & UAT), 12 checks | NOT EXECUTED | — |

## Owner gates (record evidence here; none recorded as of 2026-12-07)
| Gate | Status |
|---|---|
| LIO-009 legal scope clarification (written) | NOT RECORDED: native work LIO-013.04+ stays BLOCKED |
| Owner authorization for native implementation within that scope | NOT RECORDED |
| Approved LIO-011 whitepaper manuscript | NOT IN REPOSITORY: website shows the generated draft |
| Domain purchase | NOT APPLICABLE: withdrawn by the zero-cost directive (ADR-020) |
| Ticker | LIRH approved provisionally by the owner (ADR-020); trademark/name clearance NOT RECORDED |
| GitHub Actions free allowance and USD 0 spending limit | NOT VERIFIED (billing API not reachable from the session; owner checks Settings → Billing). No expensive workflow dispatched; existing CI evidence reused |

## Outstanding documentation requirements
1. Import the complete owner-approved manuscripts LIO-001 to LIO-013 into `doc/liorah/`. The current files are clearly labelled **summaries**.
2. Replace the generated whitepaper draft (`WHITEPAPER.md`, `website/whitepaper.html`) with the complete approved **LIO-011** manuscript.

## Open blockers
1. **Legal scope clarification** (request drafted: `doc/liorah/LEGAL_CLARIFICATION_REQUEST.md`) gates LIO-013.04 implementation, Genesis generation, mining and any network operation (LIO-009).
2. Out-of-band signer-key certification is outstanding (low priority; mitigated by multiple independent signatures). Upstream tag refs are not on GitHub (the agent's proxy refuses tag pushes); the commits are in history.
3. **Name/symbol clearance**: LIORAH name, ticker LIRH and logo trademark clearance are unresolved (provisional identity, ADR-020).
4. **Port review**: 19444/19443 coincide with another project's regtest defaults (ADR-006).
