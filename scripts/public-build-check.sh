#!/usr/bin/env bash
# Build the PUBLIC site (no PRIVATE_CONTENT_DIR) into a temporary directory and scan it for leaks of the
# founder-preview content. Exits non-zero on any hit. Contains no private content: it reads the private set
# at run time, from outside the repository, only to compare against.
set -euo pipefail
cd "$(dirname "$0")/.."

CONTENT="${SITE_CONTENT_DIR:-$HOME/cb-system/private/operation-chris-broomhead-20261223/site-content}"
OUT="$(mktemp -d "${TMPDIR:-/tmp}/cb-public-dist.XXXXXX")"
trap 'rm -rf "$OUT"' EXIT

echo "Public build (PRIVATE_CONTENT_DIR unset) -> $OUT"
env -u PRIVATE_CONTENT_DIR npm run build --silent -- --outDir "$OUT" >/dev/null
echo "pages built: $(find "$OUT" -name '*.html' | wc -l | tr -d ' ')"

python3 -I scripts/privacy_scan.py "$OUT" "$CONTENT"
