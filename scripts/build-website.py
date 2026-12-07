#!/usr/bin/env python3
"""Generate the LIORAH static research website.

The generated HTML under website/ is committed and is plain static output: it
needs no build step to be served. This script exists so that the shared header,
footer, roadmap and status data have a single source of truth. Edit the data or
page bodies here, then run:

    python3 scripts/build-website.py

Python standard library only. Deterministic output.
"""
from __future__ import annotations

import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "website"
DATA = SITE / "assets" / "data"

# ---------------------------------------------------------------------------
# Verified facts (update only with evidence)
# ---------------------------------------------------------------------------
LAST_VERIFIED = "2026-12-06"
LUMI_PER_LIO = 100_000_000
INITIAL_SUBSIDY = 50 * LUMI_PER_LIO
HALVING_INTERVAL = 210_000


def issuance_schedule():
    eras, total, era = [], 0, 0
    while (INITIAL_SUBSIDY >> era) > 0:
        sub = INITIAL_SUBSIDY >> era
        total += sub * HALVING_INTERVAL
        eras.append({"era": era, "startHeight": era * HALVING_INTERVAL,
                     "subsidyLumi": sub, "cumulativeLumi": total})
        era += 1
    return eras, total


ERAS, TOTAL_LUMI = issuance_schedule()
assert TOTAL_LUMI == 2_099_999_997_690_000, TOTAL_LUMI
SPENDABLE_LUMI = TOTAL_LUMI - INITIAL_SUBSIDY
assert SPENDABLE_LUMI == 2_099_994_997_690_000


def fmt_lio(lumi: int) -> str:
    return f"{lumi // LUMI_PER_LIO:,}.{lumi % LUMI_PER_LIO:08d}"


MONETARY = {
    "status": "proposed protocol specification — not a live network",
    "currencyName": "Liorah",
    "symbol": "LIRH (provisional, owner-approved 2026-12-07; name and trademark clearance outstanding)",
    "smallestUnit": "Lumi",
    "decimals": 8,
    "lumiPerLio": LUMI_PER_LIO,
    "nominalMaxSupplyLio": 21_000_000,
    "initialSubsidyLumi": INITIAL_SUBSIDY,
    "halvingIntervalBlocks": HALVING_INTERVAL,
    "targetBlockIntervalSeconds": 600,
    "coinbaseMaturityBlocks": 100,
    "premine": 0, "founderAllocation": 0, "investorAllocation": 0,
    "developerTax": None, "charityTax": None, "tailEmission": None,
    "scheduledIssuanceLumi": TOTAL_LUMI,
    "scheduledIssuanceLio": fmt_lio(TOTAL_LUMI),
    "spendableIssuanceLumiAssumingUnspendableGenesis": SPENDABLE_LUMI,
    "spendableIssuanceLio": fmt_lio(SPENDABLE_LUMI),
    "erasWithNonZeroSubsidy": len(ERAS),
    "firstZeroSubsidyHeight": len(ERAS) * HALVING_INTERVAL,
    "arithmetic": "integer only: subsidy = initialSubsidyLumi >> floor(height / halvingIntervalBlocks)",
    "eras": ERAS,
}

# Roadmap. status: approved | progress | blocked | pending
ROADMAP_DOCS = [
    ("LIO-001", "Project Charter", "approved"),
    ("LIO-002", "Vision, Mission and Cryptocurrency Differentiation", "approved"),
    ("LIO-003", "High-Level Solution Architecture", "approved"),
    ("LIO-004", "Low-Level Solution Architecture", "approved"),
    ("LIO-005", "Consensus and Mining Architecture", "approved"),
    ("LIO-006", "Coin Economics and Monetary Policy", "approved"),
    ("LIO-007", "Security and Threat Architecture", "approved"),
    ("LIO-008", "Infrastructure and Decentralized Network Architecture", "approved"),
    ("LIO-009", "Legal and Regulatory Assessment", "approved"),
    ("LIO-010", "Testing, Quality Assurance and Acceptance Criteria", "approved"),
    ("LIO-011", "Official Liorah Whitepaper Research Draft", "approved"),
    ("LIO-012", "Master Architecture Final Approval", "approved"),
    ("LIO-013", "Source Code Development", "progress"),
]
ROADMAP_IMPL = [
    ("LIO-013.01", "Development Environment Preparation", "progress",
     "Cloud-first: development runs in a managed cloud container (Ubuntu 24.04, 4 vCPU, 15 GiB RAM, C++/CMake/Python/Docker present). No local workstation is used or required."),
    ("LIO-013.02", "Bitcoin Core Baseline Verification", "complete",
     "Upstream Bitcoin Core, unmodified (not LIORAH code). Selected foundation v32.1: tag signature, SHA256SUMS 8/8, Guix 16/16, tarball = tag, advisories fixed; build PASS; unit tests 376/376; functional tests 279 passed, 19 skipped (optional components), 3 failed only because the cloud container has no IPv6. v31.3 was verified the same way and is kept as fallback."),
    ("LIO-013.03", "Repository Foundation", "complete",
     "Private repository with CI. Complete Bitcoin Core history merged into main (v31.3, then v32.1) with upstream files unchanged and licences preserved."),
    ("LIO-013.04", "Independent Network Identity", "blocked", "Specification and acceptance tests written (magic bytes, ports, prefixes, seeds, data directories, replay assessment). Implementation is blocked until legal scope clarification is recorded."),
    ("LIO-013.05", "Experimental Genesis Block", "pending", "Not generated. Gated on legal scope clarification."),
    ("LIO-013.06", "Monetary Configuration", "pending", "Schedule specified and verified arithmetically; not implemented in code."),
    ("LIO-013.07", "Blockchain Engine", "pending", ""),
    ("LIO-013.08", "Mining Engine", "pending", "No mining of any kind has been performed."),
    ("LIO-013.09", "Peer-to-Peer Networking", "pending", ""),
    ("LIO-013.10", "Wallet Engine", "pending", ""),
    ("LIO-013.11", "Transaction Lifecycle", "pending", ""),
    ("LIO-013.12", "Security Verification", "pending", ""),
    ("LIO-013.13", "Infrastructure Automation", "pending", "Three-node isolated Docker topology designed, not built."),
    ("LIO-013.14", "Performance and Recovery", "pending", ""),
    ("LIO-013.15", "Research Release Candidate", "pending", ""),
    ("LIO-013.16", "Independent Review", "pending", ""),
    ("LIO-013.17", "Liorah Core v0.1", "pending", ""),
]
STATUS_LABEL = {"approved": "Design approved", "complete": "Complete", "progress": "In progress", "blocked": "Blocked", "pending": "Not started"}
BADGE = {"approved": "approved", "complete": "pass", "progress": "progress", "blocked": "blocked", "pending": "pending"}

STATUS = {
    "lastVerified": LAST_VERIFIED,
    "note": "Manually maintained. No live telemetry. Values change only with supporting evidence.",
    "items": [
        {"key": "milestone", "label": "Current milestone", "value": "LIO-013.04 — Independent Network Identity", "badge": "warn", "badgeText": "Blocked",
         "detail": "Specification complete; implementation waits for legal scope clarification. LIO-013.01 to LIO-013.03 are complete."},
        {"key": "architecture", "label": "Architecture approval", "value": "LIO-001 to LIO-012 approved by the project owner", "badge": "approved", "badgeText": "Design approved",
         "detail": "Approved as design documents. Full approved texts are awaiting import; the repository holds summaries."},
        {"key": "implementation", "label": "Implementation", "value": "No LIORAH blockchain code written", "badge": "not-executed", "badgeText": "Not executed",
         "detail": "Verified, unmodified Bitcoin Core v32.1 is the foundation on main; no Bitcoin Core file is modified. Upstream verification is not LIORAH implementation."},
        {"key": "tests", "label": "Test execution", "value": "Website + upstream baseline", "badge": "pass", "badgeText": "Pass",
         "detail": "Website suites pass in GitHub Actions. Unmodified Bitcoin Core v32.1: 376/376 unit tests; functional tests 286 passed, 0 failed, 15 skipped (optional components), including bind tests run in GitHub Actions. No LIORAH blockchain tests exist yet."},
        {"key": "repository", "label": "Repository", "value": "LarskieDev01/liorah-core (private)", "badge": "pass", "badgeText": "Pushed",
         "detail": "Website and upstream-history pull requests merged after green CI. main holds the website, documentation and verified Bitcoin Core v32.1 history."},
        {"key": "network", "label": "Experimental network", "value": "None", "badge": "not-executed", "badgeText": "Not executed",
         "detail": "No Genesis Block, no nodes, no mining, no transactions. Nothing is running."},
        {"key": "blockers", "label": "Known blockers", "value": "Legal scope, symbol and name clearance, port review", "badge": "warn", "badgeText": "Open",
         "detail": "Experimental blockchain work is conditional on legal scope clarification; a request for counsel is drafted."},
        {"key": "release", "label": "Research release", "value": "None", "badge": "not-executed", "badgeText": "Not executed",
         "detail": "No software is distributed. Public release requires separate approval."},
        {"key": "ci", "label": "Continuous integration", "value": "Website and core node workflows", "badge": "pass", "badgeText": "Passing",
         "detail": "Website QA passes on main. The core node workflow builds Bitcoin Core v32.1 and passed its targeted bind and ZMQ tests (run 47641016363). The upstream CI matrix stays disabled (ADR-014)."},
        {"key": "website", "label": "Website", "value": "Cloud prototype, private preview only", "badge": "progress", "badgeText": "Prototype",
         "detail": "Private preview only; not deployed publicly. Public hosting requires publication and legal clearance."},
    ],
}

