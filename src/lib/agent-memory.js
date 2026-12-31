import selections from "../../hubs/os-kernel/agent-memory-picks.json" with { type: "json" };
import { readSnapshot } from "./site.js";

const mechanisms = [
  [/copy.on.write/i, "Copy-on-write"],
  [/\bfork(?:able|ing)?\b/i, "Fork"],
  [/mmu\b|memory protection|access control/i, "Protection"],
  [/virtual memory|demand paging/i, "Virtual memory"],
  [/snapshot|roll.?back|version control|checkpoint/i, "Versioning"],
  [/memory hierarchy|tiered memory|memory tiers/i, "Memory tiers"],
  [/shared memory|memory sharing/i, "Shared memory"],
  [/file ?system/i, "File systems"],
  [/memory (?:os\b|operating system|kernel)|operating system for/i, "Memory OS"],
  [/memory (?:database|storage)|storage (?:engine|system)/i, "Storage"],
  [/memory (?:serving|runtime)|agent serving/i, "Serving"],
  [/parametric memor|memory model\b/i, "Memory model"],
];

export function memoryIndex({ as_of, papers } = readSnapshot("agent-memory"), picks = selections) {
  // Anchor the week to the last successful refresh, including offline builds.
  const start = new Date(as_of);
  start.setUTCDate(start.getUTCDate() - 6);
  const weekly = { start: start.toISOString().slice(0, 10), end: as_of, items: [] };
  const matches = new Map();
  for (const { id, systems } of papers) {
    if (systems && systems.date >= weekly.start && systems.date <= as_of) {
      matches.set(id.replace(/v\d+$/, ""), systems);
    }
  }
  // Curated papers can have titles outside the title query, e.g. MemGPT.
  // Keep their editorial order, even when they also match several old feeds.
  const byId = new Map();
  for (const { systems, ...paper } of [...picks, ...papers]) {
    const id = paper.id.replace(/v\d+$/, "");
    if (byId.has(id) || paper.submitted < "2023-01-01" || paper.submitted > as_of) continue;
    const mechanism = paper.mechanism || systems?.mechanism || mechanisms.find(([re]) => re.test(paper.title))?.[1];
    byId.set(id, { ...paper, id, mechanism });
    const match = matches.get(id);
    if (match) {
      weekly.items.push({
        ...paper, id, ...match,
        reason: paper.reason || "Matched in title or abstract · " + match.evidence.join(" · "),
      });
    }
  }
  weekly.items.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const priority = paper => paper.reason ? 0 : paper.mechanism ? 1 : 2;
  const rows = [...byId.values()].sort((a, b) =>
    priority(a) - priority(b) || (a.reason ? 0 : b.submitted.localeCompare(a.submitted)));

  const quarter = day => (+day.slice(0, 4) - 2023) * 4 + Math.floor((+day.slice(5, 7) - 1) / 3);
  const quarters = Array.from({ length: quarter(as_of) + 1 }, (_, i) => ({
    year: 2023 + Math.floor(i / 4), number: i % 4 + 1, count: 0,
  }));
  for (const row of rows) quarters[quarter(row.submitted)].count++;
  const years = Array.from(Map.groupBy(quarters, q => q.year), ([year, group]) => ({
    year, span: group.length, count: group.reduce((sum, q) => sum + q.count, 0),
  }));
  return { asOf: as_of, rows, quarters, years, weekly };
}
