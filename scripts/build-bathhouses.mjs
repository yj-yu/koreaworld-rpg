#!/usr/bin/env node
/**
 * build-bathhouses.mjs: where the chimneys of the neighbourhood bathhouses of public/props-ext/bathhouses.js stand.
 *   Input: the registered shops of public/chunks/s_*.json (bathhouses and saunas by their name), the buildings, roads and ground of
 *   public/chunks as the chunk worker builds them, and the parked cars of public/data/parking.
 *   A bathhouse is a real point of the map. Its building is the one the point lies in, or the nearest within NEAR m, if it is an ordinary one
 *   up to TALL m high: no landmark, glass tower or apartment block. Places inside a bathhouse (canteen, barber, shop) and pet baths do not count.
 *   Estimates (추정): that a chimney stands there (SHARE of the older kinds of name, none for the newer steam rooms), its place, height, build
 *   and size. No public list says which bathhouses of Seoul still have theirs. Heights follow the chimneys other cities report (11 to 30 m).
 *   Place: on free ground against a wall without a shop front, where no way through is closed. Without such a spot there is none.
 *   Row: [x, z, y, h, ux, uz, half width, build, turn]: middle and foot of the shaft, height over the foot, direction along the wall behind it
 *   (which lies on the side (-uz, ux)), build 0 concrete 1 brick 2 round, turn 1 if the letters look along the wall.
 *   Names are not written.
 * Usage: node scripts/build-bathhouses.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { area, segD, world } from './build-nurseries.mjs';
import { hash, pip } from '../public/props-ext/alley-life.js';
import { isBath } from '../public/props-ext/bathhouses.js';
import { beforeShop, keepsWay, shopStrips } from '../public/props-ext/parking-towers.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/props-ext/bathhouses-data.js');
const NEAR = 7, TALL = 19, SHARE = .8;
const NEWER = /찜질|불가마|숯|여성|스파|한증막|옥산|월드|홍보석|24|JCM|세$|주$|^남탕$/;
export const ordinary = (b, h) => !b.gw && !b.ridge && !b.pil && !b.porch && b.k !== 1 && Math.abs(area(b.pts)) > 70 && Math.abs(area(b.pts)) < 2200 && h > 4 && h < TALL;

const parkingTiles = new Map();
function parked(x, z) {
  const X = Math.floor(x / 2000), Z = Math.floor(z / 2000), k = X + '_' + Z;
  if (!parkingTiles.has(k)) {
    const p = path.join(ROOT, `public/data/parking/p_${k}.bin`), out = [];
    if (fs.existsSync(p)) { const b = fs.readFileSync(p); for (let i = 0, n = b.readUInt32LE(4); i < n; i++) out.push([X * 2000 + b.readUInt16LE(8 + i * 6) * .05, Z * 2000 + b.readUInt16LE(10 + i * 6) * .05]); }
    parkingTiles.set(k, out);
  }
  return parkingTiles.get(k);
}
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };

if (process.argv[1] === import.meta.filename) {
  const w = await world(), rows = [], out = [], why = {}, used = new Set(), no = k => { why[k] = (why[k] || 0) + 1; };
  for (const f of fs.readdirSync(DIR)) if (/^s_.*\.json$/.test(f)) for (const r of JSON.parse(fs.readFileSync(path.join(DIR, f)))) if (isBath(r[4], r[3])) rows.push(r);
  rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [x, z, , , name] of rows) {
    if (NEWER.test(name)) { no('newer kind'); continue; }
    w.around(x, z);
    const all = w.buildings(x, z, 70), edge = b => { let d = 1e9; for (let i = 0, n = b.pts.length / 2, j = n - 1; i < n; j = i++) d = Math.min(d, segD(x, z, [b.pts[j * 2], b.pts[j * 2 + 1], b.pts[i * 2], b.pts[i * 2 + 1]])); return d; };
    const [d, b] = all.map(b => [pip(x, z, b.pts) ? 0 : edge(b), b]).sort((p, q) => p[0] - q[0])[0] || [99];
    if (d > NEAR) { no('no building'); continue; }
    // the chunk worker of world() knows no ground: b.top is the height over the ground g (src/chunk-worker.js datum)
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, hs0 = Array.from({ length: b.pts.length / 2 }, (_, i) => w.H(b.pts[i * 2], b.pts[i * 2 + 1])), g = Math.min(hs0.reduce((p, q) => p + q) / hs0.length, w.H(cx, cz)), id = Math.round(b.x0 * 4) + ',' + Math.round(b.z0 * 4), seed = Math.round(cx * 4) * 7919 + Math.round(cz * 4);
    if (used.has(id)) { no('same building'); continue; }
    if (!ordinary(b, b.top)) { no('other building'); continue; }
    used.add(id);
    if (hash(seed, 1) > SHARE) { no('share'); continue; }
    const build = hash(seed, 2) < .42 ? 0 : hash(seed, 2) < .74 ? 1 : 2, half = [.62, .66, .72][build] + hash(seed, 3) * .1, roads = w.roads(cx, cz, 90), strips = shopStrips(all), cars = [[-60, -60], [60, -60], [-60, 60], [60, 60]].flatMap(([a, c]) => parked(cx + a, cz + c));
    const free = (px, pz) => !all.some(o => px > o.x0 && px < o.x1 && pz > o.z0 && pz < o.z1 && pip(px, pz, o.pts)), road = (px, pz) => roads.reduce((m, r) => Math.min(m, segD(px, pz, r) - r[4]), 99);
    const ground = (px, pz) => free(px, pz) && !w.coll.kindAt(px, pz) && road(px, pz) > 1 && !beforeShop(strips, px, pz) && !cars.some(q => Math.hypot(q[0] - px, q[1] - pz) < 2.5);
    const P = b.pts, n = P.length / 2, sg = area(P) < 0 ? -1 : 1, R = half * 1.1;
    let best = null;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux;
      if (L < 3 || b.tops?.[i] != null) continue;
      for (let s = half + .5; s <= L - half - .5; s += .5) {
        const px = ax + ux * s + nx * (half + .38), pz = az + uz * s + nz * (half + .38);
        let ok = true;
        for (let u = -1; ok && u <= 1; u += .5) for (let v = -.9; ok && v <= 1; v += .475) ok = ground(px + ux * u * (R + .15) + nx * v * (R + .1), pz + uz * u * (R + .15) + nz * v * (R + .1));
        if (!ok) continue;
        const hs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => w.H(px + a * half, pz + c * half));
        if (Math.max(...hs) - Math.min(...hs) > 1.2) continue;
        // near a corner, seen from the street but not in front of it
        const e = road(px, pz), score = Math.min(s, L - s) * .4 + Math.abs(Math.min(e, 14) - 7) * .3;
        if (best && score >= best.score) continue;
        if (run(keepsWay({ x: px, z: pz, ux, uz, nx, nz, w: half * 2 + .5, d: half * 2 + .7 }, free))) best = { x: px, z: pz, y: Math.min(...hs), ux: ux * sg, uz: uz * sg, score };
      }
    }
    if (!best) { no('no room'); continue; }
    // the letters look along the way to the nearest street, whichever pair of sides that is
    let near = 99, turn = 0;
    for (const r of roads) { const e = segD(best.x, best.z, r) - r[4]; if (e < near && Math.hypot(r[2] - r[0], r[3] - r[1]) > 3) { near = e; const t = Math.max(0, Math.min(1, ((best.x - r[0]) * (r[2] - r[0]) + (best.z - r[1]) * (r[3] - r[1])) / ((r[2] - r[0]) ** 2 + (r[3] - r[1]) ** 2))), X = r[0] + (r[2] - r[0]) * t - best.x, Z = r[1] + (r[3] - r[1]) * t - best.z; turn = Math.abs(X * best.ux + Z * best.uz) > Math.abs(X * best.uz - Z * best.ux) ? 1 : 0; } }
    // over the roofs round it: 6 to 10 m above its own, 16 to 28 m over the street
    const top = g + Math.max(16, Math.min(28, b.top + 6 + hash(seed, 4) * 4)), fix = (v, p) => +v.toFixed(p);
    out.push([fix(best.x, 2), fix(best.z, 2), fix(best.y, 2), fix(top - best.y, 1), fix(best.ux, 4), fix(best.uz, 4), fix(half, 2), build, turn]);
  }
  fs.writeFileSync(OUT, `// Written by scripts/build-bathhouses.mjs. Bathhouses: registered shops of the map. That a chimney stands there, its place and size are estimates (추정).\n// [x, z, y, height, ux, uz, half width, 0 concrete 1 brick 2 round, 1 letters look along the wall]\nexport const CHIMNEYS = [\n${out.map(r => '  ' + JSON.stringify(r).replaceAll(',', ', ') + ',').join('\n')}\n];\n`);
  console.log(rows.length, 'bathhouses,', out.length, 'chimneys', why);
  process.exit(0);
}
