#!/usr/bin/env python3
"""Generate an SPDX 2.3 JSON SBOM and a licence inventory for a LIORAH Core build.

Usage: sbom.py <output-dir> [build-deps.txt]
Records the repository commit, the pinned upstream Bitcoin Core commit, the
vendored subtrees with their licence files, and the build-time system packages.
Standard library only. Never invents versions: unknown values are NOASSERTION.
"""
import hashlib, json, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UPSTREAM = {"name": "Bitcoin Core", "version": "v32.1", "commit": "f0de87f040621468b956f01f526a43a010310501"}
SUBTREES = [("libsecp256k1", "src/secp256k1", "src/secp256k1/COPYING", "MIT"),
            ("leveldb", "src/leveldb", "src/leveldb/LICENSE", "BSD-3-Clause"),
            ("crc32c", "src/crc32c", "src/crc32c/LICENSE", "BSD-3-Clause"),
            ("minisketch", "src/minisketch", "src/minisketch/LICENSE", "MIT"),
            ("univalue", "src/univalue", "COPYING", "MIT")]

def git(*a):
    return subprocess.run(["git", "-C", str(ROOT), *a], capture_output=True, text=True, check=True).stdout.strip()

def sha256(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def main():
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    commit = git("rev-parse", "HEAD")
    pkgs = [{"SPDXID": "SPDXRef-liorah-core", "name": "LIORAH Core", "versionInfo": commit,
             "downloadLocation": "NOASSERTION", "licenseConcluded": "MIT", "licenseDeclared": "MIT",
             "copyrightText": "See COPYING and LICENSE"},
            {"SPDXID": "SPDXRef-bitcoin-core", "name": UPSTREAM["name"], "versionInfo": UPSTREAM["version"],
             "downloadLocation": f"git+https://github.com/bitcoin/bitcoin@{UPSTREAM['commit']}",
             "licenseConcluded": "MIT", "licenseDeclared": "MIT", "copyrightText": "The Bitcoin Core developers"}]
    inventory = ["# Licence inventory", "", f"Repository commit: {commit}",
                 f"Upstream: {UPSTREAM['name']} {UPSTREAM['version']} ({UPSTREAM['commit']})", "",
                 "| Component | Path | Licence | Licence file SHA-256 |", "|---|---|---|---|",
                 f"| Bitcoin Core | . | MIT | {sha256(ROOT / 'COPYING')} |",
                 f"| LIORAH additions | website, scripts, doc/liorah, tests/website | MIT | {sha256(ROOT / 'LICENSE')} |"]
    for name, path, lic, spdx in SUBTREES:
        pkgs.append({"SPDXID": f"SPDXRef-{name}", "name": name, "versionInfo": "NOASSERTION",
                     "downloadLocation": "NOASSERTION", "licenseConcluded": spdx, "licenseDeclared": spdx,
                     "copyrightText": "NOASSERTION", "comment": f"Vendored subtree at {path}"})
        inventory.append(f"| {name} | {path} | {spdx} | {sha256(ROOT / lic)} |")
    if len(sys.argv) > 2 and Path(sys.argv[2]).exists():
        for line in Path(sys.argv[2]).read_text().splitlines():
            if line.strip():
                n, v = (line.split(None, 1) + ["NOASSERTION"])[:2]
                pkgs.append({"SPDXID": f"SPDXRef-deb-{n}", "name": n, "versionInfo": v, "downloadLocation": "NOASSERTION",
                             "licenseConcluded": "NOASSERTION", "licenseDeclared": "NOASSERTION",
                             "copyrightText": "NOASSERTION", "comment": "Build-time Ubuntu package"})
    doc = {"spdxVersion": "SPDX-2.3", "dataLicense": "CC0-1.0", "SPDXID": "SPDXRef-DOCUMENT",
           "name": f"liorah-core-{commit[:12]}", "documentNamespace": f"https://liorah.invalid/spdx/{commit}",
           "creationInfo": {"created": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                            "creators": ["Tool: scripts/release/sbom.py"]},
           "packages": pkgs,
           "relationships": [{"spdxElementId": "SPDXRef-liorah-core", "relationshipType": "DEPENDS_ON",
                              "relatedSpdxElement": p["SPDXID"]} for p in pkgs[1:]]}
    (out / "sbom.spdx.json").write_text(json.dumps(doc, indent=2) + "\n")
    (out / "LICENSES.md").write_text("\n".join(inventory) + "\n")
    print(f"SBOM packages: {len(pkgs)}; written to {out}")

if __name__ == "__main__":
    main()
