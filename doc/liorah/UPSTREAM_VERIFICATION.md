# Bitcoin Core upstream verification record (LIO-013.02, partial)

Verified 2026-12-01 in the LIORAH cloud workspace. **Nothing was compiled, modified or imported.** Only the tag was fetched (`git fetch --depth 1 origin tag v31.3`) into a throwaway scratch directory.

| Item | Value |
|---|---|
| Upstream repository | https://github.com/bitcoin/bitcoin |
| Candidate | `v31.3` (message: "Bitcoin Core 31.3 final") |
| Tag object (annotated, signed) | `2bf23fcd8003d84b9480e9620800e7b9d8d15a78` |
| Tagged commit | `107ecee166a4ddf7acb8d9cc9b8627888becea91` |
| Commit date / subject | 2026-11-17 16:06:35 +0000 · "Merge bitcoin/bitcoin#36892: [31.x] Backport #35878 and prep for v31.3" |
| Tagger | fanquake (Michael Ford), 2026-11-17 |
| Tag Tree-SHA512 | `fb562df0db51f063703597a5c70e6a3fb0b785f6b59e118443ffd0f796e6e4da54e567418905184dc8d899b1541820b394a89022a74855119e112134bf13a1fd` |
| Signing key | RSA subkey `CFB16E21C950F67FA95E558F2EEB9F5CC09526C1`, primary `E777299FC265DD04793070EB944D35F9AC3DB76A` |
| Key source | `bitcoin-core/guix.sigs` → `builder-keys/fanquake.gpg` (main branch) |
| `git verify-tag v31.3` | **Good signature** from "Michael Ford (bitcoin-otc) <fanquake@gmail.com>" |

## Status by check
| Check | Status |
|---|---|
| Tag exists and resolves to the commit above | PASS |
| Tag GPG signature valid against guix.sigs key | PASS |
| Signing key independently certified (web of trust / out-of-band fingerprint check) | NOT EXECUTED: key came over the same GitHub channel as the source |
| Release `SHA256SUMS` and multi-builder Guix attestations | NOT EXECUTED |
| Release support / maintenance status of the 31.x branch | NOT EXECUTED |
| Unmodified upstream build and test suite | NOT EXECUTED (not authorized in the recovery task) |

## How to reproduce
```bash
git init v && cd v && git remote add origin https://github.com/bitcoin/bitcoin
git fetch --depth 1 origin tag v31.3
curl -fsSLO https://raw.githubusercontent.com/bitcoin-core/guix.sigs/main/builder-keys/fanquake.gpg
gpg --import fanquake.gpg && git verify-tag v31.3
```
