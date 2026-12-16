"""The homepage uses one UTC+8 range for its preview, topics, and date label."""

import json
import unittest
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory

from build_today_broadcast import build_broadcast
from core.hub_config import load_hub


def paper(arxiv_id, published):
    return {
        "arxiv_id": arxiv_id,
        "title": "LLM serving with KV cache",
        "source_feed": "cs.OS",
        "published": published,
    }


class BroadcastTests(unittest.TestCase):
    def setUp(self):
        self.hub = load_hub("os-kernel")
        self.now = datetime(2026, 12, 16, 15, 59, 59, tzinfo=timezone.utc)

    def broadcast(self, papers):
        with TemporaryDirectory() as temp:
            source = Path(temp) / "arxiv-recent.json"
            source.write_text(json.dumps({"papers": papers}), encoding="utf-8")
            return build_broadcast(self.hub, self.now, source)

    def test_busy_preview_does_not_shorten_the_week(self):
        result = self.broadcast([
            paper("old", "2026-12-09T15:59:59Z"),
            paper("first", "2026-12-09T16:00:00Z"),
            paper("a", "2026-12-16T03:00:00Z"),
            paper("b", "2026-12-16T04:00:00Z"),
            paper("last", "2026-12-16T15:59:59Z"),
            paper("outside", "2026-12-16T16:00:00Z"),
        ])
        self.assertEqual(result["window_start_utc8"], "2026-12-10")
        self.assertEqual(result["window_end_utc8"], "2026-12-16")
        self.assertEqual(result["date_label"], "Dec 10–Dec 16, 2026 (UTC+8)")
        self.assertEqual(result["picks"], result["all_picks"][:3])
        self.assertEqual([p["arxiv_id"] for p in result["all_picks"]], ["last", "b", "a", "first"])
        self.assertEqual({p["category_id"] for p in result["all_picks"]}, {"llm-serving"})

    def test_versions_count_once_and_keep_the_latest_revision(self):
        result = self.broadcast([
            paper(arxiv_id, "2026-12-15T00:00:00Z")
            for arxiv_id in ("2612.00100v1", "2612.00100v10", "2612.00100v2", "2612.00100", "2612.00200v1")
        ])
        self.assertEqual(result["total_count"], 2)
        self.assertEqual([p["arxiv_id"] for p in result["all_picks"]], ["2612.00100v10", "2612.00200v1"])
        self.assertEqual([p["rank"] for p in result["picks"]], [1, 2])

    def test_empty_week_still_reports_the_full_local_range(self):
        self.now = datetime(2026, 12, 31, 16, tzinfo=timezone.utc)
        result = self.broadcast([paper("old", "2026-11-30T16:00:00Z"), paper("bad", "invalid")])
        self.assertEqual(result["window_start_utc8"], "2026-12-26")
        self.assertEqual(result["window_end_utc8"], "2027-01-01")
        self.assertEqual(result["date_label"], "Dec 26, 2026–Jan 01, 2027 (UTC+8)")
        self.assertIn(result["date_label"], result["pool_note"])
        self.assertEqual(result["picks"], [])
        self.assertEqual(result["all_picks"], [])
        self.assertEqual(result["count"], result["total_count"])
        self.assertEqual(result["total_count"], 0)
