#!/usr/bin/env node
// Expressway junctions, signed destinations and numbered roads of South Korea from OpenStreetMap (ODbL) through an Overpass
// mirror, one box of about a province at a time, into raw/osm/road-signs/ (git-ignored). A box already on disk is not asked
// for again. One request at a time, a pause between boxes, and a longer wait each time the server answers 429 or 504.
// Then: node scripts/bake-road-signs.mjs
// Use: node scripts/fetch-osm-road-signs.mjs [--endpoint=URL] [--only=3,4]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const RAW_DIR = path.join(ROOT, 'raw/osm/road-signs');
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const EP = arg('endpoint') || 'https://overpass.kumi.systems/api/interpreter';
const UA = 'koop-road-signs-bake/1.0 (https://github.com/yj-yu/koreaworld-rpg)';
const PAUSE = 8e3, sleep = ms => new Promise(r => setTimeout(r, ms));

// South, west, north, east. Mainland and Jeju in boxes of .95 degrees, Ulleung apart.
export const BOXES = [];
for (let la = 33; la < 38.69; la += .95) for (let lo = 125.9; lo < 129.69; lo += .95) BOXES.push([la, lo, la + .95, lo + .95].map(v => +v.toFixed(2)));
BOXES.push([37.4, 130.7, 37.6, 131]);

const ROAD = '^(motorway|trunk|primary|secondary)$';
export const query = box => `[out:json][timeout:170][bbox:${box.join(',')}];
(node["highway"="motorway_junction"];
 way["highway"~"^(motorway|trunk|primary|secondary)(_link)?$"]["destination"];
 way["highway"~"${ROAD}"]["ref"];
);out tags geom qt;
relation["route"="road"]["network"~"^KR:"];out body qt;`;

async function ask(box) {
  for (let k = 0, wait = 15e3; k < 12; k++, wait = Math.min(wait * 2, 300e3)) {
    try {
      const r = await fetch(EP, { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(query(box)), signal: AbortSignal.timeout(240e3) });
      const t = await r.text();
      if (r.ok && t.startsWith('{')) {
        const j = JSON.parse(t);
        // a timeout inside the server comes back as 200 with a remark and half the rows
        if (!j.remark) return j;
        console.log(`[road-signs] ${box}: ${j.remark.slice(0, 80)}, retry in ${wait / 1e3} s`);
      } else console.log(`[road-signs] ${box}: ${r.status}, retry in ${wait / 1e3} s`);
    } catch (e) { console.log(`[road-signs] ${box}: ${e.message}, retry in ${wait / 1e3} s`); }
    await sleep(wait);
  }
  throw Error(`no answer for ${box}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  const only = arg('only')?.split(',').map(Number);
  for (const [i, box] of BOXES.entries()) {
    const f = path.join(RAW_DIR, `box-${i}.json`);
    if (fs.existsSync(f) || (only && !only.includes(i))) continue;
    const j = await ask(box);
    const out = { source: 'OpenStreetMap contributors (ODbL), Overpass API', fetched: new Date().toISOString().slice(0, 10), osm: j.osm3s?.timestamp_osm_base, box, elements: j.elements };
    // U+00B7, U+2013 and U+2014 are banned in every file of the repository
    fs.writeFileSync(f, JSON.stringify(out).replace(/\u00b7/g, ',').replace(/[\u2013\u2014]/g, '-'));
    console.log(`[road-signs] box ${i} ${box}: ${j.elements.length} elements, ${(fs.statSync(f).size / 1e6).toFixed(1)} MB`);
    await sleep(PAUSE);
  }
  console.log('[road-signs] all boxes in', path.relative(ROOT, RAW_DIR));
}
