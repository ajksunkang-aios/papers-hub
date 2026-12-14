import { createHash } from "node:crypto";
import { readSnapshot } from "./site.js";

const sources = { published: "top-published", arxiv: "top-monthly" };

export function readPicks(mode) {
  return readSnapshot(sources[mode], { years: [], categories: [] });
}

function rows(category) {
  return category.all_picks?.length ? category.all_picks : category.picks || [];
}

function yearOf(pick) {
  return Number(pick.year || pick.published?.slice(0, 4)) || null;
}

// Back-filled arXiv topics can supply older matches even to regular areas.
// Keep the homepage in sync with the default year filter on the detail page.
export function readPickPreviews(mode) {
  const { years, categories, preview_limit = 5 } = readPicks(mode);
  const selected = new Set(years.map(Number));
  return {
    years,
    categories: categories.filter((cat) => !cat.is_custom).map((cat) => {
      const pool = rows(cat).filter((pick) => !yearOf(pick) || selected.has(yearOf(pick)));
      return { id: cat.id, label: cat.label, total_count: pool.length, picks: pool.slice(0, preview_limit) };
    }),
  };
}

// The detail view searches title and authors. Abstracts belong to the search
// index. Keep original ranks so a timeline can be merged back into score order.
function compactPick({ abstract, category_id, ...pick }) {
  return Object.fromEntries(Object.entries(pick).filter(([, value]) => value != null));
}

export function* pickShards(mode) {
  const { generated_at, years, categories } = readPicks(mode);
  for (const { id, label, is_custom, ...category } of categories) {
    const year_counts = {};
    const picks = [];
    const rest = [];
    for (const row of rows(category)) {
      const year = yearOf(row) ?? "undated";
      year_counts[year] = (year_counts[year] || 0) + 1;
      // Show every year of a custom topic immediately, including the oldest.
      const preview = is_custom ? year_counts[year] <= 10 : picks.length < 40;
      (preview ? picks : rest).push(compactPick(row));
    }

    let more;
    if (rest.length) {
      const body = JSON.stringify(rest);
      const hash = createHash("sha256").update(body).digest("hex").slice(0, 12);
      more = `${id}.${hash}`;
      yield { name: more, body };
    }
    yield {
      name: id,
      body: JSON.stringify({ label, is_custom, generated_at, years, year_counts, picks, more }),
    };
  }
}
