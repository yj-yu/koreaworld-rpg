#!/usr/bin/env node
// [BLDG-B] Underground shopping mall exits (public/props-ext/mall-exits.json): stair exits of the Jungang-ro underground mall, Daejeon,
// between Jungang-ro station and the Daejeon station mall (lead request 2026-12-13: Eunhaeng-dong evening crowds at the mall exits).
// OSM maps the station's exits (public/props-ext/regional-metro.json) and the east part of the corridor (way 1253187492, from
// 36.33125,127.43274 to 36.33015,127.42978), but no exit of the Jungang-ro part. So the exits are ESTIMATED: every STEP m along the
// road's OSM course (ways 28161124 and 928793620, ODbL; the points below) from the station, on both pavements, MOUTH_OUT m beyond the
// outer edge of the national tile roads carrying it (class 2 or lower within SNAP m, running the same way; a one-way pair counts as one road), the stairs along the pavement
// (the canopy turned as the station exits are: yaw -65 or 115 degrees), moved along up to SHIFT m when the spot is in a building or
// within 0.5 m of another tile road's carriageway, else left out.
// Rows as regional-metro.json e: [-1 (no station), x, z, yaw degrees, '' (no exit number: no plate), 1 (estimated)].
// Read by public/props-ext/metro-entrances.js (canopies, scene.userData.mx: public/npc/regional-crowd.js createMetroFlow).
// Usage: node scripts/bake-mall-exits.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/props-ext/mall-exits.json'), CHECK = process.argv.includes('--check');
// [name, OSM course [lat, lon] from the station end, distances along it m]
export const MALLS = [['Jungang-ro underground mall', [[36.32868, 127.42597], [36.32872, 127.4261], [36.32896, 127.42675], [36.3294, 127.4277], [36.32979, 127.42876], [36.32982, 127.42885], [36.33011, 127.4296]], [100, 200, 300]]];
export const STEP = 100, SNAP = 15, MOUTH_OUT = 2.6, SHIFT = 12;
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz], r1 = v => Math.round(v * 10) / 10;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) return { ok: true, arrayBuffer: async () => ab(fs.readFileSync(path.join(ROOT, 'public/data/korea-overview.bin'))) };
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join(ROOT, 'public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; return { ok: true, status: 200, arrayBuffer: async () => ab(fs.readFileSync(fp)) }; }
  return { ok: false, status: 404 };
};
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const chunks = new Map();
const chunk = async (x, z) => { const k = Math.floor(x / 500) + ',' + Math.floor(z / 500); if (!chunks.has(k)) { const [tx, tz] = k.split(',').map(Number); chunks.set(k, decodeChunk((await kr.buildChunk(tx, tz)).raw)); } return chunks.get(k); };
const segD = (x, z, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1; const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2)); return [Math.hypot(x - ax - vx * t, z - az - vz * t), ax + vx * t, az + vz * t]; };
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
// the roads and buildings of the 3 x 3 chunks around (x, z) (a tile road is kept by the chunk its line starts in, which can be 500 m off)
const near = async (x, z) => { const out = { roads: [], bldg: [] }; for (const dx of [-500, 0, 500]) for (const dz of [-500, 0, 500]) { const c = await chunk(x + dx, z + dz); if (!out.seen?.has(c)) { (out.seen ||= new Set()).add(c); out.roads.push(...c.roads); out.bldg.push(...c.buildings); } } return out; };
const free = (x, z, N, skip) => !N.bldg.some(b => pip(x, z, b.pts)) && !N.roads.some(q => { if (skip.has(q) || q.c > 5) return false; for (let i = 0; i + 3 < q.pts.length; i += 2) if (segD(x, z, q.pts[i], q.pts[i + 1], q.pts[i + 2], q.pts[i + 3])[0] < q.w / 2 + 0.5) return true; return false; });
const rows = [];
for (const [, course, at] of MALLS) {
  const P = course.map(([la, lo]) => toXZ(la, lo)), cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  for (const s of at) {
    let j = 1; while (j < P.length - 1 && cum[j] < s) j++;
    const t = (s - cum[j - 1]) / (cum[j] - cum[j - 1]), ux = (P[j][0] - P[j - 1][0]) / (cum[j] - cum[j - 1]), uz = (P[j][1] - P[j - 1][1]) / (cum[j] - cum[j - 1]);
    const x = P[j - 1][0] + (P[j][0] - P[j - 1][0]) * t, z = P[j - 1][1] + (P[j][1] - P[j - 1][1]) * t, N = await near(x, z);
    // the tile roads carrying the course here (class 2 or lower within SNAP m, running the same way; a one-way pair is two)
    const segs = [];
    for (const q of N.roads) { if (q.c > 2) continue; for (let i = 0; i + 3 < q.pts.length; i += 2) { const [d, cx, cz] = segD(x, z, q.pts[i], q.pts[i + 1], q.pts[i + 2], q.pts[i + 3]), vx = q.pts[i + 2] - q.pts[i], vz = q.pts[i + 3] - q.pts[i + 1], l = Math.hypot(vx, vz) || 1; if (d <= SNAP && Math.abs((vx * ux + vz * uz) / l) > 0.9) segs.push({ cx, cz, q }); } }
    if (!segs.length) continue;
    for (const side of [1, -1]) {
      const nx = -uz * side, nz = ux * side;
      // the outer edge on this side: the largest (signed offset + half width) of those roads
      let edge = -Infinity; for (const g of segs) edge = Math.max(edge, (g.cx - x) * nx + (g.cz - z) * nz + g.q.w / 2);
      const off = edge + MOUTH_OUT, skip = new Set(segs.map(g => g.q));
      let spot = null;
      for (const k of [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10, SHIFT, -SHIFT]) { const ex = x + nx * off + ux * k, ez = z + nz * off + uz * k; if (free(ex, ez, N, skip)) { spot = [ex, ez]; break; } }
      if (!spot) continue;
      // canopy yaw: its mouth (model -z) along the road, toward the station on one side and away on the other (as the station exits)
      const yd = Math.round(Math.atan2(side > 0 ? ux : -ux, side > 0 ? uz : -uz) * 180 / Math.PI * 10) / 10;
      rows.push([-1, r1(spot[0]), r1(spot[1]), yd, '', 1]);
    }
  }
}
globalThis.fetch = origFetch;
const out = { source: 'scripts/bake-mall-exits.mjs: ESTIMATED exits along the OSM course of Jungang-ro (ways 28161124, 928793620, OpenStreetMap contributors, ODbL) on the national road tiles; no exit positions are mapped', malls: MALLS.map(m => m[0]), e: rows };
const txt = JSON.stringify(out) + '\n';
if (CHECK) { const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (cur !== txt) { console.error('mall-exits.json is stale: rerun node scripts/bake-mall-exits.mjs'); process.exit(1); } console.log(`mall-exits.json up to date (${rows.length} exits)`); process.exit(0); }
fs.writeFileSync(OUT, txt);
console.log(`wrote ${path.relative(ROOT, OUT)}: ${rows.length} exits`);
process.exit(0);
