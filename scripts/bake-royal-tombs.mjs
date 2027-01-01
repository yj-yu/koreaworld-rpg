#!/usr/bin/env node
// [BLDG-A] V82 royal tomb precincts for public/props/royal-tombs.js (gpu-a shots-1214-w Gimhae: the Suro royal tomb 35.2330,128.8770 is
//   missing; OSM maps the burial mound as a building way, so the chunks draw it as an 18 m box, and the grounds read as empty paving).
//   Input raw/osm/royal-tombs.json (--fetch: OSM API v0.6 map call per site bbox, one per second, ODbL). Shapes and places only, no names.
//   Per site [id, bbox, mound way, precinct relation]:
//     mound: the tomb way ring: centre (area centroid), radius of the same-area circle, height 0.27 x diameter, 1.2 to 12 m (estimated,
//       the rule of scripts/bake-heritage-sites.mjs)
//     precinct: the outer ways of the relation joined into one ring
//     walls: barrier=wall ways with their middle inside the precinct or within WALL_NEAR m of its ring (OSM lines)
//     front (estimated): the mean direction from the mound centre to the OSM buildings inside the precinct within FRONT_R m (the shrine
//       halls stand in front of a royal tomb); spirit gate (hongsalmun, estimated place): on that axis from the first building within
//       AXIS_W m of it (the shrine hall; none: mound radius + 30 m) + GATE_PAST m outwards, the first spot whose 7 m span
//       is GATE_CLR m clear of buildings (OSM and chunk) and walls and inside the precinct by 6 m
//     grove (estimated): a TREE_STEP m grid with hashed jitter inside the precinct 3 m from its ring, kept GROVE_MOUND m beyond the mound
//       edge, 7 m off the axis from the mound to 6 m past the gate, 3 m off buildings, 2 m off walls, off roads (half width + 2 m)
//       and ponds; at most MAX_TREES, size 0.8 to 1.3 (hash)
//   node scripts/bake-royal-tombs.mjs --fetch   -> raw/osm/royal-tombs.json, then bake
//   node scripts/bake-royal-tombs.mjs [--check] -> public/props/royal-tombs-data.js (raw missing: skipped)
import fs from 'node:fs';
import path from 'node:path';
import { xz, cellOf, inPoly, segD, hash } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/royal-tombs.json'), OUT = path.join(ROOT, 'public/props/royal-tombs-data.js');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
// [id, [south, west, north, east], mound way, precinct relation]
export const SITES = [['gimhae-suro', [35.2310, 128.8740, 35.2355, 128.8805], 383085509, 5699905]];
export const WALL_NEAR = 5, FRONT_R = 80, AXIS_W = 10, GATE_PAST = 10, GATE_CLR = 1.5, GROVE_MOUND = 14, TREE_STEP = 9, MAX_TREES = 500;

