import { createHash } from "node:crypto";
import paperPdfs from "./paper-pdfs.json" with { type: "json" };
import { enabled, readSnapshot } from "./site.js";
import { pickCalendarYear, sortedUniqueYears } from "../../public/picks-ui.js";

const sources = { published: "top-published", arxiv: "top-monthly" };

export function readPicks(mode) {
  const data = readSnapshot(sources[mode], { years: [], categories: [] });
  // Preserve source PDFs first. USENIX filenames cannot be inferred from
  // presentation slugs, so cache verified publisher and author links by URL.
  if (mode === "published") {
    for (const category of data.categories) {
      for (const pick of rows(category)) {
        if (!pick.pdf_url && paperPdfs[pick.paper_url]) pick.pdf_url = paperPdfs[pick.paper_url];
      }
    }
  }
  return data;
}

function rows(category) {
  return category.all_picks?.length ? category.all_picks : category.picks || [];
}

// Only index regular areas. A topic backfill can add dated papers outside
// the configured crawl window, so take the year range from the actual rows.
export function readAreaDirectory() {
  const directory = [];
  const years = new Set();
  for (const mode of Object.keys(sources)) {
    if (!enabled("picks_" + mode)) continue;
    const { categories, preview_limit = 5 } = readPicks(mode);
    const areas = categories.filter(cat => !cat.is_custom && rows(cat).length);
    if (!areas.length) continue;
    for (const area of areas) {
      for (const pick of rows(area)) years.add(pickCalendarYear(pick));
    }
    directory.push({ mode, title: mode === "published" ? "Published" : "arXiv", areas, preview_limit });
  }
  return { directory, years: sortedUniqueYears([...years]).reverse() };
}

export function areaPreviews(directory, year) {
  return directory.map(({ mode, title, areas, preview_limit }) => ({
    mode, title,
    categories: areas.map(cat => {
      const pool = year ? rows(cat).filter(pick => pickCalendarYear(pick) === year) : rows(cat);
      return { id: cat.id, label: cat.label, total_count: pool.length, picks: pool.slice(0, preview_limit) };
    }).filter(cat => cat.total_count),
  }));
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
      const year = pickCalendarYear(row) ?? "undated";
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
