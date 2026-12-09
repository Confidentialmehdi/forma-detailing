#!/usr/bin/env node
/**
 * Live Moscow detailing lead finder (Yandex Organization Search).
 *
 * Flow:
 *  1) Build ignore set from citywide «детейлинг» (never save these)
 *  2) Neighborhood grid search for smaller studios
 *  3) Decide on each card; write ONLY keepers:
 *     - no_site
 *     - yandex_site (clients.site / .site / .app)
 *     - poor_site (optional --check-sites: dead/suspended/thin)
 *
 * Usage:
 *   node tools/find-leads.mjs --max-requests 100
 *   node tools/find-leads.mjs --areas outer --max-requests 100   # default: MO/suburbs, skip known IDs
 *   node tools/find-leads.mjs --areas city --fresh               # rebuild from Moscow grid only
 *   node tools/find-leads.mjs --with-head --check-sites
 *
 * Env: YANDEX_GEOSEARCH_API_KEY in .env
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "leads");
const API = "https://search-maps.yandex.ru/v1/";

const DETAIL_RE =
  /детейл|detail|оклейк|керамик|полировк|химчист|тонировк|ppf|бронепл|виниль|wrap|антихром/i;
const SOCIAL_HOSTS = [
  "t.me",
  "telegram.me",
  "wa.me",
  "api.whatsapp.com",
  "vk.com",
  "vk.ru",
  "instagram.com",
  "max.ru",
  "taplink.cc",
];
const MAX_RATING = 100;
const TERMS = [
  "детейлинг",
  "автодетейлинг",
  "оклейка авто",
  "полировка авто",
  "керамика авто",
  "оклейка пленкой",
  "детейлинг студия",
];

// Dense city box — already heavily harvested; keep for --areas city only.
const MOSCOW_GRID = buildGrid({
  lonMin: 37.36,
  lonMax: 37.84,
  latMin: 55.58,
  latMax: 55.90,
  stepLon: 0.08,
  stepLat: 0.05,
  spn: "0.045,0.035",
  label: "city",
});

/**
 * Outer / MO targets underrepresented in keepers (most of the 192 are "Москва").
 * One cell per town/district — burns budget on new geography, not re-scans.
 */
const OUTER_AREAS = [
  { label: "zelenograd", ll: "37.1900,55.9825", spn: "0.08,0.06" },
  { label: "mitino-outer", ll: "37.3500,55.8450", spn: "0.05,0.04" },
  { label: "kurkino", ll: "37.3900,55.8900", spn: "0.045,0.035" },
  { label: "khimki", ll: "37.4450,55.8890", spn: "0.07,0.05" },
  { label: "dolgoprudny", ll: "37.5200,55.9330", spn: "0.06,0.045" },
  { label: "lobnya", ll: "37.4750,56.0120", spn: "0.06,0.045" },
  { label: "mytishchi", ll: "37.7300,55.9100", spn: "0.07,0.05" },
  { label: "korolev", ll: "37.8550,55.9220", spn: "0.06,0.045" },
  { label: "pushkino", ll: "37.8450,56.0100", spn: "0.07,0.05" },
  { label: "ivanteevka", ll: "37.9400,55.9710", spn: "0.05,0.04" },
  { label: "shchelkovo", ll: "37.9900,55.9210", spn: "0.07,0.05" },
  { label: "balashikha", ll: "37.9580,55.7960", spn: "0.08,0.055" },
  { label: "reutov", ll: "37.8550,55.7600", spn: "0.04,0.03" },
  { label: "lyubertsy", ll: "37.8950,55.6770", spn: "0.07,0.05" },
  { label: "kotelniki", ll: "37.8630,55.6600", spn: "0.05,0.04" },
  { label: "dzerzhinsky", ll: "37.8450,55.6280", spn: "0.045,0.035" },
  { label: "zhukovsky", ll: "38.1200,55.5970", spn: "0.07,0.05" },
  { label: "ramenskoye", ll: "38.2300,55.5700", spn: "0.08,0.055" },
  { label: "vidnoye", ll: "37.7550,55.5520", spn: "0.06,0.045" },
  { label: "podolsk", ll: "37.5450,55.4310", spn: "0.09,0.06" },
  { label: "domodedovo", ll: "37.7650,55.4400", spn: "0.08,0.055" },
  { label: "kommunarka", ll: "37.4700,55.5700", spn: "0.06,0.045" },
  { label: "troitsk", ll: "37.3050,55.4850", spn: "0.07,0.05" },
  { label: "odintsovo", ll: "37.2650,55.6780", spn: "0.08,0.055" },
  { label: "krasnogorsk", ll: "37.3300,55.8220", spn: "0.07,0.05" },
  { label: "nakhabino", ll: "37.1850,55.8450", spn: "0.06,0.045" },
  { label: "dedovsk", ll: "37.1250,55.8650", spn: "0.05,0.04" },
  { label: "butovo-south", ll: "37.5550,55.5450", spn: "0.06,0.045" },
  { label: "nekrasovka", ll: "37.9300,55.7000", spn: "0.05,0.04" },
  { label: "novokosino", ll: "37.8650,55.7450", spn: "0.045,0.035" },
].map((a) => ({ ...a, label: a.label.trim().toLowerCase() }));

