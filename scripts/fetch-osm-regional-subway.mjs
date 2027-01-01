#!/usr/bin/env node
// Fetch regional metro stations and their entrances (Busan, Daegu, Gwangju, Daejeon) from OpenStreetMap (ODbL) through the public
// Overpass API into raw/osm/regional-subway.json (gitignored). One query per city, with backoff when the server is busy.
// Then: node scripts/bake-regional-subway.mjs
// Use: node scripts/fetch-osm-regional-subway.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'raw/osm/regional-subway.json');
// south, west, north, east: each city's metro network with a margin (Busan includes the Busan-Gimhae light rail and Yangsan)
export const CITIES = [
  ['busan', [34.98, 128.85, 35.42, 129.30]],
  ['daegu', [35.78, 128.40, 36.00, 128.75]],
  ['gwangju', [35.08, 126.75, 35.25, 126.95]],
  ['daejeon', [36.25, 127.28, 36.45, 127.48]],
];
const EP = ['https://overpass-api.de/api/interpreter'];
const q = b => `[out:json][timeout:120];(node["railway"="subway_entrance"](${b});node["railway"="train_station_entrance"](${b});` +
  `nwr["station"~"^(subway|light_rail|monorail)$"](${b});nwr["railway"="station"]["subway"="yes"](${b});` +
  `nwr["public_transport"="stop_area"]["subway"="yes"](${b}););out center tags;`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = { source: 'OpenStreetMap contributors (ODbL), Overpass API', fetched: new Date().toISOString().slice(0, 10), cities: {} };
for (const [name, bb] of CITIES) {
  let ok = false;
  for (let k = 0, wait = 20e3; k < 10 && !ok; k++, wait = Math.min(wait * 2, 240e3)) {
    const ep = EP[k % EP.length];
    try {
      const r = await fetch(ep, { method: 'POST', headers: { 'user-agent': 'seoulworld-rpg-bake/1.0', 'content-type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q(bb.join(','))) });
      const t = await r.text();
      if (r.ok && t.startsWith('{')) { out.cities[name] = JSON.parse(t).elements; ok = true; console.log(`[fetch] ${name}: ${out.cities[name].length} elements (${ep})`); break; }
      console.log(`[fetch] ${name}: ${r.status} from ${ep}, retry in ${wait / 1e3} s`);
    } catch (e) { console.log(`[fetch] ${name}: ${e.message}, retry in ${wait / 1e3} s`); }
    await sleep(wait);
  }
  if (!ok) { console.error(`[fetch] ${name}: failed`); process.exit(1); }
  await sleep(5e3);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
// the repo bans U+00B7, U+2013, U+2014 in every file (tests/community-oss.mjs): OSM names write them as ',' and '-'
fs.writeFileSync(OUT, JSON.stringify(out).replace(/\u00b7/g, ',').replace(/[\u2013\u2014]/g, '-'));
console.log('[fetch] wrote', path.relative(ROOT, OUT));
