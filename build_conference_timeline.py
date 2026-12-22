#!/usr/bin/env python3
"""Build the homepage conference calendar and prior years from curated schedules."""

from __future__ import annotations

import argparse
import json
from datetime import date, datetime, timedelta, timezone
from urllib.parse import urlsplit

from core.hub_config import Hub, add_hub_argument, load_hub

TZ_UTC8 = timezone(timedelta(hours=8))


def build_year(curated: dict, conferences: list[dict], today: date) -> dict:
    year = curated["year"]
    by_slug = {
        conf.get("venue") or conf["id"].rsplit("-", 1)[0]: conf
        for conf in conferences if conf["year"] == year
    }
    areas = curated.get("areas", {})
    area_by_slug = {}
    for area, slugs in areas.items():
        for slug in slugs:
            if slug in area_by_slug:
                raise ValueError(f"{year} {slug} belongs to multiple areas")
            area_by_slug[slug] = area

    events = []
    seen = set()
    for ev in curated["events"]:
        slug = ev["slug"]
        if slug in seen:
            raise ValueError(f"Duplicate conference: {year} {slug}")
        seen.add(slug)
        official_url = ev.get("official_url", "").strip()
        url = urlsplit(official_url)
        if url.scheme != "https" or not url.hostname:
            raise ValueError(f"{year} {slug} needs an HTTPS official_url")
        start = ev["event_start"]
        end = ev.get("event_end", start)
        if start is None and end is None:
            status = "tba"
        else:
            if not start:
                raise ValueError(f"Incomplete dates for {year} {slug}")
            first = date.fromisoformat(start)
            last = date.fromisoformat(end) if end is not None else None
            if first.year != year or (last is not None and first > last):
                raise ValueError(f"Invalid dates for {year} {slug}: {start} – {end}")
            if today < first:
                status = "upcoming"
            elif last is None:
                # The organizer has announced only the opening date.
                status = "in_progress" if today == first else "end_tba"
            elif today > last:
                status = "past"
            else:
                status = "in_progress"

        conf = by_slug.get(slug)
        events.append({
            "slug": slug,
            "short_name": ev["short_name"],
            "official_url": official_url,
            "rail_label": ev.get("rail_label"),
            "area": area_by_slug.get(slug),
            "event_start": start,
            "event_end": end,
            "location": ev.get("location", ""),
            "status": status,
            "in_dblp": conf is not None,
            "conference_id": conf.get("id") if conf else None,
            "paper_count": conf.get("paper_count") if conf else None,
            "proceedings_url": (conf.get("dblp_urls") or [None])[0] if conf else None,
        })

    if areas and seen != area_by_slug.keys():
        raise ValueError(f"{year} area assignments do not match events: {seen ^ area_by_slug.keys()}")
    events.sort(key=lambda event: (event["event_start"] is None, event["event_start"]))
    return {
        "year": year,
        "range_start": curated.get("range_start", f"{year}-01-01"),
        "range_end": curated.get("range_end", f"{year}-12-31"),
        "areas": list(areas),
        "events": events,
    }


def build_timeline(hub: Hub, now: datetime) -> dict:
    manifest_path = hub.web_data / "conferences.json"
    conferences = []
    if manifest_path.is_file():
        conferences = json.loads(manifest_path.read_text(encoding="utf-8"))["conferences"]

    current = build_year(hub.timeline, conferences, now.date())
    if hub.meta.get("timeline_year", current["year"]) != current["year"]:
        raise ValueError("Set timeline_year in hub.json to the active calendar year")
    archives = []
    for year in hub.timeline.get("archive_years", []):
        path = hub.hub_dir / f"conference_timeline_{year}.json"
        source = json.loads(path.read_text(encoding="utf-8"))
        if source["year"] != year or year >= current["year"] or any(a["year"] == year for a in archives):
            raise ValueError(f"Invalid archive year in {path}")
        archives.append(build_year(source, conferences, now.date()))

    return {
        "generated_at": now.isoformat(),
        "hub_id": hub.id,
        "today": now.date().isoformat(),
        "note": "Calendar links open the official conference websites. Browse papers under Proceedings.",
        **current,
        "archives": archives,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    add_hub_argument(parser)
    args = parser.parse_args()
    hub = load_hub(args.hub)
    payload = build_timeline(hub, datetime.now(TZ_UTC8))
    data = json.dumps(payload, ensure_ascii=False, indent=2)
    hub.web_data.mkdir(parents=True, exist_ok=True)
    out_json = hub.web_data / "conference-timeline.json"
    out_json.write_text(data + "\n", encoding="utf-8")
    out_js = hub.site_dir / "conference-timeline-data.js"
    out_js.write_text(f"export const conferenceTimeline = {data};\n", encoding="utf-8")

    for calendar in [payload, *payload["archives"]]:
        print(f"Timeline {calendar['year']} ({hub.id}): {len(calendar['events'])} venues")
        for event in calendar["events"]:
            print(f"  {event['short_name']:16} {event['event_start'] or 'TBA'}  [{event['status']}]")
    print(f"Wrote {out_json}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
