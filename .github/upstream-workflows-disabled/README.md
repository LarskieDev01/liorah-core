# Upstream Bitcoin Core CI workflow (disabled)

`ci.yml` is Bitcoin Core v31.3's own GitHub Actions workflow, kept unchanged.
GitHub only runs files under `.github/workflows/`, so this copy does not execute.

Reason: the upstream matrix (eight job families, multi-hour builds) would consume
the private repository's Actions minutes on every push. The unmodified baseline
was built and tested in the cloud development environment instead (see
`doc/liorah/UPSTREAM_VERIFICATION.md`). Re-enabling it is an owner decision (ADR-013).
