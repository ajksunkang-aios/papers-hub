# Deploy Papers Hub on Linux

The default site reads JSON from `public/data/`. Astro builds the files served from `dist/`. For GitHub Pages, see [the workflow guide](GITHUB_PAGES.md).

## Install and build

These examples use `/opt/papers-hub` as the checkout directory. Use a directory writable by the account running the build. Install Python 3.11 with venv, Node.js 22.12 or newer, pnpm, Git and curl. The first full refresh downloads the dblp dump to `data/dblp.xml.gz`. Allow about 5 GB for the checkout, dependencies, caches and build output.

```bash
cd /opt/papers-hub
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
pnpm install --frozen-lockfile
```

To preview the committed data without fetching papers, run the static build and tests.

```bash
pnpm run build
node --test tests/*.test.js
```

For a full refresh, allow outbound HTTPS to dblp and arXiv. The first command below skips optional abstract lookups. Run the second later to enrich selected years.

```bash
ABSTRACT_SKIP=1 NO_SERVE=1 ./publish.sh
ABSTRACT_ENRICH_YEARS=2023,2024,2025,2026 NO_SERVE=1 ./publish.sh
```

## Serve the site

Run `./scripts/serve_site.sh` for a local preview on `127.0.0.1:8765`. To use a different port, set `SITE_PORT` on both the server and the verification script.

```bash
SITE_PORT=8080 ./scripts/serve_site.sh
# In another terminal
SITE_PORT=8080 ./scripts/verify_site_data.sh
```

For a persistent local service, save the following as `~/.config/systemd/user/papers-hub-web.service`.

```ini
[Unit]
Description=Papers Hub static site
After=network.target

[Service]
WorkingDirectory=/opt/papers-hub
Environment=HUB=os-kernel
Environment=SITE_PORT=8080
ExecStart=/opt/papers-hub/scripts/serve_site.sh
Restart=on-failure
RestartSec=5

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user enable --now papers-hub-web.service
systemctl --user status papers-hub-web.service
sudo loginctl enable-linger "$USER"  # optional, keeps user services running after logout
```

For public hosting, nginx can serve `dist/` directly. Alternatively, keep the service bound to localhost and proxy requests through nginx. Replace the hostname in this example, then check the configuration with `sudo nginx -t` before reloading nginx.

```nginx
server {
    listen 80;
    server_name your.domain.example;
    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Schedule daily updates

`scripts/daily_update.sh` refreshes the data and rebuilds `dist/` without restarting the server. The script detects `.venv/bin/python3` in the checkout. Make sure Node.js is on the scheduler's `PATH`.

Choose one scheduler. The default is cron at 09:00. The timezone setting depends on the host's cron implementation.

```bash
SCHEDULE_TZ=Asia/Shanghai ./scripts/install_daily_schedule.sh
crontab -l | grep papers-hub
```

To use a systemd user timer instead, run these commands.

```bash
SCHEDULE_METHOD=systemd SCHEDULE_TZ=Asia/Shanghai ./scripts/install_daily_schedule.sh
systemctl --user list-timers
```

Use `crontab -e` to remove a previous cron entry when switching to a timer. Run a refresh manually to check the job.

```bash
./scripts/daily_update.sh
tail logs/daily-$(date +%Y%m%d).log
```

| Setting or path | Purpose |
|---|---|
| `HUB=os-kernel` | Select the default [hub configuration](ADDING_A_HUB.md) |
| `SITE_BIND` | Address the preview server listens on, defaulting to localhost |
| `NO_SERVE=1` | Stop after the build in `publish.sh` |
| `ABSTRACT_SKIP=1` | Skip abstract enrichment |
| `ABSTRACT_OFFLINE=1` | Use local abstracts and the arXiv cache for enrichment |
| `logs/daily-YYYYMMDD.log` | Daily pipeline output |
| `logs/cron-daily.log` | Cron output and errors |
| `logs/systemd-daily.*.log` | Systemd job output and errors |

## Update an existing deployment

```bash
cd /opt/papers-hub
git pull
source .venv/bin/activate
python3 -m pip install -r requirements.txt
pnpm install --frozen-lockfile
NO_SERVE=1 ./publish.sh
node --test tests/*.test.js
SITE_PORT=8080 ./scripts/verify_site_data.sh
```

Restart the service if its configuration or startup script changed.
