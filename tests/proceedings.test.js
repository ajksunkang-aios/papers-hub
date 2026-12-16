import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { venues } from "../src/lib/proceedings.js";

const years = [...new Set(venues.flatMap(v => v.editions.map(e => e.year)))].sort((a, b) => b - a);

for (const [page, initial] of [["index", "latest"], ["proceedings", "all"]]) {
  test(`${page} offers exactly the available dblp years and opens every volume directly`, () => {
    const html = readFileSync(`dist/${page}.html`, "utf8").split("</main>")[0];
    const selector = html.match(/<select id="proceedings-year"[^>]*>([\s\S]*?)<\/select>/)[1];
    assert.match(selector, new RegExp(`<option value="${initial}" selected\\b`));
    assert.deepEqual([...selector.matchAll(/<option value="(\d{4})"/g)].map(m => Number(m[1])), years);
    for (const { slug, editions } of venues) {
      const row = html.split(`data-venue="${slug}"`)[1].split("data-venue=")[0];
      const visible = row.replace(/<template\b[\s\S]*?<\/template>/g, "");
      const active = initial === "latest" ? editions.slice(0, 1) : editions;
      assert.deepEqual([...visible.matchAll(/class="edition-links" data-year="(\d+)"/g)].map(m => Number(m[1])),
        active.map(e => e.year), slug);
      for (const { year, volumes } of editions) {
        const group = row.split(`class="edition-links" data-year="${year}"`)[1].split("</span>")[0];
        assert.deepEqual([...group.matchAll(/href="([^"]+)"/g)].map(m => m[1]), volumes.map(v => v.url), `${slug} ${year}`);
      }
    }
  });
}
