import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { memoryIndex } from "../src/lib/agent-memory.js";
import { searchTerms, searchText } from "../src/lib/memory-search.js";

test("quarter counts include empty periods and count each paper once, including curated additions", () => {
  const picks = [
    { id: "2301.00001", title: "Memory", submitted: "2023-01-01", reason: "Selected" },
    { id: "2401.00001", title: "Systems", submitted: "2024-01-01", reason: "Selected" },
  ];
  const { rows, quarters, years } = memoryIndex({
    as_of: "2024-04-05",
    papers: [
      { ...picks[0], id: "2301.00001v2" },
      { title: "Newer", id: "2404.00001", submitted: "2024-04-05" },
      { title: "Shared memory", id: "2312.00001", submitted: "2023-12-31" },
      { title: "Too early", id: "2212.00001", submitted: "2022-12-31" },
      { title: "Future", id: "2404.00002", submitted: "2024-04-06" },
    ],
  }, picks);
  assert.deepEqual(rows.map(row => row.title), ["Memory", "Systems", "Shared memory", "Newer"]);
  assert.deepEqual(quarters.map(q => q.count), [1, 0, 0, 1, 1, 1]);
  assert.deepEqual(years.map(y => [y.year, y.count, y.span]), [[2023, 2, 4], [2024, 2, 2]]);
});

test("weekly picks span seven local dates, preserve editorial notes and never reannounce revisions", () => {
  const paper = (id, submitted, date) => ({
    id, title: "Agent memory", submitted,
    systems: { date, mechanism: "Page reclaim", score: 5, evidence: ["MGLRU"] },
  });
  const curated = { id: "2612.10001", submitted: "2026-12-28", title: "Curated", reason: "Why it matters" };
  const papers = [
    paper("2612.10000", "2026-12-27", "2026-12-28"),
    paper("2612.10001v2", "2026-12-28", "2026-12-29"),
    paper("2612.10001v1", "2026-12-28", "2026-12-29"),
    paper("2701.10002", "2027-01-04", "2027-01-04"),
    paper("2701.10003", "2027-01-04", "2027-01-05"),
    { id: "2701.10004", title: "Shared memory", submitted: "2027-01-03" },
  ];
  const { weekly, rows } = memoryIndex({ as_of: "2027-01-04", papers }, [curated]);
  assert.equal(weekly.start, "2026-12-29");
  assert.equal(weekly.end, "2027-01-04");
  assert.deepEqual(weekly.items.map(p => p.id), ["2701.10002", curated.id]);
  assert.match(weekly.items[0].reason, /MGLRU/);
  assert.equal(weekly.items[1].reason, curated.reason);
  assert.equal(rows.length, 5);
  assert.ok(rows.every(row => !("systems" in row)));
  assert.deepEqual(memoryIndex({ as_of: "2027-01-12", papers }, [curated]).weekly.items, []);
});

test("the single page includes the same papers in the trend, search index and initial recommendations", () => {
  const { rows, years, quarters, weekly } = memoryIndex();
  const home = readFileSync("dist/index.html", "utf8");
  const page = readFileSync("dist/agent-memory.html", "utf8");
  assert.match(home, /href="agent-memory.html">Agent memory<\/a>/);
  assert.doesNotMatch(home, /topic=agent-memory|id="memory-data"/);
  assert.doesNotMatch(page, /topic=agent-memory/);
  assert.match(page, /href="agent-memory.html" aria-current="page"/);
  const data = JSON.parse(page.match(/<script id="memory-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(data.map(r => r.id), rows.map(r => r.id));
  assert.equal(new Set(data.map(r => r.id)).size, rows.length);
  assert.equal(quarters.reduce((n, q) => n + q.count, 0), rows.length);
  for (const { year, count } of years) {
    assert.equal(data.filter(p => p.submitted.startsWith(String(year))).length, count);
  }
  const weeklyList = page.match(/<ol [^>]*id="weekly-list"[^>]*>.*?<\/ol>/s)[0];
  const ids = [...weeklyList.matchAll(/data-id="([\d.]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids, weekly.items.map(p => p.id));
  for (const id of ids) {
    assert.ok(weeklyList.includes('href="https://arxiv.org/pdf/' + id + '"'));
    assert.ok(data.some(p => p.id === id));
  }
  const archive = page.match(/<ol id="memory-list".*?<\/ol>/s)[0];
  const first = [...archive.matchAll(/class="memory-title" href="https:\/\/arxiv.org\/abs\/([\d.]+)"/g)];
  assert.deepEqual(first.slice(0, 3).map(m => m[1]), ["2605.15156", "2609.01818", "2610.28093"]);
  assert.ok(first.length <= 40);
  for (const row of data) {
    assert.match(row.id, /^\d{4}\.\d{4,5}$/);
    assert.ok(row.authors.length && row.title);
    assert.equal(new Date(row.submitted).toISOString().slice(0, 10), row.submitted);
  }
});

test("system terms and arXiv IDs are searchable across titles, tags, notes and authors", () => {
  const { rows } = memoryIndex();
  const matches = (paper, query) => searchTerms(query).every(term => searchText(paper).includes(term));
  assert.ok(matches(rows[0], "2605.15156"));
  assert.ok(matches(rows[0], "solar lezama"));
  assert.ok(matches(rows[1], "fork copy on write"));
  assert.ok(matches(rows[2], "MMU"));
  assert.ok(!matches({ title: "Community memory", authors: [] }, "MMU"));
});
