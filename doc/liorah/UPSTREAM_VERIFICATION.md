# Bitcoin Core upstream verification record (LIO-013.02)

**Current foundation: Bitcoin Core v32.1** (adopted 2026-12-03, ADR-015). The v31.3 record below the v32.1 section is kept as the documented fallback.

## v32.1 verification (2026-12-03)

| Item | Value |
|---|---|
| Official release | https://bitcoincore.org/en/releases/32.1/ (32.0 was tagged but, per the release notes, never fully released) |
| Tag | `v32.1`, message "Bitcoin Core 32.1 final", tagger fanquake |
| Tag object | `94f59fa45ea443882655625f4a647608274453e2` |
| Tagged commit | `f0de87f040621468b956f01f526a43a010310501` |
| Lifecycle | 32.x released 2026-10-27, maintained until after v35.0 (31.x: after v34.0) |
| Source tarball | `bitcoin-32.1.tar.gz`, SHA-256 `a5f2f61e32cf7f790641c9ec306a3c88ca7b5a556946956b1f35ffd7e27813f9` |
| Toolchain requirement | GCC ≥ 12.1 or Clang ≥ 17.0, CMake ≥ 3.22 (`doc/dependencies.md`); workspace has GCC 13.3.0, CMake 3.28.3 |

| Check | Status |
|---|---|
| Tag signature (`git verify-tag`, key from guix.sigs builder-keys) | PASS: good signature, fanquake, primary key `E777299FC265DD04793070EB944D35F9AC3DB76A` |
| `SHA256SUMS.asc` multi-signature | PASS: 8 signatures, 8 good (achow101, benthecarman, fanquake, guggero, pinheadmz, sedited, Sjors, willcl-ark), 0 bad or unknown |
| Tarball listed in `SHA256SUMS` | PASS |
| Guix attestations (`guix.sigs/32.1`, guix.sigs commit `15aa366609653998c5254acc697cf04c373ed8c5`) | PASS: 16 of 16 builders attest the same tarball hash, 16 of 16 attestation signatures good |
| Tarball content equals signed git tag (`git archive`) | PASS: identical (`diff -r` exit 0) |
| Published advisories | PASS: CVE-2026-117348 (fixed in 32.1 per advisory), CVE-2026-117349 and -117350 (fixed in 32.1), CVE-2026-117346 (64-bit fix in 32.1; 32-bit systems and FAT32 block storage remain affected in all versions, a documented limitation: LIORAH targets 64-bit Linux on ext4/xfs) |
| Signer-key provenance, second channel (2026-12-06) | PARTIAL: all 8 SHA256SUMS signer fingerprints were fetched independently from keyserver.ubuntu.com (not guix.sigs) and the UIDs match the expected maintainers. With that keyserver-only keyring, 7/8 signatures verify GOOD; Sjors Provoost's signature is cryptographically valid but the keyserver copy of the key carries an older, expired expiry date. fanquake, achow101 and sedited fingerprints also appear in Bitcoin Core's own `contrib/verify-commits/trusted-keys` (v32.1). keys.openpgp.org and GitHub account key pages were unreachable. No personal web-of-trust or in-person fingerprint check was done, so this is **not** full out-of-band certification |
| Integration merge | PASS: `integration/bitcoin-core-v32.1` merge commit `9615cccbab…` (parents LIORAH `main` b9510b9 and upstream f0de87f). Tree = v32.1 except the five documented LIORAH paths (ADR-014) |
| Unmodified build | PASS: `cmake -B build -DCMAKE_BUILD_TYPE=RelWithDebInfo`, `cmake --build build -j4`, exit 0, 778 s; `bitcoind --version`: "Bitcoin Core daemon version v32.1.0" |
| Unit tests (ctest, with qa-assets `script_assets_test.json`) | PASS: 376 of 376 passed, 0 failed, 0 skipped (v32.1 registers each secp256k1 test individually, so the count differs from v31.3) |
| Functional tests (regtest, isolated, disposable data; `test_runner.py -j4`, 17:09:04Z–17:18:04Z, runtime 538 s) | PASS with environment exceptions: 301 scripts; **279 passed, 19 skipped, 3 failed**. The 3 failures (`rpc_bind.py --ipv4`, `rpc_bind.py --nonloopback`, `feature_bind_extra.py`) all raise `FileNotFoundError: /proc/net/tcp6` (container has no IPv6), same as v31.3. Skips: 5 USDT, 8 previous-release, ZMQ, bench, bitcoin-chainstate, GUI, `rpc_bind --ipv6`, 2 routable-address bind tests. IPC tests pass (pycapnp 2.2.4) |

