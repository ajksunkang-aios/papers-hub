# Adding a research-area hub

This repository (**papers-hub**) is a **multi-hub paper index**: shared build tooling under `core/` and per-area configuration under `hubs/<hub-id>/`.

The live **AgentOS** site is `hubs/os-kernel` → `website/`. To start a new hub, duplicate `hubs/os-kernel` and edit it.

## Layout

```
papers-hub/
??? core/                    # Shared Python (hub loader, keyword scoring)
??? data/dblp.xml.gz         # Shared dblp dump (~1 GB, all hubs)
??? hubs/
?   ??? os-kernel/
?   ?   ??? hub.json         # Branding, paths, section titles
?   ?   ??? venues.json      # dblp conference slugs
?   ?   ??? categories.json  # Top picks by area keywords
?   ?   ??? arxiv_policy.json
?   ?   ??? conference_timeline.json
??? website/                 # os-kernel static site + data/
??? publish.sh               # HUB=os-kernel ./publish.sh
```

## Quick start (new hub)

1. **Duplicate `hubs/os-kernel`** and edit it:

   ```bash
   cp -R hubs/os-kernel hubs/my-area
   ```

2. **Edit `hubs/my-area/hub.json`**
   - `id`, `title`, `lede`, `venue_order`, `pick_years`
   - `paths.site_dir` ? e.g. `hubs/my-area/site` (keep data separate from `website/`)

3. **Edit `venues.json`** to configure dblp slugs. The `venue_order` names in `hub.json` control which venues appear in Proceedings. Historical papers from other venues can remain searchable. If dblp has published volumes missing from the local dump, add verified years to the venue's `dblp_years` array. Check multi-volume filenames in `public/dblp.js` before adding these years.

4. **Edit `categories.json`** ? research sub-areas and keyword lists.

5. **Edit `arxiv_policy.json`** ? feeds, scoring, broadcast rules.

6. **Edit `conference_timeline.json`** for the homepage calendar.
   - Match `year` to `timeline_year` in `hub.json`. The builder joins proceedings by year and venue slug.
   - Use the official HTTPS conference page for `official_url`. If the edition site is pending, use the organizer's schedule or the conference series homepage. Set both `event_start` and `event_end` to `null` until dates are announced.
   - When only the opening date is confirmed, set `event_start` and explicitly set `event_end` to `null`. Omitting `event_end` denotes a one-day event.
   - To enable filtering, map each area name to a list of venue slugs in `areas`. Assign each event once.
   - To retain a prior schedule, save it as `conference_timeline_YYYY.json` in the same hub directory. List its year in `archive_years` on the active calendar, newest first.
   - Regenerate the snapshots with `python3 scripts/sync_hub_meta.py --hub my-area` and `python3 build_conference_timeline.py --hub my-area` before building the site.

7. **Bootstrap the static site** (once per hub):

   ```bash
   ./scripts/bootstrap_hub_site.sh my-area
   ```

8. **Build and serve**:

   ```bash
   HUB=my-area PICK_YEARS=2024,2025,2026 ./publish.sh
   ```

## Pipeline (per hub)

```bash
export HUB=my-area
NO_SERVE=1 ./publish.sh
SITE_PORT=8080 ./scripts/serve_site.sh "$HUB"
```

See **[DEPLOY.md](DEPLOY.md)** for Linux server setup and daily cron.

## Syncing os-kernel config from Python sources

```bash
python3 scripts/export_hub_configs.py
```
