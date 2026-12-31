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

    def test_weekly_picks_require_agent_state_and_a_system_mechanism(self):
        cases = [
            ("Forking agent memory", "We fork agent state with copy-on-write pages.", True),
            ("An MMU for agent memory", "We protect address spaces.", True),
            ("Reclaiming memory from agent microVMs", "MGLRU guides page reclaim.", True),
            ("A database for AI agents", "Agent memory branches share an append-only log.", True),
            ("Durable continuation for AI agents", "Checkpoints recover state after process faults.", True),
            ("Long-term memory for agents", "We improve retrieval with dense embeddings.", False),
            ("GPU memory for agents", "Virtual memory for model weights.", False),
            ("Training language agents", "We resume training from model checkpoints.", False),
            ("Training agent memory", "We resume training from model checkpoints.", False),
            ("Page reclaim in Linux", "We measure MGLRU on idle hosts.", False),
        ]
        for title, abstract, expected in cases:
            with self.subTest(title=title):
                paper = dict(title=title, abstract=abstract, arxiv_id="2612.12345",
                             authors=["A. Author"], published="2026-12-27T00:00:00Z")
                records = {}
                merge(records, [paper], date(2026, 12, 30))
                match = records.get(paper["arxiv_id"], {}).get("systems")
                self.assertEqual(bool(match), expected)
                if expected:
                    self.assertTrue(match["mechanism"])
                    self.assertTrue(match["evidence"])

    def test_weekly_match_survives_sparse_revision_and_uses_local_first_submission(self):
        paper = dict(title="Agent memory", abstract="We isolate state using an MMU.",
                     arxiv_id="2612.12345v1", authors=["A. Author"], published="2026-12-31T16:00:00Z")
        revision = dict(paper, arxiv_id="2612.12345v2", updated="2027-01-06T00:00:00Z")
        del revision["abstract"]
        records = {}
        merge(records, [paper, revision], date(2027, 1, 7))
        self.assertEqual(list(records), ["2612.12345"])
        row = records["2612.12345"]
        self.assertEqual(row["submitted"], "2026-12-31")
        self.assertEqual(row["systems"]["date"], "2027-01-01")

    @patch("build_agent_memory.fetch_page", return_value=([{"id": "one"}], 1))
    def test_refresh_queries_titles_and_abstracts_by_submission_date(self, fetch_page):
        list(fetch(date(2026, 12, 20), date(2026, 12, 30)))
        query = fetch_page.call_args.args[1]
        self.assertIn("ti:memory", query)
        self.assertIn('abs:"agent memory"', query)
        self.assertIn("submittedDate:[202612200000 TO 202612302359]", query)

    @patch("build_agent_memory.fetch_page", side_effect=[([{"id": "one"}], 2), ([], 0)])
    def test_partial_refresh_does_not_succeed(self, fetch_page):
        with self.assertRaises(RuntimeError):
            list(fetch(date(2023, 1, 1), date(2026, 12, 22)))
        self.assertEqual(fetch_page.call_args.args[2], 1)
