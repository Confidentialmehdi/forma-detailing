# FORMA — detailing site template

Static marketing site. Edit business details in one file, redeploy, send the public URL to a client.

## Customize a business

1. Edit [`site.config.json`](site.config.json) — brand, phone, address, hours, messengers, etc.
2. Run:

```bash
node tools/sync-config.mjs
```

3. Refresh the site (or redeploy). Header, footer, contacts, and `data-site` fields pick up the new values.

## Themes

Two visual designs share the same structure:

- **classic** (default) — dark + bronze — `css/styles.css`
- **sport** — dark + yellow — `css/styles-sport.css`

Keep `"theme": "classic"` in `site.config.json` for the main design.  
Open the sport variant without changing the default: [`sport.html`](sport.html) or `index.html?theme=sport`.

## Local preview

```bash
python3 -m http.server 8765
```

Open http://127.0.0.1:8765/

## Deploy (public URL)

This folder is ready for Netlify Drop or any static host:

- Drag the project folder onto [app.netlify.com/drop](https://app.netlify.com/drop), or
- Connect the Git repo in Netlify and publish the root directory.

## Lead finder (Moscow detailing)

Local tool. Uses Yandex **API Поиска по организациям** (`search-maps.yandex.ru`). Keeps only prospects that already match: no website, Yandex `clients.site` / `.site` / `.app`, or (optional) a dead/thin custom site. Does not write rejected studios.

1. Copy [`.env.example`](.env.example) → `.env` and set `YANDEX_GEOSEARCH_API_KEY`.
2. Run:

```bash
# cheap keep rules only (default)
node tools/find-leads.mjs --limit 20 --max-requests 40

# also flag dead/suspended custom domains
node tools/find-leads.mjs --limit 20 --max-requests 40 --check-sites
```

3. Open `leads/report.html` (also `leads/moscow.json` / `leads/moscow.csv`). The `leads/` folder is gitignored.

Filter-only smoke (no API):

```bash
node tools/find-leads-smoke.mjs --fixture leads/smoke-input.json --check-sites
```
