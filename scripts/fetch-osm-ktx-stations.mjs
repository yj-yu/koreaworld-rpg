#!/usr/bin/env node
// Fetch the station buildings and entrances of the regional KTX stations (Dongdaegu, Busan, Gwangju-Songjeong, Daejeon) from
// OpenStreetMap (ODbL) through the public Overpass API into raw/osm/ktx-stations.json (gitignored). One small query per station
// (350 m around the station point in public/journey/rail-data.js), with backoff when the server is busy.
// Then: node scripts/bake-ktx-stations.mjs
// Use: node scripts/fetch-osm-ktx-stations.mjs
import fs from 'node:fs';
import path from 'node:path';
import { RAIL_DATA } from '../public/journey/rail-data.js';

export const KTX_STATIONS = ['동대구역', '부산역', '광주송정역', '대전역'];
const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'raw/osm/ktx-stations.json');
const EP = 'https://overpass-api.de/api/interpreter', sleep = ms => new Promise(r => setTimeout(r, ms));
const q = (la, lo) => `[out:json][timeout:90];(node["railway"="train_station_entrance"](around:350,${la},${lo});` +
  `nwr["building"="train_station"](around:350,${la},${lo});nwr["railway"="station"](around:350,${la},${lo});` +
  `node["entrance"](around:250,${la},${lo}););out geom tags;`;
const out = { source: 'OpenStreetMap contributors (ODbL), Overpass API', fetched: new Date().toISOString().slice(0, 10), stations: {} };
for (const name of KTX_STATIONS) {
  const st = RAIL_DATA.stations.find(s => s[0] === name); if (!st) { console.error('[fetch] no station', name); process.exit(1); }
  let ok = false;
  for (let k = 0, wait = 20e3; k < 10 && !ok; k++, wait = Math.min(wait * 2, 240e3)) {
    try {
      const r = await fetch(EP, { method: 'POST', headers: { 'user-agent': 'seoulworld-rpg-bake/1.0', 'content-type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q(st[1], st[2])) });
      const t = await r.text();
      if (r.ok && t.startsWith('{')) { out.stations[name] = { lat: st[1], lon: st[2], els: JSON.parse(t).elements }; ok = true; console.log(`[fetch] ${name}: ${out.stations[name].els.length} elements`); break; }
      console.log(`[fetch] ${name}: ${r.status}, retry in ${wait / 1e3} s`);
    } catch (e) { console.log(`[fetch] ${name}: ${e.message}, retry in ${wait / 1e3} s`); }
    await sleep(wait);
  }
  if (!ok) { console.error(`[fetch] ${name}: failed`); process.exit(1); }
  await sleep(5e3);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
// the repo bans U+00B7, U+2013, U+2014 in every file (tests/community-oss.mjs)
fs.writeFileSync(OUT, JSON.stringify(out).replace(/\u00b7/g, ',').replace(/[\u2013\u2014]/g, '-'));
console.log('[fetch] wrote', path.relative(ROOT, OUT));
