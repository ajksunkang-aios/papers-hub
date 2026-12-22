import unittest
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from build_agent_memory import fetch, merge, relevant
from parse_dblp_xml import write_website


class AgentMemoryTest(unittest.TestCase):
    def test_dblp_cleanup_preserves_memory_snapshot(self):
        with TemporaryDirectory() as directory:
            data = Path(directory)
            snapshot = data / "agent-memory.json"
            snapshot.write_text('{"papers":[]}')
            stale = data / "osdi-2000.json"
            stale.touch()
            write_website({}, {}, web_data=data)
            self.assertEqual(snapshot.read_text(), '{"papers":[]}')
            self.assertFalse(stale.exists())

    def test_topics_and_revision_overlap(self):
        paper = {
            "title": "Memory for LLM agents", "arxiv_id": "2312.12345v1",
            "authors": ["A. Author"], "published": "2023-12-31T23:59:00Z",
        }
        revised = dict(paper, arxiv_id="2312.12345v2", updated="2024-02-01T00:00:00Z")
        records = {}
        merge(records, [paper, revised], date(2024, 2, 1))
        self.assertEqual(list(records), ["2312.12345"])
        self.assertEqual(records["2312.12345"]["submitted"], "2023-12-31")

    def test_history_matches_and_unrelated_system_memory(self):
        self.assertTrue(relevant({"title": "Shared memory", "abstract": "An agent memory system"}))
        self.assertTrue(relevant({"title": "Privacy of agentic memories"}))
        self.assertFalse(relevant({"title": "GPU memory for LLM agents"}))
        self.assertFalse(relevant({"title": "Memory bandwidth on NUMA systems"}))

    @patch("build_agent_memory.fetch_page", side_effect=[([{"id": "one"}], 2), ([], 0)])
    def test_partial_refresh_does_not_succeed(self, fetch_page):
        with self.assertRaises(RuntimeError):
            list(fetch(date(2023, 1, 1), date(2026, 12, 22)))
        self.assertEqual(fetch_page.call_args.args[2], 1)
