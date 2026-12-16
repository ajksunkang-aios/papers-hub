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

test("the calendar links directly to each edition's official site, including indexed venues", () => {
  const { year, events } = snapshot("conference-timeline");
  const source = JSON.parse(readFileSync("hubs/os-kernel/conference_timeline.json", "utf8"));
  const calendar = file("index.html").match(/<section id="timeline-section"[\s\S]*?<\/section>/)?.[0];
  assert.ok(calendar);
  assert.equal(year, source.year);
  assert.equal(events.length, source.events.length);
  const anchors = [...calendar.matchAll(/<a href="([^"]+)"[^>]*>[\s\S]*?<strong>([^<]+)<\/strong>/g)];
  assert.equal(anchors.length, events.length);
  const expected = new Map(source.events.map(e => [e.short_name, e.official_url]));
  for (const [, href, name] of anchors) {
    const url = new URL(href);
    assert.equal(url.protocol, "https:");
    assert.doesNotMatch(url.hostname, /(^|\.)dblp\.org$/);
    assert.equal(href, expected.get(name), name);
    expected.delete(name);
  }
  assert.equal(expected.size, 0);
  if (year === 2026) {
    assert.equal(anchors.length, 9);
    assert.ok(anchors.some(([, href, name]) =>
      name === "ACM SIGOPS ATC" && href === "https://atc.sigops.org/2026/"));
  }
  if (events.every(e => e.status === "past")) {
    assert.doesNotMatch(calendar, /id="calendar-more"/);
    assert.deepEqual(anchors.map(a => a[2]), events.toReversed().map(e => e.short_name));
  }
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