DOCS = [
    ("LIO-001", "Project Charter", "Defines LIORAH as an independent, self-funded, non-commercial blockchain research initiative: scope, owner authority, the zero-premine and zero-allocation commitments, and the gated milestone approach."),
    ("LIO-002", "Vision and Mission", "Records the founding philosophy — hope, opportunity and technological freedom for future generations — and how LIORAH differs from token projects: its own Layer 1 chain rather than a token on an existing network."),
    ("LIO-003", "High-Level Architecture", "Describes the system as independent full nodes derived from Bitcoin Core, connected peer-to-peer, with wallet and CLI on top and no central authority deciding validity."),
    ("LIO-004", "Low-Level Architecture", "Maps LIORAH requirements to the upstream source: chain parameters, network identity, subsidy, executables and data directories, with the rule of minimal, reviewed changes to upstream code."),
    ("LIO-005", "Consensus and Mining", "SHA-256d Proof of Work over a Bitcoin-derived 80-byte header, greatest-cumulative-work chain selection and a Bitcoin-derived difficulty configuration. RandomX and ASERT remain research candidates only."),
    ("LIO-006", "Coin Economics", "21 million nominal supply, 50 LIRH initial subsidy, halving every 210,000 blocks, 8 decimals (100,000,000 Lumi per LIRH), no premine, no founder, investor, developer or charity allocation, no tail emission."),
    ("LIO-007", "Security Architecture", "Threat model covering key custody, consensus attacks on small Proof-of-Work networks, replay between chains, RPC exposure and software supply chain, plus the requirement for independent review."),
    ("LIO-008", "Infrastructure Architecture", "Local-first, three isolated research nodes (A: mining and wallet; B: wallet and validation; C: validation) in Docker, never exposed to the public internet, with no centralised consensus database."),
    ("LIO-009", "Legal and Regulatory Assessment", "Sets the boundary: research and documentation now; Genesis generation, mining and network operation only after legal scope clarification; no sales, fundraising, exchange or real-money activity."),
    ("LIO-010", "Quality Assurance", "Acceptance criteria for the website and for future blockchain milestones: deterministic Genesis, exact subsidy and halving boundaries, invalid-signature and double-spend rejection, reorganisation, isolation and RPC protection."),
    ("LIO-011", "Whitepaper", "LIORAH: A Peer-to-Peer Independent Digital Currency System — research draft v1.0. The website hosts a generated draft pending import of the approved manuscript."),
    ("LIO-012", "Master Architecture", "Consolidated approval of LIO-001 to LIO-011 as the architecture baseline, with consensus and difficulty choices for production explicitly left unresolved."),
    ("LIO-013", "Source Code Development", "Execution plan LIO-013.01 to LIO-013.17 from environment preparation to Liorah Core v0.1, each gated by evidence, tests and the relevant approvals."),
]

NAV = [
    ("index.html", "Home"), ("whitepaper.html", "Whitepaper"), ("technology.html", "Technology"),
    ("download.html", "Download"), ("source.html", "Source Code"), ("documentation.html", "Documentation"),
    ("lab.html", "Liorah Lab"), ("status.html", "Development Status"),
]

DISCLAIMER = ("LIORAH is an independent, non-commercial blockchain research initiative. It does not conduct cryptocurrency sales, "
              "investment offerings, fundraising, exchange operations or real-money transactions. Experimental coins, if ever created, "
              "are solely for technical testing and are not redeemable for money.")

e = html.escape


def header(active: str) -> str:
    items = []
    for href, label in NAV:
        cur = ' aria-current="page"' if href == active else ""
        items.append(f'<li><a href="{href}"{cur}>{label}</a></li>')
    return f"""<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="container site-header__inner">
    <a class="brand" href="index.html" aria-label="LIORAH home"><img src="assets/images/liorah-logo.svg" alt="" width="32" height="32">LIORAH</a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu"><span class="nav-toggle__bar"></span></button>
    <nav id="site-nav" class="site-nav" aria-label="Primary">
      <ul>
        {chr(10).join('        ' + i for i in items).strip()}
      </ul>
    </nav>
  </div>
</header>"""


FOOTER = f"""<footer class="site-footer">
  <div class="container">
    <div class="footer__grid">
      <div>
        <a class="brand" href="index.html"><img src="assets/images/liorah-logo.svg" alt="" width="32" height="32">LIORAH</a>
        <p class="footer__tag">The Light of Tomorrow.</p>
        <p class="muted">Born from a single idea. Built for generations.</p>
      </div>
      <nav aria-label="Project">
        <h2>Project</h2>
        <ul><li><a href="about.html">About</a></li><li><a href="technology.html">Technology</a></li><li><a href="monetary.html">Monetary policy</a></li><li><a href="roadmap.html">Roadmap</a></li><li><a href="lab.html">Liorah Lab</a></li></ul>
      </nav>
      <nav aria-label="Research">
        <h2>Research</h2>
        <ul><li><a href="whitepaper.html">Whitepaper</a></li><li><a href="documentation.html">Documentation</a></li><li><a href="download.html">Download</a></li><li><a href="source.html">Source code</a></li><li><a href="status.html">Development status</a></li></ul>
      </nav>
      <nav aria-label="Legal">
        <h2>Legal</h2>
        <ul><li><a href="legal.html">Research disclaimer</a></li><li><a href="legal.html#license">MIT license</a></li><li><a href="documentation.html#security-disclosure">Security disclosure</a></li></ul>
      </nav>
    </div>
    <div class="footer__legal">
      <p>{DISCLAIMER}</p>
      <p>Software license: MIT, subject to applicable upstream and third-party licenses. Name, symbol and logo are provisional and not registered trademarks. No government endorsement.</p>
      <p>Copyright © 2026 LIORAH Research Project · Non-commercial research project</p>
    </div>
  </div>
</footer>"""


def page(fname: str, title: str, desc: str, body: str, scripts=(), active=None, styles=()) -> None:
    active = active or fname
    css = "".join(f'\n  <link rel="stylesheet" href="assets/css/{c}">' for c in styles)
    js = "".join(f'\n  <script src="assets/js/{s}" defer></script>' for s in ("navigation.js", "main.js", *scripts))
    doc = f"""<!DOCTYPE html>
<html lang="en" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(title)}</title>
  <meta name="description" content="{e(desc)}">
  <meta name="theme-color" content="#080E18">
  <meta name="color-scheme" content="dark">
  <meta name="robots" content="noindex, nofollow">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(desc)}">
  <meta property="og:type" content="website">
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="assets/css/main.css">
  <link rel="stylesheet" href="assets/css/components.css">
  <link rel="stylesheet" href="assets/css/responsive.css">
  <link rel="stylesheet" href="assets/css/print.css">{css}{js}
</head>
<body>
{header(active)}
<main id="main">
{body.strip()}
</main>
{FOOTER}
</body>
</html>
"""
    # Scrollable regions must be keyboard-reachable (WCAG 2.1.1, axe scrollable-region-focusable).
    doc = doc.replace("<pre>", '<pre tabindex="0">')
    doc = doc.replace('<div class="table-wrap">', '<div class="table-wrap" tabindex="0" role="group" aria-label="Scrollable table">')
    (SITE / fname).write_text(doc, encoding="utf-8")


def page_hero(eyebrow: str, h1: str, lead: str) -> str:
    return f"""<section class="page-hero"><div class="container"><span class="eyebrow">{eyebrow}</span><h1>{h1}</h1><p class="lead">{lead}</p></div></section>"""


# ---------------------------------------------------------------------------
# Reusable content blocks
# ---------------------------------------------------------------------------
SPEC_ITEMS = [
    ("21 million LIRH", "Nominal maximum supply"), ("50 LIRH", "Initial block subsidy"),
    ("10 minutes", "Target block interval"), ("0%", "Premine"),
    ("0 LIRH", "Founder allocation"), ("Proof of Work", "Consensus (SHA-256d)"),
    ("Independent Layer 1", "Architecture"), ("Open source intended", "Source model"),
]
SPEC = """<div class="spec reveal">
  <div class="spec__label"><span>Proposed protocol specification</span><span class="badge badge--pending">Not a live network</span></div>
  <div class="spec__grid">""" + "".join(
    f'<div class="spec__item"><span class="spec__value">{v}</span><span class="spec__key">{k}</span></div>' for v, k in SPEC_ITEMS
) + """</div>
</div>"""

PRINCIPLES = [
    ("L", "Liberty", "Anyone may run a node and verify the chain. No participant holds privileged control over issuance or validity."),
    ("I", "Integrity", "Monetary and consensus rules are public, deterministic and independently checkable by every full node."),
    ("O", "Openness", "Source code, design documents and research findings are intended to be openly published after review."),
    ("R", "Resilience", "The network is designed to keep operating without its founder, any single operator or any central server."),
    ("A", "Accessibility", "Clear documentation and modest hardware requirements lower the barriers to technical participation."),
    ("H", "Hope", "Technology built with future generations in mind — durable, careful and honest about its limits."),
]
PRINCIPLE_CARDS = '<div class="grid grid--3">' + "".join(
    f'<article class="card reveal"><span class="principle__letter" aria-hidden="true">{l}</span><h3>{n}</h3><p>{d}</p></article>' for l, n, d in PRINCIPLES
) + "</div>"

LIFECYCLE = [
    ("Create transaction", "The wallet selects unspent outputs it controls and defines new outputs: recipient amounts, change and an implicit fee."),
    ("Sign transaction", "Each input is signed with the owner's private key (secp256k1). Keys never leave the user's wallet."),
    ("Broadcast to peers", "The signed transaction is relayed to connected peers, which relay it onward if they consider it valid."),
    ("Validate transaction", "Every node independently checks signatures, scripts, amounts and that the inputs are unspent, then holds it in its mempool."),
    ("Include in candidate block", "A miner assembles valid mempool transactions plus a coinbase claiming the subsidy and fees into a block template."),
    ("Perform Proof of Work", "The miner varies the header nonce until the double SHA-256 header hash falls below the current difficulty target."),
    ("Independently verify block", "Receiving nodes re-check the proof of work and every transaction and rule before accepting the block."),
    ("Update accepted state", "Nodes extend the valid chain with the most cumulative work and update their UTXO sets; deeper blocks become harder to reverse."),
]
LIFECYCLE_HTML = '<ol class="steps">' + "".join(f"<li class=\"reveal\"><h3>{t}</h3><p>{d}</p></li>" for t, d in LIFECYCLE) + "</ol>"

GENESIS_HTML = """<div class="genesis">
  <div class="reveal">
    <span class="eyebrow">Proposed Genesis inscription</span>
    <blockquote class="genesis__quote">“From a single light, a thousand generations shall rise.”</blockquote>
    <p class="muted" style="margin-top:1.25rem">The research Genesis Block has <strong>not</strong> been generated. Generation is gated on legal scope clarification and will be performed deterministically and documented so anyone can reproduce it. No value below is fabricated.</p>
    <img src="assets/images/genesis.svg" alt="Block 0 drawn as a dashed outline, indicating it does not yet exist" width="640" height="200" style="margin-top:1.5rem">
  </div>
  <dl class="kv reveal">
    <dt>Block height</dt><dd>0</dd>
    <dt>Genesis hash</dt><dd class="pending">Not generated</dd>
    <dt>Merkle root</dt><dd class="pending">Pending</dd>
    <dt>Timestamp</dt><dd class="pending">Pending</dd>
    <dt>Nonce</dt><dd class="pending">Pending</dd>
    <dt>Proof of Work</dt><dd class="pending">Pending</dd>
    <dt>Coinbase</dt><dd>50 LIRH, non-spendable (proposed)</dd>
  </dl>
</div>"""

