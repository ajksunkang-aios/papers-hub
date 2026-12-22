#!/usr/bin/env bash
# Daily data refresh: dblp (incremental) + arXiv + picks/broadcast. Does not start HTTP server.
#
# Run manually:
#   ./scripts/daily_update.sh
#   HUB=os-kernel ABSTRACT_OFFLINE=1 ./scripts/daily_update.sh
#   AUTHOR_COUNTRY_OFFLINE=1 ./scripts/daily_update.sh   # skip dblp person-page fetch
#
# Country analytics: dblp.xml person index (offline) by default.
# Slow HTTP fallback: AUTHOR_ENRICH_ONLINE_DBLP=1
# Schedule at 9:00 AM (server): ./scripts/install_daily_schedule.sh
# Schedule at 9:00 AM (GitHub daily arXiv): .github/workflows/deploy-pages.yml
# Analytics enrich (monthly): .github/workflows/deploy-country-pages.yml
#
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=env_python.sh
source "$ROOT/scripts/env_python.sh"
papers_hub_setup_env
if [[ "${CI:-}" == "true" ]]; then
  echo "PYTHON=${PYTHON} ($("$PYTHON" --version 2>&1))"
  "$PYTHON" -c "import sys, lxml; print('lxml', lxml.__version__, 'at', sys.executable)"
fi
LOG_DIR="$ROOT/logs"
mkdir -p "$LOG_DIR"
LOG="$LOG_DIR/daily-$(date +%Y%m%d).log"

HUB="${HUB:-os-kernel}"
HUB_FLAG=(--hub "$HUB")
PICK_YEARS="${PICK_YEARS:-2020,2021,2022,2023,2024,2025,2026}"
COUNTRY_YEARS="${COUNTRY_YEARS:-$PICK_YEARS}"
export COUNTRY_YEARS
# The seven-day feed spans New Year. arXiv publication years are in UTC.
ARXIV_PICK_YEARS="${ARXIV_PICK_YEARS:-$(seq 2025 "$(date -u +%Y)" | paste -sd, -)}"
ABSTRACT_ENRICH_YEARS="${ABSTRACT_ENRICH_YEARS:-2025,2026}"

run() {
  echo "=== $1 $(date -Iseconds) ==="
  shift
  "$@"
}

