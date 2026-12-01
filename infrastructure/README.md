# LIORAH research infrastructure (LIO-008) — design only

**Status: NOT EXECUTED.** No containers, nodes or networks exist. Nothing here may be run until LIO-013.13 and the legal scope gate are approved.

## Planned topology (local-first, one machine)
| Node | Role | Wallet | Mining | Published ports |
|---|---|---|---|---|
| A | research mining + wallet | yes | research only, after approval | none |
| B | wallet + independent validation | yes | no | none |
| C | independent validation | no | no | none |

- One Docker `internal: true` network, so containers have no route to the internet. Peers are configured with explicit `-connect`/`-addnode` and `-dnsseed=0`, and there are no fixed seeds.
- Each node has its own named volume, its own `liorah.conf` and RPC credentials generated at start-up (cookie auth), with `rpcbind=127.0.0.1` and `rpcallowip=127.0.0.1`.
- Images are built from the verified, pinned source tag with non-root users and read-only root filesystems where possible.
- No centralised database is a consensus authority. No paid infrastructure.

## Directories
- `docker/` — future Dockerfile(s)
- `compose/` — future `compose.yaml` for the three-node topology
- `regtest/` — future local regtest scripts (ports 29444/29443)