SECURITY_ITEMS = [
    ("Private-key ownership", "Coins are controlled by whoever holds the private key. There is no account recovery by a central party."),
    ("Non-custodial wallets", "The reference wallet stores keys locally. LIORAH operates no custodial service and never asks for keys."),
    ("Independent verification", "Full nodes validate every block and transaction against consensus rules rather than trusting miners or developers."),
    ("Double-spend prevention", "An output can be spent once in the accepted chain; conflicting spends are rejected and reversal requires redoing proof of work."),
    ("Peer-to-peer communication", "Nodes exchange data directly with peers. Research nodes are isolated and RPC is bound to localhost only."),
    ("Founder-independent operation", "No keys, checkpoints or switches give the founder control over the running network."),
    ("Supply-chain security", "Pinned dependencies, reproducible builds inherited from upstream, reviewed diffs and secret scanning before every push."),
    ("Independent security review", "No audit has been performed. Independent review is a mandatory milestone (LIO-013.16) before any release."),
]
SECURITY_HTML = '<div class="grid grid--4">' + "".join(f'<article class="card reveal"><h3>{t}</h3><p>{d}</p></article>' for t, d in SECURITY_ITEMS) + "</div>"

RISK_NOTICE = """<div class="notice reveal" style="margin-top:1.5rem">
  <p><strong>Unresolved risk — small Proof-of-Work networks.</strong> A new SHA-256d chain shares its hash function with far larger networks. Rented or redirected hash power could exceed the entire LIORAH network, enabling 51% attacks, deep reorganisations and double spends. Low hash rate also makes difficulty adjustment volatile. These risks are open research questions (LIO-005, LIO-007) and are a principal reason no public network is planned.</p>
</div>"""


def roadmap_list(items, with_detail=False) -> str:
    out = ['<ol class="timeline" data-roadmap>']
    for it in items:
        rid, title, st = it[0], it[1], it[2]
        detail = it[3] if len(it) > 3 else ""
        if not detail and rid.startswith("LIO-0") and len(rid) == 7:
            detail = "Owner-approved design document. Full approved text awaiting import into the repository." if st == "approved" else "Execution plan for LIO-013.01 to LIO-013.17."
        d = f"<p>{detail}</p>" if (detail and with_detail) else ""
        out.append(f'<li data-status="{st}"><div class="timeline__head"><span class="timeline__id">{rid}</span><h3>{title}</h3>'
                   f'<span class="badge badge--{BADGE[st]}">{STATUS_LABEL[st]}</span></div>{d}</li>')
    out.append("</ol>")
    return "".join(out)


def status_cards(items) -> str:
    return '<div class="status-grid">' + "".join(
        f'<article class="status-card" id="status-{i["key"]}"><div class="status-card__label">{i["label"]}</div>'
        f'<div class="status-card__value">{e(i["value"])}</div><p><span class="badge badge--{i["badge"]}">{i["badgeText"]}</span></p>'
        f'<p style="margin-top:.6rem">{e(i["detail"])}</p></article>' for i in items) + "</div>"


def halving_table_static(limit=None) -> str:
    rows = ERAS if limit is None else ERAS[:limit]
    return "".join(f'<tr><td class="num">{r["era"]}</td><td class="num">{r["startHeight"]:,}</td><td class="num">{fmt_lio(r["subsidyLumi"])}</td><td class="num">{fmt_lio(r["cumulativeLumi"])}</td></tr>' for r in rows)


HERO_ART = (SITE / "assets/images/liorah-coin.svg").read_text(encoding="utf-8")

# ---------------------------------------------------------------------------
# Pages
# ---------------------------------------------------------------------------
INDEX = f"""
<section class="hero">
  <div class="container hero__grid">
    <div>
      <span class="eyebrow">Peer-to-peer digital currency research</span>
      <h1>LIORAH — <span>The Light of Tomorrow.</span></h1>
      <p class="hero__sub">An Independent Peer-to-Peer Digital Currency Research Project.</p>
      <p class="lead">LIORAH explores a decentralized monetary architecture founded on cryptographic verification, Proof-of-Work consensus, predictable monetary issuance and independent network participation.</p>
      <div class="btn-row">
        <a class="btn btn--primary" href="whitepaper.html">Read Whitepaper</a>
        <a class="btn btn--ghost" href="technology.html">Explore Technology</a>
        <a class="btn btn--ghost" href="source.html">View Source Code</a>
      </div>
    </div>
    <div class="hero__art">{HERO_ART}</div>
  </div>
</section>

<section class="section section--alt" id="specification" aria-labelledby="spec-h">
  <div class="container">
    <div class="section__head"><span class="eyebrow">Project specification</span><h2 id="spec-h">Design parameters</h2>
    <p>These are proposed protocol specifications recorded in LIO-005 and LIO-006 — not statistics from a running network. No LIORAH network exists yet.</p></div>
    {SPEC}
  </div>
</section>

<section class="section" id="about" aria-labelledby="about-h">
  <div class="container grid grid--2" style="align-items:start;gap:2.5rem">
    <div class="reveal"><span class="eyebrow">About LIORAH</span><h2 id="about-h">Born from a single idea.<br><span class="gold">Built for generations.</span></h2></div>
    <div class="reveal">
      <p>LIORAH began in Riyadh in 2026 as a self-funded research initiative with a simple aim: to understand, rigorously and in the open, what it takes to build an independent digital currency that could outlive its founder.</p>
      <p>It is inspired by Satoshi Nakamoto's Bitcoin and builds on Bitcoin Core rather than reinventing it. LIORAH does not claim Bitcoin's inventions as its own — it is an independent research implementation with its own future chain, not a token on someone else's.</p>
      <p><a href="about.html">Origin, vision and mission →</a></p>
    </div>
  </div>
</section>

<section class="section section--alt" id="principles" aria-labelledby="pr-h">
  <div class="container">
    <div class="section__head"><span class="eyebrow">Founding principles</span><h2 id="pr-h">Six letters, six commitments.</h2></div>
    {PRINCIPLE_CARDS}
  </div>
</section>

<section class="section" id="architecture" aria-labelledby="arch-h">
  <div class="container">
    <div class="section__head"><span class="eyebrow">Technology architecture</span><h2 id="arch-h">Every node verifies everything.</h2>
    <p>No central database determines transaction validity. Each independent full node enforces the same consensus rules over the same data and reaches the same answer on its own.</p></div>
    <figure class="diagram reveal"><img src="assets/images/architecture.svg" alt="Architecture: wallet and CLI, transaction and UTXO engine, cryptographic verification, Proof-of-Work consensus, blockchain validation and native storage inside one node, connected through a peer-to-peer network to independent full-node operators." width="960" height="560"><figcaption>Planned node architecture, derived from Bitcoin Core. Not yet implemented.</figcaption></figure>
  </div>
</section>

<section class="section section--alt" id="how-it-works" aria-labelledby="how-h">
  <div class="container">
    <div class="section__head"><span class="eyebrow">How LIORAH works</span><h2 id="how-h">The life of a transaction.</h2>
    <p>The intended lifecycle, inherited from Bitcoin's design. Nothing here is running today.</p></div>
    {LIFECYCLE_HTML}
  </div>
</section>

<section class="section" id="monetary-policy" aria-labelledby="mon-h">
  <div class="container">
    <div class="section__head"><span class="eyebrow">Monetary policy</span><h2 id="mon-h">Predictable, by rule.</h2>
    <p>50 LIRH per block, halving every 210,000 blocks, 8-decimal precision (1 LIRH = 100,000,000 Lumi). Zero premine, zero founder allocation, no mandatory developer or charity tax and no tail emission.</p></div>
    <div class="chart-wrap reveal"><div data-supply-chart><p class="muted">Enable JavaScript to view the interactive chart, or see the <a href="monetary.html#schedule">full issuance table</a>.</p></div>
      <div class="chart-legend"><span>Cumulative supply</span><span class="subsidy">Block subsidy</span></div></div>
    <p class="muted" style="margin-top:1rem">Scheduled issuance: <span class="mono">{fmt_lio(TOTAL_LUMI)} LIRH</span>. No price, return or market-capitalisation figures are given or implied. <a href="monetary.html">Full monetary policy →</a></p>
  </div>
</section>

<section class="section section--alt" id="genesis" aria-labelledby="gen-h">
  <div class="container">
    <div class="section__head"><span class="eyebrow">Genesis block</span><h2 id="gen-h">Block 0 is not yet written.</h2></div>
    {GENESIS_HTML}
  </div>
</section>

<section class="section" id="security" aria-labelledby="sec-h">
  <div class="container">
    <div class="section__head"><span class="eyebrow">Security and decentralization</span><h2 id="sec-h">Trust the rules, not the people.</h2></div>
    {SECURITY_HTML}
    {RISK_NOTICE}
  </div>
</section>

<section class="section section--alt" id="roadmap" aria-labelledby="rm-h">
  <div class="container grid grid--2" style="gap:2.5rem;align-items:start">
    <div class="reveal"><span class="eyebrow">Project roadmap</span><h2 id="rm-h">Design approved. Implementation not started.</h2>
      <p class="muted">Architecture documents LIO-001 to LIO-012 have been approved by the project owner as design documents. Software implementation is measured separately and nothing is marked complete without evidence.</p>
      <div class="btn-row"><a class="btn btn--ghost" href="roadmap.html">Full roadmap</a></div></div>
    <div class="reveal">{roadmap_list(ROADMAP_DOCS)}</div>
  </div>
</section>

<section class="section" id="whitepaper" aria-labelledby="wp-h">
  <div class="container grid grid--2" style="gap:2.5rem;align-items:center">
    <div class="reveal"><span class="eyebrow">Whitepaper · LIO-011</span><h2 id="wp-h">LIORAH: A Peer-to-Peer Independent Digital Currency System.</h2>
      <p class="muted">Research Draft v1.0 · Internal research draft. Seventeen sections, from transactions and proof of work to the mathematical security model and open research limitations. Print-ready.</p>
      <div class="btn-row"><a class="btn btn--primary" href="whitepaper.html">Read Whitepaper</a></div></div>
    <div class="card reveal"><h3>Documentation</h3><p>Thirteen architecture documents, LIO-001 to LIO-013, summarised with their approval and import status.</p><p><a href="documentation.html">Browse documentation →</a></p></div>
  </div>
</section>

<section class="section section--alt" id="status" aria-labelledby="st-h">
  <div class="container">
    <div class="section__head"><span class="eyebrow">Development status</span><h2 id="st-h">What actually exists today.</h2><p>Manually verified on {LAST_VERIFIED}. No telemetry, no invented counts.</p></div>
    {status_cards(STATUS["items"][:6])}
    <div class="btn-row"><a class="btn btn--ghost" href="status.html">Full status dashboard</a></div>
  </div>
</section>

<section class="section" id="contribute" aria-labelledby="co-h">
  <div class="container grid grid--2" style="gap:2.5rem;align-items:start">
    <div class="reveal"><span class="eyebrow">Open source</span><h2 id="co-h">Contribution, later — and carefully.</h2>
      <p class="muted">The repository is private while the project completes publication and legal review. Public contributions and any mining participation are <strong>not</strong> being invited yet.</p></div>
    <div class="reveal"><p>When contribution opens, it will follow upstream Bitcoin Core conventions: small reviewed pull requests, written proposals for consensus changes, responsible vulnerability disclosure and MIT licensing.</p><p><a href="documentation.html#contributing">How contribution will work →</a></p></div>
  </div>
</section>

<section class="section section--alt" id="future" aria-labelledby="fu-h">
  <div class="container narrow" style="text-align:center">
    <span class="eyebrow">Future generations</span><h2 id="fu-h">Built for generations.</h2>
    <p class="lead" style="margin:0 auto">LIORAH's deepest inspiration is the future our children will inherit. That commitment is symbolic and educational: accessible technology, open knowledge and honest engineering. LIORAH does not fund charities, collect donations or record any personal information on any chain.</p>
  </div>
</section>

<section class="section" id="disclaimer" aria-labelledby="di-h">
  <div class="container narrow">
    <div class="notice"><h2 id="di-h" style="font-size:1.1rem">Research disclaimer</h2>
      <p>{DISCLAIMER} No regulatory approval, financial return or future exchange listing is guaranteed. Future software publication and operational deployment remain subject to applicable legal and security requirements.</p>
      <p><a href="legal.html">Read the full disclaimer →</a></p></div>
  </div>
</section>
"""

