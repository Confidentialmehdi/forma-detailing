#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
const out = `/* Auto-generated from site.config.json — run: node tools/sync-config.mjs */
window.SITE = ${JSON.stringify(config, null, 2)};
`;
writeFileSync(join(root, "js/site-config.js"), out);
console.log("Wrote js/site-config.js from site.config.json");
