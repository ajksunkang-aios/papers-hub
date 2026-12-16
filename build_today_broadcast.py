#!/usr/bin/env python3
"""
Select arXiv papers from the last seven calendar days in UTC+8.

Uses the same area keyword scoring as top picks (title + abstract via categories.json).
Reads arxiv-recent.json and writes today-broadcast.json and today-broadcast-data.js.
"""

from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path

from core.hub_config import Hub, add_hub_argument, load_hub
from core.picks_scoring import AreaPickScoring
from crawl_arxiv_recent import passes_top_arxiv_gate, set_active_hub

TZ_UTC8 = timezone(timedelta(hours=8))
LIMIT = 3
RECENT_LOOKBACK_DAYS = 7
_AREA_SCORING: AreaPickScoring | None = None


def configure_hub(hub: Hub) -> None:
    global LIMIT, RECENT_LOOKBACK_DAYS, _AREA_SCORING
    broadcast = hub.broadcast_policy
    LIMIT = int(broadcast.get("limit", LIMIT))
    RECENT_LOOKBACK_DAYS = int(broadcast.get("lookback_days", RECENT_LOOKBACK_DAYS))
    _AREA_SCORING = AreaPickScoring.from_hub(hub)
    set_active_hub(hub)


def scoring() -> AreaPickScoring:
    if _AREA_SCORING is None:
        raise RuntimeError("configure_hub() must be called first")
    return _AREA_SCORING


@dataclass
class BroadcastPick:
    rank: int
    title: str
    authors: list[str]
    score: int
    abstract: str = ""
    matched_tags: list[str] = field(default_factory=list)
    category_id: str | None = None
    category_label: str | None = None
    published: str = ""
    abs_url: str = ""
    pdf_url: str = ""
    source_feed: str = ""
    arxiv_id: str = ""


def parse_utc_date(iso_ts: str) -> datetime | None:
    if not iso_ts:
        return None
    try:
        return datetime.fromisoformat(iso_ts.replace("Z", "+00:00"))
    except ValueError:
        return None


def score_broadcast_paper(paper: dict) -> tuple[int, list[str], str | None, str | None]:
    """Same metrics as top picks: keyword score on title + abstract (+ feed id)."""
    return scoring().score_paper(paper)


def qualifies_for_broadcast(paper: dict, score: int) -> bool:
    if score < scoring().min_score:
        return False
    return passes_top_arxiv_gate(paper)


def load_scored_pool(path: Path) -> list[tuple[dict, int, list[str], str | None, str | None, datetime]]:
    if not path.is_file():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    pool: list[tuple[dict, int, list[str], str | None, str | None, datetime]] = []
    for paper in data.get("papers", []):
        dt = parse_utc_date(paper.get("published", ""))
        if dt is None:
            continue
        score, tags, cat_id, cat_label = score_broadcast_paper(paper)
        if not qualifies_for_broadcast(paper, score):
            continue
        pool.append((paper, score, tags, cat_id, cat_label, dt))
    return pool


def pick_recent_window(
    pool: list[tuple[dict, int, list[str], str | None, str | None, datetime]],
    today: datetime,
    *,
    limit: int,
) -> tuple[
    list[tuple[dict, int, list[str], str | None, str | None, datetime]],
    list[tuple[dict, int, list[str], str | None, str | None, datetime]],
    datetime,
]:
    """The preview is a slice of the full window, regardless of how busy today is."""
    today = paper_local_date(today).replace(hour=0, minute=0, second=0, microsecond=0)
    window_start = today - timedelta(days=RECENT_LOOKBACK_DAYS - 1)
    window_end = today + timedelta(days=1)
    items = [item for item in pool if window_start <= paper_local_date(item[5]) < window_end]
    papers = dedupe_pool_items(items)
    papers.sort(key=lambda item: (paper_local_date(item[5]), item[1]), reverse=True)
    return papers[:limit], papers, window_start


