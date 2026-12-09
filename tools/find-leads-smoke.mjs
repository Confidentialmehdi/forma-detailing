#!/usr/bin/env node
/**
 * Smoke test for lead filters (no Yandex API key required).
 * Expects a JSON array of raw org cards on stdin, or --fixture path.
 *
 * Keep rules (cheap, decide-on-card):
 *  1. no_site — empty / social-only URL
 *  2. yandex_site — clients.site / .site / .app / yandex business URL
 *  3. poor_site — optional; only if --check-sites and URL fails or is thin
 *
 * Skips: head-list ids, rating >= 100, non-detailing categories/names.
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "leads");

const DETAIL_RE =
  /детейл|detail|оклейк|керамик|полировк|химчист|тонировк|ppf|бронепл|виниль|wrap/i;
const SOCIAL_HOSTS = [
  "t.me",
  "telegram.me",
  "wa.me",
  "api.whatsapp.com",
  "vk.com",
  "vk.ru",
  "instagram.com",
  "max.ru",
];
const MAX_RATING = 100;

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
  if (/yandex\.(ru|com|com\.ge)|maps\.yandex/i.test(h) && /\/maps\/org\//i.test(url))
    return true;
  return SOCIAL_HOSTS.some((s) => h === s || h.endsWith(`.${s}`));
}

function isYandexBizSite(url) {
  if (!url) return false;
  const h = hostOf(url);
  if (!h) return false;
  if (h.endsWith("clients.site")) return true;
  if (h.endsWith(".site") || h.endsWith(".app")) return true;
  if (/business\.yandex|yandex\.(ru|com).*business/i.test(url)) return true;
  return false;
}

function isDetailing(card) {
  const blob = `${card.name || ""} ${(card.categories || []).join(" ")}`;
  return DETAIL_RE.test(blob);
}

function classify(card, { checkSites = false, headIds = new Set() } = {}) {
  if (headIds.has(String(card.id))) return null;
  if (!isDetailing(card)) return null;
  const ratings = Number(card.ratings ?? card.ratingCount ?? 0);
  if (ratings >= MAX_RATING) return null;
  if (card.goodPlace) return null;

  const url = (card.url || "").trim();
  const phone = (card.phone || "").trim();
  const messengers = card.messengers || [];

  if (isSocialOrEmpty(url)) {
    if (!phone && messengers.length === 0) return null;
    return { reason: "no_site" };
  }
  if (isYandexBizSite(url)) return { reason: "yandex_site" };

  if (!checkSites) return null;

  // Cheap poor-site heuristic for smoke (no screenshot): dead/thin host
  if (card.siteStatus === "dead" || card.siteStatus === "suspended") {
    return { reason: "poor_site" };
  }
  if (card.siteStatus === "thin") return { reason: "poor_site" };
  return null;
}

function mapsUrl(id) {
  return `https://yandex.ru/maps/org/${id}/`;
}

function run(cards, opts = {}) {
  const seen = new Set();
  const keepers = [];
  for (const card of cards) {
    const id = String(card.id || "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const hit = classify(card, opts);
    if (!hit) continue;
    keepers.push({
      id,
      name: card.name,
      reason: hit.reason,
      ratings: card.ratings ?? card.ratingCount ?? null,
      phone: card.phone || "",
      messengers: card.messengers || [],
      url: card.url || "",
      address: card.address || "",
      maps: mapsUrl(id),
    });
  }
  return keepers;
}

function writeReport(keepers) {
  mkdirSync(outDir, { recursive: true });
  const jsonPath = join(outDir, "smoke.json");
  writeFileSync(jsonPath, JSON.stringify(keepers, null, 2));
  const rows = keepers
    .map(
      (k) =>
        `<tr><td>${escape(k.name)}</td><td>${k.reason}</td><td>${k.ratings ?? "—"}</td><td>${escape(k.phone)}</td><td>${escape(k.url || "—")}</td><td><a href="${k.maps}" target="_blank">maps</a></td></tr>`
    )
    .join("\n");
  const html = `<!doctype html><meta charset="utf-8"><title>Smoke leads</title>
<style>body{font:14px/1.4 system-ui;padding:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:8px;text-align:left}th{background:#111;color:#eee}</style>
<h1>Smoke prospects (${keepers.length})</h1>
<table><thead><tr><th>Name</th><th>Reason</th><th>Ratings</th><th>Phone</th><th>URL</th><th>Maps</th></tr></thead>
<tbody>${rows}</tbody></table>`;
  writeFileSync(join(outDir, "smoke.html"), html);
  return jsonPath;
}

function escape(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const args = process.argv.slice(2);
const fixtureIdx = args.indexOf("--fixture");
const checkSites = args.includes("--check-sites");
let cards;
if (fixtureIdx >= 0) {
  cards = JSON.parse(readFileSync(args[fixtureIdx + 1], "utf8"));
} else if (!process.stdin.isTTY) {
  cards = JSON.parse(readFileSync(0, "utf8"));
} else {
  console.error("Pass --fixture path.json or pipe JSON cards on stdin");
  process.exit(1);
}

const headIds = new Set(
  (cards.headListIds || []).map(String)
);
const list = Array.isArray(cards) ? cards : cards.cards || [];
const keepers = run(list, { checkSites, headIds });
const path = writeReport(keepers);
console.log(`Kept ${keepers.length} / ${list.length} scanned`);
for (const k of keepers) {
  console.log(`- [${k.reason}] ${k.name} · ${k.phone || "no phone"} · ${k.url || "no url"}`);
}
console.log(`Wrote ${path}`);