function loadEnv() {
  const path = join(root, ".env");
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").split(/\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return out;
}

function buildGrid({ lonMin, lonMax, latMin, latMax, stepLon, stepLat, spn, label = "cell" }) {
  const cells = [];
  for (let lat = latMin; lat <= latMax; lat += stepLat) {
    for (let lon = lonMin; lon <= lonMax; lon += stepLon) {
      cells.push({
        label: `${label}:${lon.toFixed(4)},${lat.toFixed(4)}`,
        ll: `${lon.toFixed(4)},${lat.toFixed(4)}`,
        spn,
      });
    }
  }
  return cells;
}

function loadExistingKeepers() {
  const path = join(outDir, "moscow.json");
  if (!existsSync(path)) return { keepers: [], meta: {}, covered: new Set() };
  try {
    const data = JSON.parse(readFileSync(path, "utf8"));
    const keepers = Array.isArray(data.keepers) ? data.keepers : [];
    const covered = new Set(
      [...(data.meta?.coveredAreas || []), ...(data.meta?.areasThisRun || [])].filter(Boolean)
    );
    return { keepers, meta: data.meta || {}, covered };
  } catch {
    return { keepers: [], meta: {}, covered: new Set() };
  }
}

function pickSearchCells(mode, covered) {
  if (mode === "city") return MOSCOW_GRID;
  if (mode === "all") return [...OUTER_AREAS, ...MOSCOW_GRID];
  // default: outer first, skip areas already burned in prior runs
  const fresh = OUTER_AREAS.filter((c) => !covered.has(c.label));
  return fresh.length ? fresh : OUTER_AREAS;
}

