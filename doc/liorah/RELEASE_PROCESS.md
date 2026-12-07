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


## Liorah Lab (website application; v1.0.0 released as "LIORAH Research Studio"; separate from Liorah Core)

The Research Studio (`website/studio.html`) is a private, browser-only, non-monetary simulation of the approved
LIORAH design. SIMULATION ONLY. NO MONETARY VALUE. NOT A LIVE CRYPTOCURRENCY NETWORK. Its release status is
independent of LIORAH Core v0.1.0 Research Edition, which is not implemented (legal gate LIO-009 open).

### Hosting (ADR-017)
| Environment | Vercel project | URL (owner login required; old alias still served) | Current deployment (2026-12-07, Liorah Lab v1.2.0) |
|---|---|---|---|
| TEST | `liorah-studio-test` | https://liorahprotocol-test.vercel.app/ (old: liorah-studio-test.vercel.app) | `dpl_8PTGYUKGArhqA379a71ti7oMnqKD` |
| UAT | `liorah-studio-uat` | https://liorahprotocol-uat.vercel.app/ (old: liorah-studio-uat.vercel.app) | `dpl_5QfE3C2at4ifVEafjRUYkqCAPaPu` |
| PROD | `liorah-studio` | https://liorahprotocol.vercel.app/ (old: liorah-studio.vercel.app) | `dpl_HX2iyd8irF59TT7XPSqL4pTmN5E5` |

The `liorahprotocol*` names are free project domains on `vercel.app` (ADR-020); no domain is purchased.

Released artifact v1.2.0: commit `5049298202e0da3db7f41630c9cedd75f8cc5c95`, sha256 `0c01322be62d2e027a6e8c99d8378268f1c6eeefee37dd36f6d1151f32268c87`. Rollback targets: v1.1.0 (`3083a66`) TEST `dpl_GBrSHK4xyw8F3ve2MHicPyYBPciK`, UAT `dpl_2QCRiYby5EPEWE9XBQiVrCEwss5p`, PROD `dpl_HeqHwhzUpvf5tgNrdnfza7Z3vUMD`; v1.0.0 (`c0dffc9`) TEST
`dpl_C3CcxD67wSXEPuXKVJ7QawXhx3yJ`, UAT `dpl_C1GYRkYJo8CJ96EEFzxRXtJM5LM7`, PROD `dpl_4jbJ872U7EqRyWEJAfPdfqjqLBHG`.
Previous release-candidate deployments (commit `77f43e7`, kept for rollback): TEST `dpl_H5126CakFS6c1m2wW4awBM8WiEBw`,
UAT `dpl_9NU5AKQdabMpoHrbKDZhpXNkp8Zi`, PROD `dpl_E44gCXkqRbUSPF7ncHqUKTsiw58n`.

- Provider: Vercel (Hobby plan, no paid features). Each project: Deployment Protection **All Deployments** with
  **Vercel Authentication** (only members of the owner's Vercel account can open any URL, including generated
  `*-<hash>-*.vercel.app` URLs and `*-jmendz01s-projects.vercel.app` aliases). Projects are **not** linked to Git:
  nothing deploys on push. No Cloudflare deployment is used for LIORAH.
- Released artifact (all environments): source commit `c0dffc93aae251d8243e99eb081ad69390a878da`, artifact sha256 `1d4e055a1dc05bbe21d4d7cfcbef3fb9ca37348642b68dd669d086c2808727ef`
  (hash over all files except `assets/data/build-info.json` and `assets/data/environment.json`).
  `environment.json` (TEST/UAT/PROD) is the only per-environment file; storage namespaces are `liorah-studio:test|uat|prod`.
- Automated checks use per-project "Protection Bypass for Automation" secrets, sent only as a request header to their
  own project; never in the artifact or the repository.

### Deployment scripts (`scripts/studio/promote.sh` → `deploy.sh`, used by CI and agent sessions)
`promote.sh` validates the requested order, then runs `deploy.sh` per environment and stops at the first non-zero
exit; `tests/studio/deploy-gate.test.js` proves that failed verification prevents promotion.

Fails closed: recomputes the artifact hash, refuses a project without All Deployments protection, skips the upload
when the environment already serves the same artifact, retries the upload at most 3 times, then runs the smoke test,
which waits up to 180 s for the new commit and retries each route at most 3 times (edge propagation). Any failure
exits non-zero and stops promotion (TEST → UAT → PROD). 2026-12-07: the PROD smoke caught a propagation 404 and
stopped; after the retry change, all three environments pass 28/28.

### Pipeline (`studio-deploy.yml`, manual only)
| Target | What it does | Gate |
|---|---|---|
| `test` | Static checks, html-validate, engine, browser, a11y and studio UAT tests; packages `studio-dist` once; deploys to TEST; smoke test | All tests pass |
| `uat` / `prod` | Downloads `studio-dist` from `artifact_run_id`, verifies the artifact hash, deploys, smoke test | Source run must be a successful `studio-deploy` run; project must have All Deployments protection; `studio-prod` should require owner approval |
| `rollback` | Re-points `liorahprotocol.vercel.app` and `liorah-studio.vercel.app` to `rollback_deployment_id` | `studio-prod` environment |

CI status (2026-12-06, run 47692341002 on `c0dffc9`): build, tests and packaging **PASS**; deploy step **BLOCKED**:
the GitHub environments have no Vercel secrets (the agent proxy cannot write GitHub secrets or environments). Until the
owner adds them, deployments are made from the agent session with the same artifact, script and smoke test.

