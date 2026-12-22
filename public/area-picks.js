import {
  areaPicksPageUrl, filterPicksByYears, pickCalendarYear, renderPickRow, sortedUniqueYears,
} from "./picks-ui.js";
import { formatDateUtc8 } from "./shared.js";

const PAGE_SIZE = 40;
const params = new URLSearchParams(location.search);
const mode = params.get("mode") === "published" ? "published" : "arxiv";
const topic = params.get("topic");
const area = params.get("area") || topic;
const title = document.getElementById("area-title");
const meta = document.getElementById("area-meta");
const input = document.getElementById("area-search");
const count = document.getElementById("area-result-count");
const list = document.getElementById("area-picks-list");
const filters = document.getElementById("area-year-filters");

async function load(name) {
  const response = await fetch(`data/picks/${mode}/${name}.json`, {
    cache: name === area ? "no-cache" : "default",
  });
  if (!response.ok) throw new Error(response.status === 404 ? "Area unavailable" : "Could not load papers");
  return response.json();
}

function wireYears(years, selected, refresh) {
  const sources = document.getElementById("area-sources");
  const links = [...sources.querySelectorAll("[data-mode]")].filter(link => {
    link.hidden = !link.dataset.areas.split(" ").includes(area);
    return !link.hidden;
  });
  sources.hidden = links.length < 2;
  filters.innerHTML = ["", ...years].map(year =>
    `<button class="top-year-btn" type="button" data-year="${year}">${year || "All years"}</button>`
  ).join("");

  function sync() {
    for (const button of filters.children) {
      const year = Number(button.dataset.year);
      button.setAttribute("aria-pressed", String(year ? selected.has(year) : !selected.size));
    }
    for (const link of links) {
      link.href = areaPicksPageUrl(link.dataset.mode, area, selected);
      if (link.dataset.mode === mode) link.setAttribute("aria-current", "page");
    }
    const search = selected.size === 1 ? "?areaYear=" + [...selected][0] : "";
    document.getElementById("back-link").href = `index.html${search}#top-picks-${mode}`;
  }

  sync();
  filters.addEventListener("click", event => {
    const button = event.target.closest("button[data-year]");
    if (!button) return;
    const year = Number(button.dataset.year);
    if (!year) selected.clear();
    else if (selected.has(year)) selected.delete(year);
    else selected.add(year);
    sync();
    history.replaceState(history.state, "", areaPicksPageUrl(mode, area, selected));
    refresh();
  });
}

async function main() {
  const back = document.getElementById("back-link");
  back.href = topic ? "index.html" : `index.html#top-picks-${mode}`;
  if (topic) back.textContent = "Home";
  if (!area || !/^[\w-]+$/.test(area)) throw new Error(area ? "Unknown area" : "Area not specified");

  const data = await load(area);
  const requested = (params.get("years") || "").split(",").map(value => value.trim())
    .filter(value => /^\d{4}$/.test(value)).map(Number);
  const years = sortedUniqueYears([
    ...filters.dataset.years.split(",").filter(Boolean).map(Number),
    ...Object.keys(data.year_counts).map(Number), ...requested,
  ]).reverse();
  const selected = new Set(requested);

  document.title = `${data.label} | AgentOS Papers Hub`;
  title.textContent = data.label;
  const source = mode === "published" ? "Conference papers" : "arXiv preprints";
  document.getElementById("area-subtitle").textContent = topic ? `${source} by year` : source;
  meta.textContent = data.generated_at ? `Updated ${formatDateUtc8(data.generated_at)}` : "";
  document.getElementById("area-note").textContent = mode === "published"
    ? "Ranked by keyword relevance and publication year."
    : "Ranked by keyword relevance in titles and abstracts.";

  // A search, a filter change and a pagination click can overlap on a slow
  // connection. Share the download, then read the current controls again.
  let pending;
  async function loadRest() {
    if (!data.more) return;
    pending ??= load(data.more).then(rest => {
      data.picks = data.picks.concat(rest).sort((a, b) => a.rank - b.rank);
      data.more = null;
    }).finally(() => { pending = null; });
    await pending;
  }

  function rows(year) {
    const pool = topic
      ? data.picks.filter(pick => (pickCalendarYear(pick) ?? "undated") === year)
      : filterPicksByYears(data.picks, selected);
    const query = input.value.trim().toLowerCase();
    return query ? pool.filter(pick =>
      `${pick.title} ${(pick.authors || []).join(" ")}`.toLowerCase().includes(query)
    ) : pool;
  }

  function renderGroup(target, initial, total, year) {
    const button = document.createElement("button");
    button.className = "top-more-btn";
    button.type = "button";
    if (!topic) button.id = "area-more";
    let shown = 0;
    function append(picks) {
      const batch = picks.slice(shown, shown + PAGE_SIZE);
      target.insertAdjacentHTML("beforeend", batch.map(renderPickRow).join(""));
      shown += batch.length;
      if (shown >= total) button.remove();
      else {
        button.textContent = `Show more (${total - shown} remaining)`;
        button.disabled = false;
      }
    }
    target.after(button);
    append(initial);
    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = "Loading…";
      try {
        await loadRest();
        if (button.isConnected) append(rows(year));
      } catch {
        button.disabled = false;
        button.textContent = "Could not load more. Try again";
      }
    });
  }

  let revision = 0;
  async function refresh() {
    const current = ++revision;
    const filtered = !topic && selected.size > 0;
    if (data.more && (filtered || input.value.trim() || Boolean(topic) !== Boolean(data.is_custom))) {
      count.textContent = "Loading papers…";
      try {
        await loadRest();
      } catch {
        if (current === revision) count.textContent = "Could not load all papers. Try again.";
        return;
      }
      if (current !== revision) return;
    }

    document.getElementById("area-more")?.remove();
    list.replaceChildren();
    let total = 0;
    const groups = Object.keys(data.year_counts).map(key => Number(key) || "undated")
      .sort((a, b) => (Number(b) || 0) - (Number(a) || 0));
    if (topic) {
      filters.hidden = true;
      for (const year of groups) {
        const picks = rows(year);
        if (!picks.length) continue;
        const size = data.more ? data.year_counts[year] : picks.length;
        const label = year === "undated" ? "Undated" : year;
        const group = document.createElement("li");
        group.className = "timeline-year-group";
        group.innerHTML = `
          <h2 class="timeline-year-heading">${label} <span class="timeline-year-count">${size}</span></h2>
          <ol class="timeline-year-picks"></ol>`;
        list.append(group);
        renderGroup(group.querySelector("ol"), picks, size, year);
        total += size;
      }
    } else {
      const picks = rows();
      total = data.more ? Object.values(data.year_counts).reduce((sum, size) => sum + size, 0) : picks.length;
      renderGroup(list, picks, total);
    }
    count.textContent = total
      ? `${total.toLocaleString()} paper${total === 1 ? "" : "s"}`
      : "No papers match your filters.";
  }

  if (!topic) wireYears(years, selected, refresh);
  let timer;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 120);
  });
  await refresh();
}

// Keep existing bookmarks to the former topic pages working.
if (/^agent-memory(?:-system|-data|-privacy)?$/.test(area)) {
  location.replace("agent-memory.html");
} else {
  main().catch(error => {
    title.textContent = error.message;
    meta.textContent = "Choose an area from the home page or try again.";
    input.disabled = true;
  });
}
