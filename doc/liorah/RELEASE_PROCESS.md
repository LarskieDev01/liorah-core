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
