# FORMA — detailing site template

Static marketing site. Edit business details in one file, redeploy, send the public URL to a client.

## Customize a business

1. Edit [`site.config.json`](site.config.json) — brand, phone, address, hours, messengers, etc.
2. Run:

```bash
node tools/sync-config.mjs
```

3. Refresh the site (or redeploy). Header, footer, contacts, and `data-site` fields pick up the new values.

## Local preview

```bash
python3 -m http.server 8765
```

Open http://127.0.0.1:8765/

## Deploy (public URL)

This folder is ready for Netlify Drop or any static host:

- Drag the project folder onto [app.netlify.com/drop](https://app.netlify.com/drop), or
- Connect the Git repo in Netlify and publish the root directory.
