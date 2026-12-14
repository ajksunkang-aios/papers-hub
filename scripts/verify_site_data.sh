#!/usr/bin/env bash
# Compare generated data, the built site and the local server's responses.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HUB="${1:-${HUB:-os-kernel}}"
PORT="${SITE_PORT:-${PORT:-8765}}"
BASE="http://127.0.0.1:${PORT}"
SOURCE="$(python3 "$ROOT/scripts/hub_site_dir.py" "$HUB")"
SITE="$SOURCE"
if [[ "$SOURCE" == "public" ]]; then
  SITE="dist"
fi

echo "Checking $ROOT/$SITE against $BASE"
for path in index.html data/{hub,conferences,conference-timeline,today-broadcast,top-published,top-monthly,search-index,arxiv-recent}.json; do
  file="$ROOT/$SITE/$path"
  if [[ ! -f "$file" ]]; then
    echo "Missing $file" >&2
    exit 1
  fi
  if [[ "$SITE" != "$SOURCE" && "$path" == data/* ]] && ! cmp -s "$ROOT/$SOURCE/$path" "$file"; then
    echo "$path differs from $SOURCE/$path. Rebuild with pnpm run build." >&2
    exit 1
  fi
  if ! curl -fsS --max-time 30 "$BASE/$path" | cmp -s "$file" -; then
    echo "$BASE/$path unavailable or differs from $file" >&2
    exit 1
  fi
  echo "OK $path"
done