def paper_local_date(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(TZ_UTC8)


def dedupe_pool_items(
    items: list[tuple[dict, int, list[str], str | None, str | None, datetime]],
) -> list[tuple[dict, int, list[str], str | None, str | None, datetime]]:
    """An arXiv revision keeps the original publication date. Show its latest version once."""
    latest = {}
    for index, item in enumerate(items):
        arxiv_id = item[0].get("arxiv_id") or ""
        match = re.search(r"v(\d+)$", arxiv_id)
        # Distinct rows without an ID must not collapse into a single paper.
        key = arxiv_id[:match.start()] if match else (arxiv_id or index)
        version = int(match.group(1)) if match else 0
        if key not in latest or version > latest[key][0]:
            latest[key] = (version, item)
    return [item for _, item in latest.values()]


def build_broadcast(hub: Hub, now: datetime, source: Path) -> dict:
    configure_hub(hub)
    now = paper_local_date(now)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    pool = load_scored_pool(source)
    preview_items, all_in_window, window_start = pick_recent_window(pool, today, limit=LIMIT)
    start_format = "%b %d, %Y" if window_start.year != today.year else "%b %d"
    date_label = f"{window_start.strftime(start_format)}–{today.strftime('%b %d, %Y')} (UTC+8)"
    pool_note = "" if all_in_window else f"No qualifying arXiv papers for {date_label}."

    def to_pick(
        rank: int,
        paper: dict,
        score: int,
        tags: list[str],
        cat_id: str | None,
        cat_label: str | None,
    ) -> BroadcastPick:
        return BroadcastPick(
            rank=rank,
            title=paper["title"],
            authors=paper.get("authors", [])[:4],
            abstract=(paper.get("abstract") or "").strip(),
            score=score,
            matched_tags=tags,
            category_id=cat_id,
            category_label=cat_label,
            published=paper.get("published", ""),
            abs_url=paper.get("abs_url", ""),
            pdf_url=paper.get("pdf_url", ""),
            source_feed=paper.get("source_feed", ""),
            arxiv_id=paper.get("arxiv_id", ""),
        )

    all_picks = [
        to_pick(rank, paper, score, tags, cat_id, cat_label)
        for rank, (paper, score, tags, cat_id, cat_label, _dt) in enumerate(all_in_window, start=1)
    ]

    picks = all_picks[:len(preview_items)]
    default_note = (
        f"Top {LIMIT} arXiv papers from the last {RECENT_LOOKBACK_DAYS} days (UTC+8), "
        "ranked by area keyword score on title and abstract (same as Top picks by area)."
    )
    return {
        "generated_at": now.isoformat(),
        "date_label": date_label,
        "window_start_utc8": window_start.date().isoformat(),
        "window_end_utc8": today.date().isoformat(),
        "pool_note": pool_note,
        "scoring": "area-keywords-title-abstract",
        "min_score": scoring().min_score,
        "note": hub.broadcast_policy.get("note", default_note),
        "preview_limit": LIMIT,
        "count": len(picks),
        "total_count": len(all_picks),
        "picks": [asdict(p) for p in picks],
        "all_picks": [asdict(p) for p in all_picks],
    }


def main() -> int:
    import argparse

    parser = argparse.ArgumentParser(description="Build recent arXiv broadcast picks.")
    add_hub_argument(parser)
    args = parser.parse_args()
    hub = load_hub(args.hub)
    payload = build_broadcast(hub, datetime.now(TZ_UTC8), hub.web_data / "arxiv-recent.json")
    out_json = hub.web_data / "today-broadcast.json"
    out_js = hub.site_dir / "today-broadcast-data.js"
    out_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    out_js.write_text(
        "export const todayBroadcast = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )

    print(f"Recent broadcast {payload['date_label']}: {payload['count']} shown / {payload['total_count']} in window")
    for p in payload["picks"]:
        print(f"  #{p['rank']} ({p['score']}) [{p['category_label']}] {p['title'][:55]}")
    if payload["pool_note"]:
        print(f"  note: {payload['pool_note']}")
    print(f"Wrote {out_json}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
