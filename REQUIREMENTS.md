# REQUIREMENTS — LIORAH consolidated requirements baseline

Source: the project owner's master prompt (2026). It is treated as the consolidated baseline until the approved documents LIO-001 to LIO-013 are imported. IDs below make the requirements traceable.

## R-ID — Identity
| ID | Requirement |
|---|---|
| R-ID-1 | Project LIORAH; currency Liorah; symbol LIO (provisional, conflicts to be resolved); unit Lumi; tagline "The Light of Tomorrow"; codename Project Genesis; origin Riyadh, 2026 |
| R-ID-2 | Initial software version Liorah Core v0.1.0; MIT license subject to upstream/third-party licenses |
| R-ID-3 | Self-funded; no investors, ICO, premine or privileged allocation; no established monetary value |
| R-ID-4 | No trademark-registration or government-endorsement claims; logo provisional |
| R-ID-5 | Founding principles L-I-O-R-A-H (Liberty, Integrity, Openness, Resilience, Accessibility, Hope) |

## R-MON — Monetary (consensus-critical, integer arithmetic only)
| ID | Requirement |
|---|---|
| R-MON-1 | 8 decimals; 1 LIO = 100,000,000 Lumi |
| R-MON-2 | Nominal max 21,000,000 LIO; initial subsidy 50 LIO = 5,000,000,000 Lumi |
| R-MON-3 | Halving every 210,000 blocks; target interval 600 s; coinbase maturity 100 |
| R-MON-4 | Zero premine, founder, investor allocation; no developer tax, charity tax or tail emission |
| R-MON-5 | Scheduled issuance 20,999,999.97690000 LIO; spendable 20,999,949.97690000 LIO (independently verified, see `scripts/build-website.py`) |
| R-MON-6 | Accelerated research configurations must be explicitly documented |

## R-CON — Consensus
SHA-256d PoW over a Bitcoin-derived 80-byte header; greatest valid cumulative work; Bitcoin-derived difficulty for research. RandomX and ASERT are research candidates only. Production consensus is unresolved.

## R-NET — Network identity
Replace Bitcoin genesis hashes, magic bytes, address/Bech32/extended-key prefixes, ports, DNS/fixed seeds, checkpoints, assume-valid, minimum chainwork, snapshots, activation settings, application names and data directories. Proposed ports: regtest 29444/29443, research testnet 19444/19443, mainnet placeholder 9344/9343 (verify conflicts). Disable inherited peer discovery. Test replay risk. Never expose public RPC.

## R-EXE — Executables
`liorahd`, `liorah-cli`, `liorah-wallet`, `liorah-tx` (where applicable); optional `liorah-qt`, `liorah-miner`. Functions: chain/height/block/peer inspection, wallets, addresses, balances, transactions, authorized experimental blocks, verification, backup/restore, graceful stop.

## R-INF — Infrastructure
Cloud-first: development and testing run in Claude's managed cloud environment, and no owner workstation is required (supersedes the earlier local-first/WSL2 requirement, 2026-12-01). Ubuntu 24.04 LTS; three isolated Docker nodes (A: mining+wallet, B: wallet+validation, C: validation); no public exposure; no paid infrastructure; no central consensus database.

## R-WEB — Website
Static HTML5/CSS3/vanilla JS; responsive mobile-first; accessible; SVG branding; reduced-motion support; relative URLs; GitHub Pages / Cloudflare Pages compatible; specified palette; navigation (Home, About, Technology, Monetary Policy, Whitepaper, Roadmap, Documentation, Development Status, GitHub); homepage sections 1–18; whitepaper page with print CSS; documentation and status pages; no fabricated statistics; no investment solicitation; no link to an unverified repository.

## R-CI — DevSecOps
Website: HTML validation, CSS/JS lint, accessibility, links, secret scanning, artifact verification. Blockchain (later): CMake build, unit, functional, consensus, monetary, fuzz, sanitizer, dependency scanning, artifact verification. Least privilege; pinned actions; no automatic releases or deployments.

## R-LEGAL — Boundaries
No public mining, mainnet or public testnet, ICO, coin sales, investment collection, fundraising, exchange, real-money transactions, investment advertising or unauthorized financial services. No children's data on chain. No foreign hosting or pseudonyms to bypass law. Experimental blockchain work is conditional on legal scope clarification.

## R-QA — Acceptance criteria
See LIO-010 summary in `doc/liorah/LIO-010.md`.

## R-STUDIO — LIORAH Research Studio v1.0.0
Private (provider-managed authentication on every URL), non-monetary browser simulation of the approved monetary
and UTXO design in BigInt; reference mode is the default and any accelerated mode is labelled; no real wallets,
keys, deposits, exchange, RPC or network connection; TEST/UAT/PROD with separate metadata and storage; one
artifact promoted; acceptance = UAT scenarios 1–12 plus owner sign-off. Status and evidence: `doc/liorah/RELEASE_PROCESS.md`.