function parseArgs(argv) {
  const opts = {
    limit: 500,
    maxRequests: 100,
    checkSites: false,
    pauseMs: 250,
    areas: "outer", // outer | city | all
    merge: true,
    skipHead: true, // don't burn quota on citywide head list when merging
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--limit") opts.limit = Number(argv[++i]);
    else if (a === "--max-requests") opts.maxRequests = Number(argv[++i]);
    else if (a === "--check-sites") opts.checkSites = true;
    else if (a === "--pause-ms") opts.pauseMs = Number(argv[++i]);
    else if (a === "--areas") opts.areas = String(argv[++i] || "outer");
    else if (a === "--fresh") opts.merge = false;
    else if (a === "--with-head") opts.skipHead = false;
  }
  return opts;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function isSocialOrEmpty(url) {
  if (!url || !String(url).trim()) return true;
  const h = hostOf(url);
  if (!h) return true;
  if (/yandex\.(ru|com|com\.ge)|maps\.yandex/i.test(h)) return true;
  return SOCIAL_HOSTS.some((s) => h === s || h.endsWith(`.${s}`));
}

function isYandexBizSite(url) {
  if (!url) return false;
  const h = hostOf(url);
  if (!h) return false;
  if (h.endsWith("clients.site")) return true;
  if (h.endsWith(".site") || h.endsWith(".app")) return true;
  if (/business\.yandex/i.test(url)) return true;
  return false;
}

function isDetailing(card) {
  const blob = `${card.name || ""} ${(card.categories || []).join(" ")}`;
  return DETAIL_RE.test(blob);
}

function extractCard(feature) {
  const p = feature?.properties || {};
  const c = p.CompanyMetaData || {};
  const phones = (c.Phones || []).map((x) => x.formatted).filter(Boolean);
  const categories = (c.Categories || []).map((x) => x.name).filter(Boolean);
  // Undocumented extras when present (not guaranteed)
  const ratingCount =
    c.Ratings?.count ??
    c.ratingCount ??
    c.Reviews?.count ??
    p.ratingCount ??
    null;
  const goodPlace = Boolean(
    c.Award ||
      c.awards ||
      (Array.isArray(c.Features) &&
        c.Features.some((f) => /good.?place|хорошее место/i.test(f.name || f.id || "")))
  );
  const messengers = [];
  for (const link of c.Links || c.SocialLinks || []) {
    const href = link.href || link.url || link;
    if (typeof href === "string" && /t\.me|wa\.me|telegram|whatsapp|max\.ru/i.test(href)) {
      messengers.push(href);
    }
  }
  return {
    id: String(c.id || ""),
    name: c.name || p.name || "",
    url: (c.url || "").trim(),
    phone: phones[0] || "",
    phones,
    messengers,
    address: c.address || c.Address?.formatted || p.description || "",
    categories,
    ratings: ratingCount == null ? null : Number(ratingCount),
    goodPlace,
  };
}

function classify(card, { checkSites = false, headIds = new Set(), siteStatus = null } = {}) {
  if (!card.id) return null;
  if (headIds.has(card.id)) return null;
  if (!isDetailing(card)) return null;
  if (card.ratings != null && card.ratings >= MAX_RATING) return null;
  if (card.goodPlace) return null;

  const url = card.url || "";
  if (isSocialOrEmpty(url)) {
    if (!card.phone && !(card.messengers || []).length) return null;
    return { reason: "no_site" };
  }
  if (isYandexBizSite(url)) return { reason: "yandex_site" };

  if (!checkSites) return null;
  if (siteStatus === "dead" || siteStatus === "suspended" || siteStatus === "thin") {
    return { reason: "poor_site" };
  }
  return null;
}

async function checkSiteStatus(url) {
  try {
    const ctrl = AbortSignal.timeout(8000);
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: ctrl,
      headers: { "User-Agent": "forma-leads-smoke/1.0" },
    });
    const html = (await res.text()).slice(0, 8000).toLowerCase();
    if (!res.ok) return "dead";
    if (
      /работа сайта приостановлена|site (is )?suspended|domain is for sale|coming soon|парковк[ае] домена|expired/i.test(
        html
      )
    ) {
      return "suspended";
    }
    const textish = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
    const plain = textish.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (plain.length < 180) return "thin";
    return "ok";
  } catch {
    return "dead";
  }
}

class Geosearch {
  constructor(apiKey, { pauseMs = 250, maxRequests = 90 } = {}) {
    this.apiKey = apiKey;
    this.pauseMs = pauseMs;
    this.maxRequests = maxRequests;
    this.requests = 0;
  }

