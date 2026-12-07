#!/usr/bin/env bash
# Deploy a verified Liorah Lab artifact to one private Vercel environment, then smoke-test it.
# Used by .github/workflows/studio-deploy.yml and by agent sessions; fails closed at every step.
#   usage: scripts/studio/deploy.sh <dist-dir> <TEST|UAT|PROD>
#   env:   VERCEL_TOKEN (CI; agent sessions get it injected by the proxy), VERCEL_ORG_ID (optional),
#          VERCEL_AUTOMATION_BYPASS_SECRET (that environment's project; needed for skip check and smoke test)
# Never prints credentials.
set -euo pipefail
dist=$1; ENV=$2; repo=$(cd "$(dirname "$0")/../.." && pwd)
case "$ENV" in TEST) project=liorah-studio-test; host=liorahprotocol-test.vercel.app ;;
               UAT)  project=liorah-studio-uat;  host=liorahprotocol-uat.vercel.app ;;
               PROD) project=liorah-studio;      host=liorahprotocol.vercel.app ;;
               *) echo "unknown environment $ENV" >&2; exit 2 ;; esac
token=${VERCEL_TOKEN:-proxyinjected}
api() { curl -fsS --retry 3 --retry-delay 5 -H "Authorization: Bearer $token" "https://api.vercel.com$1"; }
[ -n "${VERCEL_AUTOMATION_BYPASS_SECRET:-}" ] || { echo "BLOCKED: VERCEL_AUTOMATION_BYPASS_SECRET missing for $ENV (smoke test impossible)" >&2; exit 1; }

# 1. Immutable artifact: recompute the hash and compare with build-info.json.
read -r artifact commit version < <(python3 - "$dist" <<'PY'
import hashlib, json, pathlib, sys
d = pathlib.Path(sys.argv[1]); info = json.loads((d / "assets/data/build-info.json").read_text())
h = hashlib.sha256()
for p in sorted(x for x in d.rglob("*") if x.is_file()):
    rel = p.relative_to(d).as_posix()
    if rel in ("assets/data/build-info.json", "assets/data/environment.json"): continue
    h.update(rel.encode() + b"\0" + hashlib.sha256(p.read_bytes()).hexdigest().encode() + b"\n")
if h.hexdigest() != info["artifact"]: sys.exit("artifact hash mismatch: refusing to deploy")
print(info["artifact"], info["commit"], info["version"])
PY
)
echo "artifact $artifact commit $commit version $version -> $ENV"

# 2. The project must be protected (All Deployments) before anything is uploaded.
read -r pid prot < <(api "/v9/projects/$project" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["id"], (d.get("ssoProtection") or {}).get("deploymentType"))')
[ "$prot" = all ] || { echo "REFUSED: $project protection is '$prot', not 'all'" >&2; exit 1; }

# 3. Skip unchanged content: the same artifact already serves this environment.
live=$(curl -fsS -H "x-vercel-protection-bypass: $VERCEL_AUTOMATION_BYPASS_SECRET" "https://$host/assets/data/build-info.json?t=$(date +%s)" \
       | python3 -c 'import json,sys; print(json.load(sys.stdin).get("artifact"))' 2>/dev/null || echo none)
if [ "$live" = "$artifact" ]; then
  echo "$ENV already serves artifact $artifact: deployment skipped"
else
  work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
  cp -a "$dist/." "$work/"; printf '{"environment": "%s"}\n' "$ENV" > "$work/assets/data/environment.json"
  org=${VERCEL_ORG_ID:-$(api /v2/user | python3 -c 'import json,sys; print(json.load(sys.stdin)["user"]["id"])')}
  ok=0
  for attempt in 1 2 3; do
    if (cd "$work" && VERCEL_ORG_ID="$org" VERCEL_PROJECT_ID="$pid" VERCEL_TELEMETRY_DISABLED=1 \
          timeout 300 npx --yes "vercel@${VERCEL_CLI_VERSION:-66.5.0}" deploy --prod --yes --token "$token" >"$work.url" 2>"$work.log"); then ok=1; break; fi
    echo "deploy attempt $attempt failed: $(grep -iE 'error' "$work.log" | head -2)" >&2; sleep $((attempt * 10))
  done
  [ "$ok" = 1 ] || { echo "FAIL: deployment to $ENV failed after 3 attempts" >&2; exit 1; }
  echo "deployed $(grep -oE "https://[a-z0-9.-]+\.vercel\.app" "$work.url" "$work.log" | head -1 | cut -d: -f2-)"
fi

# 4. Smoke test (waits, bounded, until the new commit is served); its exit code is the result.
# Node's built-in fetch ignores HTTPS_PROXY unless asked (proxied agent sessions); no effect without a proxy.
[ -n "${HTTPS_PROXY:-}" ] && export NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1
node "$repo/tests/studio/remote-smoke.js" --url "https://$host/" --env "$ENV" --commit "$commit" --version "$version" --wait 180
