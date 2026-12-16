import { hub, readSnapshot } from "./site.js";
import { dblpSeries, dblpVolumes } from "../../public/dblp.js";

const { conferences } = readSnapshot("conferences", { conferences: [] });
const grouped = Map.groupBy(conferences, c => c.id.replace(/-\d{4}$/, ""));

// Keep paper search independent of the public proceedings directory. A year
// listed only on dblp has no local counts and needs no placeholder paper file.
export const venues = (hub.proceedings || []).map(({ slug, short_name, full_name, dblp_years = [] }) => {
  const local = grouped.get(slug) || [];
  const years = new Set([...dblp_years, ...local.map(c => c.year)]);
  const editions = [...years].sort((a, b) => b - a).map(year => ({
    year, volumes: dblpVolumes(slug, year),
  })).filter(e => e.volumes.length);
  return { slug, name: short_name, fullName: full_name, url: dblpSeries(slug), editions };
});
