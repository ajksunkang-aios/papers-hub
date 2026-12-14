export const MIN_QUERY_LEN = 2;
const MAX_RESULTS = 200;

export function decodeIndex({ groups, ...meta }) {
  const papers = [];
  for (const { rows, ...venue } of groups) {
    for (const [title, external_url, abstract = ""] of rows) {
      papers.push({ ...venue, title, external_url, abstract });
    }
  }
  if (papers.length !== meta.count) throw new Error("Incomplete search index");

  // Sort once. Title hits and abstract hits then keep this same ordering.
  papers.sort((a, b) =>
    (Number(b.year) || 0) - (Number(a.year) || 0) || a.title.localeCompare(b.title)
  );
  const entries = papers.map((paper) => ({
    paper,
    title: paper.title.toLowerCase(),
    abstract: paper.abstract.toLowerCase(),
  }));
  return { entries, meta };
}

let pendingIndex;

async function loadIndex() {
  const response = await fetch(new URL("./data/search.min.json", import.meta.url), { cache: "no-cache" });
  if (!response.ok) throw new Error("Search index unavailable");
  return decodeIndex(await response.json());
}

export function searchPapers({ entries, meta }, query) {
  const q = query.trim().toLowerCase();
  if (q.length < MIN_QUERY_LEN) return { results: [], total: 0, meta };
  const titleHits = [];
  const abstractHits = [];
  let total = 0;
  for (const { paper, title, abstract } of entries) {
    const titleHit = title.includes(q);
    if (!titleHit && !abstract.includes(q)) continue;
    total++;
    const hits = titleHit ? titleHits : abstractHits;
    if (hits.length < MAX_RESULTS) hits.push({ paper, titleHit, abstractHit: !titleHit });
  }
  return { results: titleHits.concat(abstractHits).slice(0, MAX_RESULTS), total, meta };
}

export async function searchIndex(query) {
  // Share an in-flight download between keystrokes, but let a retry start over.
  pendingIndex ??= loadIndex().catch((error) => {
    pendingIndex = undefined;
    throw error;
  });
  return searchPapers(await pendingIndex, query);
}
