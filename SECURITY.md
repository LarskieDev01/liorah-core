# Security Policy

## Status
LIORAH has no released software, no running network and no independent audit. Nothing here should be used to hold value.

## Reporting a vulnerability
Report privately through GitHub **private vulnerability reporting** on the repository, once it is available to you. Do not open a public issue. Include affected files or commits, reproduction steps and impact. There is no bug bounty. We aim to acknowledge reports within 7 days.

Vulnerabilities in upstream Bitcoin Core should be reported to Bitcoin Core per its own `SECURITY.md`, not here.

## Project security rules
- No secrets, wallets, private keys, `.env` files or chain data in the repository (`.gitignore` enforces common cases; `scripts/check-website.py` scans for token and key patterns).
- RPC binds to localhost only. Research nodes are never exposed to the internet.
- CI uses least-privilege `permissions: contents: read` and SHA-pinned actions.
- Consensus changes require a written proposal, tests and owner approval.
- Known open risk: small SHA-256d networks are vulnerable to majority-hash-power attacks (see LIO-007 summary).
