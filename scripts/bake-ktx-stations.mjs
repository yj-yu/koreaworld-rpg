#!/usr/bin/env node
// Bake the doors of the regional KTX stations (Dongdaegu, Busan, Gwangju-Songjeong, Daejeon) for public/props-ext/ktx-stations.js.
// Input: raw/osm/ktx-stations.json (node scripts/fetch-osm-ktx-stations.mjs, OpenStreetMap contributors, ODbL).
// Output: public/props-ext/ktx-stations.json  s: [[name, x, z, [[x, z, yaw deg, est], ...]]]
//   x, z: the station point (game metres, 0.1 m): the OSM railway=station node of that name nearest the rail-data point, else that point.
//   doors: the mouth point just outside the wall, yaw of the outward direction as the metro canopies ((-sin y, -cos y) points out).
// Doors: OSM railway=train_station_entrance nodes within 350 m, and entrance=* nodes on a building=train_station outline (est 0).
// With fewer than 2: estimated (est 1), 3 doors along the station building's longest wall facing a road: the building is the OSM
// building=train_station outline, else the largest regional footprint within 150 m of the station point (public/korea/m_*.bin, read
// only); the wall is the one of 15 m or more whose middle is nearest a road (public/korea/r_*.bin, read only); doors at 30, 50 and 70 %
// along it, 0.6 m out. A door on the carriageway or inside another building is left out.
// Use: node scripts/bake-ktx-stations.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { createKoreaTiles } from './lib/korea-tiles.mjs';
import { RAIL_DATA } from '../public/journey/rail-data.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/ktx-stations.json'), OUT = path.join(ROOT, 'public/props-ext/ktx-stations.json');
const CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) {
  if (CHECK && fs.existsSync(OUT)) { const j = JSON.parse(fs.readFileSync(OUT, 'utf8')); console.log(`[ktx-stations] --check: no raw input, output has ${j.s.length} stations (skipped)`); process.exit(0); }
  console.log('[ktx-stations] raw/osm/ktx-stations.json missing, run node scripts/fetch-osm-ktx-stations.mjs first (skipped)'); process.exit(0);
}
const K = createKoreaTiles(ROOT), { xz, segP } = K;
const J = JSON.parse(fs.readFileSync(RAW, 'utf8').replace(/\u00b7/g, ',').replace(/[\u2013\u2014]/g, '-')), st = {}, inc = k => (st[k] = (st[k] || 0) + 1);
const area = P => { let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += (P[j] - P[i]) * (P[j + 1] + P[i + 1]); return Math.abs(a) / 2; };
const cen = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / (P.length / 2), z / (P.length / 2)]; };
const r1 = v => Math.round(v * 10) / 10, deg = (fx, fz) => r1(Math.atan2(-fx, -fz) * 180 / Math.PI);
const S = [];
for (const [name, { lat, lon, els }] of Object.entries(J.stations)) {
  const base = name.replace(/역$/, '');
  let [px, pz] = xz(lon, lat);
  const stn = els.filter(e => e.type === 'node' && e.tags?.railway === 'station' && (e.tags.name || '').replace(/역$/, '') === base)
    .map(e => xz(e.lon, e.lat)).sort((a, b) => Math.hypot(a[0] - px, a[1] - pz) - Math.hypot(b[0] - px, b[1] - pz))[0];
  if (stn) { [px, pz] = stn; inc('station point from OSM'); } else inc('station point from rail-data');
  K.around(px, pz);
  const osmB = els.filter(e => e.tags?.building === 'train_station' && e.geometry?.length > 3).map(e => e.geometry.flatMap(g => xz(g.lon, g.lat))).sort((a, b) => area(b) - area(a))[0];
  const bld = osmB || K.bldsNear(px, pz, 150).filter(b => area(b.P) > 1500).map(b => b.P).sort((a, b) => area(b) - area(a))[0];
  const bc = bld ? cen(bld) : [px, pz], doors = [];
  const add = (x, z, est) => {
    let fx = x - bc[0], fz = z - bc[1]; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
    if (doors.some(d => Math.hypot(d[0] - x, d[1] - z) < 6)) return inc('door duplicate (< 6 m)');
    if (K.inRoad(x, z)) return inc('door on the carriageway (left out)');
    doors.push([r1(x), r1(z), deg(fx, fz), est]);
  };
  for (const e of els) {
    const t = e.tags || {}; if (e.type !== 'node') continue;
    const [x, z] = xz(e.lon, e.lat);
    if (t.railway === 'train_station_entrance' || (t.entrance && osmB && (() => { for (let i = 0; i + 3 < osmB.length; i += 2) if (segP(x, z, osmB[i], osmB[i + 1], osmB[i + 2], osmB[i + 3])[0] < 3) return true; return false; })())) { add(x, z, 0); inc('doors OSM'); }
  }
  if (doors.length < 2 && bld) {
    // the station building's walls of 15 m or more, nearest a road first; take the first whose doors (30, 50, 70 % along, 0.6 m out on
    // the side away from the building middle) stand on clear ground: at least 4 m from the carriageway edge, not in another building
    const walls = [];
    for (let i = 0, j = bld.length - 2; i < bld.length; j = i, i += 2) {
      const ax = bld[j], az = bld[j + 1], bx = bld[i], bz = bld[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 15) continue;
      let nx = -(bz - az) / L, nz = (bx - ax) / L;
      if ((((ax + bx) / 2 - bc[0]) * nx + ((az + bz) / 2 - bc[1]) * nz) < 0) { nx = -nx; nz = -nz; }
      const mx = (ax + bx) / 2 + nx * 3, mz = (az + bz) / 2 + nz * 3, rd = Math.min(...K.segsNear(mx, mz, 120).map(e => segP(mx, mz, e[0], e[1], e[2], e[3])[0] - e[4]), 1e9);
      walls.push({ ax, az, bx, bz, nx, nz, rd });
    }
    walls.sort((p, q) => p.rd - q.rd);
    const roadGap = (x, z) => Math.min(...K.segsNear(x, z, 20).map(e => segP(x, z, e[0], e[1], e[2], e[3])[0] - e[4]), 1e9);
    for (const w of walls) {
      const pts = [.3, .5, .7].map(f => [w.ax + (w.bx - w.ax) * f + w.nx * .6, w.az + (w.bz - w.az) * f + w.nz * .6]).filter(([x, z]) => roadGap(x, z) >= 4 && !K.inBld(x, z));
      if (pts.length < 2) { inc('wall without clear ground (next wall)'); continue; }
      for (const [x, z] of pts) { doors.push([r1(x), r1(z), deg(w.nx, w.nz), 1]); inc('doors estimated'); }
      break;
    }
  }
  if (!doors.length) inc('station with no door');
  S.push([name, r1(px), r1(pz), doors]);
}
const out = { source: J.source + ', fetched ' + J.fetched + '; scripts/bake-ktx-stations.mjs (est 1 doors estimated from regional building footprints)', s: S };
const txt = JSON.stringify(out);
console.log('[ktx-stations]', S.map(s => `${s[0]} ${s[3].length} doors (${s[3].filter(d => d[3]).length} est)`).join(', '), st, `${(txt.length / 1024).toFixed(1)} KB`);
if (CHECK) {
  const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (old !== txt) { console.error('[ktx-stations] --check: output differs, rerun the bake'); process.exit(1); }
  console.log('[ktx-stations] --check OK'); process.exit(0);
}
fs.writeFileSync(OUT, txt);
console.log('[ktx-stations] wrote', path.relative(ROOT, OUT));
