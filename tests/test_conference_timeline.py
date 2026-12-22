"""Calendar rules independent of the machine's clock and the local dblp snapshot."""

import unittest
from datetime import date

from build_conference_timeline import build_year


def event(slug, start, end):
    return {
        "slug": slug,
        "short_name": slug.upper(),
        "official_url": "https://example.org/" + slug,
        "event_start": start,
        "event_end": end,
    }


class CalendarTests(unittest.TestCase):
    def setUp(self):
        self.today = date(2027, 2, 23)
        self.source = {"year": 2027, "events": [
            event("pending", None, None),
            event("fast", "2027-02-23", "2027-02-25"),
            event("aaai", "2027-02-16", "2027-02-23"),
        ]}

    def test_boundaries_and_undated_events(self):
        for day, expected in [
            (15, ["upcoming", "upcoming", "tba"]),
            (23, ["in_progress", "in_progress", "tba"]),
            (26, ["past", "past", "tba"]),
        ]:
            events = build_year(self.source, [], self.today.replace(day=day))["events"]
            self.assertEqual([e["slug"] for e in events], ["aaai", "fast", "pending"])
            self.assertEqual([e["status"] for e in events], expected)

    def test_announced_opening_date_is_not_a_one_day_meeting(self):
        self.source["events"].append(event("opening", "2027-02-20", None))
        for day, expected in [(19, "upcoming"), (20, "in_progress"), (21, "end_tba")]:
            with self.subTest(day=day):
                rows = build_year(self.source, [], self.today.replace(day=day))["events"]
                self.assertEqual([e["slug"] for e in rows], ["aaai", "opening", "fast", "pending"])
                self.assertIsNone(rows[1]["event_end"])
                self.assertEqual(rows[1]["status"], expected)

    def test_only_same_year_proceedings_are_linked(self):
        conferences = [
            {"id": "fast-2026", "year": 2026, "paper_count": 44},
            {"id": "aaai-2027", "year": 2027, "paper_count": 1},
        ]
        aaai, fast, pending = build_year(self.source, conferences, self.today)["events"]
        self.assertEqual(aaai["conference_id"], "aaai-2027")
        self.assertEqual(aaai["official_url"], "https://example.org/aaai")
        self.assertIsNone(fast["conference_id"])
        self.assertIsNone(fast["paper_count"])
        self.assertFalse(pending["in_dblp"])

    def test_bad_schedules_are_rejected(self):
        for start, end in [(None, "2027-01-01"), ("2027-02-01", "2027-01-01"), ("2026-01-01", "2026-01-02")]:
            with self.subTest(start=start, end=end), self.assertRaises(ValueError):
                build_year({"year": 2027, "events": [event("test", start, end)]}, [], self.today)

    def test_area_assignments_cover_each_conference_once(self):
        for areas in [{"A": ["fast"]}, {"A": ["fast", "aaai"], "B": ["pending", "fast"]}]:
            with self.subTest(areas=areas), self.assertRaises(ValueError):
                build_year({**self.source, "areas": areas}, [], self.today)
