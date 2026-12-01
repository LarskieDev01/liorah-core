# LIORAH — The Light of Tomorrow

> Born from a single idea. Built for generations.

LIORAH is an independent, non-commercial, open-source **blockchain research project** inspired by Satoshi Nakamoto's Bitcoin. Its long-term aim is an independently operated Layer 1 digital currency (research currency **Liorah**, provisional symbol **LIO**, smallest unit **Lumi**). The planned node is derived from a maintained Bitcoin Core release.

**Current status: research and development.** No blockchain code has been written or modified. No Genesis Block, network, mining or coins exist. See [PROJECT_STATUS.md](PROJECT_STATUS.md).

LIORAH is not a meme coin, not an ERC-20 or any other token, and not an investment offering. There is no ICO, no premine, no founder or investor allocation and nothing to buy.

## Repository contents (this milestone)

| Path | Contents |
|---|---|
| `website/` | Static HTML/CSS/JS research website. No build step, no backend. |
| `doc/liorah/` | Summaries of architecture documents LIO-001 to LIO-013 (full approved texts awaiting import) |
| `scripts/` | `build-website.py` (regenerates the site from one data source), `check-website.py` (static QA and secret scan) |
| `tests/website/` | Playwright browser QA |
| `infrastructure/` | Design notes for the future three-node isolated research topology (nothing runnable yet) |
| `.github/workflows/` | Website CI (least privilege, pinned actions) |
| `*.md` | Requirements, architecture, decisions, status, security, contribution, changelog, whitepaper |

Bitcoin Core (`src/`, `test/`, `depends/`, `contrib/`, upstream `doc/`, `CMakeLists.txt`, `COPYING`) will be merged in at milestone **LIO-013.02** with its full upstream history. See [DECISIONS.md](DECISIONS.md) ADR-004.

## Preview the website locally

```bash
cd website
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8080/>. Opening `website/index.html` directly from disk also works. Only the status page's JSON refresh needs HTTP.

## Run the checks

```bash
python3 scripts/build-website.py     # regenerate pages + JSON (deterministic)
python3 scripts/check-website.py     # links, anchors, assets, metadata, secrets, claims
npm install --no-save playwright@1.63.0 && npx playwright install chromium
node tests/website/browser-test.js   # 3 viewports × 10 pages + behaviour checks
```

## Monetary design (proposed, verified arithmetically)

50 LIO initial subsidy · halving every 210,000 blocks · 600 s target · 8 decimals (1 LIO = 100,000,000 Lumi) · 100-block coinbase maturity · scheduled issuance **20,999,999.97690000 LIO** · potentially spendable **20,999,949.97690000 LIO** (non-spendable Genesis output).

## Legal

LIORAH does not conduct cryptocurrency sales, investment offerings, fundraising, exchange operations or real-money transactions. Experimental coins would be for technical testing only and are not redeemable for money. No regulatory approval, financial return or exchange listing is guaranteed. See [website/legal.html](website/legal.html).

## License

MIT (see [LICENSE](LICENSE)), subject to applicable upstream and third-party licenses. Bitcoin Core is © The Bitcoin Core developers (MIT). Its notices will be preserved unchanged.
