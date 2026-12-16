// Resolve catalog entries against dblp's table-of-contents filenames. A year
// comes from the proceedings catalog, never from a future calendar event.
const base = "https://dblp.org/db/conf/";
const shortYears = new Set(["asplos", "isca", "osdi", "sosp"]);
const asplosVolumes = { 2023: 4, 2024: 4, 2025: 3, 2026: 2 };

export function dblpSeries(slug) {
  if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug === "icse") return "";
  return base + slug + "/index.html";
}

export function dblpVolumes(slug, year) {
  if (!dblpSeries(slug) || !["string", "number"].includes(typeof year) || !/^(19|20)\d{2}$/.test(year)) return [];
  year = Number(year);
  const yy = String(year).slice(-2);
  const entry = (suffix, label = "") => ({ label, url: base + slug + "/" + slug + suffix + ".html" });

  if (slug === "asplos" && year >= 2023) {
    // No unsuffixed contents page exists for these editions.
    return Array.from({ length: asplosVolumes[year] ?? 0 }, (_, i) => entry(year + "-" + (i + 1), String(i + 1)));
  }
  if (slug === "usenix") {
    // Early USENIX meetings were seasonal, followed by General and FREENIX tracks.
    if (year <= 1995) {
      if ([1986, 1987, 1992].includes(year)) return [entry("_su" + yy)];
      if ([1988, 1995].includes(year)) return [entry("_wi" + yy)];
      if ([1990, 1991, 1993, 1994].includes(year)) {
        return [entry("_wi" + yy, "Winter"), entry("_su" + yy, "Summer")];
      }
      return [];
    }
    if (year <= 1997) return [entry(yy)];
    if (year >= 1999 && year <= 2005) return [entry(year + "g", "General"), entry(year + "f", "FREENIX")];
    if (year === 2006) return [entry(year + "g")];
    if (year > 2025) return [];
  }
  if (slug === "atc" || (slug === "mlsys" && year < 2019)) return [];
  if (slug === "isca" && year === 1982) return [entry(year)];
  return [entry(year < 2000 && shortYears.has(slug) ? yy : year)];
}

// When a caller only has room for one link, let readers choose the volume on dblp.
export function dblpProceedingsUrl(id) {
  const match = typeof id === "string" && id.match(/^(.+)-(\d{4})$/);
  if (!match) return "";
  const [, slug, year] = match;
  const volumes = dblpVolumes(slug, year);
  if (volumes.length > 1) return dblpSeries(slug);
  return volumes[0]?.url || "";
}
