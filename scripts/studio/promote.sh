#!/usr/bin/env bash
# Promote one verified Liorah Lab artifact TEST -> UAT -> PROD, stopping at the first failure.
#   usage: scripts/studio/promote.sh <dist-dir> [TEST] [UAT] [PROD]   (default: all three, in this order)
#   env:   BYPASS_TEST / BYPASS_UAT / BYPASS_PROD (each project's automation bypass secret), VERCEL_TOKEN (CI)
# The exit status of each deployment is checked directly (no pipes), so a failed smoke test can never be
# masked the way an earlier ad-hoc session loop masked it (`deploy | grep ... || break` took grep's status).
set -euo pipefail
dist=$1; shift
envs=("$@"); [ ${#envs[@]} -gt 0 ] || envs=(TEST UAT PROD)
deploy=${DEPLOY_SH:-"$(dirname "$0")/deploy.sh"}   # overridable only for the regression tests
# Validate the whole request before touching any environment.
order=" TEST UAT PROD "; last=0
for E in "${envs[@]}"; do
  pos=$(awk -v s="$order" -v e="$E" 'BEGIN{print index(s, " " e " ")}')
  [ "$pos" -gt "$last" ] || { echo "REFUSED: environments must be known and promoted in the order TEST, UAT, PROD" >&2; exit 2; }
  last=$pos
done
for E in "${envs[@]}"; do
  var="BYPASS_$E"
  if ! VERCEL_AUTOMATION_BYPASS_SECRET="${!var:-}" "$deploy" "$dist" "$E"; then
    echo "STOP: $E failed; later environments were not touched" >&2; exit 1
  fi
  echo "PROMOTED: $E"
done
