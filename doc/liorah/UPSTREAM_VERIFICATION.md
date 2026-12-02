# Bitcoin Core upstream verification record (LIO-013.02)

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

## Release verification (2026-12-02)
Sources: `https://bitcoincore.org/bin/bitcoin-core-31.3/` (SHA256SUMS, SHA256SUMS.asc, bitcoin-31.3.tar.gz) and `https://github.com/bitcoin-core/guix.sigs` (builder keys and 31.3 attestations).

| Item | Value |
|---|---|
| `bitcoin-31.3.tar.gz` SHA-256 | `f8fcd5f3dac6bde0b6de7ea3f4b3b72aa2c302d858e20830757df2201d9b3550` (matches SHA256SUMS) |
| SHA256SUMS.asc | 11 signatures, **11 good, 0 bad** (40 guix.sigs builder keys imported): sipsorcery, achow101, hebasto, pinheadmz, fanquake, guggero, Sjors, willcl-ark, m3dwards, sedited, yuvicc |
| guix.sigs 31.3 attestations | **14 of 14** builders report the same tarball hash: Emzy, Sjors, achow101, benthecarman, fanquake, guggero, hebasto, m3dwards, pinheadmz, sedited, sipsorcery, theStack, willcl-ark, yuvicc |
| Tarball vs signed git tag | Identical except `src/clientversion.cpp`, where `git archive` export-subst expands `GIT_COMMIT_ID` to `107ecee166a4ddf7acb8d9cc9b8627888becea91` (expected; confirms the tarball was cut from the tagged commit) |
| Support status | bitcoincore.org lifecycle: 31.x released 2026-04-19, maintained until **after v34.0**. A newer major line, 32.x, was released 2026-10-27 |
| Security advisories | All published advisories checked as of 2026-12-02. The newest, CVE-2026-117348 (Medium, disclosed 2026-11-20), affects 31.0–31.2 and is fixed in 31.3 (PR #35878 backport). The 2026-10-28 disclosures (CVE-2026-117346/-117349/-117350) are fixed in 31.2. Older advisories were fixed before 31.0. **No published advisory is unfixed in 31.3** |

## Status by check
| Check | Status |
|---|---|
| Tag exists and resolves to the commit above | PASS |
| Tag GPG signature valid against guix.sigs key | PASS |
| Release SHA256SUMS multi-signature (11/11 good) | PASS |
| Tarball hash matches SHA256SUMS and 14/14 Guix attestations | PASS |
| Tarball content equals signed git tag (except export-subst) | PASS |
| Support status (31.x maintained) | PASS |
| Published security advisories fixed in 31.3 | PASS |
| Signer keys certified out-of-band (web of trust / fingerprint from a second channel) | NOT EXECUTED: keys come from guix.sigs on GitHub. Mitigated, not eliminated, by 11 independent signers and 14 matching attestations, with release files served from bitcoincore.org (a separate host) |
| Unmodified upstream build | PASS |
| Upstream unit tests (ctest) | PASS: 154 passed, 0 failed, 1 skipped |
| Upstream Python functional tests | NOT EXECUTED: they start local Bitcoin regtest node processes, so they wait for owner confirmation (see PROJECT_STATUS) |

## Baseline build (2026-12-02)
Unmodified source at the verified tag, built in a scratch directory outside this repository. Nothing was committed or modified.

| Item | Value |
|---|---|
| Host | Cloud container, Ubuntu 24.04, x86_64, 4 vCPU |
| Toolchain | GCC 13.3.0, CMake 3.28.3; Ubuntu packages: libboost-dev, libevent-dev, libsqlite3-dev, libcapnp-dev/capnproto |
| Configure | `cmake -B build -DCMAKE_BUILD_TYPE=RelWithDebInfo` (defaults: wallet ON, IPC ON, ZMQ OFF, GUI OFF, fuzz OFF, bench OFF) |
| Build | `cmake --build build -j4`: exit 0, 10m33s wall |
| Binaries | bitcoind, bitcoin-cli, bitcoin-node, bitcoin-tx, bitcoin-util, bitcoin-wallet, bitcoin, test_bitcoin |
| Unit tests | `ctest --test-dir build -j4`: 155 tests, **154 passed, 0 failed, 1 skipped** (`script_assets_tests`, which upstream skips without an external asset file); 38.3 s |

Not yet covered: functional tests, fuzz, sanitizer builds (ASan/UBSan), reproducible Guix build. These are LIO-013.02 follow-ups or later milestones.

## How to reproduce
```bash
git init v && cd v && git remote add origin https://github.com/bitcoin/bitcoin
git fetch --depth 1 origin tag v31.3
curl -fsSLO https://raw.githubusercontent.com/bitcoin-core/guix.sigs/main/builder-keys/fanquake.gpg
gpg --import fanquake.gpg && git verify-tag v31.3
```
