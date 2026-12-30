#!/usr/bin/env node
// Road furniture points of South Korea from OpenStreetMap (ODbL) through an Overpass mirror -> raw/road-furniture/box_*.json (git-ignored).
//   Asked for: highway=stop and give_way nodes, barrier=height_restrictor nodes, amenity=parking_entrance nodes,
//   barrier=lift_gate nodes, traffic_calming nodes and ways.
//   One request at a time over boxes of 2 by 1.5 degrees, a pause between them, a longer wait after 504.
//   A 429 ends the run at once: requests sent during a block make the block longer.
//   A box already in raw/ is not asked again (delete the file to refresh it). Next: node scripts/road-furniture/parse.mjs
// Use: node scripts/road-furniture/fetch.mjs [--url https://.../api/interpreter]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..'), RAW = path.join(ROOT, 'raw/road-furniture');
const arg = process.argv.indexOf('--url');
const URL_ = arg > 0 ? process.argv[arg + 1] : 'https://overpass.openstreetmap.fr/api/interpreter';
const AGENT = 'koreaworld-rpg road furniture bake (github.com/yj-yu/koreaworld-rpg)';
const PAUSE = 8000, TRIES = 5;
// south, west, north, east of the country with its islands
export const BOUNDS = [33.0, 124.5, 38.7, 131.0], STEP = [1.5, 2];

export function boxes([s, w, n, e] = BOUNDS, [dy, dx] = STEP) {
  const out = [];
  for (let a = s; a < n - 1e-9; a += dy) for (let b = w; b < e - 1e-9; b += dx) out.push([a, b, Math.min(n, a + dy), Math.min(e, b + dx)].map(v => +v.toFixed(4)));
  return out;
}

export const query = box => `[out:json][timeout:180][bbox:${box.join(',')}];
(
  node["highway"~"^(stop|give_way)$"];
  node["barrier"~"^(height_restrictor|lift_gate)$"];
  node["amenity"="parking_entrance"];
  node["traffic_calming"];
  way["traffic_calming"];
);
out tags center qt;`;

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function ask(box) {
  for (let i = 0, wait = 20000; i < TRIES; i++, wait *= 2) {
    const r = await fetch(URL_, { method: 'POST', body: 'data=' + encodeURIComponent(query(box)), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': AGENT } }).catch(e => ({ ok: false, status: String(e) }));
    if (r.ok) {
      const j = JSON.parse(await r.text());
      // a timeout inside Overpass comes back as 200 with a remark and part of the rows
      if (!j.remark) return j;
      console.warn(`[road-furniture] ${box}: ${j.remark}`);
    } else if (r.status === 429) throw new Error(`429 for box ${box}: the server asks this address to stop, try again later or pass another --url`);
    else console.warn(`[road-furniture] ${box}: ${r.status}, waiting ${wait / 1000} s`);
    await sleep(wait);
  }
  throw new Error(`no answer for box ${box}`);
}

if (import.meta.filename === path.resolve(process.argv[1])) {
  fs.mkdirSync(RAW, { recursive: true });
  let asked = 0;
  for (const box of boxes()) {
    const file = path.join(RAW, `box_${box.join('_')}.json`);
    if (fs.existsSync(file)) continue;
    if (asked++) await sleep(PAUSE);
    const j = await ask(box);
    fs.writeFileSync(file, JSON.stringify({ box, url: URL_, fetched: new Date().toISOString(), osmBase: j.osm3s?.timestamp_osm_base, copyright: j.osm3s?.copyright, elements: j.elements }));
    console.log(`[road-furniture] ${box}: ${j.elements.length} elements`);
  }
  console.log(`[road-furniture] ${boxes().length} boxes in raw/road-furniture (${asked} asked now)`);
}