run_daily() {
  run "daily_update start" echo "HUB=${HUB} ROOT=${ROOT}"
  cd "$ROOT"

  if [[ "${DAILY_SKIP_DBLP:-0}" != "1" ]]; then
    # Download only when we don't already have a local copy. dblp now serves a
    # JS anti-bot HTML page (HTTP 200 + text/html) to non-browser clients, so the
    # download can fail even when the URL is reachable. On failure we degrade
    # gracefully: drop any corrupt file, skip the dblp rebuild, and keep the
    # rest of the pipeline (arXiv / picks / broadcast) running on cached data.
    DBLP_DOWNLOAD_RC=0
    if [[ ! -f "$ROOT/data/dblp.xml.gz" ]]; then
      set +e
      run "dblp download" "$PYTHON" parse_dblp_xml.py "${HUB_FLAG[@]}" --download
      DBLP_DOWNLOAD_RC=$?
      set -e
      if [[ $DBLP_DOWNLOAD_RC -ne 0 ]]; then
        echo "=== dblp download failed (rc=$DBLP_DOWNLOAD_RC); falling back to cached conference data ==="
        rm -f "$ROOT/data/dblp.xml.gz"
      fi
    fi

    if [[ $DBLP_DOWNLOAD_RC -eq 0 ]]; then
      run "dblp build" "$PYTHON" parse_dblp_xml.py "${HUB_FLAG[@]}" --build-website --if-stale
    else
      echo "=== skip dblp build (download failed; using committed public/data/*.json) ==="
      if [[ ! -f "$ROOT/public/data/conferences.json" ]]; then
        echo "  WARNING: no cached conferences.json; dblp-dependent views will be stale"
      fi
    fi
  else
    echo "=== skip dblp (DAILY_SKIP_DBLP=1) ==="
  fi
  run "conference timeline" "$PYTHON" build_conference_timeline.py "${HUB_FLAG[@]}"

  if [[ "${DAILY_SKIP_ARXIV:-0}" != "1" ]]; then
    ARXIV_FLAGS=(--years "$ARXIV_PICK_YEARS" --os-max 120 --cl-max 180)
    if [[ "${ARXIV_FORCE:-0}" == "1" ]]; then
      ARXIV_FLAGS+=(--force)
    else
      ARXIV_FLAGS+=(--if-stale-hours 24)
    fi
    run "arxiv crawl" "$PYTHON" crawl_arxiv_recent.py "${HUB_FLAG[@]}" "${ARXIV_FLAGS[@]}"
  else
    echo "=== skip arxiv (DAILY_SKIP_ARXIV=1) ==="
  fi

  # Historical arXiv back-fill for custom topics (e.g. agent-memory).
  # crawl_arxiv_history.py walks the Query API backwards in time so the
  # timeline view can show the full history (MemGPT/mem0/…), not just the
  # recent window. Re-crawl weekly (168h) to limit rate-limit load; degrade
  # gracefully — a failure here must NOT abort the daily build (recent picks
  # still work off arxiv-recent.json alone).
  if [[ "${DAILY_SKIP_ARXIV:-0}" != "1" ]]; then
    HIST_CATS_JSON="$ROOT/hubs/${HUB}/categories.json"
    if [[ -f "$HIST_CATS_JSON" ]]; then
      # Topic ids listed under custom_topics in categories.json.
      TOPIC_IDS=$("$PYTHON" - "$HIST_CATS_JSON" <<'PYEOF'
import json, sys
d = json.load(open(sys.argv[1]))
for t in d.get("custom_topics", []):
    print(t["id"])
PYEOF
      )
      for TID in $TOPIC_IDS; do
        set +e
        run "arxiv history: $TID" "$PYTHON" crawl_arxiv_history.py \
          "${HUB_FLAG[@]}" --topic "$TID" --max-per-query 500 --if-stale-hours 168
        HIST_RC=$?
        set -e
        if [[ $HIST_RC -ne 0 ]]; then
          echo "=== arxiv history crawl for $TID failed (rc=$HIST_RC); continuing with recent-only data ==="
        fi
      done
    fi
    if [[ "$HUB" == "os-kernel" ]]; then
      run "Agent memory index" "$PYTHON" build_agent_memory.py --refresh ||
        echo "Agent memory refresh failed. Keeping the last complete snapshot."
    fi
  fi

  if [[ "${ABSTRACT_SKIP:-0}" == "1" ]]; then
    echo "=== skip abstracts (ABSTRACT_SKIP=1) ==="
  else
    ABSTRACT_ENRICH_FLAGS=()
    if [[ "${ABSTRACT_OFFLINE:-0}" == "1" ]]; then
      ABSTRACT_ENRICH_FLAGS+=(--offline)
    fi
    run "abstract enrich" "$PYTHON" -u enrich_conference_abstracts.py "${HUB_FLAG[@]}" \
      --years "$ABSTRACT_ENRICH_YEARS" \
      --if-stale-hours 168 \
      "${ABSTRACT_ENRICH_FLAGS[@]}"
  fi

  # Author affiliations (optional; skipped on CI — see DAILY_SKIP_AUTHOR_ENRICH).
  if [[ "${DAILY_SKIP_AUTHOR_ENRICH:-0}" != "1" ]]; then
    AUTHOR_ENRICH_FLAGS=(--years "$PICK_YEARS" --skip-arxiv)
    if [[ "${AUTHOR_ENRICH_ALL_AUTHORS:-0}" != "1" ]]; then
      AUTHOR_ENRICH_FLAGS+=(--first-author-only)
    fi
    AUTHOR_ENRICH_FLAGS+=(--if-stale-hours "${AUTHOR_ENRICH_STALE_HOURS:-168}")
    if [[ "${AUTHOR_ENRICH_OFFLINE:-0}" == "1" || "${AUTHOR_COUNTRY_OFFLINE:-0}" == "1" ]]; then
      AUTHOR_ENRICH_FLAGS+=(--offline)
      echo "  author enrich: OFFLINE (xml person index + disk reload only)"
    elif [[ "${AUTHOR_ENRICH_ONLINE_DBLP:-0}" == "1" ]]; then
      AUTHOR_ENRICH_FLAGS+=(--online-dblp-fallback)
      if [[ -n "${AUTHOR_ENRICH_MAX_ONLINE:-}" ]]; then
        AUTHOR_ENRICH_FLAGS+=(--max-online-authors "$AUTHOR_ENRICH_MAX_ONLINE")
      fi
      echo "  author enrich: xml index + HTTP fallback (max_online=${AUTHOR_ENRICH_MAX_ONLINE:-unlimited})"
    else
      echo "  author enrich: dblp.xml person index (offline, no HTTP)"
    fi
    if [[ "${AUTHOR_USE_OPENALEX:-0}" == "1" ]]; then
      AUTHOR_ENRICH_FLAGS+=(--openalex)
    fi
    if [[ "${AUTHOR_ENRICH_SKIP_DBLP:-0}" == "1" ]]; then
      AUTHOR_ENRICH_FLAGS+=(--skip-dblp-fetch)
    fi
    if [[ "${AUTHOR_ENRICH_FORCE:-0}" == "1" ]]; then
      AUTHOR_ENRICH_FLAGS+=(--force)
    fi
    if [[ "${AUTHOR_ENRICH_NO_RELOAD:-0}" == "1" ]]; then
      AUTHOR_ENRICH_FLAGS+=(--no-reload)
    fi
    run "author metadata" "$PYTHON" -u enrich_author_metadata.py "${HUB_FLAG[@]}" \
      "${AUTHOR_ENRICH_FLAGS[@]}"
  else
    echo "=== skip author enrich (DAILY_SKIP_AUTHOR_ENRICH=1) ==="
  fi

  run "top picks" "$PYTHON" build_top_monthly.py "${HUB_FLAG[@]}" \
    --years "$PICK_YEARS" --arxiv-years "$ARXIV_PICK_YEARS"
  run "search index" "$PYTHON" build_search_index.py "${HUB_FLAG[@]}" \
    --years "$PICK_YEARS" --arxiv-years "$ARXIV_PICK_YEARS"
  if [[ "${DAILY_SKIP_COUNTRY_ANALYTICS:-0}" != "1" ]]; then
    run "country analytics" env SKIP_AUTHOR_ENRICH=1 "$ROOT/scripts/update_country_analytics.sh"
  else
    echo "=== skip country analytics (DAILY_SKIP_COUNTRY_ANALYTICS=1) ==="
  fi
  run "broadcast" "$PYTHON" build_today_broadcast.py "${HUB_FLAG[@]}"
  if [[ -f "$ROOT/public/data/today-broadcast.json" ]]; then
    echo "  broadcast generated_at: $(grep -m1 '"generated_at"' "$ROOT/public/data/today-broadcast.json" || true)"
  fi
  run "sync hub meta" "$PYTHON" scripts/sync_hub_meta.py "${HUB_FLAG[@]}"
  run "sync tech map" "$PYTHON" scripts/sync_tech_map.py "${HUB_FLAG[@]}"

  # Both Pages workflows run their own build after all data processing.
  local site_dir
  site_dir=$("$PYTHON" scripts/hub_site_dir.py "$HUB")
  if [[ "${CI:-}" != "true" && "$site_dir" == "public" ]]; then
    run "build static site" ./node_modules/.bin/astro build
  fi

  run "daily_update done" echo "log=${LOG}"
}

echo "papers-hub daily_update → also logging to ${LOG}"
echo ""
# Show progress on the terminal and append to the daily log.
run_daily 2>&1 | tee -a "$LOG"
exit "${PIPESTATUS[0]}"
