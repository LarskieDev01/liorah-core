#!/usr/bin/env python3
"""Package the LIORAH Research Studio artifact (website/) once, for promotion to TEST, UAT and PROD.

Usage: python3 scripts/studio/package.py --out dist [--commit SHA] [--tests summary.json]
       [--uat studio-uat.json] [--provider "Vercel ..."] [--release TEXT]

Copies website/ to --out, computes a SHA-256 over the copied files (sorted path + content
hash, excluding build-info.json and environment.json) and writes assets/data/build-info.json into the copy only.
The repository copy of build-info.json stays a generic placeholder. Standard library only.
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INFO = Path("assets/data/build-info.json")
ENVFILE = Path("assets/data/environment.json")  # written per environment at deploy time
EXCLUDE = {".DS_Store"}


def tree_hash(d: Path) -> str:
    h = hashlib.sha256()
    for p in sorted(x for x in d.rglob("*") if x.is_file()):
        rel = p.relative_to(d).as_posix()
        if rel in (INFO.as_posix(), ENVFILE.as_posix()):
            continue
        h.update(rel.encode() + b"\0" + hashlib.sha256(p.read_bytes()).hexdigest().encode() + b"\n")
    return h.hexdigest()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--commit")
    ap.add_argument("--tests", help="JSON: {status, summary, suites:[{name, status, summary}]}")
    ap.add_argument("--uat", help="studio-uat.js --json output")
    ap.add_argument("--provider")
    ap.add_argument("--release", default="Release candidate (promotion TEST → UAT → PROD)")
    a = ap.parse_args()
    out = Path(a.out)
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(ROOT / "website", out, ignore=shutil.ignore_patterns(*EXCLUDE))
    info = json.loads((out / INFO).read_text())
    info.update({
        "commit": a.commit,
        "builtAt": dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "artifact": tree_hash(out),
        "provider": a.provider,
        "release": a.release,
    })
    if a.tests:
        info["tests"] = json.loads(Path(a.tests).read_text())
    if a.uat:
        info["uat"] = json.loads(Path(a.uat).read_text()).get("uat")
    (out / INFO).write_text(json.dumps(info, indent=2) + "\n")
    print(json.dumps({"artifact": info["artifact"], "commit": a.commit, "files": sum(1 for x in out.rglob('*') if x.is_file())}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
