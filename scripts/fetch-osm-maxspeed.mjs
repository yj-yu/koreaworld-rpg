#!/usr/bin/env node
// Posted speed limits of South Korea from OpenStreetMap (ways with highway and maxspeed, ODbL), through Overpass.
// Out: raw/osm/maxspeed/<south>_<west>.json, one cached response per one degree box (git-ignored). A box already there is not
// asked again, so an interrupted run resumes. One request at a time, a pause between them, a longer one after 429 or 504.
// Next: node scripts/bake-regional-speed.mjs
// Use: node scripts/fetch-osm-maxspeed.mjs [--endpoint=https://overpass.kumi.systems/api/interpreter] [--pause=6]
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { BOXES, boxFile } from './lib/regional-speed/boxes.mjs';

const arg = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const ENDPOINT = arg('endpoint', 'https://overpass.kumi.systems/api/interpreter'), PAUSE = +arg('pause', 6) * 1000, TRIES = 5;
const OUT = new URL('../raw/osm/maxspeed/', import.meta.url);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const query = ([s, w, n, e]) => `[out:json][timeout:240];way["highway"]["maxspeed"](${s},${w},${n},${e});out tags geom qt;`;

async function ask(box) {
  for (let k = 1; ; k++) {
    const r = await fetch(ENDPOINT, {
      method: 'POST', body: 'data=' + encodeURIComponent(query(box)),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'koreaworld-rpg regional speed limits bake (github.com/yj-yu/koreaworld-rpg)' },
    }).catch(e => ({ ok: false, status: String(e.cause?.code || e.message) }));
    const text = r.ok ? await r.text() : '';
    // a busy server answers 200 with an error remark and no elements: that is not a result to keep
    if (r.ok && text.trimStart().startsWith('{') && !/"remark"\s*:\s*"runtime error/.test(text)) return text;
    if (k === TRIES) throw Error(`${boxFile(box)}: ${r.status} after ${TRIES} tries`);
    const wait = PAUSE * 2 ** k * (r.status === 429 || r.status === 504 ? 2 : 1);
    console.log(`${boxFile(box)}: ${r.ok ? 'server busy' : r.status}, again in ${wait / 1000} s`);
    await sleep(wait);
  }
}

mkdirSync(OUT, { recursive: true });
let asked = 0, ways = 0;
for (const box of BOXES) {
  const file = new URL(boxFile(box), OUT);
  if (existsSync(file)) continue;
  if (asked++) await sleep(PAUSE);
  const text = await ask(box), n = JSON.parse(text).elements.length, part = new URL(boxFile(box) + '.part', OUT);
  writeFileSync(part, text); renameSync(part, file);
  ways += n;
  console.log(`${boxFile(box)}: ${n} ways`);
}
console.log(`[fetch-osm-maxspeed] ${asked} of ${BOXES.length} boxes asked, ${ways} ways -> raw/osm/maxspeed/`);
