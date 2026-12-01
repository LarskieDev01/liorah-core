# Contributing to LIORAH

**Public contributions are not open yet.** The repository is private pending publication and legal review. Mining participation is not invited.

When contribution opens:
1. **Issues**: describe the problem, expected vs actual behaviour and reproduction steps.
2. **Proposals**: consensus, monetary or network-identity changes need a written LIORAH Improvement Proposal and owner approval *before* code.
3. **Pull requests**: small, focused, tested. Follow upstream Bitcoin Core `doc/developer-notes.md` for C++. Website changes go through `scripts/build-website.py` and must pass `scripts/check-website.py` and `tests/website/browser-test.js`.
4. **Commits**: conventional prefixes: `feat(core):`, `feat(web):`, `fix:`, `docs:`, `test(web):`, `build:`.
5. **Branches**: `main` (reviewed), `feature/website`, `feature/network-identity`, `research/consensus`, `release/v0.1`.
6. **Never** weaken tests to pass CI, commit secrets, or add financial/fundraising features.
7. **License**: contributions are MIT. Upstream notices are preserved.
