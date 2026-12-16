import { escapeHtml, formatGeneratedAtUtc8 } from "./shared.js";

import { MIN_QUERY_LEN, searchIndex } from "./search-engine.js";

export function abstractSnippet(abstract, query, maxLen = 220) {
  if (!abstract) return "";
  const q = query.trim().toLowerCase();
  const lower = abstract.toLowerCase();
  const idx = lower.indexOf(q);
  if (idx < 0) {
    return abstract.length <= maxLen ? abstract : `${abstract.slice(0, maxLen - 1)}…`;
  }
  const pad = 70;
  const start = Math.max(0, idx - pad);
  const end = Math.min(abstract.length, idx + q.length + pad);
  let snip = abstract.slice(start, end);
  if (start > 0) snip = `…${snip}`;
  if (end < abstract.length) snip = `${snip}…`;
  return snip;
}

function renderResult(row, query, rank) {
  const { paper } = row;
  const arxiv = paper.source === "arxiv";
  const href = (!arxiv && paper.external_url) || paper.href || "#";
  const extraLink = arxiv
    ? (paper.external_url && `<a href="${escapeHtml(paper.external_url)}" target="_blank" rel="noopener">PDF</a>`)
    : (paper.href && paper.href !== href && `<a href="${escapeHtml(paper.href)}" target="_blank" rel="noopener noreferrer">Proceedings</a>`);
  const snippet = row.abstractHit ? abstractSnippet(paper.abstract, query) : "";
  const matchLabel = row.titleHit ? "Title match" : "Abstract match";
  const venue = paper.venue ? escapeHtml(String(paper.venue)) : "";
  const year = paper.year && !venue.endsWith(String(paper.year)) ? escapeHtml(String(paper.year)) : "";
  const sourceBadge = arxiv ? "arXiv" : "dblp";

  return `
    <li class="search-result-item">
      <span class="search-result-rank" aria-hidden="true">${rank}</span>
      <article class="search-result-body">
        <div class="search-result-head">
          <span class="badge badge-${escapeHtml(paper.source)}">${sourceBadge}</span>
          ${venue || year ? `<span class="search-result-venue">${venue}${venue && year ? " · " : ""}${year}</span>` : ""}
          <span class="search-result-match">${matchLabel}</span>
        </div>
        <h2 class="search-result-title">
          <a href="${escapeHtml(href)}" ${href.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>${escapeHtml(paper.title || "Untitled")}</a>
        </h2>
        ${snippet ? `<p class="search-result-snippet">${escapeHtml(snippet)}</p>` : ""}
        ${extraLink ? `<p class="search-result-links">${extraLink}</p>` : ""}
      </article>
    </li>`;
}

function updateUrlQuery(query) {
  const url = new URL(window.location.href);
  const trimmed = query.trim();
  if (trimmed.length >= MIN_QUERY_LEN) {
    url.searchParams.set("q", trimmed);
  } else {
    url.searchParams.delete("q");
  }
  window.history.replaceState({}, "", url);
}

function main() {
  const input = document.getElementById("search-input");
  const meta = document.getElementById("search-meta");
  const list = document.getElementById("search-results");
  const count = document.getElementById("search-result-count");
  let worker;
  let debounceTimer;

  function render({ query, error, results, total, meta: stats }) {
    // A slow response for an older query must never replace the current results.
    if (input.value.trim() !== query) return;
    list.removeAttribute("aria-busy");
    if (error) {
      count.textContent = "Search index unavailable";
      list.innerHTML = '<li class="empty">Could not load the index. <button type="button">Retry</button></li>';
      list.querySelector("button").addEventListener("click", () => run(query));
      return;
    }

    const built = formatGeneratedAtUtc8(stats.generated_at);
    meta.textContent = `${stats.count.toLocaleString()} papers indexed · ${stats.dblp_count.toLocaleString()} dblp · ${stats.arxiv_count.toLocaleString()} arXiv${built ? ` · Updated ${built}` : ""}`;
    count.textContent = total > results.length
      ? `First ${results.length} of ${total.toLocaleString()} results`
      : `${total} result${total === 1 ? "" : "s"}`;
    list.innerHTML = results.length
      ? results.map((row, i) => renderResult(row, query, i + 1)).join("")
      : `<li class="empty">No papers match <strong>${escapeHtml(query)}</strong> in title or abstract.</li>`;
  }

  function run(query) {
    if (query !== input.value.trim()) return;
    list.setAttribute("aria-busy", "true");
    count.textContent = "Searching…";
    if (worker === undefined) {
      try {
        worker = new Worker(new URL("./search-worker.js", import.meta.url), { type: "module" });
        worker.onmessage = ({ data }) => render(data);
        worker.onerror = () => {
          worker.terminate();
          worker = null;
          schedule(false);
        };
      } catch {
        worker = null;
      }
    }
    if (worker) {
      worker.postMessage(query);
    } else {
      // Browsers without support for module workers can still use the same index.
      searchIndex(query).then(
        (result) => render({ query, ...result }),
        () => render({ query, error: true }),
      );
    }
  }

  function schedule(debounce) {
    clearTimeout(debounceTimer);
    const query = input.value.trim();
    if (debounce) updateUrlQuery(query);
    if (query.length < MIN_QUERY_LEN) {
      list.removeAttribute("aria-busy");
      list.innerHTML = `<li class="panel-note">Enter at least ${MIN_QUERY_LEN} characters to search titles and abstracts.</li>`;
      count.textContent = "";
    } else if (debounce) {
      debounceTimer = setTimeout(() => run(query), 180);
    } else {
      run(query);
    }
  }

  input.value = new URLSearchParams(window.location.search).get("q") || "";
  input.addEventListener("input", () => schedule(true));
  schedule(false);
}

main();