ABOUT = page_hero("About LIORAH", "Born from a single idea. <span class=\"gold\">Built for generations.</span>",
                  "An independent, self-funded research project to build a digital currency on its own Layer 1 blockchain — starting with technology, not investment.") + f"""
<section class="section"><div class="container grid grid--2" style="gap:3rem;align-items:start">
  <div class="prose">
    <h2>Origin</h2>
    <p>LIORAH — <em>Project Genesis</em> — was initiated in Riyadh, Saudi Arabia in 2026. It is self-funded, has no external investors, no initial coin offering, no premine and no privileged founder allocation. It has no established monetary value and is currently in research and development.</p>
    <p>The name is meant to evoke light and the future. The project's deeper inspiration relates to children and the world they will inherit; by design, no child's identity appears in the branding, the source code or — ever — on a blockchain.</p>
    <h2>Vision</h2>
    <p>A technological foundation capable of surviving beyond its original founder: an open, verifiable digital currency whose rules are enforced by independent participants rather than by any company, foundation or person.</p>
    <h2>Mission</h2>
    <ul><li>Study Bitcoin's architecture from authoritative sources and document it honestly.</li><li>Derive an independent research implementation from a maintained Bitcoin Core release, changing only what an independent chain requires.</li><li>Test every consensus-critical rule, publish findings openly after review and respect every legal boundary along the way.</li></ul>
  </div>
  <div>
    <div class="card"><h3>Identity</h3>
      <dl class="doc-meta">
        <dt>Project</dt><dd>LIORAH</dd><dt>Currency</dt><dd>Liorah</dd><dt>Symbol</dt><dd>LIRH <small>(provisional)</small></dd><dt>Smallest unit</dt><dd>Lumi</dd>
        <dt>Codename</dt><dd>Project Genesis</dd><dt>Origin</dt><dd>Riyadh, 2026</dd><dt>Software</dt><dd>Liorah Core v0.1.0 <small>(planned)</small></dd>
        <dt>License</dt><dd>MIT + upstream licenses</dd><dt>Funding</dt><dd>Self-funded</dd><dt>Status</dt><dd>Research and development</dd>
      </dl>
      <p><small>Name, symbol and logo are provisional pending intellectual-property and symbol-conflict clearance. No trademark is registered.</small></p>
    </div>
  </div>
</div></section>
<section class="section section--alt"><div class="container">
  <div class="section__head"><span class="eyebrow">Standing on Bitcoin</span><h2>Inspired by Bitcoin. Independent by design.</h2>
  <p>Proof of Work, the UTXO model, the blockchain as a timestamp server and the 21-million issuance curve are Satoshi Nakamoto's inventions and the work of Bitcoin's contributors. LIORAH adopts them knowingly and credits them. What LIORAH adds is a separate network identity, a separate Genesis Block and an independent research programme — not a new cryptography.</p></div>
  <div class="grid grid--3">
    <article class="card"><h3>Not a meme coin</h3><p>No hype, no mascots, no price talk. The project begins with technology and research.</p></article>
    <article class="card"><h3>Not a token</h3><p>Not ERC-20, not on Ethereum, Solana, BNB Smart Chain or any other chain. LIORAH is intended as its own Layer 1.</p></article>
    <article class="card"><h3>Not an offering</h3><p>No sale, no fundraising, no investors. Nothing to buy — now or as a promise.</p></article>
  </div>
</div></section>
<section class="section"><div class="container"><div class="section__head"><span class="eyebrow">Founding principles</span><h2>L · I · O · R · A · H</h2></div>{PRINCIPLE_CARDS}</div></section>
<section class="section section--alt" id="future-generations"><div class="container narrow">
  <span class="eyebrow">Future generations</span><h2>A symbolic commitment.</h2>
  <p>LIORAH's commitment to future generations is expressed through accessibility, education and opportunity: documentation a student can follow, software a modest computer can run, and rules nobody can quietly change.</p>
  <p class="muted">LIORAH does not claim that mining or acquiring LIRH funds any charity. It includes no donation collection, no fundraising function and no personal data of children or anyone else.</p>
</div></section>
"""

TECH = page_hero("Technology", "An independent full node, derived from Bitcoin Core.",
                 "Cryptographic ownership, Proof-of-Work consensus and peer-to-peer verification — reusing reviewed upstream code rather than inventing unreviewed cryptography.") + f"""
<section class="section"><div class="container">
  <div class="section__head"><span class="eyebrow">Architecture</span><h2>Layers of one node.</h2><p>No central database determines transaction validity. Validity is what every honest node independently computes from the rules and the chain with the most cumulative work.</p></div>
  <figure class="diagram"><img src="assets/images/architecture.svg" alt="Architecture: wallet and CLI, transaction and UTXO engine, cryptographic verification, Proof-of-Work consensus, blockchain validation and native storage inside one node, connected through a peer-to-peer network to independent full-node operators." width="960" height="560"><figcaption>Planned architecture (LIO-003, LIO-004). Not yet implemented.</figcaption></figure>
</div></section>
<section class="section section--alt"><div class="container">
  <div class="section__head"><span class="eyebrow">Foundation</span><h2>Core technology</h2></div>
  <div class="table-wrap"><table>
    <thead><tr><th scope="col">Component</th><th scope="col">Choice</th><th scope="col">Status</th></tr></thead>
    <tbody>
      <tr><td>Upstream baseline</td><td>Bitcoin Core <code>v32.1</code> (commit <code>f0de87f040621468b956f01f526a43a010310501</code>); v31.3 kept as fallback</td><td><span class="badge badge--pass">Verified; unmodified build passes</span></td></tr>
      <tr><td>Language and build</td><td>C++, CMake</td><td><span class="badge badge--pass">Upstream baseline builds</span></td></tr>
      <tr><td>Signatures</td><td>libsecp256k1 (ECDSA and Schnorr)</td><td><span class="badge badge--pending">Inherited</span></td></tr>
      <tr><td>Proof of Work</td><td>SHA-256d over an 80-byte Bitcoin-derived header</td><td><span class="badge badge--pending">Inherited</span></td></tr>
      <tr><td>State model</td><td>UTXO set in LevelDB; wallet in SQLite</td><td><span class="badge badge--pending">Inherited</span></td></tr>
      <tr><td>Interfaces</td><td>TCP/IP peer protocol; JSON-RPC bound to localhost</td><td><span class="badge badge--pending">Inherited</span></td></tr>
      <tr><td>Testing</td><td>C++ unit tests, Python functional tests, fuzzing, sanitizers</td><td><span class="badge badge--pass">Upstream unit and functional tests run</span></td></tr>
    </tbody></table></div>
</div></section>
<section class="section"><div class="container">
  <div class="section__head"><span class="eyebrow">How LIORAH works</span><h2>Transaction lifecycle</h2></div>
  {LIFECYCLE_HTML}
</div></section>
<section class="section section--alt" id="consensus"><div class="container grid grid--2" style="gap:2.5rem;align-items:start">
  <div><span class="eyebrow">Consensus</span><h2>Proof of Work</h2><p class="muted">The valid chain with the greatest cumulative work is the accepted chain. The initial research configuration reuses Bitcoin's SHA-256d and difficulty retargeting. Production consensus and difficulty mechanisms are unresolved.</p></div>
  <div class="card"><h3>Research candidates (not adopted)</h3><ul class="muted"><li><strong>RandomX</strong> — CPU-oriented proof of work that may reduce exposure to rented SHA-256 hash power.</li><li><strong>ASERT</strong> — per-block exponential difficulty adjustment that responds faster to hash-rate swings.</li></ul><p>Neither will be adopted without explicit approval and independent testing.</p></div>
</div></section>
<section class="section" id="network-identity"><div class="container">
  <div class="section__head"><span class="eyebrow">Network identity · LIO-013.04</span><h2>Separate from Bitcoin, on purpose.</h2><p>LIORAH must never connect to, or be confused with, the Bitcoin network. Every Bitcoin-specific identity parameter will be reviewed and replaced: Genesis hashes, magic bytes, address and Bech32 prefixes, extended-key prefixes, ports, DNS and fixed seeds, checkpoints, assume-valid data, minimum chainwork, snapshots, historical activation heights, application names and data directories.</p></div>
  <div class="table-wrap"><table>
    <thead><tr><th scope="col">Environment</th><th scope="col" class="num">P2P port</th><th scope="col" class="num">RPC port</th><th scope="col">Notes</th></tr></thead>
    <tbody>
      <tr><td>Local regtest</td><td class="num">29444</td><td class="num">29443</td><td>Proposed. Localhost only.</td></tr>
      <tr><td>Private research testnet</td><td class="num">19444</td><td class="num">19443</td><td>Proposed. <span class="pending">Possible clash with other projects' regtest defaults — to be verified.</span></td></tr>
      <tr><td>Future mainnet</td><td class="num">9344</td><td class="num">9343</td><td>Placeholder only. No mainnet is planned.</td></tr>
    </tbody></table></div>
  <p class="muted" style="margin-top:1rem">Inherited peer discovery is disabled for Liorah environments, transaction-replay risk will be tested explicitly, and RPC is never exposed publicly.</p>
</div></section>
<section class="section section--alt" id="security"><div class="container">
  <div class="section__head"><span class="eyebrow">Security and decentralization</span><h2>Threat-aware by default.</h2></div>
  {SECURITY_HTML}
  {RISK_NOTICE}
</div></section>
<section class="section" id="executables"><div class="container">
  <div class="section__head"><span class="eyebrow">Planned executables</span><h2>Tools, when authorized.</h2></div>
  <div class="grid grid--4">
    <article class="card"><h3><code>liorahd</code></h3><p>The full-node daemon.</p></article>
    <article class="card"><h3><code>liorah-cli</code></h3><p>Command-line RPC client: chain status, blocks, peers, wallets.</p></article>
    <article class="card"><h3><code>liorah-wallet</code></h3><p>Offline wallet tool for creation, backup and inspection.</p></article>
    <article class="card"><h3><code>liorah-tx</code></h3><p>Transaction construction utility, where applicable.</p></article>
  </div>
  <p class="muted" style="margin-top:1rem">None of these exist yet. Optional future tools: <code>liorah-qt</code>, <code>liorah-miner</code>. The block explorer is a future architecture item.</p>
</div></section>
"""

