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

## ADR-013 Upstream selection: v31.3 now, latest verified 32.x before LIO-013.04 (2026-12-02, agent recommendation; owner authorized the evaluation)
**Final selection for the current milestone (LIO-013.02/.03): Bitcoin Core v31.3.** It is fully verified (ADR-011), built, unit-tested, functionally tested and imported with complete history on `integration/bitcoin-core-baseline`.

**Recommendation for LIORAH implementation:** before the first LIORAH change (LIO-013.04), re-base onto the latest maintained 32.x point release, currently v32.1, after repeating the same verification protocol (tag signature, SHA256SUMS signatures, Guix attestations, tarball = tag, build, unit and functional tests).

Evidence (official sources, read 2026-12-02):
- bitcoincore.org lifecycle: 31.x is maintained until after v34.0; 32.x until after v35.0. One more major cycle of security backports.
- v32.1 release notes: "Due to last-minute issues, 32.0, although tagged, was never fully announced or released." 32.1 is the first published 32.x release. With it, 29.x and older reached end of life.
- The 32.1 notable changes are P2P/relay policy, RPC deprecations and removals (for example `-deprecatedrpc=startingheight` removed, `fullrbf` and `bip125-replaceable` keys removed by default, `taproot` removed from `getdeploymentinfo`), REST cache headers, txindex size, IPC mining interface changes, and BIP 323 (version bits 5–28 ignored for signalling). None of these introduces a new consensus rule. Upstream tags present: v32.0, v32.1.

Rationale: no LIORAH patch exists yet, so a re-base now costs only one verification and build cycle. After LIORAH patches exist, every upstream major merge becomes conflict work. 32.x gives the longest security-backport window.

Cost control: no 32.x compilation was run for this decision. It will run once, at migration time.

Status: recommendation; the migration itself is owner-gated, together with LIO-013.04.

## ADR-014 Upstream import method (2026-12-02, agent; authorized by owner)
The complete Bitcoin Core history through the signed tag v31.3 (48,350 commits) was merged into `integration/bitcoin-core-baseline` with `--allow-unrelated-histories`. The first parent is LIORAH `main` (aee0587) and the second parent is upstream commit 107ecee. History is not rewritten.

Conflicts resolved as follows:
- README, CONTRIBUTING and SECURITY: the LIORAH versions are kept; the upstream versions are preserved verbatim as `*.bitcoin-core.md`.
- `.gitignore`: upstream rules followed by LIORAH rules.

`COPYING` and all upstream copyright notices are unchanged.

Upstream `.github/workflows/ci.yml` was moved unchanged to `.github/upstream-workflows-disabled/` so that the multi-hour upstream CI matrix does not consume the private repository's Actions minutes. The baseline is instead built and tested in the cloud environment (UPSTREAM_VERIFICATION.md).

`scripts/check-website.py` now scans LIORAH-owned paths only. Upstream files are verified identical to the signed tag (tree diff: only the four paths above differ) and contain legitimate test keys.

The tag ref `v31.3` could not be pushed (the session git proxy returns HTTP 403 for tag pushes). The tagged commit is on the branch; pushing the tag is left to the owner.

## ADR-015 Adopt Bitcoin Core v32.1 as the LIORAH engineering foundation (2026-12-03; owner-authorized conditional adoption)
The owner authorized adopting v32.1 if verification, compatibility and tests pass. Evidence (UPSTREAM_VERIFICATION.md, v32.1 section):
- Signed tag (fanquake).
- SHA256SUMS: 8/8 good signatures.
- Guix: 16/16 matching attestations.
- Tarball = tag.
- All published advisories fixed (residual 32-bit/FAT32 limitation documented).
- Toolchain compatible.
- Unmodified build PASS.
- Unit tests 376/376.
- Functional tests: 279 passed, 19 skipped, 3 failed. All 3 failures are caused by the container having no IPv6, the same as on v31.3.

**Selected upstream: v32.1** (`f0de87f040621468b956f01f526a43a010310501`), merged into `main` through `integration/bitcoin-core-v32.1` with a true merge commit. The full history and the v31.3 ancestry are both kept.

**Fallback: v31.3** (`107ecee166a4ddf7acb8d9cc9b8627888becea91`). It stays in history and in the verification record. To fall back, branch from the v31.3 import merge (`b9510b9`). No second active implementation is maintained.

ADR-012 and ADR-013 are superseded for the upstream choice.

## ADR-016 Network identity values decided (2026-12-06, agent; design only)
The values for the research network, research regtest and the production placeholders are fixed in `NETWORK_IDENTITY_SPEC.md` §7.
- Magic bytes are derived reproducibly (`contrib/liorah/derive-identity.py`).
- No conflict with Bitcoin v32.1, Litecoin or Dogecoin source parameters, SLIP-0173 or SLIP-0132. The IANA port registry was not reachable, so that check is NOT EXECUTED; ports remain configurable.
- The earlier 19444/19443 proposal is withdrawn (Litecoin regtest). This closes ADR-006.
- Monetary parameters are unchanged on every LIORAH chain. Only the research regtest uses accelerated PoW, and it is documented as test-only.
- Implementation remains gated on LIO-009.

