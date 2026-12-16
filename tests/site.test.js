// Run against the deployment artifact, not the source tree.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";

const file = path => readFileSync("dist/" + path, "utf8");
const snapshot = name => JSON.parse(file("data/" + name + ".json"));

test("home serves papers and links in HTML without requesting data or remote fonts", () => {
  const html = file("index.html");
  assert.doesNotMatch(html, /fonts\.google|\bfetch\s*\(|\bno-store\b|Loading\.\.\./);
  const news = snapshot("today-broadcast");
  if (news.all_picks?.length && snapshot("hub").sections?.broadcast?.enabled !== false) {
    assert.ok(html.includes('id="broadcast-list"'));
    assert.ok(html.includes(news.all_picks[0].abs_url));
  }
  const assets = new Set(Array.from(html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:href|src)="([^"]+)"/g), m => m[1]));
  let bytes = gzipSync(html).length;
  for (const asset of assets) {
    assert.doesNotMatch(asset, /\.json|^https?:/);
    bytes += gzipSync(file(asset.split("?")[0])).length;
  }
  // Leave headroom for longer arXiv weeks. The former page used ~865 KiB.
  assert.ok(bytes < 128 * 1024, "Homepage resources exceed 128 KiB gzip (" + bytes + " bytes)");
});

test("internal links and stylesheets work on a project subpath", () => {
  for (const name of readdirSync("dist").filter(n => n.endsWith(".html"))) {
    const html = file(name);
    assert.doesNotMatch(html, /fonts\.google/);
    for (const [, url] of html.matchAll(/\b(?:href|src|action)="([^"]+)"/g)) {
      if (/^(?:https?:|mailto:|#)/.test(url)) continue;
      assert.ok(!url.startsWith("/") && existsSync("dist/" + url.split(/[?#]/)[0]), name + " → " + url);
    }
  }
});

test("the archive links to every edition with a valid snapshot", () => {
  const html = file("proceedings.html");
  const { conferences } = snapshot("conferences");
  for (const { id } of conferences) {
    assert.ok(html.includes('href="conference.html?id=' + encodeURIComponent(id) + '"'), id);
    assert.ok(existsSync("dist/data/" + id + ".json"), id);
  }
});

test("the active calendar and its archives retain their respective official links", () => {
  const timeline = snapshot("conference-timeline");
  const readYear = suffix => JSON.parse(readFileSync("hubs/os-kernel/conference_timeline" + suffix + ".json", "utf8"));
  const source = readYear("");
  const calendar = file("index.html").match(/<section id="timeline-section"[\s\S]*?<\/section>/)?.[0];
  assert.ok(calendar);
  assert.equal(timeline.year, source.year);
  assert.equal(snapshot("hub").timeline_year, timeline.year);
  assert.deepEqual(timeline.archives.map(a => a.year), source.archive_years);
  assert.ok(calendar.includes('id="year-' + timeline.year + '" checked'));
  for (const { year, events } of [timeline, ...timeline.archives]) {
    const expected = year === source.year ? source : readYear("_" + year);
    const panel = calendar.split('id="calendar-' + year + '"')[1].split("</ol>")[0];
    const anchors = [...panel.matchAll(/<li[^>]*>\s*<a href="([^"]+)" target="_blank" rel="noopener noreferrer"[^>]*>[\s\S]*?<strong>([^<]+)<\/strong>/g)];
    const byName = new Map(expected.events.map(e => [e.short_name, e.official_url]));
    assert.equal(events.length, byName.size);
    for (const [, href, name] of anchors) {
      const url = new URL(href);
      assert.equal(url.protocol, "https:");
      assert.doesNotMatch(url.hostname, /(^|\.)dblp\.org$/);
      assert.equal(href, byName.get(name), year + " " + name);
      byName.delete(name);
    }
    assert.equal(byName.size, 0);
    const archived = events.every(e => e.status === "past");
    const ordered = archived ? events.toReversed() : events;
    assert.deepEqual(anchors.map(a => a[2]), ordered.map(e => e.short_name));
    if (year === 2026) {
      assert.equal(anchors.length, 9);
      assert.ok(anchors.some(([, href, name]) =>
        name === "ACM SIGOPS ATC" && href === "https://atc.sigops.org/2026/"));
      if (archived && events.some(e => e.in_dblp)) assert.match(panel, /href="proceedings\.html\?year=2026"/);
    }
  }
});

test("2027 covers all four areas without borrowing earlier proceedings or inventing meeting dates", () => {
  const timeline = snapshot("conference-timeline");
  const calendar = [timeline, ...timeline.archives].find(c => c.year === 2027);
  assert.ok(calendar);
  const { events, areas } = calendar;
  assert.equal(events.length, 12);
  assert.deepEqual(areas.map(area => events.filter(e => e.area === area).map(e => e.slug).sort()), [
    ["atc", "eurosys", "fast", "osdi", "sosp"],
    ["asplos", "isca", "mlsys"],
    ["nsdi", "uss"],
    ["aaai", "neurips"],
  ]);
  const { conferences } = snapshot("conferences");
  const byId = new Map(conferences.map(c => [c.id, c]));
  for (const event of events) {
    if (event.conference_id) assert.equal(byId.get(event.conference_id)?.year, 2027);
    if (!event.event_start) {
      assert.equal(event.status, "tba");
      assert.equal(event.event_end, null);
      assert.ok(file("index.html").includes("Date TBA"));
    }
  }
  assert.ok(events.filter(e => e.event_start).length >= 11);
  assert.ok(events.some(e => e.short_name === "ACM SIGOPS ATC" && e.official_url === "https://atc.sigops.org/2027/"));
});

test("area previews and continuations cover every record, including custom topics", () => {
  for (const [mode, name] of [["published", "top-published"], ["arxiv", "top-monthly"]]) {
    for (const cat of snapshot(name).categories) {
      const source = cat.all_picks?.length ? cat.all_picks : cat.picks;
      const part = snapshot("picks/" + mode + "/" + cat.id);
      const rest = part.more ? snapshot("picks/" + mode + "/" + part.more) : [];
      const rows = [...part.picks, ...rest].sort((a,b) => a.rank - b.rank);
      assert.deepEqual(rows.map(p => p.title), source.map(p => p.title), mode + "/" + cat.id);
    }
  }
});

test("the compact index preserves title-first search, year ordering and result counts", async () => {
  const { decodeIndex, searchPapers } = await import("../public/search-engine.js");
  const index = decodeIndex(snapshot("search.min"));
  const { papers } = snapshot("search-index");
  assert.equal(index.entries.length, papers.length);
  for (const query of ["eBPF", "LLM serving", "memory", "virtualization", "CXL", "zzzzzzzzzz"]) {
    const matches = text => (text || "").toLowerCase().includes(query.toLowerCase());
    const expected = papers.filter(p => matches(p.title) || matches(p.abstract))
      .sort((a,b) => Number(matches(b.title)) - Number(matches(a.title)) ||
        Number(b.year) - Number(a.year) || a.title.localeCompare(b.title));
    const { results, total } = searchPapers(index, query);
    assert.equal(total, expected.length);
    assert.deepEqual(results.map(r => r.paper.title), expected.slice(0, 200).map(p => p.title));
    for (const { paper, abstractHit } of results) {
      assert.equal(abstractHit, !matches(paper.title));
    }
  }
});