Owner setup (GitHub → repository Settings → Environments → create `studio-test`, `studio-uat`, `studio-prod`;
for `studio-prod` add yourself as required reviewer; add the secrets below to each environment):

| Secret | Value from | Environments |
|---|---|---|
| `VERCEL_TOKEN` | vercel.com → Account Settings → Tokens → Create (scope: your account, set an expiry) | all three |
| `VERCEL_ORG_ID` | vercel.com → Account Settings → General → "Vercel ID" | all three |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Vercel → project → Settings → Deployment Protection → Protection Bypass for Automation (copy the secret of `liorah-studio-test`, `liorah-studio-uat`, `liorah-studio` respectively) | one per environment, each its own project's secret |

### Rollback
Re-point the production alias to an earlier READY deployment of project `liorah-studio`:
`POST https://api.vercel.com/v2/deployments/<dpl_id>/aliases {"alias":"liorahprotocol.vercel.app"}` (repeat with `liorah-studio.vercel.app`)
(or `studio-deploy.yml` with target `rollback`, or the Vercel dashboard "Instant Rollback"). Then rerun the smoke test.
Drill (2026-12-06, TEST): alias moved to `dpl_H5126…` → smoke PASS against commit `77f43e7`; moved back to `dpl_C3CcxD67wSXEPuXKVJ7QawXhx3yJ` →
smoke PASS against `c0dffc9`. Edge caches converge within seconds; 10/10 sampled requests per environment then served
`c0dffc9`.

### Credential rotation
- Vercel token: create a new token, update `VERCEL_TOKEN` in the three GitHub environments and the agent environment's
  network secret for `api.vercel.com` (claude.ai environment settings), then delete the old token in Vercel.
- Bypass secrets: Vercel → project → Deployment Protection → Protection Bypass for Automation → regenerate/revoke,
  then update `VERCEL_AUTOMATION_BYPASS_SECRET` in that project's GitHub environment. A bypass secret gives read
  access to one project only; revoke it immediately if exposed.
- Rotate at least on every personnel or device change and after any suspected exposure.

### Verification evidence (2026-12-07, Liorah Lab v1.2.0, commit `5049298`)
- Local: engine + deploy-gate 22/22, website browser QA 142/142, a11y 28/28, Liorah Lab UAT 42/42, html-validate PASS, scan PASS.
- `promote.sh` exit 0: TEST (already serving the artifact, upload skipped), UAT, PROD; smoke 28/28 each against the new
  `liorahprotocol*` hosts. First attempts failed closed (new hosts not yet allowed, then Node fetch bypassing the session
  proxy, fixed by `NODE_USE_ENV_PROXY=1` in `deploy.sh`); nothing was promoted past a failure.
- Remote UAT on PROD via https://liorahprotocol.vercel.app/ (peers TEST, UAT on the new hosts): 42/42.
- Anonymous GET of 5 paths on 12 hosts (3 new, 3 old, 3 team aliases, 3 newest generated deployment URLs): 60/60 redirected to Vercel login.
- Owner UAT sign-off: NOT EXECUTED.

### Verification evidence (2026-12-07, Liorah Lab v1.1.0, commit `3083a66`)
- Local: engine 15/15, website browser QA 142/142, a11y 28/28, Liorah Lab UAT 42/42, html-validate PASS, scan PASS.
- Smoke 28/28 on TEST, UAT and PROD; remote UAT on PROD 42/42; anonymous 30/30 blocked (5 paths × main and team
  aliases). Generated URLs of the new deployments were not probed directly (network allowlist); protection is the
  project-level All Deployments setting, verified on 6 earlier generated URLs.
- Owner UAT sign-off: NOT EXECUTED.

### Verification evidence (2026-12-06, commit `c0dffc9`)
- Local: engine/consensus 15/15, website browser QA 115/115, a11y 22/22, studio UAT 42/42, html-validate PASS, scan PASS.
- CI `website.yml` run 47692342622: PASS; `studio-deploy` test job (run 47692341002): PASS.
- Remote smoke (anonymous blocked, authorized routes, version 1.0.0, commit, environment metadata, no sensitive
  files, no credentials in assets, no RPC/wallet-connect/payment features): TEST 25/25, UAT 25/25, PROD 25/25.
- Remote UAT suite on the deployed hosts: UAT 42/42 (peers TEST, PROD), PROD 42/42 (peers TEST, UAT).
- Anonymous GET of 5 paths on 12 hosts (3 main, 3 team aliases, 6 generated deployment URLs): 60/60 redirected to
  Vercel login.
- Owner UAT checklist: Studio → Testing & UAT → "Owner UAT checklist" (12 checks with expected outcomes).
  Owner sign-off: NOT EXECUTED (only the owner can record it in PROJECT_STATUS.md).

### Limitations and cost
- Sessions live in the browser (IndexedDB) and do not sync between devices; export/import moves them.
- The three nodes are logical models in one browser tab; they prove nothing about real P2P behaviour or decentralization.
- Mining is bounded demonstration hashing at an educational target in a Web Worker; it is not a hashrate.
- After a deployment or rollback, the edge may serve the previous version for a few seconds.
- Cost: Vercel Hobby, $0 (ADR-020: no upgrade; if equivalent protection ever requires payment, keep the existing protected deployment); static files only (no functions). Hobby is for non-commercial use, which matches this project.
