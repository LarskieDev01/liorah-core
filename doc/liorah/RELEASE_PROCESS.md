# LIORAH Core Release Process (internal research releases)

Status: **pipeline prepared, never run for a release.** No LIORAH release exists. `v0.1.0-rc1` can only be built after LIO-013.04+ code exists (the workflow refuses an unchanged upstream tree).

## Pipelines
| Workflow | Trigger | Purpose |
|---|---|---|
| `website.yml` | website/scripts/tests paths | Website QA only |
| `core.yml` | `src/`, `cmake/`, `test/functional/` changes on PR and `main`; manual `suite` = targeted / full / sanitizers / fuzz | Native build, unit tests (with pinned qa-assets file), upstream + LIORAH functional tests, ASan+UBSan, fuzz smoke. Documentation-only changes do not trigger it |
| `release-candidate.yml` | manual only | Release build, tests, `SHA256SUMS`, SPDX SBOM (`scripts/release/sbom.py`), licence inventory. Private workflow artifacts only; no GitHub Release, no publication |
| upstream `ci.yml` | disabled (ADR-014) | Kept unchanged in `.github/upstream-workflows-disabled/` |

## Pins
- Upstream: Bitcoin Core v32.1, commit `f0de87f040621468b956f01f526a43a010310501` (ADR-015).
- GitHub Actions pinned by commit SHA. Build dependencies: Ubuntu 24.04 packages, versions recorded per build (`build-deps.txt`, SBOM). Fully pinned dependencies for releases come from upstream `depends/` + Guix (below).
- Unit-test asset: qa-assets commit `eb41c85…`, SHA-256 verified before use.

## Release gates for `v0.1.0-rc1` (all required; otherwise status BLOCKED)
1. Legal scope recorded (LIO-009) and owner approval for each operational milestone.
2. LIORAH code for LIO-013.04–.11 merged with reviewed diffs.
3. Upstream unit + functional tests pass (environment exceptions documented), plus all applicable AT-* tests in `ACCEPTANCE_TESTS.md`.
4. Sanitizer and fuzz runs clean.
5. No open critical or high-severity finding.
6. Release notes, known limitations, operator documentation, licence inventory.

`v0.1.0` (final research edition) additionally requires **independent** technical review (LIO-013.16). Claude's own review does not count.

## Reproducibility
Not claimed. Reproducibility is demonstrated only when at least two independent builders produce identical hashes with upstream's Guix process (`contrib/guix/`), adapted for LIORAH names. Until then, `SHA256SUMS` only identifies a specific build; it does not prove reproducibility.

## Signing strategy
- Release `SHA256SUMS` are signed with OpenPGP keys held offline by named maintainers (at least two, multi-signature like upstream). Public keys are published in the repository (`contrib/builder-keys/`) and through a second channel.
- Keys are never stored in GitHub, CI secrets or the cloud workspace. CI never signs.
- Git tags for releases are signed by a maintainer key.
- No key exists yet. Creating keys is an owner action.


## LIORAH Research Studio v1.0.0 (website application; separate from LIORAH Core)

The Research Studio (`website/studio.html`) is a private, browser-only, non-monetary simulation of the approved
LIORAH design. SIMULATION ONLY. NO MONETARY VALUE. NOT A LIVE CRYPTOCURRENCY NETWORK. Its release status is
independent of LIORAH Core v0.1.0 Research Edition, which is not implemented (legal gate LIO-009 open).

### Hosting (ADR-017)
| Environment | Vercel project | URL (owner login required) | Deployment (2026-12-06) |
|---|---|---|---|
| TEST | `liorah-studio-test` | https://liorah-studio-test.vercel.app/ | `dpl_H5126CakFS6c1m2wW4awBM8WiEBw` |
| UAT | `liorah-studio-uat` | https://liorah-studio-uat.vercel.app/ | `dpl_9NU5AKQdabMpoHrbKDZhpXNkp8Zi` |
| PROD | `liorah-studio` | https://liorah-studio.vercel.app/ | `dpl_E44gCXkqRbUSPF7ncHqUKTsiw58n` |

- Provider: Vercel (Hobby plan, no paid features). Each project: Deployment Protection **All Deployments** with
  **Vercel Authentication** (only members of the owner's Vercel account can open any URL, including generated
  `*-<hash>-*.vercel.app` URLs and `*-jmendz01s-projects.vercel.app` aliases). Projects are **not** linked to Git:
  nothing deploys on push.
- One artifact for all environments: source commit `77f43e7fdf2c86ae59bc58ccf5d8661f2e52ef4c`, artifact sha256 `0edf4f69cf9924f1a68120ef8095b290bc463d861ae3a6c06d5d96a8f23c4b8c`
  (hash over all files except `assets/data/build-info.json` and `assets/data/environment.json`).
  `environment.json` (TEST/UAT/PROD) is the only per-environment file; storage namespaces are `liorah-studio:test|uat|prod`.
- Automated checks use per-project "Protection Bypass for Automation" secrets (sent as a request header, never in
  the artifact, never in the repository).

### Pipeline
`website.yml` (every website change): build, links/secret/claims scan, html-validate, engine tests, browser QA,
a11y, studio UAT. `studio-deploy.yml` (manual only): `test` = test + package; `uat`/`prod` = promote the artifact
of a previous run (refuses a project without All Deployments protection), then `tests/studio/remote-smoke.js`;
`rollback` = re-point the PROD alias. It needs GitHub environment secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`,
`VERCEL_AUTOMATION_BYPASS_SECRET` (environments `studio-test|uat|prod`); until the owner adds them, deployment
is done from the agent session with the same scripts.

### Rollback
Re-point the production alias to an earlier READY deployment of project `liorah-studio`:
`POST https://api.vercel.com/v2/deployments/<dpl_id>/aliases {"alias":"liorah-studio.vercel.app"}`
(or `studio-deploy.yml` with target `rollback`, or the Vercel dashboard "Instant Rollback"). Then rerun the smoke test.

### Verification evidence (2026-12-06, commit `77f43e7`)
- Local: engine/consensus 15/15, website browser QA 115/115, a11y 22/22, studio UAT 40/40, html-validate PASS, scan PASS.
- Remote smoke (anonymous blocked + authorized routes, version, commit, environment, no sensitive files/credentials/RPC):
  TEST 25/25, UAT 25/25, PROD 25/25.
- Remote UAT suite against the deployed UAT host (TEST as isolation peer): 39/39.
- Anonymous GET of `/`, `/studio.html`, `/assets/data/build-info.json` on all 9 production aliases and generated
  URLs: 302 to Vercel login (27/27).
- Owner UAT sign-off: NOT EXECUTED (pending the owner; automated evidence is not human sign-off).

### Limitations and cost
- Sessions live in the browser (IndexedDB) and do not sync between devices; export/import moves them.
- The three nodes are logical models in one browser tab; they prove nothing about real P2P behaviour or decentralization.
- Mining is bounded demonstration hashing at an educational target in a Web Worker; it is not a hashrate.
- Cost: Vercel Hobby, $0; static files only (no functions). Hobby is for non-commercial use, which matches this project.