MONETARY_PAGE = page_hero("Monetary Policy · LIO-006", "Twenty-one million, by rule.",
                          "A fixed, integer-defined issuance schedule that any node can verify and no one can change unilaterally. Proposed specification — no coins exist.") + f"""
<section class="section"><div class="container">
  {SPEC}
</div></section>
<section class="section section--alt"><div class="container">
  <div class="section__head"><span class="eyebrow">Issuance curve</span><h2>Halving every 210,000 blocks.</h2><p>At a 10-minute target, 210,000 blocks is roughly four years. Hover or tap the chart for each era.</p></div>
  <div class="chart-wrap"><div data-supply-chart><p class="muted">Enable JavaScript for the interactive chart. The complete schedule is in the table below.</p></div>
    <div class="chart-legend"><span>Cumulative supply</span><span class="subsidy">Block subsidy (right axis)</span></div></div>
</div></section>
<section class="section"><div class="container grid grid--2" style="gap:2.5rem;align-items:start">
  <div class="prose">
    <h2 style="margin-top:0">Rules</h2>
    <ul>
      <li>Initial block subsidy: <strong>50 LIRH</strong> = 5,000,000,000 Lumi.</li>
      <li>Halving interval: <strong>210,000 blocks</strong>.</li>
      <li>Precision: <strong>8 decimals</strong>; 1 LIRH = 100,000,000 Lumi.</li>
      <li>Target block interval: <strong>600 seconds</strong>. Coinbase maturity: <strong>100 blocks</strong>.</li>
      <li>Premine, founder, investor allocation: <strong>zero</strong>.</li>
      <li>Mandatory developer tax, charity tax, tail emission: <strong>none</strong>.</li>
    </ul>
    <h3>Integer arithmetic</h3>
    <p>All consensus-critical monetary calculations use integers only:</p>
    <pre><code>subsidy(height) = 5_000_000_000 &gt;&gt; (height / 210_000)   // Lumi
subsidy = 0 once the shift reaches 33 halvings (height ≥ {MONETARY["firstZeroSubsidyHeight"]:,})</code></pre>
  </div>
  <div>
    <dl class="kv">
      <dt>Nominal maximum</dt><dd>21,000,000 LIRH</dd>
      <dt>Scheduled issuance</dt><dd data-supply-total>{fmt_lio(TOTAL_LUMI)} LIRH</dd>
      <dt>Potentially spendable</dt><dd data-supply-spendable>{fmt_lio(SPENDABLE_LUMI)} LIRH</dd>
      <dt>Eras with subsidy</dt><dd>{len(ERAS)}</dd>
      <dt>Last subsidy</dt><dd>1 Lumi (era 32)</dd>
    </dl>
    <p class="muted" style="margin-top:1rem">Scheduled issuance includes the 50 LIRH Genesis subsidy. Following Bitcoin's behaviour, that output is assumed non-spendable, giving the potentially spendable figure. Rounding down at each halving is why the total falls just short of 21 million. These figures are computed independently by the site build and the browser and must match.</p>
    <div class="notice" style="margin-top:1rem"><p>No price forecasts, investment returns or market capitalisation are presented here or anywhere on this site. Experimental coins would have no monetary value.</p></div>
  </div>
</div></section>
<section class="section section--alt" id="schedule"><div class="container">
  <div class="section__head"><span class="eyebrow">Full schedule</span><h2>All {len(ERAS)} eras</h2></div>
  <div class="table-wrap"><table>
    <thead><tr><th scope="col" class="num">Era</th><th scope="col" class="num">Start height</th><th scope="col" class="num">Subsidy (LIRH)</th><th scope="col" class="num">Cumulative (LIRH)</th></tr></thead>
    <tbody data-halving-table>{halving_table_static()}</tbody>
  </table></div>
</div></section>
"""

