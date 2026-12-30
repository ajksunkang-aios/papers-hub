#!/usr/bin/env bash
# Rebuild Recent papers from the selected hub's arXiv snapshot.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=env_python.sh
source "$ROOT/scripts/env_python.sh"
papers_hub_setup_env
cd "$ROOT"
HUB="${HUB:-os-kernel}"

echo "Rebuilding today-broadcast from arxiv-recent.json (hub=${HUB})..."
"$PYTHON" build_today_broadcast.py --hub "$HUB"
if [[ "$("$PYTHON" scripts/hub_site_dir.py "$HUB")" == "public" ]]; then
  ./node_modules/.bin/astro build
fi
