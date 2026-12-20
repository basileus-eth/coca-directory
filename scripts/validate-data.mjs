#!/usr/bin/env node
// Fail if data/people.json has a non-http(s) URL, a shortener (unless that
// exact URL is marked in data/dead-links.json), a repeated
// handle, or a person without a handle or name. Also fail on an incomplete,
// malformed, or unused entry in data/dead-links.json.

import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PEOPLE = path.join(ROOT, "data/people.json");
const SHORTENERS = new Set([
  "shorturl.at", "bit.ly", "tinyurl.com", "t.co", "ow.ly",
  "buff.ly", "is.gd", "cutt.ly", "rb.gy", "spoti.fi",
]);
const SCHEME_RE = /\b[a-z][a-z0-9+.-]*:[^\s<>"']+/gi;
const LABELED_HTTP = /^([a-z][a-z0-9+.-]*):(https?:\/\/.+)$/i;
const OPAQUE = new Set(["javascript", "data", "vbscript", "blob", "file"]);

function hostOf(value) {
  try { return new URL(value).hostname.toLowerCase().replace(/^www\./, ""); }
  catch { return ""; }
}

function httpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch { return false; }
}

const problems = [];
const directory = JSON.parse(await fs.readFile(PEOPLE, "utf8"));
const DEAD = path.join(ROOT, "data/dead-links.json");
const dead = JSON.parse(await fs.readFile(DEAD, "utf8"));
const seen = new Map();

(directory.people || []).forEach((person, index) => {
  const label = person.handle || `person ${index + 1}`;
  if (!String(person.handle || "").trim()) problems.push(`${label}: missing handle`);
  if (!String(person.name || "").trim()) problems.push(`${label}: missing name`);
  const key = String(person.handle || "").toLowerCase();
  if (key) {
    if (seen.has(key)) problems.push(`${label}: handle repeats ${seen.get(key)}`);
    else seen.set(key, person.handle);
  }

  const urls = [];
  if (person.website) urls.push(["website", person.website]);
  for (const link of person.bioLinks || []) urls.push(["bioLinks", link]);
  for (const match of String(person.bio || "").match(SCHEME_RE) || []) {
    const cleaned = match.replace(/[.,;:)…]+$/u, "");
    const labeled = LABELED_HTTP.exec(cleaned);
    const value = labeled && !OPAQUE.has(labeled[1].toLowerCase())
      ? labeled[2].replace(/[.,;:)…]+$/u, "")
      : cleaned;
    urls.push(["bio", value]);
  }

  for (const [where, value] of urls) {
    if (!httpUrl(value)) {
      problems.push(`${label}: ${where} is not an http(s) URL: ${value}`);
      continue;
    }
    const host = hostOf(value);
    // a short link that no longer resolves stays as the artist wrote it, marked in dead-links.json
    if (SHORTENERS.has(host) && !Object.hasOwn(dead.urls || {}, value)) problems.push(`${label}: ${where} still uses shortener ${host}: ${value}`);
  }
});

// data/dead-links.json: each entry needs a since date and a note; a listed URL must still be in the data.
const allUrls = new Set((directory.people || []).flatMap(p => [p.website, ...(p.bioLinks || [])]).filter(Boolean));
for (const kind of ["hosts", "urls"]) {
  if (typeof dead[kind] !== "object" || dead[kind] === null || Array.isArray(dead[kind])) problems.push(`dead-links: "${kind}" must be an object, even when empty ({})`);
}
for (const [kind, entries] of [["hosts", dead.hosts || {}], ["urls", dead.urls || {}]]) {
  for (const [key, entry] of Object.entries(entries)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entry?.since || "") || !String(entry?.note || "").trim()) {
      problems.push(`dead-links ${kind} ${key}: needs a since date (YYYY-MM-DD) and a note`);
    }
    if (kind === "hosts" && !/^(?!www\.)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(key)) problems.push(`dead-links hosts ${key}: write a bare host such as foundation.app`);
    if (kind === "urls" && !allUrls.has(key)) problems.push(`dead-links urls ${key}: no website or bioLinks entry uses it; remove it`);
  }
}

if (problems.length) {
  for (const problem of problems) console.error(problem);
  console.error(`${problems.length} problem${problems.length === 1 ? "" : "s"}`);
  process.exit(1);
}
console.log(`OK: ${directory.people.length} people`);
