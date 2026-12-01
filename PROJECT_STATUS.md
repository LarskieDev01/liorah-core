# PROJECT STATUS — last verified 2026-12-01

| Area | Status | Evidence |
|---|---|---|
| Architecture LIO-001…012 | Owner-approved (design) | Owner statement; full texts **awaiting import** |
| Current milestone | LIO-013.01 Development Environment Preparation, in progress | Cloud build container inspected; owner workstation not inspected |
| Bitcoin Core baseline (LIO-013.02) | NOT EXECUTED | v31.3 tag observed (`107ecee166a4ddf7acb8d9cc9b8627888becea91`); not verified, not imported |
| Blockchain implementation | NOT EXECUTED | No code written or modified |
| Genesis Block | NOT EXECUTED | Not generated |
| Mining / network | NOT EXECUTED | Nothing running |
| Website prototype | PASS (local) | `check-website.py` PASS; `browser-test.js` 106/106 PASS |
| Repository `LarskieDev01/liorah-core` | BLOCKED | Not found or not accessible from the build session; no push performed |
| Public website | NOT EXECUTED | Requires publication and legal clearance |

## Open blockers
1. **Legal scope clarification** gates Genesis generation, mining and any network operation (LIO-009).
2. **Repository access**: the repository must be created (private) and made accessible to the build session.
3. **Approved documents**: the full LIO-001…013 texts, including the LIO-011 whitepaper manuscript, have not been supplied.
4. **Name/symbol clearance**: LIO symbol conflicts and LIORAH name/logo IP clearance are unresolved.
5. **Port review**: 19444/19443 coincide with the regtest defaults of at least one other public cryptocurrency project. The conflict is local-only but needs review (ADR-006).
6. **Owner workstation** (Windows/WSL2?) not yet inspected. All work so far ran in a cloud container.