WP_SECTIONS = [
    ("abstract", "Abstract", """
<p>We describe LIORAH, a research design for an independent peer-to-peer electronic cash system that operates on its own blockchain. Ownership is established by digital signatures; the order of transactions is secured by a chain of proof-of-work that independent nodes verify for themselves. The design is deliberately derived from Bitcoin, as described by Satoshi Nakamoto in 2008 and implemented in Bitcoin Core, and changes only what a separate network requires: a distinct network identity, a distinct Genesis Block and a documented, integer-defined issuance schedule with no premine or privileged allocation. This draft states the design, credits its origins, and lists the open research questions — chiefly the security of a small proof-of-work network — that must be resolved before any network is operated.</p>"""),
    ("introduction", "Introduction", """
<p>Payments on the internet ordinarily rely on trusted intermediaries to prevent the same money being spent twice. Nakamoto's contribution was to replace that trust with a public, append-only history whose ordering is made costly to rewrite by computational work, so that participants need trust only the rules and the majority of computing power, not any particular party [1].</p>
<p>LIORAH does not seek to improve on that idea. Its purpose is narrower: to establish, as an independent research project, a separately operated chain built on the maintained Bitcoin Core codebase [2], and to document every decision transparently enough that the network could, in principle, outlive its founder. LIORAH is not a token on an existing blockchain and is not an investment offering.</p>"""),
    ("transactions", "Transactions", """
<p>A coin is defined as a chain of digital signatures. Value is held in <em>unspent transaction outputs</em> (UTXOs), each locked by a script — typically a requirement to present a signature from a particular public key. A transaction consumes one or more existing outputs as inputs, proves the right to spend each one, and creates new outputs. The sum of outputs may not exceed the sum of inputs; any difference is a fee to the miner.</p>
<p>Signatures alone prove authorisation but not uniqueness: an owner could sign two conflicting transactions. Preventing this double spend without a central ledger keeper is the problem the rest of the system solves.</p>"""),
    ("timestamp-server", "Distributed Timestamp Server", """
<p>Each block commits to a set of transactions through a Merkle root and to the previous block through its hash. The result is a timestamped chain in which altering any historical transaction changes every later block hash. A transaction is considered to exist at the time its block was accepted, and conflicting spends are resolved by the order the chain records.</p>"""),
    ("proof-of-work", "Proof of Work", """
<p>To make that ordering costly to rewrite, a block is valid only if the double SHA-256 hash of its 80-byte header is numerically below a target. Finding such a header requires, on average, a predictable amount of hashing; checking it requires one hash. Difficulty is periodically recalculated so that blocks arrive, on average, every 600 seconds regardless of total hash power.</p>
<p>Nodes accept the valid chain with the greatest cumulative work — not merely the longest. To alter a past block an attacker must redo its work and that of every block after it, and then overtake the honest chain.</p>
<p>LIORAH's initial research configuration reuses SHA-256d and Bitcoin-derived retargeting. Alternatives such as RandomX and ASERT are research candidates and are not adopted (see §15).</p>"""),
    ("network", "Peer-to-Peer Network", """
<p>Nodes broadcast new transactions and blocks to their peers. Miners collect transactions into candidate blocks and search for proof of work; when one is found it is broadcast, and nodes accept it only if every transaction is valid and not already spent. Nodes express acceptance by building the next block on top of it. Temporary forks resolve when one branch accumulates more work.</p>
<p>LIORAH uses its own network magic, ports and address formats and disables Bitcoin's peer discovery so that the two networks never connect. Research nodes are isolated from the public internet and administrative RPC interfaces bind to localhost only.</p>"""),
    ("incentives", "Mining Incentives", """
<p>The first transaction in each block — the coinbase — creates new coins for the block's miner and collects the transaction fees. This both distributes the currency without a central issuer and rewards the expenditure of work that secures the chain. As the subsidy halves toward zero, fees are intended to become the sole incentive.</p>
<p>LIORAH grants no premine, no founder or investor allocation and no mandatory developer or charity share of any block. Whether fees alone can secure a small network over the long term is an open question (§15).</p>"""),
    ("storage", "Blockchain Storage", """
<p>Raw blocks are stored in append-only files; the set of currently unspent outputs is maintained separately in a key-value database (LevelDB in Bitcoin Core) so that validating a new transaction does not require scanning history. Because transactions are committed through Merkle trees, old spent transactions could in principle be pruned while preserving block headers, and Bitcoin Core supports pruned operation. Header storage grows by only 80 bytes per block.</p>"""),
    ("spv", "Simplified Payment Verification", """
<p>A client can verify that a transaction is included in the chain without running a full node by keeping only block headers and requesting a Merkle branch linking the transaction to a block. This proves inclusion and the work built on top, but not validity: an SPV client trusts that the majority of hash power enforces the rules. Operators who need full assurance — and every research node in LIORAH's infrastructure — run full validation.</p>"""),
    ("value", "Combining and Splitting Value", """
<p>Transactions may have multiple inputs and multiple outputs, so value can be combined from several smaller outputs and split into a payment and change. Amounts are integers in the smallest unit, the Lumi: 1 LIRH = 100,000,000 Lumi, giving eight decimal places of precision.</p>"""),
    ("privacy", "Privacy", """
<p>The ledger is public, so privacy depends on keeping the link between keys and identities private. Using a new address for each payment limits linkage, though multi-input transactions can reveal common ownership. LIORAH inherits Bitcoin's pseudonymous — not anonymous — model. As a project rule, no personal information, including that of any child connected with the project's inspiration, is ever to be written to the chain.</p>"""),
    ("security-model", "Mathematical Security Model", """
<p>Following Nakamoto [1], consider an honest chain and an attacker chain racing to extend from the same point. Let <em>p</em> be the probability that the honest network finds the next block and <em>q</em> = 1 − <em>p</em> the probability that the attacker does. The probability that an attacker ever catches up from <em>z</em> blocks behind is the gambler's-ruin result:</p>
<div class="formula">q<sub>z</sub> = 1 &nbsp;if p ≤ q;&nbsp;&nbsp;&nbsp; q<sub>z</sub> = (q / p)<sup>z</sup> &nbsp;if p &gt; q</div>
<p>When a recipient waits for <em>z</em> confirmations, the attacker's progress in that time is approximately Poisson-distributed with mean λ = z·q/p, giving the probability of a successful double spend:</p>
<div class="formula">P = 1 − Σ<sub>k=0..z</sub> (λ<sup>k</sup> e<sup>−λ</sup> / k!) · (1 − (q/p)<sup>z−k</sup>)</div>
<p>The probability falls exponentially with <em>z</em> while <em>q</em> &lt; <em>p</em>. The model's crucial assumption is that honest nodes control most hash power. For a new SHA-256d chain that assumption is weak: an attacker can rent or redirect hash power from far larger networks, so <em>q</em> may exceed <em>p</em>, in which case the formula offers no protection at any depth. This is the central security limitation of LIORAH's initial design.</p>"""),
    ("monetary-policy", "Monetary Policy", f"""
<p>The block subsidy begins at 50 LIRH (5,000,000,000 Lumi) and halves every 210,000 blocks by integer right-shift:</p>
<div class="formula">subsidy(h) = 5,000,000,000 &gt;&gt; ⌊h / 210,000⌋ Lumi</div>
<p>The subsidy reaches zero after 33 halvings, at height {MONETARY["firstZeroSubsidyHeight"]:,}. Summing the schedule gives a scheduled issuance of {fmt_lio(TOTAL_LUMI)} LIRH, just below the nominal 21,000,000 LIRH because of rounding at each halving. If, as in Bitcoin, the Genesis coinbase output is not spendable, the potentially spendable issuance is {fmt_lio(SPENDABLE_LUMI)} LIRH. There is no premine, no privileged allocation, no mandatory tax and no tail emission. Coinbase outputs mature after 100 blocks. These figures are design values; no LIRH exists.</p>"""),
    ("open-source", "Independent Open-Source Research", """
<p>LIORAH is built from a maintained Bitcoin Core release rather than original cryptography or the obsolete 2009 implementation. Upstream copyright and license notices are preserved, and Bitcoin's inventions are attributed to their authors. Changes are kept minimal and documented in an architecture decision log. The project is self-funded and non-commercial; source publication, public contribution and any network operation each require separate review and approval.</p>"""),
    ("limitations", "Limitations and Research Requirements", """
<ul>
<li><strong>Small-network security.</strong> SHA-256d hash power is abundantly rentable; majority attacks on a new chain are cheap. Mitigations (alternative proof of work, checkpoints, merged mining) each carry trade-offs and none is adopted.</li>
<li><strong>Difficulty stability.</strong> Bitcoin's 2016-block retargeting reacts slowly to large hash-rate swings typical of small networks; ASERT and similar algorithms require evaluation.</li>
<li><strong>Long-term fee security.</strong> Whether fees can sustain security after subsidy decline is unresolved for any small network.</li>
<li><strong>Replay and identity separation.</strong> Transactions must not be valid on Bitcoin or any other chain; this requires explicit testing.</li>
<li><strong>Legal scope.</strong> Genesis generation, mining and network operation are conditional on legal clarification.</li>
<li><strong>Naming.</strong> The LIRH symbol and the LIORAH name and logo are provisional pending clearance.</li>
<li><strong>Review.</strong> No independent security review has been performed.</li>
</ul>"""),
    ("conclusion", "Conclusion", """
<p>LIORAH proposes nothing new in cryptography or consensus. It proposes to apply Bitcoin's well-understood design to an independent, carefully documented research network with a transparent, privilege-free monetary schedule — and to be candid that a small proof-of-work chain faces serious, unsolved security problems. The project will proceed only as each milestone is tested, reviewed and authorised.</p>"""),
    ("references", "References", """
<ol>
<li>S. Nakamoto, “Bitcoin: A Peer-to-Peer Electronic Cash System,” 2008. <a href="https://bitcoin.org/bitcoin.pdf">https://bitcoin.org/bitcoin.pdf</a></li>
<li>Bitcoin Core contributors, Bitcoin Core source code. <a href="https://github.com/bitcoin/bitcoin">https://github.com/bitcoin/bitcoin</a></li>
<li>Bitcoin developer documentation. <a href="https://developer.bitcoin.org/">https://developer.bitcoin.org/</a></li>
<li>Satoshi Nakamoto Institute, primary-source archive. <a href="https://nakamotoinstitute.org/">https://nakamotoinstitute.org/</a></li>
<li>R. C. Merkle, “Protocols for Public Key Cryptosystems,” IEEE Symposium on Security and Privacy, 1980.</li>
<li>A. Back, “Hashcash — A Denial of Service Counter-Measure,” 2002.</li>
</ol>"""),
]

toc = "".join(f'<li><a href="#{sid}">{t}</a></li>' for sid, t, _ in WP_SECTIONS)
wp_body = "".join(f'<section id="{sid}" aria-labelledby="{sid}-h"><h2 id="{sid}-h"><span class="num">{i:02d}</span>{t}</h2>{b}</section>'
                  for i, (sid, t, b) in enumerate(WP_SECTIONS, 1))
WHITEPAPER = f"""
<section class="page-hero"><div class="container">
  <span class="eyebrow">LIO-011 · Whitepaper</span>
  <h1>LIORAH: A Peer-to-Peer Independent Digital Currency System.</h1>
  <dl class="doc-meta">
    <dt>Document ID</dt><dd>LIO-011</dd><dt>Version</dt><dd>Research Draft v1.0</dd><dt>Publication status</dt><dd>Internal research draft</dd>
    <dt>Project</dt><dd>LIORAH Research Project, 2026</dd>
  </dl>
  <div class="notice"><p><strong>Provenance.</strong> This text is a generated research draft prepared from the consolidated requirements baseline. The owner-approved LIO-011 manuscript has not yet been supplied; when it is, it replaces this text in full.</p></div>
  <div class="btn-row"><button class="btn btn--ghost" type="button" data-print>Print or save as PDF</button></div>
</div></section>
<section class="section" style="padding-top:3rem"><div class="container wp-layout">
  <nav class="toc" aria-label="Whitepaper contents"><strong>Contents</strong><ol>{toc}</ol></nav>
  <article class="prose">{wp_body}</article>
</div></section>
"""

ROADMAP = page_hero("Roadmap", "Design first. Evidence always.",
                    "Architecture approval and software implementation are tracked separately. A milestone is marked complete only with supporting evidence.") + f"""
<section class="section"><div class="container">
  <div class="section__head"><h2>Architecture documents</h2><p>LIO-001 to LIO-012 were approved by the project owner as design documents. LIO-013 governs source-code development.</p></div>
  {roadmap_list(ROADMAP_DOCS, True)}
</div></section>
<section class="section section--alt"><div class="container">
  <div class="section__head"><h2>LIO-013 execution milestones</h2><p>Followed in sequence. Experimental blockchain work, Genesis generation, mining and network operation are gated on legal scope clarification.</p></div>
  <div class="filter-bar" data-roadmap-filter hidden role="group" aria-label="Filter milestones by status">
    <button type="button" data-filter="all" aria-pressed="true">All</button>
    <button type="button" data-filter="complete" aria-pressed="false">Complete</button>
    <button type="button" data-filter="progress" aria-pressed="false">In progress</button>
    <button type="button" data-filter="blocked" aria-pressed="false">Blocked</button>
    <button type="button" data-filter="pending" aria-pressed="false">Not started</button>
  </div>
  <p class="visually-hidden" aria-live="polite" data-roadmap-count></p>
  {roadmap_list(ROADMAP_IMPL, True)}
</div></section>
<section class="section"><div class="container narrow">
  <h2>Supporting workstream: website</h2>
  <p class="muted">This informational website is a separate workstream prepared locally. Its existence does not indicate any progress on the blockchain implementation. Public hosting (GitHub Pages or Cloudflare Pages) requires publication and legal clearance.</p>
</div></section>
"""

doc_cards = "".join(
    f'<article class="card" id="{did.lower()}"><span class="doc-card__id">{did}</span><h3>{t}</h3><p>{s}</p>'
    f'<div class="doc-card__meta">'
    + (f'<span class="badge badge--approved">Owner approved</span><span class="badge badge--warn">Full text awaiting import</span>' if did != "LIO-013" else '<span class="badge badge--progress">Active plan</span>')
    + (' <a href="whitepaper.html">Read draft →</a>' if did == "LIO-011" else "")
    + "</div></article>" for did, t, s in DOCS)

