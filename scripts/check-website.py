#!/usr/bin/env python3
"""Static checks for the LIORAH website (Python standard library only).

Checks: internal links and #anchors resolve, local assets exist, every page has
title/description/lang/viewport, duplicate ids, images have alt, no external
scripts or stylesheets, secret-like strings, and prohibited financial claims.
Exit code 1 on any failure.
"""
from __future__ import annotations

import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "website"

SECRET_PATTERNS = [
    (r"gh[pousr]_[A-Za-z0-9]{30,}", "GitHub token"),
    (r"github_pat_[A-Za-z0-9_]{20,}", "GitHub fine-grained token"),
    (r"AKIA[0-9A-Z]{16}", "AWS access key id"),
    (r"-----BEGIN [A-Z ]*PRIVATE KEY-----", "private key"),
    (r"xox[baprs]-[A-Za-z0-9-]{10,}", "Slack token"),
    (r"\b[5KL][1-9A-HJ-NP-Za-km-z]{50,51}\b", "WIF private key"),
    (r"\b[xt]prv[1-9A-HJ-NP-Za-km-z]{100,}", "extended private key"),
]
# Phrases that would amount to investment marketing. Checked case-insensitively.
PROHIBITED = [r"buy (lio|now)", r"guaranteed returns?", r"to the moon", r"pre-?sale is (open|live)",
              r"invest (now|today)", r"price (target|prediction)", r"\b\d+x returns?\b", r"join (the|our) presale"]


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.refs, self.imgs_no_alt, self.meta, self.external = [], [], [], {}, []
        self.lang = None
        self.title = ""
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        if "id" in a:
            self.ids.append(a["id"])
        for attr in ("href", "src"):
            if attr in a and a[attr] is not None:
                self.refs.append((tag, a[attr]))
        if tag == "img" and "alt" not in a:
            self.imgs_no_alt.append(a.get("src"))
        if tag == "meta" and "name" in a:
            self.meta[a["name"]] = a.get("content", "")
        if tag == "script" and a.get("src", "").startswith(("http:", "https:", "//")):
            self.external.append(a["src"])
        if tag == "link" and a.get("rel") == "stylesheet" and a.get("href", "").startswith(("http:", "https:", "//")):
            self.external.append(a["href"])
        if tag == "title":
            self._in_title = True

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data


def main() -> int:
    errors: list[str] = []
    pages = {p.name: p for p in sorted(SITE.glob("*.html"))}
    parsed = {}
    for name, path in pages.items():
        p = Page()
        p.feed(path.read_text(encoding="utf-8"))
        parsed[name] = p
        if p.lang != "en":
            errors.append(f"{name}: missing lang")
        if not p.title.strip():
            errors.append(f"{name}: missing <title>")
        for m in ("description", "viewport"):
            if not p.meta.get(m):
                errors.append(f"{name}: missing meta {m}")
        dup = {i for i in p.ids if p.ids.count(i) > 1}
        if dup:
            errors.append(f"{name}: duplicate ids {sorted(dup)}")
        for src in p.imgs_no_alt:
            errors.append(f"{name}: <img> without alt: {src}")
        for ext in p.external:
            errors.append(f"{name}: external resource not allowed: {ext}")

    checked = 0
    for name, p in parsed.items():
        for tag, ref in p.refs:
            u = urlsplit(ref)
            if u.scheme in ("http", "https", "mailto") or ref.startswith("//"):
                if "github.com/LarskieDev01/liorah-core" in ref:
                    errors.append(f"{name}: links to unverified repository {ref}")
                continue
            checked += 1
            target = name if not u.path else u.path
            tpath = (SITE / target).resolve()
            if not tpath.exists():
                errors.append(f"{name}: broken {tag} reference {ref}")
                continue
            if u.fragment:
                tp = parsed.get(Path(target).name)
                if tp is None or u.fragment not in tp.ids:
                    errors.append(f"{name}: missing anchor {ref}")

    # Relative URLs only (GitHub Pages subdirectory compatible)
    for name, path in pages.items():
        for m in re.finditer(r'(?:href|src)="(/[^/"][^"]*)"', path.read_text(encoding="utf-8")):
            errors.append(f"{name}: root-absolute URL breaks subdirectory hosting: {m.group(1)}")

    # Scope: LIORAH-owned paths only. Imported Bitcoin Core files are verified
    # byte-for-byte against the signed upstream tag (see
    # doc/liorah/UPSTREAM_VERIFICATION.md) and legitimately contain test keys.
    liorah_dirs = ("website", "scripts", "tests/website", "doc/liorah", "infrastructure", ".devcontainer")
    liorah_root = {".gitignore", ".htmlvalidate.json", "ARCHITECTURE.md", "CHANGELOG.md", "CLAUDE.md",
                   "CONTRIBUTING.md", "DECISIONS.md", "LICENSE", "PROJECT_STATUS.md", "README.md",
                   "REQUIREMENTS.md", "SECURITY.md", "WHITEPAPER.md"}
    candidates = [ROOT / n for n in sorted(liorah_root)] + [ROOT / ".github/workflows/website.yml"]
    for d in liorah_dirs:
        candidates += sorted((ROOT / d).rglob("*")) if (ROOT / d).exists() else []
    scanned = 0
    for f in candidates:
        if not f.is_file() or "node_modules" in f.parts or f.suffix in {".png", ".pdf", ".ico"}:
            continue
        if f.name == "check-website.py":
            continue
        scanned += 1
        text = f.read_text(encoding="utf-8", errors="ignore")
        for pat, label in SECRET_PATTERNS:
            if re.search(pat, text):
                errors.append(f"secret scan: possible {label} in {f.relative_to(ROOT)}")
        if f.suffix in {".html", ".md", ".json", ".js"}:
            for pat in PROHIBITED:
                if re.search(pat, text, re.I):
                    errors.append(f"claims scan: prohibited phrase /{pat}/ in {f.relative_to(ROOT)}")

    print(f"pages: {len(pages)}  local references checked: {checked}  files secret-scanned: {scanned}")
    for e in errors:
        print("FAIL", e)
    print("RESULT:", "FAIL" if errors else "PASS")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