if (FETCH) {
  const out = {};
  for (const [id, [s, w, n, e]] of SITES) {
    const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${w},${s},${e},${n}`, { headers: { 'User-Agent': 'seoulworld-rpg-bake' } });
    if (!r.ok) throw new Error(`[royal-tombs] ${id}: OSM API ${r.status}`);
    out[id] = (await r.json()).elements;
    await new Promise(f => setTimeout(f, 1100));
  }
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ fetched: new Date().toISOString(), sites: out }));
}
if (!fs.existsSync(RAW)) { console.log('[royal-tombs] raw/osm/royal-tombs.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const r1 = v => Math.round(v * 10) / 10;
const centroid = P => { let A = 0, cx = 0, cz = 0; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n, c = P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; A += c; cx += (P[2 * i] + P[2 * j]) * c; cz += (P[2 * i + 1] + P[2 * j + 1]) * c; } A /= 2; return [cx / (6 * A), cz / (6 * A), Math.abs(A)]; };
const ringD = (x, z, P) => { let m = Infinity; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; m = Math.min(m, segD(x, z, P[2 * i], P[2 * i + 1], P[2 * j], P[2 * j + 1])); } return m; };
const lineD = (x, z, L) => { let m = Infinity; for (let i = 0; i + 3 < L.length; i += 2) m = Math.min(m, segD(x, z, L[i], L[i + 1], L[i + 2], L[i + 3])); return m; };
const rows = [], stats = [];
for (const [id, , moundId, relId] of SITES) {
  const els = J.sites[id]; if (!els) throw new Error(`[royal-tombs] ${id} not in the raw file`);
  const E = new Map(els.map(e => [e.type[0] + e.id, e]));
  const nodesOf = w => w.nodes.map(i => { const n = E.get('n' + i); return xz(n.lon, n.lat); });
  // mound
  let MP = nodesOf(E.get('w' + moundId)); if (MP[0][0] === MP.at(-1)[0] && MP[0][1] === MP.at(-1)[1]) MP = MP.slice(0, -1);
  const [mx, mz, mA] = centroid(MP.flat()), mr = Math.sqrt(mA / Math.PI), mh = Math.min(12, Math.max(1.2, 0.27 * 2 * mr));
  // precinct: join the outer ways
  const parts = E.get('r' + relId).members.filter(m => m.type === 'way' && m.role !== 'inner').map(m => E.get('w' + m.ref).nodes.slice());
  let ring = parts.shift();
  while (parts.length) {
    const i = parts.findIndex(p => p[0] === ring.at(-1) || p.at(-1) === ring.at(-1)); if (i < 0) throw new Error(`[royal-tombs] ${id}: precinct ring does not close`);
    const p = parts.splice(i, 1)[0]; ring = ring.concat((p[0] === ring.at(-1) ? p : p.reverse()).slice(1));
  }
  if (ring[0] === ring.at(-1)) ring = ring.slice(0, -1);
  const PR = ring.flatMap(i => { const n = E.get('n' + i); return xz(n.lon, n.lat); });
  // buildings (OSM inside the precinct, chunk buildings around), walls, ponds, roads
  const osmB = [], walls = [], ponds = [];
  for (const e of els) {
    if (e.type !== 'way' || !e.tags) continue;
    const P = nodesOf(e).flat(), n = P.length / 2; let cx = 0, cz = 0; for (let i = 0; i < P.length; i += 2) { cx += P[i]; cz += P[i + 1]; } cx /= n; cz /= n;
    if (e.id === moundId) continue;
    if (e.tags.building && inPoly(cx, cz, PR)) osmB.push({ P, cx, cz });
    else if (e.tags.barrier === 'wall') { const k = Math.floor(n / 2), hx = n % 2 ? P[2 * k] : (P[2 * k - 2] + P[2 * k]) / 2, hz = n % 2 ? P[2 * k + 1] : (P[2 * k - 1] + P[2 * k + 1]) / 2; if (inPoly(hx, hz, PR) || ringD(hx, hz, PR) < WALL_NEAR) walls.push(P); }
    else if (e.tags.natural === 'water' && inPoly(cx, cz, PR)) ponds.push(P);
  }
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < PR.length; i += 2) { x0 = Math.min(x0, PR[i]); x1 = Math.max(x1, PR[i]); z0 = Math.min(z0, PR[i + 1]); z1 = Math.max(z1, PR[i + 1]); }
  const chunkB = [], roads = [];
  for (let tx = Math.floor((x0 - 20) / 500); tx <= Math.floor((x1 + 20) / 500); tx++) for (let tz = Math.floor((z0 - 20) / 500); tz <= Math.floor((z1 + 20) / 500); tz++) {
    const c = cellOf(tx, tz); for (const P of c.b) chunkB.push(P); for (const r of c.r) roads.push(r);
  }
  // the mound's own chunk box is excluded at runtime (world-static heroLandmarks): not a building here
  const blds = [...osmB.map(b => b.P), ...chunkB.filter(P => { let cx = 0, cz = 0; for (let i = 0; i < P.length; i += 2) { cx += P[i]; cz += P[i + 1]; } cx /= P.length / 2; cz /= P.length / 2; return Math.hypot(cx - mx, cz - mz) > mr + 1; })];
  const bD = (x, z) => { let m = Infinity; for (const P of blds) { if (inPoly(x, z, P)) return 0; m = Math.min(m, ringD(x, z, P)); } return m; };
  const wD = (x, z) => { let m = Infinity; for (const W of walls) m = Math.min(m, lineD(x, z, W)); return m; };
  const onRoad = (x, z, pad) => roads.some(([hw, L]) => lineD(x, z, L) < hw + pad);
  // front and spirit gate
  let sx = 0, sz = 0, nf = 0;
  for (const b of osmB) { const d = Math.hypot(b.cx - mx, b.cz - mz); if (d > mr && d < FRONT_R) { sx += (b.cx - mx) / d; sz += (b.cz - mz) / d; nf++; } }
  if (!nf || Math.hypot(sx, sz) < 1e-6) throw new Error(`[royal-tombs] ${id}: no building inside the precinct to face`);
  const ul = Math.hypot(sx, sz), ux = sx / ul, uz = sz / ul, nx = -uz, nz = ux;
  const onAxis = osmB.map(b => [(b.cx - mx) * ux + (b.cz - mz) * uz, Math.abs((b.cx - mx) * nx + (b.cz - mz) * nz)]).filter(([t, l]) => t > mr && l < AXIS_W).sort((a, b) => a[0] - b[0]);
  const d0 = onAxis.length ? onAxis[0][0] : mr + 30;
  let gate = null;
  for (let d = d0 + GATE_PAST; d < 400 && !gate; d += 1) {
    const gx = mx + ux * d, gz = mz + uz * d;
    if (!inPoly(gx, gz, PR) || ringD(gx, gz, PR) < 6) break;
    const pts = [-3.5, -1.75, 0, 1.75, 3.5].map(s => [gx + nx * s, gz + nz * s]);
    if (pts.every(([x, z]) => bD(x, z) > GATE_CLR && wD(x, z) > GATE_CLR && !onRoad(x, z, 1))) gate = [gx, gz, d];
  }
  if (!gate) throw new Error(`[royal-tombs] ${id}: no clear spot for the spirit gate`);
  // grove
  const axD = (x, z) => segD(x, z, mx, mz, mx + ux * (gate[2] + 6), mz + uz * (gate[2] + 6));
  const trees = [];
  for (let gx = Math.ceil(x0 / TREE_STEP); gx * TREE_STEP <= x1; gx++) for (let gz = Math.ceil(z0 / TREE_STEP); gz * TREE_STEP <= z1; gz++) {
    const x = gx * TREE_STEP + (hash(gx, gz) - 0.5) * TREE_STEP * 0.6, z = gz * TREE_STEP + (hash(gz + 7, gx - 3) - 0.5) * TREE_STEP * 0.6;
    if (!inPoly(x, z, PR) || ringD(x, z, PR) < 3 || Math.hypot(x - mx, z - mz) < mr + GROVE_MOUND || axD(x, z) < 7) continue;
    if (bD(x, z) < 3 || wD(x, z) < 2 || onRoad(x, z, 2) || ponds.some(P => inPoly(x, z, P) || ringD(x, z, P) < 1.5)) continue;
    trees.push([r1(x), r1(z), Math.round((0.8 + 0.5 * hash(gx * 3 + 1, gz * 5 + 2)) * 100) / 100]);
  }
  trees.sort((a, b) => Math.hypot(a[0] - mx, a[1] - mz) - Math.hypot(b[0] - mx, b[1] - mz) || a[0] - b[0] || a[1] - b[1]);
  trees.length = Math.min(trees.length, MAX_TREES);
  const yaw = Math.round(Math.atan2(-uz, ux) * 180 / Math.PI);
  rows.push([id, [r1(mx), r1(mz), r1(mr), r1(mh)], PR.map(r1), walls.map(W => W.map(r1)), [r1(gate[0]), r1(gate[1]), yaw], trees.flat()]);
  stats.push(`${id}: mound r ${mr.toFixed(1)} m h ${mh.toFixed(1)} m (est), precinct ${Math.round(centroid(PR)[2])} m2, ${walls.length} walls, front ${Math.round((Math.atan2(ux, -uz) * 180 / Math.PI + 360) % 360)} deg from ${nf} buildings, shrine hall on the axis ${d0.toFixed(0)} m, gate ${gate[2].toFixed(0)} m out, ${trees.length} trees`);
}
const body = `// scripts/bake-royal-tombs.mjs output (do not edit by hand). OSM (ODbL) tomb, precinct, wall and building shapes; heights, the gate\n`
  + `// place and the grove are estimated. ROYAL_TOMBS [id, mound [x, z, radius, height], precinct ring flat [x, z, ...], walls [[x, z, ...], ...],\n`
  + `// gate [x, z, yaw deg], trees flat [x, z, size, ...]] (0.1 m)\n`
  + `export const ROYAL_TOMBS = ${JSON.stringify(rows)};\n`;
if (CHECK) { const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (cur !== body) { console.error('[royal-tombs] --check: public/props/royal-tombs-data.js differs from the bake'); process.exit(1); } console.log('[royal-tombs] --check ok'); }
else fs.writeFileSync(OUT, body);
console.log(`[royal-tombs] ${stats.join('; ')} -> ${(body.length / 1024).toFixed(1)} KB`);
