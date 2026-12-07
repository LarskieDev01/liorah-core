# CLAUDE.md — permanent instructions for AI agents working on LIORAH

Read this before any change. The consolidated requirements baseline is `REQUIREMENTS.md`.

## What this project is
An independent, non-commercial blockchain research project. The future node is derived from a maintained Bitcoin Core release, with minimal, reviewed changes. The website (`website/`) is an informational workstream, independent of the blockchain; it must never present a simulation as a real network. Liorah Lab (`lab.html`) is a clearly labelled, non-monetary browser simulation.

## Development environment: cloud-first
All work runs in Claude's managed cloud development environment. Never use, inspect or require the owner's personal computer. Never ask the owner to install WSL2, Ubuntu, Docker, Python, Git or other tooling locally. Previews must be cloud-accessible and private (private claude.ai Artifact or GitHub Codespaces with a private port). Never give a localhost URL as a remote preview. The cloud container is ephemeral, so commit and push (or bundle) work before ending a session.

## Hard rules
0. **Zero cost (ADR-020).** Total additional budget USD 0.00: never purchase, subscribe, upgrade, start trials, enter payment details or create usage charges. Defer anything that costs money. Dispatch expensive CI only within a verified free allowance.
1. **Never fabricate.** No invented hashes, block heights, node counts, transaction counts, hash rates, test results, audits or push results. Unknown values are shown as *Pending* / *Not generated*.
2. **No financial activity.** No sales, ICO, fundraising, donations, price talk, returns, exchange listings, investment language or wallet-connect features.
3. **Gates.** Do not modify Bitcoin Core, generate a Genesis Block, mine, or start any network without explicit owner approval *and* legal scope clarification (LIO-009). Never deploy anything publicly. Never expose RPC.
4. **Git.** Never force-push. Never rewrite upstream history. Feature branches: `feature/website`, `feature/network-identity`, `research/consensus`, `release/v0.1`. Run tests and a secret scan before each push. Never commit wallets, `.env`, keys or chain data.
5. **Attribution.** Preserve upstream copyright and license notices. Do not present Bitcoin's inventions as LIORAH's.
6. **Privacy.** No personal data, especially of children, in branding, code or chain data.
7. **Status vocabulary** in reports: PASS, FAIL, BLOCKED, NOT EXECUTED, NOT APPLICABLE. Nothing is complete without evidence.
8. **Consensus arithmetic** is integer-only.

## Working on the website
- Edit `scripts/build-website.py` (pages, status, roadmap) and the files under `website/assets/`. Then run `python3 scripts/build-website.py`.
- Verify with `python3 scripts/check-website.py` and `node tests/website/browser-test.js`. Both must PASS.
- Relative URLs only (GitHub Pages subdirectory hosting). No external scripts, fonts or trackers.
- Update `PROJECT_STATUS.md` and `CHANGELOG.md` whenever status changes.

## Verified facts (2026-12-03)
- **Selected upstream: Bitcoin Core v32.1** (ADR-015): tag object `94f59fa45ea443882655625f4a647608274453e2`, commit `f0de87f040621468b956f01f526a43a010310501`, fanquake signature good, SHA256SUMS 8/8, Guix 16/16, tarball = tag, advisories fixed; build PASS, ctest 376/0/0, functional 279 pass / 19 skip / 3 fail (no IPv6). Merged into `main` via `integration/bitcoin-core-v32.1`. Bind/ZMQ tests pass in CI (`core.yml` targeted, run 47641016363): combined functional 286 pass / 0 fail / 15 skip (optional or N/A). CI 2026-12-06: full PASS, fuzz smoke 237/237 PASS, sanitizers unit PASS, the 3 functional RPC timeouts PASS on targeted re-run with timeout factor 4 (run 47692169191). Identity values decided in NETWORK_IDENTITY_SPEC §7 (ADR-016). Release pipeline: `core.yml`, `release-candidate.yml`, `doc/liorah/RELEASE_PROCESS.md`. GitHub Actions `run:` steps must use `shell: bash` (pipefail). Handover: `HANDOVER.md`. Specs: `doc/liorah/NETWORK_IDENTITY_SPEC.md`, `ACCEPTANCE_TESTS.md`, `LEGAL_CLARIFICATION_REQUEST.md`.
- Fallback: Bitcoin Core `v31.3`: tag object `2bf23fcd8003d84b9480e9620800e7b9d8d15a78`, commit `107ecee166a4ddf7acb8d9cc9b8627888becea91`. Tag signature **verified** (fanquake, primary key `E777299FC265DD04793070EB944D35F9AC3DB76A`, key from guix.sigs). 2026-12-02: SHA256SUMS 11/11 good signatures, Guix 14/14, tarball = tag, 31.x maintained, advisories fixed; unmodified build PASS, ctest 155/0/0 (script_assets with qa-assets file), functional 267 pass / 16 skip / 3 fail (container lacks IPv6). Upstream history imported on `integration/bitcoin-core-baseline` (ADR-014); upstream CI disabled there. 32.x re-base recommended before LIO-013.04 (ADR-013). The session git proxy refuses tag pushes. See `doc/liorah/UPSTREAM_VERIFICATION.md`.
- `doc/liorah/LIO-*.md` are summaries, not approved manuscripts. The whitepaper is a generated draft awaiting the approved LIO-011 text.
- **Liorah Lab v1.2.0** (formerly Research Studio v1.0.0; website app, separate from Liorah Core): private on Vercel, projects `liorah-studio-test`, `liorah-studio-uat`, `liorah-studio` (All Deployments protection, not Git-linked; ADR-017). PROD https://liorahprotocol.vercel.app/ (UAT `liorahprotocol-uat`, TEST `liorahprotocol-test`; old `liorah-studio*` URLs still work; promote only with `scripts/studio/promote.sh`). Never disable protection; never deploy to an unprotected project. Details: `doc/liorah/RELEASE_PROCESS.md`.
- Domains: none will be purchased (ADR-020 supersedes ADR-018); free `*.vercel.app` names only.
- Ticker: **LIRH** (owner-approved, provisional; ADR-019/020); `LIO-0xx` remain document IDs. IANA: ports 27443/27444/27543/27544 unassigned (2026-12-07).
- Repository `LarskieDev01/liorah-core` is private and live (2026-12-02). Use `gh api repos/...` (REST); GraphQL is blocked, so `gh pr create` fails. Open PRs with `gh api repos/LarskieDev01/liorah-core/pulls`.
- Scheduled issuance 2,099,999,997,690,000 Lumi; spendable 2,099,994,997,690,000 Lumi; 33 subsidy eras; subsidy 0 from height 6,930,000.
