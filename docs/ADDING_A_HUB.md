# Adding a research hub

Each hub keeps its configuration in `hubs/<hub-id>/`. Python reads those files directly. Edit the JSON there, then regenerate the site data. The default hub uses these paths.

| Path | Purpose |
| --- | --- |
| `hubs/os-kernel/hub.json` | Title, English and Chinese introductions, years, paths and section settings |
| `hubs/os-kernel/venues.json` | Conference names and dblp identifiers |
| `hubs/os-kernel/categories.json` | Research areas, custom topics and scoring rules |
| `hubs/os-kernel/arxiv_policy.json` | Feed filters and the recent papers window |
| `hubs/os-kernel/agent-memory-picks.json` | Ordered Agent Memory recommendations and annotations |
| `hubs/os-kernel/conference_timeline*.json` | Current and archived conference calendars |
| `data/` | Local dblp dump and crawler caches |
| `public/data/` | JSON snapshots consumed by the default site |
| `src/` | Astro pages, components and styles |
| `dist/` | Built site served locally and published to GitHub Pages |

## Set up a separate hub

1. **Duplicate `hubs/os-kernel`** and edit it:

   ```bash
   cp -R hubs/os-kernel hubs/my-area
   ```

2. **Edit `hubs/my-area/hub.json`**
   - `id`, `title`, `lede`, optional `lede_zh`, `venue_order`, `pick_years`
   - Set `paths.site_dir` to `hubs/my-area/site` to keep the new snapshots separate from `public/data/`.

3. **Edit `venues.json`** to configure dblp slugs. The `venue_order` names in `hub.json` control which venues appear in Proceedings. Historical papers from other venues can remain searchable. If dblp has published volumes missing from the local dump, add verified years to the venue's `dblp_years` array. Check multi-volume filenames in `public/dblp.js` before adding these years.

4. **Edit `categories.json`** for research areas and keyword lists.

5. **Edit `arxiv_policy.json`** for feeds, filtering and the recent papers window.

6. **Edit `conference_timeline.json`** for the homepage calendar.
   - Match `year` to `timeline_year` in `hub.json`. The builder joins proceedings by year and venue slug.
   - Use the official HTTPS conference page for `official_url`. If the edition site is pending, use the organizer's schedule or the conference series homepage. Set both `event_start` and `event_end` to `null` until dates are announced.
   - When only the opening date is confirmed, set `event_start` and explicitly set `event_end` to `null`. Omitting `event_end` denotes a one-day event.
   - To enable filtering, map each area name to a list of venue slugs in `areas`. Assign each event once.
   - To retain a prior schedule, save it as `conference_timeline_YYYY.json` in the same hub directory. List its year in `archive_years` on the active calendar, newest first.
   - Regenerate the snapshots with `python3 scripts/sync_hub_meta.py --hub my-area` and `python3 build_conference_timeline.py --hub my-area` before building the site.

7. **Build the data and serve your frontend.** For a separate site directory, provide its own `index.html` and assets. The pipeline writes the hub’s JSON to that directory’s `data/` folder. Only the default `public` path triggers the shared Astro build.

   ```bash
   export HUB=my-area
   NO_SERVE=1 ./publish.sh
   SITE_PORT=8080 ./scripts/serve_site.sh "$HUB"
   ```

See [DEPLOY.md](DEPLOY.md) for Linux server setup and daily refresh.