  async search({ text, ll, spn, skip = 0, results = 50, rspn = 1 }) {
    if (this.requests >= this.maxRequests) {
      const err = new Error("max_requests_reached");
      err.code = "MAX_REQUESTS";
      throw err;
    }
    const url = new URL(API);
    url.searchParams.set("apikey", this.apiKey);
    url.searchParams.set("text", text);
    url.searchParams.set("type", "biz");
    url.searchParams.set("lang", "ru_RU");
    url.searchParams.set("results", String(results));
    if (skip) url.searchParams.set("skip", String(skip));
    if (ll) url.searchParams.set("ll", ll);
    if (spn) url.searchParams.set("spn", spn);
    if (rspn != null) url.searchParams.set("rspn", String(rspn));

    let attempt = 0;
    while (true) {
      attempt += 1;
      const res = await fetch(url);
      const body = await res.text();
      let data;
      try {
        data = JSON.parse(body);
      } catch {
        throw new Error(`Bad JSON (HTTP ${res.status}): ${body.slice(0, 200)}`);
      }
      if (res.status === 429 || data.statusCode === 429) {
        if (attempt >= 5) throw new Error("Rate limited (429)");
        await sleep(1000 * attempt);
        continue;
      }
      if (!res.ok || data.statusCode) {
        throw new Error(`Geosearch ${res.status}: ${data.message || body.slice(0, 200)}`);
      }
      this.requests += 1;
      if (this.pauseMs) await sleep(this.pauseMs);
      return data;
    }
  }

  async collectPages({ text, ll, spn, rspn = 1, maxPages = 4 }) {
    const cards = [];
    for (let page = 0; page < maxPages; page++) {
      const skip = page * 50;
      const data = await this.search({ text, ll, spn, skip, results: 50, rspn });
      const feats = data.features || [];
      if (!feats.length) break;
      for (const f of feats) {
        const card = extractCard(f);
        if (card.id) cards.push(card);
      }
      if (feats.length < 50) break;
    }
    return cards;
  }
}

function writeOutputs(keepers, meta) {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "moscow.json"), JSON.stringify({ meta, keepers }, null, 2));
  const csvHeader = "id,name,reason,ratings,phone,url,address,maps\n";
  const csvBody = keepers
    .map((k) =>
      [k.id, k.name, k.reason, k.ratings ?? "", k.phone, k.url, k.address, k.maps]
        .map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`)
        .join(",")
    )
    .join("\n");
  writeFileSync(join(outDir, "moscow.csv"), csvHeader + csvBody + (csvBody ? "\n" : ""));

  const rows = keepers
    .map(
      (k) => `<tr>
  <td>${esc(k.name)}</td>
  <td>${esc(k.reason)}</td>
  <td>${k.ratings ?? "—"}</td>
  <td>${esc(k.phone)}</td>
  <td>${esc(k.url || "—")}</td>
  <td>${esc(k.address)}</td>
  <td><a href="${esc(k.maps)}" target="_blank" rel="noopener">maps</a></td>
</tr>`
    )
    .join("\n");

  const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8" />
<title>Moscow detailing prospects</title>
<style>
  body{font:14px/1.45 system-ui,sans-serif;margin:24px;background:#0b0b0c;color:#efece6}
  table{border-collapse:collapse;width:100%}
  th,td{border:1px solid #333;padding:8px;text-align:left;vertical-align:top}
  th{background:#161618}
  a{color:#c6a36a}
  .meta{color:#9b948a;margin-bottom:16px}
</style></head><body>
<h1>Prospects (${keepers.length})</h1>
<p class="meta">requests=${meta.requests} · scanned=${meta.scanned} · ignoredHead=${meta.headCount} · checkSites=${meta.checkSites}</p>
<table>
<thead><tr><th>Name</th><th>Reason</th><th>Ratings</th><th>Phone</th><th>URL</th><th>Address</th><th>Maps</th></tr></thead>
<tbody>
${rows}
</tbody></table>
</body></html>`;
  writeFileSync(join(outDir, "report.html"), html);
}

