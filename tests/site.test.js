// Run against the deployment artifact, not the source tree.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dblpSeries, dblpVolumes } from "../public/dblp.js";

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
    // A preloaded font is binary. Counting decoded text distorts its cost.
    bytes += gzipSync(readFileSync("dist/" + asset.split("?")[0])).length;
  }
  // Leave headroom for longer arXiv weeks. The former page used ~865 KiB.
  assert.ok(bytes < 128 * 1024, "Homepage resources exceed 128 KiB gzip (" + bytes + " bytes)");
});

test("the library introduces the site in both languages and leaves search in navigation", () => {
  const home = file("index.html");
  const intro = home.match(/<header class="library"[^>]*>[\s\S]*?<\/header>/)?.[0];
  const { lede, lede_zh } = snapshot("hub");
  assert.ok(intro && lede && lede_zh);
  assert.equal(intro.match(/<p lang="en"[^>]*>([^<]+)<\/p>/)?.[1], lede);
  assert.equal(intro.match(/<p lang="zh-Hans"[^>]*>([^<]+)<\/p>/)?.[1], lede_zh);
  assert.doesNotMatch(intro, /<form|<input|Quick searches|search\.html/);
  assert.match(home, /<nav\b[^>]*>[\s\S]*?href="search\.html">Search<\/a>/);
});

test("the UI preloads one local variable font and ships its license", () => {
  const html = file("index.html");
  const fonts = [...html.matchAll(/<link [^>]*as="font"[^>]*>/g)];
  assert.equal(fonts.length, 1);
  const [tag] = fonts[0];
  const href = tag.match(/href="([^"]+)"/)[1];
  assert.match(tag, /crossorigin="anonymous"/);
  assert.ok(html.includes('url("' + href + '")'));
  assert.equal(readFileSync("dist/" + href).toString("ascii", 0, 4), "wOF2");
  assert.match(file("fonts/ibm-plex-sans-OFL.txt"), /SIL Open Font License/i);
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

test("weekly papers are grouped once per area and ordered by publication date", () => {
  const news = snapshot("today-broadcast");
  const html = file("index.html");
  const feed = html.match(/<section class="paper-feed"[\s\S]*?<\/section>/)?.[0];
  if (!snapshot("hub").sections.broadcast.enabled) return;
  assert.match(feed, /Weekly update/);
  assert.equal(Date.parse(news.window_end_utc8) - Date.parse(news.window_start_utc8), 6 * 86400000);
  const topics = Map.groupBy(news.all_picks, p => p.category_id || "other");
  const groups = [...feed.matchAll(/<div class="feed-group" data-topic="([^"]+)">([\s\S]*?)<\/ol>/g)];
  assert.equal(groups.length, topics.size);
  for (const [, topic, group] of groups) {
    const rows = topics.get(topic).toSorted((a,b) => b.published.localeCompare(a.published));
    const links = [...group.matchAll(/<a class="paper-title" href="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(links, rows.map(row => row.abs_url));
    assert.equal((group.match(/<summary /g) || []).length, rows.length);
    topics.delete(topic);
  }
  assert.equal(topics.size, 0);
});

test("proceedings menus, archive years and search all open dblp directly", () => {
  const archive = file("proceedings.html");
  const home = file("index.html");
  const menu = home.match(/<details[^>]*class="nav-proceedings"[\s\S]*?<\/details>/)?.[0];
  const sidebar = home.match(/<section id="proceedings"[\s\S]*?<\/section>/)?.[0];
  const directory = snapshot("hub").proceedings;
  assert.ok(directory.some(v => v.slug === "mlsys"));
  assert.ok(!directory.some(v => v.slug === "icse"));
  for (const part of [menu, sidebar, archive.match(/<main[\s\S]*?<\/main>/)?.[0]]) {
    assert.ok(part);
    assert.doesNotMatch(part, /icse|conference\.html|proceedings\.html/i);
    for (const { slug } of directory) assert.ok(part.includes('href="' + dblpSeries(slug) + '"'), slug);
    for (const [tag, url] of part.matchAll(/<a [^>]*href="([^"]+)"[^>]*>/g)) {
      assert.match(url, /^https:\/\/dblp\.org\/db\/conf\//);
      assert.match(tag, /target="_blank"/);
      assert.match(tag, /noopener/);
    }
  }
  for (const { id, year } of snapshot("conferences").conferences) {
    assert.ok(existsSync("dist/data/" + id + ".json"), id);
    const slug = id.replace(/-\d{4}$/, "");
    if (!directory.some(v => v.slug === slug)) continue;
    for (const { url } of dblpVolumes(slug, year)) assert.ok(archive.includes('href="' + url + '"'), id);
  }
  for (let year = 2019; year <= 2025; year++) assert.ok(archive.includes("mlsys/mlsys" + year + ".html"));
  for (const group of snapshot("search.min").groups) {
    if (group.source !== "dblp") continue;
    if (group.venue.startsWith("ICSE")) assert.equal(group.href, "");
    else assert.match(group.href, /^https:\/\/dblp\.org\/db\/conf\//);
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
    const controls = panel.match(/<div class="calendar-controls">([\s\S]*?)<\/div>/)?.[1];
    assert.ok(controls, String(year));
    assert.match(controls, /<select[^>]*>[\s\S]*?All areas[\s\S]*?<\/select>[\s\S]*?class="calendar-summary"/);
    assert.ok(controls.includes(events.length + " conferences"));
    assert.doesNotMatch(controls, /calendar-papers|completed/);
    assert.ok(events.every(event => event.area && controls.includes(event.area.replaceAll("&", "&amp;"))));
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
      if (archived) {
        assert.ok(panel.includes("2026 papers"));
        assert.ok(panel.includes("dblp.org/db/conf/osdi/osdi2026.html"));
        assert.ok(panel.includes("dblp.org/db/conf/asplos/asplos2026-2.html"));
      }
    }
  }
});

test("2027 covers all four areas without borrowing earlier proceedings or inventing meeting dates", () => {
  const timeline = snapshot("conference-timeline");
  const calendar = [timeline, ...timeline.archives].find(c => c.year === 2027);
  assert.ok(calendar);
  const { events, areas } = calendar;
  assert.equal(events.length, 14);
  assert.deepEqual(areas.map(area => events.filter(e => e.area === area).map(e => e.slug).sort()), [
    ["atc", "eurosys", "fast", "osdi", "sosp"],
    ["asplos", "hpca", "isca", "micro", "mlsys"],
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
  assert.ok(events.filter(e => e.event_start).length >= 13);
  const hpca = events.find(e => e.slug === "hpca");
  const micro = events.find(e => e.slug === "micro");
  assert.deepEqual([hpca.event_start, hpca.event_end, hpca.location], ["2027-03-20", "2027-03-24", "Salt Lake City, UT"]);
  assert.deepEqual([micro.event_start, micro.location], ["2027-10-16", "Washington, DC"]);
  if (micro.event_end === null) {
    assert.ok(file("index.html").includes('<time datetime="2027-10-16">Starts Oct 16</time>'));
  }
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
