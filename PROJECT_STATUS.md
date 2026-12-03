# PROJECT STATUS — last verified 2026-12-02 (LIO-013.02 complete; upstream import on review branch)

**Development model: cloud-first.** All LIORAH work runs in Claude's managed cloud development environment. The owner's personal computer is not used, inspected or required. No local installation of WSL2, Ubuntu, Docker, Python or Git is needed. (Supersedes the earlier requirement to inspect the owner's workstation.)

| Area | Status | Evidence |
|---|---|---|
| Architecture LIO-001…012 | Owner-approved (design) | Owner statement. The repository holds **summaries only**; full approved texts are awaiting import |
| Current milestone | LIO-013.03 Repository Foundation, in progress | LIO-013.02 complete. Upstream import on `integration/bitcoin-core-baseline`, awaiting owner review before merging to `main` |
| Cloud workspace | PASS | Original workspace intact; both branches present; `liorah-core.bundle` verified ("complete history") |
| Bitcoin Core baseline (LIO-013.02) | PASS (with documented environment limits) | v31.3 fully verified: tag sig, SHA256SUMS 11/11, Guix 14/14, tarball = tag, 31.x maintained, advisories fixed. Unmodified build PASS. Unit tests 155 passed / 0 failed / 0 skipped (`script_assets_tests` run with the authentic qa-assets file). Functional tests (regtest, isolated): 267 passed, 16 skipped (optional components), 3 FAIL caused only by the container lacking IPv6. See `doc/liorah/UPSTREAM_VERIFICATION.md` |
| Upstream import (LIO-013.03) | PASS (on review branch) | `integration/bitcoin-core-baseline` = LIORAH `main` + Bitcoin Core v31.3 with complete history (48,350 commits). Only README/CONTRIBUTING/SECURITY/.gitignore were resolved and `ci.yml` moved to a disabled folder; upstream texts preserved (ADR-014). Website QA passes on the branch |
| Upstream selection | v31.3 (current); 32.x recommended before LIO-013.04 | ADR-013; owner decision |
| LIORAH blockchain implementation | NOT EXECUTED | No Bitcoin Core file modified; no LIORAH consensus, identity or monetary code |
| Genesis Block | NOT EXECUTED | Not generated |
| Mining / network | NOT EXECUTED | Nothing running |
| Website prototype | PASS | Recovery re-run: static checks PASS, html-validate PASS, browser 106/106 PASS, axe-core WCAG 2.1 A/AA 20/20 PASS, monetary recompute PASS (see CHANGELOG) |
| Repository `LarskieDev01/liorah-core` | PASS | Created by the owner (private, verified via API). https://github.com/LarskieDev01/liorah-core. PR #1 merged (`main` = `aee0587`, Actions run 46987807967 success). `integration/bitcoin-core-baseline` pushed and verified with `git ls-remote`. Tag `v31.3` push BLOCKED (session git proxy HTTP 403) |
| Website preview | Private | A private claude.ai Artifact preview (owner-only) and a Codespaces config (`.devcontainer/`, port 8080, private). No public deployment |

## Outstanding documentation requirements
1. Import the complete owner-approved manuscripts LIO-001 to LIO-013 into `doc/liorah/`. The current files are clearly labelled **summaries**.
2. Replace the generated whitepaper draft (`WHITEPAPER.md`, `website/whitepaper.html`) with the complete approved **LIO-011** manuscript.

## Open blockers
1. **Legal scope clarification** gates Genesis generation, mining and any network operation (LIO-009).
2. **Owner review:** merge `integration/bitcoin-core-baseline` into `main`, and decide on the 32.x re-base before LIO-013.04 (ADR-013). Out-of-band signer-key certification is still outstanding. Optionally push tag `v31.3` (the agent's proxy refuses tag pushes).
3. **Name/symbol clearance**: LIO symbol conflicts and LIORAH name/logo IP clearance are unresolved.
4. **Port review**: 19444/19443 coincide with another project's regtest defaults (ADR-006).
