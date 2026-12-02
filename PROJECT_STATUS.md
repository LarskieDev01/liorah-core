# PROJECT STATUS — last verified 2026-12-02 (repository live)

**Development model: cloud-first.** All LIORAH work runs in Claude's managed cloud development environment. The owner's personal computer is not used, inspected or required. No local installation of WSL2, Ubuntu, Docker, Python or Git is needed. (Supersedes the earlier requirement to inspect the owner's workstation.)

| Area | Status | Evidence |
|---|---|---|
| Architecture LIO-001…012 | Owner-approved (design) | Owner statement. The repository holds **summaries only**; full approved texts are awaiting import |
| Current milestone | LIO-013.01 Development Environment Preparation, in progress | Cloud workspace inspected; cloud-first model adopted |
| Cloud workspace | PASS | Original workspace intact; both branches present; `liorah-core.bundle` verified ("complete history") |
| Bitcoin Core baseline (LIO-013.02) | In progress | v31.3 tag `2bf23fcd…` → commit `107ecee1…`; **tag signature verified** (fanquake). Hashes, attestations, support status and build NOT EXECUTED. See `doc/liorah/UPSTREAM_VERIFICATION.md` |
| Blockchain implementation | NOT EXECUTED | No upstream code imported, modified or compiled |
| Genesis Block | NOT EXECUTED | Not generated |
| Mining / network | NOT EXECUTED | Nothing running |
| Website prototype | PASS | Recovery re-run: static checks PASS, html-validate PASS, browser 106/106 PASS, axe-core WCAG 2.1 A/AA 20/20 PASS, monetary recompute PASS (see CHANGELOG) |
| Repository `LarskieDev01/liorah-core` | PASS | Created by the owner (private, verified via API). Pushed 2026-12-02: `main` `3c4add6…`, `feature/website` → see git log; remote refs verified with `git ls-remote`. Website PR: https://github.com/LarskieDev01/liorah-core/pull/1 |
| Website preview | Private | A private claude.ai Artifact preview (owner-only) and a Codespaces config (`.devcontainer/`, port 8080, private). No public deployment |

## Outstanding documentation requirements
1. Import the complete owner-approved manuscripts LIO-001 to LIO-013 into `doc/liorah/`. The current files are clearly labelled **summaries**.
2. Replace the generated whitepaper draft (`WHITEPAPER.md`, `website/whitepaper.html`) with the complete approved **LIO-011** manuscript.

## Open blockers
1. **Legal scope clarification** gates Genesis generation, mining and any network operation (LIO-009).
2. **Bitcoin Core verification** still needs release hashes, multi-builder attestations, an out-of-band key fingerprint check and a support-status check.
3. **Name/symbol clearance**: LIO symbol conflicts and LIORAH name/logo IP clearance are unresolved.
4. **Port review**: 19444/19443 coincide with another project's regtest defaults (ADR-006).
