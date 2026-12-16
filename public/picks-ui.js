import { escapeHtml, formatTopArxivBadge } from "./shared.js";
import { dblpProceedingsUrl } from "./dblp.js";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

function formatPickDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso.slice(0, 10) : dateFormat.format(date);
}

export function renderPickRow(pick) {
  const url = pick.paper_url || pick.abs_url || pick.dblp_url || "#";
  const authors = pick.authors || [];
  const more = authors.length > 6 ? ` +${authors.length - 6}` : "";
  const published = pick.source === "conference";
  const source = published ? `${pick.venue} ${pick.year}` : formatTopArxivBadge(pick);
  const tags = [...new Set(pick.matched_tags || pick.tags || [])];
  const links = [];
  if (pick.pdf_url && pick.pdf_url !== url) {
    links.push(`<a href="${escapeHtml(pick.pdf_url)}" target="_blank" rel="noopener">PDF</a>`);
  }
  if (published && pick.dblp_url && pick.dblp_url !== url) {
    links.push(`<a href="${escapeHtml(pick.dblp_url)}" target="_blank" rel="noopener">dblp</a>`);
  }
  const proceedings = dblpProceedingsUrl(pick.conference_id);
  if (proceedings) {
    links.push(`<a href="${proceedings}" target="_blank" rel="noopener noreferrer">Proceedings</a>`);
  }

  const score = pick.display_score ?? pick.category_score;
  const explanation = pick.score_boost > 0
    ? `${pick.category_score} keyword points + ${pick.score_boost} publication and recency points`
    : "Keyword relevance";

  return `
    <li class="top-pick top-pick-rich${published ? " top-pick--published" : ""}">
      <span class="top-rank" aria-hidden="true">${escapeHtml(pick.rank)}</span>
      <div class="top-pick-main">
        <div class="top-pick-head">
          <span class="badge badge-${escapeHtml(pick.source)}">${escapeHtml(source)}</span>
          ${pick.published ? `<time class="top-date" datetime="${escapeHtml(pick.published)}">${escapeHtml(formatPickDate(pick.published))}</time>` : ""}
        </div>
        <h3 class="top-title">
          <a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(pick.title)}</a>
        </h3>
        <p class="top-authors">${escapeHtml(authors.slice(0, 6).join(", "))}${more}</p>
        ${tags.length ? `<div class="top-tags">${tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>` : ""}
        ${links.length ? `<div class="top-links meta meta-compact">${links.join(" ")}</div>` : ""}
      </div>
      ${score == null ? "" : `
        <aside class="top-pick-aside" title="${escapeHtml(explanation)}">
          <span class="top-score-label">Score</span>
          <span class="top-score">${escapeHtml(score)}</span>
        </aside>`}
    </li>
  `;
}

export function pickCalendarYear(pick) {
  return Number(pick.year || pick.published?.slice(0, 4)) || null;
}

export function sortedUniqueYears(years) {
  return [...new Set(years.filter((y) => Number.isFinite(y)))].sort((a, b) => a - b);
}

export function filterPicksByYears(picks, selectedYears) {
  const years = selectedYears instanceof Set ? selectedYears : new Set(selectedYears);
  return picks.filter((p) => {
    const y = pickCalendarYear(p);
    return y === null || years.has(y);
  });
}

export function areaPicksPageUrl(scope, catId, selectedYears = []) {
  const mode = scope === "published" ? "published" : "arxiv";
  const years = sortedUniqueYears([...selectedYears]).join(",");
  const params = new URLSearchParams({ mode, area: catId });
  if (years) params.set("years", years);
  return `area-picks.html?${params.toString()}`;
}