DOCUMENTATION = page_hero("Documentation", "Architecture documents LIO-001 to LIO-013.",
                          "Summaries prepared from the consolidated requirements baseline. They are not the original approved documents, which are awaiting import.") + f"""
<section class="section"><div class="container">
  <div class="notice" style="margin-bottom:2rem"><p><strong>Status of these pages.</strong> Each card is a clearly identified summary. Complete approved texts will be imported into <code>doc/liorah/</code> in the repository and linked here when supplied.</p></div>
  <div class="grid grid--3">{doc_cards}</div>
</div></section>
<section class="section section--alt" id="contributing"><div class="container grid grid--2" style="gap:2.5rem;align-items:start">
  <div class="prose">
    <span class="eyebrow">Open-source contribution</span>
    <h2 style="margin-top:0">How participation will work</h2>
    <p>Public contributions and mining participation are <strong>not</strong> invited yet. The repository is private pending publication review. When contribution opens:</p>
    <ul>
      <li><strong>Issues</strong> — bugs and questions through the repository issue tracker, with reproduction steps.</li>
      <li><strong>Proposals</strong> — consensus or monetary changes require a written LIORAH Improvement Proposal and owner approval before code.</li>
      <li><strong>Pull requests</strong> — small, focused, tested, following upstream Bitcoin Core coding style (<code>doc/developer-notes.md</code> upstream).</li>
      <li><strong>Commits</strong> — conventional prefixes such as <code>feat(core):</code>, <code>docs:</code>, <code>test(web):</code>.</li>
      <li><strong>License</strong> — contributions under MIT; upstream notices preserved.</li>
    </ul>
  </div>
  <div>
    <h3>Repository structure</h3>
<pre><code>liorah-core/
├── src/  test/  depends/  contrib/  doc/   ← upstream (future)
├── doc/liorah/        LIORAH architecture docs
├── website/           this static website
├── infrastructure/    docker · compose · regtest
├── scripts/           development automation
├── tests/website/     website QA
└── .github/workflows/ CI pipelines</code></pre>
    <div class="card" id="security-disclosure" style="margin-top:1.5rem"><h3>Responsible vulnerability disclosure</h3><p>Report suspected vulnerabilities privately to the project owner through GitHub's private vulnerability reporting once the repository is available — never in a public issue. See <code>SECURITY.md</code>. There is no bug bounty.</p></div>
  </div>
</div></section>
"""

STATUS_PAGE = page_hero("Development Status", "What exists, and what does not.",
                        "Manually maintained, evidence-based status. There is no running network, so there is no telemetry to show.") + f"""
<section class="section"><div class="container">
  <p class="muted">Last verified: <span data-status-updated data-src="assets/data/project-status.json">{LAST_VERIFIED}</span>. {STATUS["note"]}</p>
  {status_cards(STATUS["items"])}
</div></section>
<section class="section section--alt" id="repository"><div class="container grid grid--2" style="gap:2.5rem;align-items:start">
  <div><span class="eyebrow">Source code · GitHub</span><h2>Repository</h2>
    <p class="muted">The intended home of the source is the private repository <code>LarskieDev01/liorah-core</code>. Repository: <code>https://github.com/LarskieDev01/liorah-core</code>, connected and private as of {LAST_VERIFIED}. Only the owner can open it, so the site shows the address as text and does not link to it until publication review.</p>
    <p class="muted">The link will be added here once the repository is approved for public viewing.</p></div>
  <dl class="kv">
    <dt>Owner</dt><dd>LarskieDev01</dd><dt>Name</dt><dd>liorah-core</dd><dt>Visibility</dt><dd>Private</dd>
    <dt>Status</dt><dd>Connected; main verified ({LAST_VERIFIED})</dd><dt>Default branch</dt><dd>main</dd><dt>Upstream</dt><dd>bitcoin/bitcoin v32.1 (verified; unmodified build and tests pass)</dd>
  </dl>
</div></section>
<section class="section"><div class="container narrow">
  <h2>What this page will never show</h2>
  <ul class="muted"><li>Fabricated hash rates, node counts, transaction counts or block heights.</li><li>Prices, market capitalisation or return estimates.</li><li>Security certifications that have not been earned.</li></ul>
</div></section>
"""

LEGAL = page_hero("Legal", "Research disclaimer.", "Please read before relying on anything on this site.") + f"""
<section class="section"><div class="container prose">
  <h2 style="margin-top:0">Nature of the project</h2>
  <p>LIORAH is an independent, non-commercial blockchain research initiative.</p>
  <p>LIORAH does not currently conduct cryptocurrency sales, investment offerings, fundraising, exchange operations or real-money transactions.</p>
  <p>Experimental coins are intended solely for technical testing and are not redeemable for money. At the time of writing no LIORAH coins, blocks or networks exist.</p>
  <p>No regulatory approval, financial return or future exchange listing is guaranteed.</p>
  <p>Future software publication and operational deployment remain subject to applicable legal and security requirements.</p>
  <h2>No offer or advice</h2>
  <p>Nothing on this site is an offer to sell, a solicitation to buy, or financial, investment, legal or tax advice. There is no token sale, pre-sale, airdrop, whitelist or allocation of any kind. Anyone claiming to sell LIRH is not acting for this project.</p>
  <h2>Regulatory status</h2>
  <p>The project architecture has been approved by its owner. No government or regulatory authorization has been obtained or is claimed. Experimental blockchain development, Genesis generation, mining and network operation remain conditional on legal scope clarification. The project will not use foreign hosting or pseudonyms to avoid applicable law.</p>
  <h2>Names and marks</h2>
  <p>The LIORAH name, the provisional LIRH symbol and the logo are provisional and are not registered trademarks. “Bitcoin” and “Bitcoin Core” refer to independent projects with no affiliation to LIORAH.</p>
  <h2>Personal data</h2>
  <p>This static site uses no cookies, analytics, forms or tracking. The project will never record personal information — including that of children — on any blockchain.</p>
  <h2 id="license">License</h2>
  <p>LIORAH-authored software and documentation are released under the MIT License, subject to applicable upstream and third-party licenses. Bitcoin Core is © The Bitcoin Core developers and distributed under the MIT License; its notices will be preserved in full when imported.</p>
  <p class="muted">Copyright © 2026 LIORAH Research Project.</p>
</div></section>
"""

NOT_FOUND = """
<section class="section"><div class="container narrow" style="text-align:center">
  <span class="eyebrow">404</span><h1>This page is not on the chain.</h1>
  <p class="lead" style="margin:0 auto">The address you followed doesn't match any page on this site.</p>
  <div class="btn-row" style="justify-content:center"><a class="btn btn--primary" href="index.html">Return home</a><a class="btn btn--ghost" href="documentation.html">Documentation</a></div>
</div></section>
"""

SITE_DESC = "LIORAH is an independent, non-commercial, open-source blockchain research project inspired by Bitcoin."


LIO010_CRITERIA = """
### Website acceptance criteria
- Every page renders; desktop, tablet and mobile navigation works; responsive layout without horizontal scroll.
- All internal links and anchors resolve; no missing local assets; no console errors in tested flows.
- Keyboard navigation and skip link; readable contrast; reduced-motion support; whitepaper print layout.
- No fabricated blockchain statistics, no investment solicitation, no exposed credentials.

### Blockchain acceptance criteria (future milestones)
- Verified upstream compilation; deterministic Genesis Block; valid Proof-of-Work verification.
- Correct UTXO transitions; invalid-signature rejection; double-spend rejection within the accepted chain.
- Exact subsidy calculation and halving boundaries (heights 209,999 / 210,000 / 6,929,999 / 6,930,000); unauthorized-issuance rejection.
- Multi-node synchronization; correct reorganization; secure wallet operations; backup and recovery.
- Network isolation from Bitcoin; transaction-replay assessment; RPC access protection; documented security test results.
- Tests are never weakened to obtain a passing pipeline; no fabricated test evidence.
"""


def html_to_md(fragment: str) -> str:
    import re
    t = fragment
    t = re.sub(r'<a href="([^"]+)">([^<]+)</a>', r'[\2](\1)', t)
    t = re.sub(r"</?(strong)>", "**", t)
    t = re.sub(r"</?(em)>", "*", t)
    t = re.sub(r"<sub>(.*?)</sub>", r"_\1", t)
    t = re.sub(r"<sup>(.*?)</sup>", r"^\1", t)
    t = re.sub(r'<div class="formula">(.*?)</div>', lambda m: "\n```\n" + m.group(1).replace("&nbsp;", " ") + "\n```\n", t, flags=re.S)
    t = re.sub(r"<li>", "- ", t)
    t = re.sub(r"</li>|</p>|</ul>|</ol>", "\n", t)
    t = re.sub(r"<[^>]+>", "", t)
    t = html.unescape(t)
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def write_markdown_docs() -> None:
    lines = ["# LIORAH: A Peer-to-Peer Independent Digital Currency System", "",
             "Document ID: LIO-011 · Version: Research Draft v1.0 · Publication status: Internal research draft", "",
             "> **Provenance.** Generated research draft prepared from the consolidated requirements baseline. "
             "The owner-approved LIO-011 manuscript has not been supplied; when it is, it replaces this text in full. "
             "Generated from `scripts/build-website.py` — do not edit by hand.", ""]
    for i, (sid, title, body) in enumerate(WP_SECTIONS, 1):
        lines += [f"## {i}. {title}", "", html_to_md(body), ""]
    (ROOT / "WHITEPAPER.md").write_text("\n".join(lines), encoding="utf-8")

    d = ROOT / "doc" / "liorah"
    d.mkdir(parents=True, exist_ok=True)
    titles = dict((a, b) for a, b, _ in ROADMAP_DOCS)
    index = ["# LIORAH architecture documents", "",
             "These are **summaries** prepared from the consolidated requirements baseline. They are **not** the original "
             "owner-approved documents, which are awaiting import. Import each approved text into its file, replacing the summary.", "",
             "**Outstanding requirement:** the generated whitepaper draft (`WHITEPAPER.md`, `website/whitepaper.html`) must be replaced by the "
             "complete owner-approved LIO-011 manuscript. Upstream verification evidence: [UPSTREAM_VERIFICATION.md](UPSTREAM_VERIFICATION.md).", "",
             "| ID | Title | Approval | Full text |", "|---|---|---|---|"]
    for did, short, summary in DOCS:
        approved = "Owner-approved (design)" if did != "LIO-013" else "Active execution plan"
        index.append(f"| [{did}]({did}.md) | {titles[did]} | {approved} | Awaiting import |")
        body = [f"# {did} — {titles[did]}", "", "> **SUMMARY — not the approved document.** Full approved text awaiting import.", "",
                f"Approval status: {approved}", "", "## Summary", "", summary, ""]
        if did == "LIO-010":
            body.append(LIO010_CRITERIA.strip())
        if did == "LIO-013":
            body += ["## Milestones", ""] + [f"- **{a}** {b} — {STATUS_LABEL[c]}" + (f": {e_}" if e_ else "") for a, b, c, e_ in ROADMAP_IMPL]
        (d / f"{did}.md").write_text("\n".join(body) + "\n", encoding="utf-8")
    (d / "README.md").write_text("\n".join(index) + "\n", encoding="utf-8")