## v32.1 functional-test exceptions: classification (2026-12-06)
Root cause of the 3 failures, confirmed from the logs and `test/functional/test_framework/netutil.py` (`netstat('tcp6')` reads `/proc/net/tcp6` unconditionally): the agent container's kernel exposes no IPv6 (`/proc/net/tcp6` absent). The node code is not involved. Resolution path: `core.yml` suite `targeted` on a GitHub-hosted runner (see PROJECT_STATUS for the run result).

| Test (v32.1) | Result | Class | Justification |
|---|---|---|---|
| rpc_bind.py --ipv4, rpc_bind.py --nonloopback, feature_bind_extra.py | FAIL here | Required for the research release (RPC/P2P bind safety) | Run on an IPv6-capable CI runner |
| rpc_bind.py --ipv6 | Skip | Required (localhost RPC binding) | Environment-dependent; CI runner |
| feature_bind_port_externalip.py, feature_bind_port_discover.py | Skip | Environment-dependent | Need addresses on a non-loopback interface; the CI runner provides IPv4 |
| interface_zmq.py | Skip | Optional component | ZMQ notifications are not required for the research release; covered in CI (`-DWITH_ZMQ=ON`) |
| interface_usdt_coinselection/mempool/net/utxocache/validation.py (5) | Skip | Optional component | USDT tracing is not part of the release build; deferred |
| wallet_backwards_compatibility, wallet_migration, wallet_ancient_migration, mempool_compatibility, feature_unsupported_utxo_db, feature_coinstatsindex_compatibility, feature_txindex_compatibility (7) | Skip | Not applicable to LIORAH data formats; deferred | They test compatibility with earlier **Bitcoin Core** releases. LIORAH has no prior releases. Run upstream-side only if a migration path is ever needed |
| tool_bench_sanity_check.py | Skip | Optional component | Benchmarks are not built; performance work is LIO-013.14 |
| tool_bitcoin_chainstate.py | Skip | Optional component | Experimental kernel tool, not shipped |
| interface_gui.py | Skip | Optional component | No GUI in v0.1.0 |