function esc(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const env = loadEnv();
  const apiKey = env.YANDEX_GEOSEARCH_API_KEY || process.env.YANDEX_GEOSEARCH_API_KEY;
  if (!apiKey) {
    console.error("Missing YANDEX_GEOSEARCH_API_KEY in .env");
    process.exit(1);
  }

  const existing = opts.merge ? loadExistingKeepers() : { keepers: [], meta: {}, covered: new Set() };
  const keepers = [...existing.keepers];
  const seen = new Set(keepers.map((k) => k.id).filter(Boolean));
  const priorCount = keepers.length;
  const cells = pickSearchCells(opts.areas, existing.covered);
  const areasThisRun = [];

  const api = new Geosearch(apiKey, {
    pauseMs: opts.pauseMs,
    maxRequests: opts.maxRequests,
  });

  const headIds = new Set();
  if (!opts.skipHead) {
    console.log("1/3 Building citywide ignore set…");
    const headCards = await api.collectPages({
      text: "детейлинг Москва",
      ll: "37.6173,55.7558",
      spn: "0.55,0.35",
      rspn: 0,
      maxPages: 3,
    });
    for (const c of headCards) if (c.id) headIds.add(c.id);
    console.log(`   head list: ${headIds.size} orgs (${api.requests} requests)`);
  } else {
    console.log("1/3 Skip head list (merge mode) — filtering against existing keepers only");
  }

  console.log(
    `2/3 Search areas=${opts.areas} cells=${cells.length} prior_kept=${priorCount} budget=${opts.maxRequests}`
  );
  let scanned = 0;
  let added = 0;

  outer: for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (api.requests >= opts.maxRequests) break;
    if (!opts.merge && keepers.length >= opts.limit) break;

    // One term per cell — spreads 100 calls across many towns instead of one box
    const term = TERMS[i % TERMS.length];
    let pageCards = [];
    try {
      pageCards = await api.collectPages({
        text: term,
        ll: cell.ll,
        spn: cell.spn,
        rspn: 1,
        maxPages: 1,
      });
      areasThisRun.push(cell.label || cell.ll);
      console.log(`   · ${cell.label || cell.ll} / ${term} → ${pageCards.length} (req=${api.requests})`);
    } catch (e) {
      if (e.code === "MAX_REQUESTS") break outer;
      console.warn(`   skip ${cell.label || cell.ll} / ${term}: ${e.message}`);
      continue;
    }

    for (const card of pageCards) {
      if (!card.id || seen.has(card.id)) continue;
      seen.add(card.id);
      scanned += 1;

      let siteStatus = null;
      const needsSiteCheck =
        opts.checkSites &&
        card.url &&
        !isSocialOrEmpty(card.url) &&
        !isYandexBizSite(card.url);

      if (needsSiteCheck) {
        siteStatus = await checkSiteStatus(card.url);
      }

      const hit = classify(card, {
        checkSites: opts.checkSites,
        headIds,
        siteStatus,
      });
      if (!hit) continue;

      keepers.push({
        id: card.id,
        name: card.name,
        reason: hit.reason,
        ratings: card.ratings,
        phone: card.phone,
        messengers: card.messengers,
        url: card.url,
        address: card.address,
        categories: card.categories,
        maps: `https://yandex.ru/maps/org/${card.id}/`,
      });
      added += 1;
      console.log(
        `   + [${hit.reason}] ${card.name} · ${card.phone || "no phone"} (kept=${keepers.length} +${added})`
      );
    }
  }

  console.log("3/3 Writing keepers…");
  const order = { no_site: 0, yandex_site: 1, poor_site: 2 };
  const uniq = [];
  const uniqIds = new Set();
  for (const k of keepers) {
    if (!k.id || uniqIds.has(k.id)) continue;
    uniqIds.add(k.id);
    uniq.push(k);
  }
  uniq.sort(
    (a, b) =>
      (order[a.reason] ?? 9) - (order[b.reason] ?? 9) ||
      String(a.name).localeCompare(String(b.name), "ru")
  );

  const coveredAreas = [...new Set([...existing.covered, ...areasThisRun])];
  const meta = {
    generatedAt: new Date().toISOString(),
    requests: api.requests,
    scanned,
    addedThisRun: added,
    priorKept: priorCount,
    headCount: headIds.size,
    checkSites: opts.checkSites,
    limit: opts.limit,
    maxRequests: opts.maxRequests,
    areasMode: opts.areas,
    areasThisRun,
    coveredAreas,
    merge: opts.merge,
  };
  writeOutputs(uniq, meta);
  console.log(
    `Done. added=${added} total_kept=${uniq.length} scanned=${scanned} requests=${api.requests} areas=${areasThisRun.length} → leads/report.html`
  );
}

const isDirectRun =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  main().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
