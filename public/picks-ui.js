import { escapeHtml, formatTopArxivBadge } from "./shared.js";
import { dblpProceedingsUrl } from "./dblp.js";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

function formatPickDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso.slice(0, 10) : dateFormat.format(date);
}

function webUrl(value) {
  return /^https?:\/\//i.test(value) ? value : "";
}

export function pickPdfUrl(pick) {
  if (webUrl(pick.pdf_url)) return pick.pdf_url;
  const url = webUrl(pick.paper_url);
  if (/\.pdf(?:[?#]|$)/i.test(url)) return url;
  const acm = url.match(/^https:\/\/(?:doi\.org\/|dl\.acm\.org\/doi\/)(10\.1145\/\d+\.\d+)$/i);
  return acm ? "https://dl.acm.org/doi/pdf/" + acm[1] : "";
}

export function renderPickRow(pick) {
  const pdf = pickPdfUrl(pick);
  const url = webUrl(pick.paper_url) || webUrl(pick.abs_url) || webUrl(pick.dblp_url) || pdf;
  const title = escapeHtml(pick.title);
  const link = (href, text, attrs = "") =>
    `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"${attrs}>${text}</a>`;
  const venue = pick.venue
    ? escapeHtml([pick.venue, pick.year].filter(Boolean).join(" "))
    : escapeHtml(formatTopArxivBadge(pick));
  const date = pick.published
    ? `<time datetime="${escapeHtml(pick.published)}">${escapeHtml(formatPickDate(pick.published))}</time>` : "";
  const publisher = url.includes("usenix.org/") ? "USENIX" : url.includes("doi.org/") ? "DOI" : "Paper";
  const shortcut = pdf
    ? link(pdf, "PDF", ` class="pick-action pick-pdf" aria-label="PDF for ${title}"`)
    : url ? link(url, publisher, ` class="pick-action pick-page" aria-label="Paper page for ${title}"`) : "";
  const authors = (pick.authors || []).join(", ");
  const tags = [...new Set(pick.matched_tags || pick.tags || [])];
  const score = pick.display_score ?? pick.category_score;
  const proceedings = dblpProceedingsUrl(pick.conference_id);
  const metadata = [];
  if (score != null) metadata.push(`<span>Score ${escapeHtml(score)}</span>`);
  if (webUrl(pick.dblp_url) && pick.dblp_url !== url) metadata.push(link(pick.dblp_url, "dblp"));
  if (proceedings) metadata.push(link(proceedings, "Proceedings"));
  if (tags.length) metadata.push(`<span>${escapeHtml(tags.join(" · "))}</span>`);

  return `<li class="top-pick">
    <span class="pick-source">${venue}${date}</span>
    ${url ? link(url, title, ' class="pick-title"') : `<span class="pick-title">${title}</span>`}
    ${shortcut}
    <details class="pick-details">
      <summary aria-label="Paper details for ${title}" title="Paper details"></summary>
      ${authors ? `<p>${escapeHtml(authors)}</p>` : ""}
      <div class="pick-meta">${metadata.join("")}</div>
    </details>
  </li>`;
}

export function pickCalendarYear(pick) {
  return Number(pick.year || pick.published?.slice(0, 4)) || null;
}

export function sortedUniqueYears(years) {
  return [...new Set(years.filter((y) => Number.isFinite(y)))].sort((a, b) => a - b);
}

export function filterPicksByYears(picks, selectedYears) {
  const years = selectedYears instanceof Set ? selectedYears : new Set(selectedYears);
  return years.size ? picks.filter(pick => years.has(pickCalendarYear(pick))) : picks;
}

export function areaPicksPageUrl(scope, catId, selectedYears = []) {
  const mode = scope === "published" ? "published" : "arxiv";
  const years = sortedUniqueYears([...selectedYears]).join(",");
  const params = new URLSearchParams({ mode, area: catId });
  if (years) params.set("years", years);
  return `area-picks.html?${params.toString()}`;
}