**CI resolution (2026-12-06).** `core.yml` suite `targeted`, GitHub-hosted `ubuntu-24.04` runner, run 47641016363 on commit `7da7ba5` (v32.1 source unchanged):
- All 7 tests PASS: `rpc_bind.py --ipv4`, `--ipv6`, `--nonloopback`; `feature_bind_extra.py`; `feature_bind_port_externalip.py`; `feature_bind_port_discover.py`; `interface_zmq.py`.
- Routable test addresses were set on an isolated dummy interface (upstream's documented setup).
- An earlier run (47639052360) masked a configuration failure (missing `pipefail`). That workflow defect is fixed, and the run is not counted.

**Combined v32.1 functional result** (container run plus CI targeted run, same source):
- 286 passed, 0 failed, 15 skipped.
- The 15 skips are 5 USDT, 7 previous-Bitcoin-release compatibility, bench, bitcoin-chainstate and GUI. All are classified above as optional or not applicable to LIORAH.
- No required test remains unexecuted. The two halves ran in different environments; a single full run in CI (`suite=full`) has not been executed.

## v31.3 verification (fallback; 2026-12-01/02)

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
| Upstream unit tests (ctest) | PASS: 155 passed, 0 failed, 0 skipped (`script_assets_tests` run with the authentic qa-assets file) |
| Upstream Python functional tests | PASS with environment exceptions: 267 passed, 0 failed due to code, 3 FAIL (no IPv6 in the container), 16 skipped (optional components). Details below |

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

Not yet covered: fuzz, sanitizer builds (ASan/UBSan), reproducible Guix build. These are LIO-013.02 follow-ups or later milestones.

## script_assets_tests (2026-12-02)
| Item | Value |
|---|---|
| Asset | `unit_test_data/script_assets_test.json` from `bitcoin-core/qa-assets` (official upstream assets repository), commit `eb41c85cca75ac77eebf558bcd4ee0a63c68d4b6` |
| Asset SHA-256 | `cd789a58ec45916e1721cdd14e82ca4c93100959f1cef4e229b22e3bf539f095` (9,243,520 bytes, 2,244 vectors; plain JSON, not a Git LFS pointer) |
| Command | `DIR_UNIT_TEST_DATA=<qa-assets>/unit_test_data build/bin/test_bitcoin --run_test=script_assets_tests` and `ctest -R script_assets` |
| Result | **PASS**: test case executed (not skipped), 141,917 of 141,917 assertions passed, 1.6 s; ctest 1/1 passed |
| Unit test total | 155 passed, 0 failed, 0 skipped (the other 154 results are from the unchanged build and were not re-run) |

## Functional tests (2026-12-02)
Upstream Python functional suite on the same unmodified build. Regtest only: isolated, nonmonetary, localhost-only node processes with disposable data directories in the session scratchpad (deleted with the container). No wallet or chain data was kept or committed. No LIORAH code is involved.

| Item | Value |
|---|---|
| Command | `python3 build/test/functional/test_runner.py -j4 --tmpdirprefix=<scratch>` (start 22:45:03Z, end 22:52:24Z, runtime 438 s) |
| Scripts | 286 |
| Passed | **267** (265 in the full run plus `interface_ipc.py` and `interface_ipc_mining.py`, which pass after installing the Python `pycapnp` 2.2.4 module) |
| Failed | **3**, all one environmental cause: `rpc_bind.py --ipv4`, `rpc_bind.py --nonloopback` and `feature_bind_extra.py` raise `FileNotFoundError: /proc/net/tcp6`. The cloud container has no IPv6 stack, so the test helper cannot enumerate sockets. Not a code defect; re-run on an IPv6-capable host |
| Skipped (16) | 5 USDT tracepoint tests (`interface_usdt_*`; build has no USDT); 5 previous-release tests (`wallet_backwards_compatibility`, `wallet_migration`, `mempool_compatibility`, `feature_unsupported_utxo_db`, `feature_coinstatsindex_compatibility`) need old release binaries; `interface_zmq` (ZMQ OFF, no python3-zmq); `tool_bench_sanity_check` (bench OFF); `tool_bitcoin_chainstate` (not built); `rpc_bind.py --ipv6` (no IPv6); `feature_bind_port_externalip` and `feature_bind_port_discover` (need routable 1.1.1.1/2.2.2.2 on a local interface) |
| Limitations | No IPv6, no routable addresses, no previous-release binaries, no USDT/ZMQ/bench build options. Enabling them would need a different host or extra builds and downloads; not required for the baseline decision |

## CI full, sanitizer and fuzz suites (2026-12-06, source f5d1319 = v32.1 tree, ubuntu-24.04 runner)
| Suite | Run | Duration | Result |
|---|---|---|---|
| full (GCC Release) | 47667745945 | 61 min | PASS: unit 376/0/0; functional 285 passed, 0 failed, 17 skipped |
| sanitizers (clang, ASan+UBSan, Debug) | 47667748109 | 85 min | Unit 376/0/0 PASS. Functional 280 passed, 3 failed, 18 skipped: `feature_fee_estimation`, `wallet_importdescriptors`, `wallet_taproot` hit the default 30 s RPC timeout (`generatetoaddress`, `sendall`); no ASan/UBSan/LSan report in the log. Classified as environment timeouts; `core.yml` now uses `--timeout-factor=4` for this suite. |
| sanitizers, targeted re-run of the 3 tests (timeout factor 4) | 47692169191 (source `3be1369`, tree = v32.1 + CI change only) | 32 min | **PASS** 3/3: feature_fee_estimation 724 s, wallet_importdescriptors 247 s, wallet_taproot 492 s; no ASan/UBSan/LSan report |
| fuzz (libFuzzer+ASan+UBSan) | 47667750374 | 68 min | PASS: 237/237 targets, empty-corpus smoke (`--empty_min_time=10`); no qa-assets fuzz corpus used |

Limitations: GUI not built; fuzzing is a short smoke run, not a fuzzing campaign; these suites test unmodified
Bitcoin Core v32.1 and are not LIORAH protocol verification.

## How to reproduce
```bash
git init v && cd v && git remote add origin https://github.com/bitcoin/bitcoin
git fetch --depth 1 origin tag v31.3
curl -fsSLO https://raw.githubusercontent.com/bitcoin-core/guix.sigs/main/builder-keys/fanquake.gpg
gpg --import fanquake.gpg && git verify-tag v31.3
```
