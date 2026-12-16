const year = document.getElementById("area-year");
const results = document.getElementById("area-results");
const status = document.getElementById("area-status");
const cache = new Map([["", [...results.children]]]);
let current = "";
let pending;

function setYear(value) {
  year.value = value;
  const url = new URL(location.href);
  if (value) url.searchParams.set("areaYear", value);
  else url.searchParams.delete("areaYear");
  history.replaceState(history.state, "", url);
}

async function showYear(value) {
  pending?.abort();
  setYear(value);
  status.textContent = "";
  if (!cache.has(value)) {
    const controller = new AbortController();
    pending = controller;
    status.textContent = "Loading papers…";
    try {
      const response = await fetch(`data/areas/${value}.html`, { signal: controller.signal });
      if (!response.ok) throw new Error();
      const fragment = document.createElement("template");
      fragment.innerHTML = await response.text();
      if (controller.signal.aborted) return;
      if (!fragment.content.querySelector(".area-directory")) throw new Error();
      cache.set(value, [...fragment.content.children]);
    } catch {
      if (controller.signal.aborted) return;
      setYear(current);
      status.textContent = "Could not load that year. Please try again.";
      return;
    } finally {
      if (pending === controller) pending = undefined;
    }
  }
  status.textContent = "";
  // Keep the same research areas expanded across years when they exist.
  const next = cache.get(value);
  for (const directory of next) {
    const source = results.querySelector(`[data-source="${directory.dataset.source}"]`);
    if (!source) continue;
    const open = new Set([...source.querySelectorAll("[data-area][open]")].map(item => item.dataset.area));
    const groups = [...directory.querySelectorAll("[data-area]")];
    if (groups.some(group => open.has(group.dataset.area))) {
      for (const group of groups) group.open = open.has(group.dataset.area);
    }
  }
  results.replaceChildren(...next);
  current = value;
}

year.parentElement.hidden = false;
year.addEventListener("change", () => showYear(year.value));
results.addEventListener("click", event => {
  if (event.target.closest(".empty button")) {
    showYear("");
    year.focus();
  }
});
function restoreYear() {
  const requested = new URLSearchParams(location.search).get("areaYear") || "";
  const value = [...year.options].some(option => option.value === requested) ? requested : "";
  if (value !== year.value || (value !== current && !pending)) showYear(value);
}
restoreYear();
window.addEventListener("popstate", restoreYear);
