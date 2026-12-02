# DECISIONS — architecture decision record

## ADR-001 Bitcoin Core as foundation (accepted, owner)
Use a maintained Bitcoin Core release, not original cryptography or the 2009 codebase. Candidate v31.3. Verification of signatures, support status and build is required at LIO-013.02.

## ADR-002 Static website, vanilla stack (accepted, owner)
HTML/CSS/vanilla JS, no framework or backend. Free static hosting only after approval.

## ADR-003 Generated-but-committed website (2026-12-01, agent; for owner review)
Ten pages share header, footer and status data. `scripts/build-website.py` generates them deterministically so status JSON and HTML cannot drift. The output is committed, so hosting needs no build step. Alternative rejected: client-side includes (break without JS or under `file://`).

## ADR-004 Repository bootstrapping before upstream import (2026-12-01, agent; for owner review)
The website and docs are committed first on a fresh history. At LIO-013.02 Bitcoin Core will be merged with `git merge --allow-unrelated-histories` from the verified tag, preserving its full history and `COPYING`. LIORAH's own MIT notice is kept in `LICENSE` to avoid clobbering upstream `COPYING`. Alternative: start from a Bitcoin Core clone first. This was rejected for now because the baseline is not yet verified and import is gated.

## ADR-005 Separate `monetary.html` page (2026-12-01, agent)
The spec's file list lacks a monetary page, but navigation requires "Monetary Policy". A dedicated page was added. The homepage also has a monetary section.

## ADR-006 Port allocation review (open)
Proposed research-testnet ports 19444/19443 equal the regtest defaults of at least one other public project (e.g. Litecoin). This is a local conflict only, but it should be reconsidered before LIO-013.04. Regtest 29444/29443 and mainnet placeholder 9344/9343 show no conflict known to the agent. Not exhaustively verified.

## ADR-007 GitHub link withheld (2026-12-01, agent)
Navigation "GitHub" points to `status.html#repository` until the repository is verified. The site never links to a repository that has not been verified.

## ADR-008 Whitepaper text provenance (2026-12-01, agent)
`whitepaper.html` / `WHITEPAPER.md` contain a generated draft, clearly labelled. It must be replaced in full by the approved LIO-011 manuscript when supplied.

## ADR-009 Cloud-first development (accepted, owner, 2026-12-01)
All development runs in Claude's managed cloud environment. The owner's computer is not used or inspected. Supersedes the local-first / WSL2 environment requirement. Consequence: the workspace is ephemeral, so work is pushed (or bundled) before a session ends.

## ADR-010 Private preview strategy (2026-12-01, agent; for owner review)
The cloud container has no port forwarding. Previews are provided by (a) a private claude.ai Artifact carrying an unchanged copy of `website/` under `site/`, owner-only, and (b) a GitHub Codespaces dev container serving `website/` on private port 8080. Neither is a public deployment. Limitation of (a): the Artifact sandbox blocks `window.print()`, so whitepaper printing must be tested in Codespaces or a normal browser.

## ADR-011 Upstream authenticity record (2026-12-01)
Verification evidence for the upstream baseline is kept in `doc/liorah/UPSTREAM_VERIFICATION.md`, one row per check, using PASS / NOT EXECUTED.

## ADR-012 Keep v31.3 as the baseline (2026-12-02, agent; owner may revisit)
v31.3 passed authenticity, support-status and advisory checks (`doc/liorah/UPSTREAM_VERIFICATION.md`). 32.x is a newer maintained major line with a longer support window. Switching would change the baseline version, which the master instructions say must not happen silently, so v31.3 stays. Revisit before LIO-013.04, when the first LIORAH modifications are made: rebasing later is cheaper than now only if no LIORAH patches exist yet.
