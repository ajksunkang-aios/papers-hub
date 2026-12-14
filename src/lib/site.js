import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Read the same snapshots in dev and in the static Pages build. Missing
// optional feeds can occur on the first offline build. Corrupt JSON must fail.
export function readSnapshot(name, fallback) {
  try {
    return JSON.parse(readFileSync(resolve("public/data", name + ".json"), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" && fallback !== undefined) return fallback;
    throw error;
  }
}

export const hub = readSnapshot("hub");
export const enabled = (key) => hub.sections?.[key]?.enabled !== false;
export const editionUrl = (id) => "conference.html?id=" + encodeURIComponent(id);
export const areaUrl = (mode, area) => "area-picks.html?" + new URLSearchParams({ mode, area });
