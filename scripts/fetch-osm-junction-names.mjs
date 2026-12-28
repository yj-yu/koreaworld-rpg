#!/usr/bin/env node
// Named road junctions of South Korea from OpenStreetMap (ODbL) through an Overpass mirror, in boxes of two degrees, into
// raw/osm/junction-names/ (git-ignored). A box already on disk is not asked for again. One request at a time with 10 s between
// boxes. After a 429, a 504 or a server timeout the script waits 5 minutes, and it leaves a box alone after two failures.
// Then: node scripts/bake-junction-names.mjs
// Use: node scripts/fetch-osm-junction-names.mjs [--endpoint=URL] [--only=3,4]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const RAW_DIR = path.join(ROOT, 'raw/osm/junction-names');
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const EP = arg('endpoint') || 'https://overpass.kumi.systems/api/interpreter';
const UA = 'koop-junction-names-bake/1.0 (https://github.com/yj-yu/koreaworld-rpg)';
const PAUSE = 10e3, BACK_OFF = 300e3, TRIES = 2, sleep = ms => new Promise(r => setTimeout(r, ms));

// South, west, north, east
export const BOXES = [
  [33, 125.8, 35, 127.5], [33, 127.5, 35, 129.5],
  [35, 125.8, 37, 127.5], [35, 127.5, 37, 129.7],
  [37, 125.8, 38.7, 127.5], [37, 127.5, 38.7, 129.5], [37.4, 130.7, 37.6, 131],
];

// Named junction nodes, named signals and named roundabouts. Expressway junctions are baked by bake-road-signs.mjs.
export const query = box => `[out:json][timeout:170][bbox:${box.join(',')}];
(node["junction"]["name"]["highway"!="motorway_junction"];
 node["highway"="traffic_signals"]["name"];
 way["junction"~"^(roundabout|circular|yes)$"]["name"];
);out tags center qt;`;

async function ask(box) {
  for (let k = 0; k < TRIES; k++) {
    if (k) await sleep(BACK_OFF);
    try {
      const r = await fetch(EP, { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(query(box)), signal: AbortSignal.timeout(240e3) });
      const t = await r.text();
      const j = r.ok && t.startsWith('{') ? JSON.parse(t) : null;
      // a timeout inside the server comes back as 200 with a remark and half the rows
      if (j && !j.remark) return j;
      console.log(`[junction-names] ${box}: ${j?.remark.slice(0, 80) || r.status}`);
    } catch (e) { console.log(`[junction-names] ${box}: ${e.message}`); }
  }
  return null;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  const only = arg('only')?.split(',').map(Number), lost = [];
  for (const [i, box] of BOXES.entries()) {
    const f = path.join(RAW_DIR, `box-${i}.json`);
    if (fs.existsSync(f) || (only && !only.includes(i))) continue;
    const j = await ask(box);
    if (!j) { lost.push(i); continue; }
    const out = { source: 'OpenStreetMap contributors (ODbL), Overpass API', osm: j.osm3s?.timestamp_osm_base, box, elements: j.elements };
    fs.writeFileSync(f, JSON.stringify(out));
    console.log(`[junction-names] box ${i} ${box}: ${j.elements.length} elements`);
    await sleep(PAUSE);
  }
  if (lost.length) { console.error('[junction-names] no answer for boxes', lost.join(', ')); process.exit(1); }
}
