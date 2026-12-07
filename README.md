# LIORAH — Peer-to-Peer Digital Currency Research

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
| `.devcontainer/` | GitHub Codespaces configuration: private website preview on port 8080 |
| `*.md` | Requirements, architecture, decisions, status, security, contribution, changelog, whitepaper |

Bitcoin Core (`src/`, `test/`, `depends/`, `contrib/`, upstream `doc/`, `CMakeLists.txt`, `COPYING`) will be merged in at milestone **LIO-013.02** with its full upstream history. See [DECISIONS.md](DECISIONS.md) ADR-004.

## Preview the website (cloud only, private)

LIORAH is developed cloud-first. Nothing needs to be installed on your computer.

**GitHub Codespaces (browser):**
1. Open https://github.com/LarskieDev01/liorah-core in your browser, signed in as the owner.
2. Switch the branch selector to `feature/website`.
3. Select **Code → Codespaces → Create codespace on feature/website**.
4. Wait for the container to start. The site is served automatically on port **8080**, which is private, and a browser tab opens.
5. If no tab opens: open the **Ports** panel and select the globe icon next to *LIORAH website (8080)*.

Keep port 8080 **Private**: never set it to Public. Stop the codespace when you're done (**Code → Codespaces → … → Stop codespace**). Personal accounts include a monthly free Codespaces allowance; usage beyond it is billed, so check your GitHub billing settings first.

The `website/` folder is plain static HTML. It also works from any static file server, with no build step.

## Liorah Lab (private)
Liorah Lab (`website/lab.html`, v1.1.0; formerly LIORAH Research Studio) is a non-monetary browser simulation of the
proposed rules: simulator, mining, wallet, transaction, explorer, network and consensus labs. Private on Vercel,
owner login required: PROD https://liorah-studio.vercel.app/ (TEST and UAT in `doc/liorah/RELEASE_PROCESS.md`).
SIMULATION ONLY. NO MONETARY VALUE. NOT A LIVE CRYPTOCURRENCY NETWORK. Native Liorah Core is not released.

## Run the checks

```bash
python3 scripts/build-website.py     # regenerate pages + JSON (deterministic)
python3 scripts/check-website.py
node --test tests/sim/engine.test.js
node tests/studio/studio-uat.js     # links, anchors, assets, metadata, secrets, claims
npm install --no-save playwright@1.63.0 && npx playwright install chromium
node tests/website/browser-test.js   # 3 viewports × 10 pages + behaviour checks
```

## Monetary design (proposed, verified arithmetically)

50 LIO initial subsidy · halving every 210,000 blocks · 600 s target · 8 decimals (1 LIO = 100,000,000 Lumi) · 100-block coinbase maturity · scheduled issuance **20,999,999.97690000 LIO** · potentially spendable **20,999,949.97690000 LIO** (non-spendable Genesis output).

## Legal

LIORAH does not conduct cryptocurrency sales, investment offerings, fundraising, exchange operations or real-money transactions. Experimental coins would be for technical testing only and are not redeemable for money. No regulatory approval, financial return or exchange listing is guaranteed. See [website/legal.html](website/legal.html).

## License

MIT (see [LICENSE](LICENSE)), subject to applicable upstream and third-party licenses. Bitcoin Core is © The Bitcoin Core developers (MIT). Its notices will be preserved unchanged.
