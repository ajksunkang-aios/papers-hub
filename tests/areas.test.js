import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { filterPicksByYears, pickPdfUrl, renderPickRow } from "../public/picks-ui.js";
import { escapeHtml } from "../public/shared.js";

const file = path => readFileSync("dist/" + path, "utf8");
const home = file("index.html");
const sources = ["published", "arxiv"].map((mode, i) => ({
  mode, ...JSON.parse(file(i ? "data/top-monthly.json" : "data/top-published.json")),
})).filter(s => home.includes(`id="top-picks-${s.mode}"`));
const rows = cat => cat.all_picks?.length ? cat.all_picks : cat.picks;
const yearOf = pick => Number(pick.year || pick.published?.slice(0, 4));

test("the shared selector includes all regular area years, including backfilled preprints", () => {
  if (!sources.length) return;
  const dates = sources.flatMap(s => s.categories.filter(c => !c.is_custom).flatMap(c => rows(c).map(yearOf)));
  const years = [...new Set(dates.filter(Boolean))].sort((a,b) => b-a);
  const controls = home.match(/<select id="area-year"[\s\S]*?<\/select>/g);
  assert.equal(controls.length, 1);
  assert.deepEqual([...controls[0].matchAll(/value="(\d{4})"/g)].map(m => Number(m[1])), years);
  assert.ok(!home.includes("Browse by year"));
  for (const year of [null, ...years]) {
    const html = year ? file(`data/areas/${year}.html`) : home.split('id="area-results"')[1].split("</section>")[0];
    for (const { mode, categories, preview_limit = 5 } of sources) {
      const group = html.split(`data-source="${mode}"`)[1].split('data-source="')[0];
      let total = 0;
      for (const cat of categories) {
        const matching = rows(cat).filter(row => !year || yearOf(row) === year);
        const area = group.split(`<details data-area="${cat.id}"`)[1]?.split("<details data-area=")[0];
        if (cat.is_custom || !matching.length) {
          assert.equal(area, undefined, cat.id);
          continue;
        }
        total += matching.length;
        assert.ok(area.includes(`<span>${matching.length.toLocaleString("en-US")} paper`), cat.id);
        assert.ok(area.includes(`area-picks.html?mode=${mode}&amp;area=${cat.id}${year ? "&amp;years=" + year : ""}"`));
        const titles = [...area.matchAll(/class="pick-title">([^<]+)</g)].map(m => m[1]);
        assert.deepEqual(titles, matching.slice(0, preview_limit).map(row => escapeHtml(row.title)));
      }
      if (!total) assert.match(group, /Show all years/);
    }
  }
});

test("year filters preserve rank and exclude undated papers only when filtering", () => {
  const rows = [{ year: 2026 }, {}, { published: "2024-01-01" }, { year: 2025 }];
  assert.deepEqual(filterPicksByYears(rows, []), rows);
  assert.deepEqual(filterPicksByYears(rows, [2024, 2026]), [rows[0], rows[2]]);
});

test("compact paper rows link to the right content and escape imported metadata", () => {
  const doi = "10.1145/3779212.3790153";
  const acm = { title: 'A & B <test> "', venue: "ASPLOS", year: 2026, conference_id: "asplos-2026",
    paper_url: "https://doi.org/" + doi, authors: ["<script>"] };
  const html = renderPickRow(acm);
  assert.match(html, /ASPLOS 2026/);
  assert.ok(html.includes("https://dl.acm.org/doi/pdf/" + doi));
  assert.match(html, /A &amp; B &lt;test&gt; &quot;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /<details class="pick-details">/);
  assert.equal(pickPdfUrl({ ...acm, pdf_url: "https://example.org/text.pdf" }), "https://example.org/text.pdf");
  assert.equal(pickPdfUrl({ paper_url: "https://doi.org/10.1109/123" }), "");
  assert.equal(pickPdfUrl({ paper_url: "https://www.usenix.org/conference/test/presentation/test" }), "");
  assert.doesNotMatch(renderPickRow({ title: "unsafe", pdf_url: "javascript:foo", paper_url: "javascript:foo" }), /javascript:/);
});

test("publisher and author PDFs are consistent in previews and full lists", () => {
  const urls = JSON.parse(readFileSync("src/lib/paper-pdfs.json", "utf8"));
  for (const [page, pdf] of Object.entries(urls)) {
    assert.match(page, /^https:\/\/(?:www\.usenix\.org\/conference\/.+\/presentation|doi\.org)\//);
    assert.match(pdf, /^https:\/\/.+\.pdf$/);
  }
  const published = sources.find(s => s.mode === "published");
  for (const cat of published?.categories ?? []) {
    const data = JSON.parse(file(`data/picks/published/${cat.id}.json`));
    if (!cat.is_custom) {
      for (const pick of rows(cat).slice(0, published.preview_limit ?? 5)) {
        const pdf = pick.pdf_url || urls[pick.paper_url];
        if (pdf) assert.ok(home.includes('href="' + escapeHtml(pdf) + '"'), pdf);
      }
    }
    for (const pick of data.picks) {
      if (urls[pick.paper_url]) assert.equal(pick.pdf_url, urls[pick.paper_url]);
    }
  }
});
