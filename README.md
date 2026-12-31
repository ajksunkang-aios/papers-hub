# Papers Hub

**Papers Hub** is an auto-updated research radar for OS and systems work—curating top venue proceedings and recent arXiv papers by research area so you can quickly discover and follow what matters.

[中文文档](README.zh-CN.md)

**Agent memory** at `agent-memory.html#weekly` highlights first submissions to arXiv over the past seven days (UTC+8). The daily selection focuses on memory management, branching, recovery and isolation. Returning readers can select **New** to see additions. Only recent paper IDs and the snapshot date are stored locally in the browser.

## Preview the default site

The OS kernel and systems hub (`hubs/os-kernel`) includes a data snapshot in `public/data/`. To preview it without fetching any papers, use Node.js 22.12+ and pnpm.

```bash
pnpm install --frozen-lockfile
pnpm run dev
# http://127.0.0.1:8765/
```

To check the production output locally, build the pages and serve `dist/`. Repeat the build after changing any input data.

```bash
pnpm run build
node --test tests/*.test.js
./scripts/serve_site.sh
# In a second terminal
./scripts/verify_site_data.sh
```

Set `SITE_PORT=8080` on both shell scripts to change the default port of `8765`. The server binds to `127.0.0.1` by default. Set `SITE_BIND` to change the address.

## Refresh the paper data

After installing the frontend dependencies above, install the Python dependencies and run the full pipeline. The first run downloads `data/dblp.xml.gz`.

```bash
python3 -m pip install -r requirements.txt
./publish.sh
```

`publish.sh` refreshes `public/data/`, runs Astro, then serves `dist/`. Use `NO_SERVE=1 ./publish.sh` to build without starting the server. Hubs configured with a separate `paths.site_dir` continue to serve their own static directory.

To refresh only Agent memory, run `python3 build_agent_memory.py --refresh` followed by `pnpm run build`. Automated picks show matching terms from titles or abstracts. Add an editorial note in `hubs/os-kernel/agent-memory-picks.json` to explain a selection. Quarter and year counts use the UTC date of first submission.

**Year windows (default):** published picks `2023-2026`, arXiv picks from 2025 through the current year. Override with `PICK_YEARS` and `ARXIV_PICK_YEARS`.

**Abstract enrichment** during `publish.sh` defaults to years `2025,2026` only. Full backfill: `ABSTRACT_ENRICH_YEARS=2023,2024,2025,2026 ./publish.sh`. Skip: `ABSTRACT_SKIP=1`.

## Deploy

| Target | Guide |
|--------|--------|
| **GitHub Pages** (scheduled build + hosting) | **[docs/GITHUB_PAGES.md](docs/GITHUB_PAGES.md)** — `.github/workflows/deploy-pages.yml` |
| **Linux server** (cron + your HTTP server) | **[docs/DEPLOY.md](docs/DEPLOY.md)** |

## Daily automatic update (9:00 AM)

Local jobs refresh dblp, arXiv and picks, then rebuild the static site without restarting the HTTP server. Make sure Node.js is on the scheduler’s `PATH`. Both GitHub Pages workflows run the Astro build in a separate step.

```bash
./scripts/install_daily_schedule.sh
./scripts/daily_update.sh
```

Remove cron: `crontab -e` and delete lines containing `papers-hub`.

## Site features

Recent papers and the conference calendar each preview four entries. Choose **Show all** to expand either list for this tab. Selecting an area shows all matching entries.

- **Recent papers** — browse the last seven calendar days of arXiv papers (UTC+8) by topic. Sort within each topic by date or score and expand any row for authors and the abstract.
- **Research areas** — choose a year and switch between Published and arXiv. Each row shows the venue or preprint date and links to a PDF when available. Expand a row for authors and sources, or open the full list to combine years and search by title or author.
- **Conference calendar** — filter either 2026 or 2027 by research area and see the matching conference count. Each meeting links to its official website. The 2026 archive also links to indexed proceedings.
- **Conference proceedings** — show the latest indexed edition per venue, all years or a specific year. Venue names open the full dblp index. Years and volumes link directly to their tables of contents.
- **Search** — press `/` to focus search. The search index loads on demand after two characters.
- **Technology map** — classic and extended OS topics with links to picks and search.
- **Author & country analytics** — research-area breakdown and affiliation views.

The site serves IBM Plex Sans locally from [Fontsource 5.3.1](https://www.npmjs.com/package/@fontsource-variable/ibm-plex-sans/v/5.3.1) under the [SIL Open Font License](public/fonts/ibm-plex-sans-OFL.txt).

## Multiple research areas

Configuration lives under `hubs/<hub-id>/`. See **[docs/ADDING_A_HUB.md](docs/ADDING_A_HUB.md)**.

```bash
HUB=my-area ./publish.sh
```

## Repository map

| Path | Role |
|------|------|
| `hubs/os-kernel/` | Default hub config (venues, keywords, timeline) |
| `public/data/` | Python-generated JSON used by Astro and detail pages |
| `dist/` | Built static site for `os-kernel` |
| `scripts/serve_site.sh` | Static HTTP server (`SITE_PORT`, default **8765**) |
| `scripts/daily_update.sh` | Daily dblp + arXiv refresh |
| `scripts/install_daily_schedule.sh` | Install 9:00 AM cron (Linux) |
| `publish.sh` | Full pipeline (`HUB=` env) |