## ADR-017 Research Studio hosting on Vercel, project per environment (2026-12-06, agent; owner preferred Vercel)
Vercel documentation (checked 2026-12-06) states that Deployment Protection for All Deployments, Vercel
Authentication and Protection Bypass for Automation are available on all plans. Cloudflare Pages + Access protects
preview URLs by default but needs separate configuration for the production `pages.dev` domain, and would sit next
to the owner's Cloudflare portfolio. Decision: three private Vercel projects (TEST, UAT, PROD), not Git-linked,
deployed from one verified artifact; the Cloudflare Workers & Pages GitHub app is not used for LIORAH.

## ADR-018 Permanent identity, Liorah Lab and domain (2026-12-07, owner directive; domain purchase awaits owner approval)
- Website title "LIORAH — Peer-to-Peer Digital Currency Research"; primary navigation Home, Whitepaper, Technology,
  Download, Source Code, Documentation, Liorah Lab, Development Status (About, Monetary Policy, Roadmap, Legal in the footer).
- "LIORAH Research Studio v1.0.0" is renamed **Liorah Lab** (v1.1.0, `lab.html`); Vercel project names and browser
  storage namespaces (`liorah-studio:*`) are unchanged so URLs and saved sessions survive.
- Domains (2026-12-07): `liorah.org` and `liorah.net` are registered by a third party (registry RDAP: active, created
  2026-08-02, registrar DomainRegistry.com LLC; not in the owner's Vercel account). Available via Vercel Registrar:
  `liorah.network` $7.99 first year / $32.50 renewal; `liorahprotocol.org` $9.99 / $10.99; `liorah.io` $14.99 / $66.70.
  Recommendation: **liorahprotocol.org** (lowest multi-year cost, .org as preferred). Not purchased.
  Reconfirmed 2026-12-07: available (Vercel Registrar and registry RDAP 404), USD 9.99 first year, USD 10.99 renewal,
  USD 17.99 transfer; the API reports no taxes, so the payable total is the amount Vercel's checkout shows.
  No existing "Liorah Protocol" project or mark was found in a web search (not legal clearance).
- Preliminary name conflicts (web search, not legal clearance): ticker `LIO` is used by at least two existing tokens;
  a token named "Liora" (LIORA) exists on Tron; the third-party holding of liorah.org/.net. For counsel (LIO-009 table).

## ADR-019 Provisional ticker LIRH (2026-12-07, agent recommendation; owner approval pending)
`LIO` is used by existing tokens and "Liora" (LIORA) exists, so a replacement was screened (web search, GitHub,
crypto directories via search results; trademark databases NOT EXECUTED, counsel required):
- **LIRH**: no token or project with this exact ticker found; nearest is LetItRide (LIR, reported defunct).
  GitHub: 35 repositories match the string, all personal or unrelated (e.g. names/initials), none crypto.
- LIOH: no exact token found, but it is close to the existing LIO tokens; LiOH is also the chemical formula of
  lithium hydroxide (high search noise, 119 GitHub matches).
- LRAH: no exact token found; 37 unrelated GitHub matches; weaker link to the name.
Recommendation: **LIRH** (distinctive, follows L-I-oR-aH). Provisional until the owner approves and counsel clears it;
no worldwide uniqueness or trademark clearance is claimed. Code impact: display only (NETWORK_IDENTITY_SPEC §8);
supply, consensus, address formats and HRPs are unchanged. "LIO" stays in existing documents until approval.

## ADR-020 Zero-cost policy and approved provisional identity (2026-12-07, owner)
- **Budget: USD 0.00.** No domain purchases, paid services, upgrades, trials, paid compute, extra AI tokens,
  usage-based charges, payment details or financial commitments. Anything requiring payment is deferred. Supersedes
  the domain proposal in ADR-018 (liorahprotocol.org is not purchased).
- Free infrastructure only: GitHub Free (private), GitHub Actions included minutes, Vercel Hobby, the Claude cloud
  allowance, open-source tools. Expensive workflows (core.yml full/sanitizers/fuzz) are dispatched only when the free
  Actions allowance has been verified; the billing API is not reachable from the agent session, so the owner checks it.
- Identity (provisional, owner-approved): Project LIORAH; Protocol Liorah Protocol; Currency Liorah; ticker **LIRH**
  (replaces LIO; ADR-019); unit Lumi; software Liorah Core; simulator Liorah Lab. Name and trademark clearance
  outstanding. Document identifiers `LIO-001…LIO-013` are unchanged.
- Free URLs: `liorahprotocol.vercel.app` (PROD), `liorahprotocol-uat.vercel.app`, `liorahprotocol-test.vercel.app`, added
  as project domains to the existing Vercel projects (no new projects); the `liorah-studio*` URLs keep working.
