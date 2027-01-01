#!/usr/bin/env node
// [BLDG-A] V64 car-free downtown streets of the regional cities (public/traffic-ext/car-free.json, read by public/traffic-ext/car-free.js):
// OSM (ODbL) highway=pedestrian and highway=living_street ways (not areas) inside estimated downtown circles (ZONES), where the national
// road tiles carry some of them as car roads (gpu-a shots-1213-y Dongseong-ro 1: Daegu Jungang-daero 35.8698,128.5938 to 128.5956 and
// Dongseong-ro, both OSM living_street, are tile class 1 with half width 13 and 4 m, so regional traffic queued through the shopping
// street and the camera stood among the cars). The runtime cuts these spans out of the regional traffic graph and keeps parked cars off
// them. Which streets count as car-free is an estimate: every OSM pedestrian or living street inside a circle, whatever its access tags.
// [BLDG-A] V73 adds Cheongju Seongan-gil and Chuncheon Myeongdong (gpu-a shots-1214-l: 4-lane traffic and parked cars on the shopping
// streets) and fetches with the OSM API v0.6 map call, one bbox per zone (the Overpass mirrors answered with error pages; overpass-api.de
// is not to be used from this machine).
// Input: raw/osm/car-free-korea.json (OSM API, fetched with --fetch; raw/ is not in git). Output rows [kind (0 pedestrian, 1 living
// street), x0, z0, x1, z1, ...] in world metres (manifest origin), 0.1 m.
// Usage: node scripts/bake-car-free-streets.mjs [--fetch] [--check]   (no raw and no --fetch: nothing to do)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/car-free-korea.json'), OUT = path.join(ROOT, 'public/traffic-ext/car-free.json');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
// [id, lat, lon, radius m]: downtown shopping cores (estimated circles)
export const ZONES = [
  ['daegu-dongseong', 35.8691, 128.5953, 900],
  ['busan-nampo', 35.0985, 129.0305, 900],
  ['busan-seomyeon', 35.1565, 129.0590, 800],
  ['gwangju-chungjang', 35.1480, 126.9165, 900],
  ['daejeon-eunhaeng', 36.3285, 127.4275, 900],
  ['ulsan-seongnam', 35.5545, 129.3215, 700],
  // V73: Seongan-ro and Jungang-ro pedestrian streets and their side lanes; Myeongdong-gil and Geumgang-ro 62beon-gil
  ['cheongju-seongan', 36.6355, 127.4885, 550],
  ['chuncheon-myeongdong', 37.8788, 127.7268, 450],
];
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
if (FETCH) {
  // one OSM API map call per zone box (all nodes of the returned ways come with it); a box the API refuses (too many nodes) is split
  //   in four. Up to 3 tries a call, 10 s apart, 2 s between calls
  const W = new Map(), sleep = ms => new Promise(f => setTimeout(f, ms));
  const getMap = async (b, depth = 0) => {
    let r = null;
    for (let t = 0; t < 3 && !r?.ok; t++) {
      if (t) await sleep(10000);
      r = await fetch('https://api.openstreetmap.org/api/0.6/map?bbox=' + b.map(v => v.toFixed(5)).join(','), { headers: { 'user-agent': 'seoulworld-rpg-bake' } }).catch(() => null);
      if (r?.status === 400 && depth < 3) { const [w, so, e, n] = b, mx = (w + e) / 2, my = (so + n) / 2; for (const q of [[w, so, mx, my], [mx, so, e, my], [w, my, mx, n], [mx, my, e, n]]) await getMap(q, depth + 1); return; }
    }
    if (!r?.ok) throw new Error('osm api ' + r?.status);
    const x = await r.text(), N = new Map();
    for (const m of x.matchAll(/<node id="(\d+)"[^>]*?lat="([-\d.]+)" lon="([-\d.]+)"/g)) N.set(m[1], [+m[2], +m[3]]);
    for (const m of x.matchAll(/<way id="(\d+)"[^>]*>([\s\S]*?)<\/way>/g)) {
      const tg = Object.fromEntries([...m[2].matchAll(/<tag k="([^"]+)" v="([^"]*)"/g)].map(a => [a[1], a[2]]));
      if (!/^(pedestrian|living_street)$/.test(tg.highway || '') || W.has(+m[1])) continue;
      const g = [...m[2].matchAll(/<nd ref="(\d+)"/g)].map(a => N.get(a[1]));
      if (g.every(Boolean)) W.set(+m[1], { id: +m[1], hw: tg.highway, area: tg.area === 'yes', g: g.map(([la, lo]) => [la, lo]) });
    }
    await sleep(2000);
  };
  for (const z of ZONES) { const [, la, lo, r] = z, dla = r / 111000, dlo = r / (111000 * Math.cos(la * Math.PI / 180)); await getMap([lo - dlo, la - dla, lo + dlo, la + dla]); }
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ src: 'OpenStreetMap contributors (ODbL), OSM API ' + new Date().toISOString().slice(0, 10), ways: [...W.values()] }));
  console.log(`[car-free] fetched ${W.size} ways`);
}
if (!fs.existsSync(RAW)) { console.log('[car-free] raw/osm/car-free-korea.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const r1 = v => Math.round(v * 10) / 10, inZone = (la, lo) => ZONES.some(([, a, b, r]) => Math.hypot((la - a) * 111000, (lo - b) * 111000 * Math.cos(a * Math.PI / 180)) < r);
const rows = [];
for (const w of [...J.ways].sort((a, b) => a.id - b.id)) {
  if (w.area || w.g.length < 2 || !w.g.some(([la, lo]) => inZone(la, lo))) continue;
  rows.push([w.hw === 'pedestrian' ? 0 : 1, ...w.g.flatMap(([la, lo]) => toXZ(la, lo).map(r1))]);
}
const out = JSON.stringify({ src: J.src, note: 'OSM pedestrian and living_street ways in estimated downtown circles; estimated car-free', zones: ZONES, w: rows }) + '\n';
if (CHECK) {
  const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === out;
  console.log(ok ? `[car-free] check ok (${rows.length} ways)` : '[car-free] check: public/traffic-ext/car-free.json is stale'); process.exit(ok ? 0 : 1);
}
fs.writeFileSync(OUT, out);
console.log(`[car-free] ${rows.length} ways (${rows.filter(r => r[0] === 0).length} pedestrian, ${rows.filter(r => r[0] === 1).length} living street) -> ${path.relative(ROOT, OUT)} (${out.length} B)`);
