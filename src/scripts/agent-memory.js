import { searchText, searchTerms } from "../lib/memory-search.js";

const data = document.getElementById("memory-data");
const rows = JSON.parse(data.textContent);
data.remove();
const list = document.getElementById("memory-list");
const more = document.getElementById("memory-more");
const empty = document.getElementById("memory-empty");
const input = document.getElementById("search-input");
const order = document.getElementById("memory-order");
const counter = document.getElementById("memory-count");
const period = document.getElementById("memory-period");
const periods = document.querySelectorAll(".memory-trend [data-period]");
const limit = Number(list.dataset.limit);
let selected = "";
let results = rows;

// Reuse the prerendered row structure without injecting HTML from arXiv.
const template = list.firstElementChild?.cloneNode(true);
function paperRow(paper) {
  const item = template.cloneNode(true);
  const time = item.querySelector("time");
  time.dateTime = time.textContent = paper.submitted;
  const title = item.querySelector(".memory-title");
  title.textContent = title.title = paper.title;
  const source = item.querySelector(".memory-source");
  source.href = title.href = "https://arxiv.org/abs/" + paper.id;
  source.textContent = "arXiv:" + paper.id;
  const pdf = item.querySelector(".memory-pdf");
  pdf.href = "https://arxiv.org/pdf/" + paper.id;
  pdf.setAttribute("aria-label", "PDF for " + paper.title);
  item.querySelector("summary").setAttribute("aria-label", "Details for " + paper.title);
  const tag = item.querySelector(".memory-tag");
  tag.hidden = !paper.mechanism;
  tag.textContent = paper.mechanism || "";
  tag.title = paper.reason || "";
  const reason = item.querySelector(".memory-reason");
  reason.hidden = !paper.reason;
  reason.textContent = paper.reason || "";
  item.querySelector(".memory-authors").textContent = paper.authors.join(", ");
  return item;
}

function appendPage() {
  const start = list.childElementCount;
  list.append(...results.slice(start, start + limit).map(paperRow));
  more.hidden = list.childElementCount >= results.length;
}

const keywords = rows.map(searchText);
function refresh() {
  const terms = searchTerms(input.value);
  const [year, quarter] = selected.split(" Q");
  results = rows.filter(({ submitted }, i) =>
    submitted.startsWith(year) && (!quarter || Math.ceil(+submitted.slice(5, 7) / 3) === +quarter)
      && terms.every(term => keywords[i].includes(term)));
  if (order.value !== "recommended") {
    const direction = order.value === "oldest" ? 1 : -1;
    results.sort((a, b) => direction * a.submitted.localeCompare(b.submitted));
  }
  counter.textContent = results.length.toLocaleString("en-US");
  empty.hidden = results.length > 0;
  period.hidden = !selected;
  period.textContent = selected + " ×";
  period.setAttribute("aria-label", "Clear date filter " + selected);
  for (const button of periods) button.setAttribute("aria-pressed", String(button.dataset.period === selected));
  list.replaceChildren();
  appendPage();
}

for (const button of periods) {
  button.addEventListener("click", () => {
    selected = selected === button.dataset.period ? "" : button.dataset.period;
    refresh();
    if (list.getBoundingClientRect().top > window.innerHeight - 90) {
      list.closest(".memory-papers").scrollIntoView({ block: "start" });
    }
  });
}
period.addEventListener("click", () => {
  selected = "";
  refresh();
  input.focus();
});
empty.querySelector("button").addEventListener("click", () => {
  input.value = selected = "";
  refresh();
  input.focus();
});
input.addEventListener("input", refresh);
order.addEventListener("change", refresh);
more.addEventListener("click", () => {
  const previous = list.lastElementChild;
  appendPage();
  previous.nextElementSibling.querySelector(".memory-title").focus({ preventScroll: true });
});
if (input.value || order.value !== "recommended") refresh();
