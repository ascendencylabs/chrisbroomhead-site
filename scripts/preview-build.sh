#!/usr/bin/env bash
# Build the founder-preview site with the private content injected at build time.
#
#   scripts/preview-build.sh                 build only (default)
#   scripts/preview-build.sh --deploy-local  also rsync dist/ into the local protected preview folder
#
# The private content lives outside the repository (PRIVATE_CONTENT_DIR). Nothing here is secret.
set -euo pipefail
cd "$(dirname "$0")/.."

CONTENT="${PRIVATE_CONTENT_DIR:-$HOME/cb-system/private/operation-chris-broomhead-20261223/site-content}"
TARGET="${PREVIEW_TARGET:-/private/tmp/cb-phone-public-preview/}"
DEPLOY=0
for arg in "$@"; do
  case "$arg" in
    --deploy-local) DEPLOY=1 ;;
    *) echo "unknown option: $arg" >&2; exit 2 ;;
  esac
done

[ -d "$CONTENT" ] || { echo "private content directory not found: $CONTENT" >&2; exit 1; }

PRIVATE_CONTENT_DIR="$CONTENT" SITE_URL="https://preview.ascendencylabs.org" BASE_PATH="" npm run build

# Only photographs marked displayable are copied into the build.
python3 -I - "$CONTENT" dist <<'PY'
import json, shutil, sys
from pathlib import Path

content, dist = Path(sys.argv[1]), Path(sys.argv[2])
photos = json.loads((content / "photos.json").read_text())
copied = 0
for p in photos:
    if not p.get("display"):
        continue
    dest = dist / p["file"]
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(content / p["file"], dest)
    copied += 1
print(f"media copied into dist/media: {copied}")
PY

if [ "$DEPLOY" -eq 1 ]; then
  rsync -a dist/ "$TARGET"
  echo "deployed to $TARGET"
else
  echo "build only (pass --deploy-local to copy into $TARGET)"
fi