STUDIO_VERSION = "1.2.0"  # Liorah Lab; v1.0.0 was released as "LIORAH Research Studio" (renamed 2026-12-07)
STUDIO_MODULES = [
    ("dashboard", "Dashboard", "Environment, build, simulation, verification and release status at a glance."),
    ("simulator", "Blockchain Simulator", "Deterministic initialisation, simulated genesis, chain view, supply tracking and full re-validation."),
    ("mining", "Mining Lab", "Bounded SHA-256d proof-of-work search in a Web Worker: single block, batch, auto start, pause and stop."),
    ("wallets", "Wallet Lab", "Simulated wallets with identifiers only: mature and immature rewards, UTXOs, history and export."),
    ("transactions", "Transaction Lab", "Step-by-step validation of simulated transfers, pending state, confirmation and duplicate-spend attempts."),
    ("explorer", "Block Explorer", "Search by height, block hash, transaction id or simulated wallet identifier."),
    ("network", "Network Lab", "Nodes A, B and C with separate state: connect, disconnect, delay, outage, sync and most-work chain selection."),
    ("consensus", "Consensus &amp; Security Lab", "Attack and boundary scenarios executed live against fresh simulated state."),
    ("testing", "Testing &amp; UAT", "Automated results attached to this build and the twelve UAT scenarios with owner sign-off status."),
    ("release", "Release &amp; Deployment", "Version, commit, artifact, environment, promotion and rollback."),
    ("history", "Session History", "Research session log, snapshots, export, validated import and reset."),
]
SIM_LABEL = "SIMULATION ONLY. NO MONETARY VALUE. NOT A LIVE CRYPTOCURRENCY NETWORK."
STUDIO = page_hero("Liorah Lab v" + STUDIO_VERSION, "A simulation of the LIORAH design, in your browser.",
                   "Liorah Lab runs Bitcoin-derived rules with the proposed LIORAH parameters for research and education. "
                   "It is not Liorah Core, holds no real coins and connects to no network.") + f"""
<section class="section section--tight studio" data-ready="false">
  <div class="container">
    <div class="sim-banner" role="note"><strong>{SIM_LABEL}</strong> Simulated wallets, coins and blocks exist only in this browser. The simulated genesis is not the LIORAH Genesis Block, which has not been generated.</div>
    <div id="studio-bar" class="studio-bar"><span class="pending">Loading simulation…</span></div>
    <p id="studio-status" class="studio-status" role="status" aria-live="polite"></p>
    <noscript><p class="notice">Liorah Lab needs JavaScript. All other pages work without it.</p></noscript>
    <div class="studio-layout">
      <nav class="studio-nav" aria-label="Liorah Lab modules"><ul>""" + "".join(
    f'<li><a href="#{mid}">{name}</a></li>' for mid, name, _ in STUDIO_MODULES) + """</ul></nav>
      <div class="studio-modules">""" + "".join(
    f'<section id="{mid}" aria-labelledby="h-{mid}"{" hidden" if i else ""}><h2 id="h-{mid}">{name}</h2><p class="muted">{d}</p><div id="module-{mid}" class="module-body"></div></section>'
    for i, (mid, name, d) in enumerate(STUDIO_MODULES)) + """</div>
    </div>
  </div>
</section>"""


DOWNLOAD = page_hero("Download", "Liorah Core is not available yet.",
                     "There is no native Liorah Core release. Nothing on this page can be downloaded until a genuine, verified release exists.") + """
<section class="section"><div class="container narrow">
  <h2>Current state</h2>
  <dl class="kv"><dt>Liorah Core v0.1.0</dt><dd><span class="badge badge--pending">Not released</span> The LIORAH-specific protocol changes (LIO-013.04 onward) are not implemented; they wait for legal scope clarification (LIO-009).</dd>
  <dt>Binaries</dt><dd>None. Unmodified Bitcoin Core builds are never offered under the LIORAH name.</dd>
  <dt>Checksums and signatures</dt><dd>None yet. Release signing keys have not been created.</dd></dl>
  <h2>What a release will contain</h2>
  <ul class="muted"><li><code>liorahd</code>, <code>liorah-cli</code> and related executables built from the published source.</li><li>SHA256SUMS signed with the maintainers' offline keys, and the exact source commit.</li><li>Licenses (MIT, with upstream and third-party notices), an SBOM, the test evidence and known limitations.</li><li>Independent technical review results, as required by the release criteria.</li></ul>
  <p class="muted">Until then, the design can be explored in <a href="lab.html">Liorah Lab</a> (a browser simulation, no monetary value) and the progress followed on <a href="status.html">Development Status</a>.</p>
</div></section>"""

SOURCE = page_hero("Source Code", "Liorah Core: Bitcoin Core, changed as little as necessary.",
                   "LIORAH is built on a verified Bitcoin Core release. Every change is reviewed and recorded; upstream copyright and licenses are kept.") + f"""
<section class="section"><div class="container narrow">
  <dl class="kv">
    <dt>Repository</dt><dd><code>LarskieDev01/liorah-core</code> on GitHub (private until publication is approved)</dd>
    <dt>Upstream foundation</dt><dd>Bitcoin Core v32.1, tag signature, SHA256SUMS and Guix attestations verified; full history preserved</dd>
    <dt>LIORAH changes to consensus code</dt><dd>None yet (LIO-013.04 onward is gated by LIO-009)</dd>
    <dt>Upstream tests</dt><dd>Unit, functional, sanitizer and fuzz smoke suites pass on the unmodified v32.1 tree (details in <a href="status.html">Development Status</a>)</dd>
    <dt>License</dt><dd>MIT, with upstream and third-party notices (<a href="legal.html#license">details</a>)</dd>
  </dl>
  <h2>Build from source</h2>
  <pre><code>cmake -B build
cmake --build build -j"$(nproc)"
ctest --test-dir build
build/test/functional/test_runner.py</code></pre>
  <p class="muted">These commands build and test the current tree, which is Bitcoin Core v32.1 plus LIORAH documentation and tooling. The resulting programs are Bitcoin Core, not Liorah Core.</p>
  <h2>Attribution</h2>
  <p class="muted">Bitcoin was introduced by Satoshi Nakamoto in 2008. Bitcoin Core is developed by the Bitcoin Core contributors. LIORAH does not claim their work as its own.</p>
</div></section>"""

MOVED = page_hero("Liorah Lab", "The Research Studio is now Liorah Lab.", "Same simulation, new name.") + """
<section class="section"><div class="container narrow"><p><a class="btn btn--primary" href="lab.html">Open Liorah Lab</a></p>
<p class="muted">Sessions saved in this browser are kept.</p></div></section>"""


def main() -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    page("index.html", "LIORAH — Peer-to-Peer Digital Currency Research", SITE_DESC, INDEX, ("charts.js",))
    page("about.html", "About LIORAH", "Origin, vision, mission and founding principles of the LIORAH research project.", ABOUT)
    page("technology.html", "Technology — LIORAH", "LIORAH node architecture, transaction lifecycle, consensus and network identity.", TECH)
    page("monetary.html", "Monetary Policy — LIORAH", "Proposed LIORAH issuance schedule: 21 million nominal supply, 50 LIRH subsidy, halving every 210,000 blocks.", MONETARY_PAGE, ("charts.js",))
    page("whitepaper.html", "Whitepaper (LIO-011) — LIORAH", "LIORAH: A Peer-to-Peer Independent Digital Currency System — research draft v1.0.", WHITEPAPER)
    page("roadmap.html", "Roadmap — LIORAH", "LIORAH architecture documents and LIO-013 source-code milestones with evidence-based status.", ROADMAP, ("roadmap.js",))
    page("documentation.html", "Documentation — LIORAH", "Summaries of LIORAH architecture documents LIO-001 to LIO-013 and contribution guidelines.", DOCUMENTATION)
    page("status.html", "Development Status — LIORAH", "Manually verified development status of the LIORAH research project.", STATUS_PAGE, ("status.js",))
    page("legal.html", "Legal Disclaimer — LIORAH", "LIORAH research disclaimer, regulatory status and license.", LEGAL)
    page("lab.html", "Liorah Lab — LIORAH", "Liorah Lab: an in-browser simulation of the proposed LIORAH rules for research. Simulation only; no monetary value.",
         STUDIO, ("sim/engine.js", "sim/scenarios.js", "studio.js"), styles=("studio.css",))
    page("download.html", "Download — LIORAH", "Liorah Core downloads: no native release exists yet.", DOWNLOAD)
    page("source.html", "Source Code — LIORAH", "Liorah Core source code: repository, upstream foundation, licenses and build instructions.", SOURCE)
    page("studio.html", "Liorah Lab has moved — LIORAH", "The Research Studio is now Liorah Lab.", MOVED, active="lab.html")
    page("404.html", "Page not found — LIORAH", "Page not found.", NOT_FOUND, active="")

    def dump(name, obj):
        (DATA / name).write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    dump("project-status.json", STATUS)
    # Placeholder metadata for source builds. The deployment pipeline overwrites this file in the
    # artifact (commit, build time, artifact hash, CI results); the repository copy stays generic.
    # Per-environment deployment metadata; the deploy step overwrites it (TEST/UAT/PROD). Excluded from the artifact hash.
    dump("environment.json", {"environment": None})
    dump("build-info.json", {"product": "Liorah Lab", "version": STUDIO_VERSION, "commit": None, "builtAt": None,
                             "artifact": None, "provider": None, "release": "Source build (not deployed)", "tests": None, "uat": None})
    dump("monetary-policy.json", MONETARY)
    dump("roadmap.json", {
        "lastVerified": LAST_VERIFIED,
        "documents": [{"id": a, "title": b, "status": c} for a, b, c in ROADMAP_DOCS],
        "milestones": [{"id": a, "title": b, "status": c, "evidence": d} for a, b, c, d in ROADMAP_IMPL],
    })
    write_markdown_docs()
    print("website generated:", sorted(p.name for p in SITE.glob("*.html")))


if __name__ == "__main__":
    main()
