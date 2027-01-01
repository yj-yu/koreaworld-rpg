#!/usr/bin/env node
/**
 * fit-seoul-station-yard.mjs: tracks and platforms of Seoul Station south of its main hall.
 *
 * The map marks the tracks below the south hall as covered and on layer -1, so build-railways.mjs dropped them as if they were
 * in a tunnel. The tracks ended at the halls and the platforms between them had no track to stand at. In reality trains
 * run on the ground below both halls and the platforms go on for another 100 m in the open.
 *   1. joins the tracks below the hall again, and through the open ground level of the main hall (OSM lines, estimated height)
 *   2. draws the platforms, all with one level top. Those of the map only, none is invented
 *   3. moves the pillars of the hall off the tracks: they stand on the platforms (estimated places)
 *   4. grades the yard. The 10 m elevation data falls 2 m along the platforms, real station tracks are close to level (estimated)
 * Usage: node scripts/fit-seoul-station-yard.mjs [--check]
 *   Everything found is kept in data/transit/seoul-station-yard.json, so a run without raw/overture/railways.json
 *   (python3 scripts/fetch-overture-railways.py) repeats it after rail or terrain tiles were built again.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeTerrainTile } from '../src/chunk-format.js';
import earcut from '../src/earcut.js';

const ROOT = path.resolve(import.meta.dirname, '..'), at = f => path.join(ROOT, f), read = f => JSON.parse(fs.readFileSync(at(f), 'utf8'));
const TILE = 'public/rail/s_-1_0.json', CELL = '-1,1', TERRAIN = 'public/chunks/height_-1_1.bin', OUT = 'data/transit/seoul-station-yard.json', RAW = 'raw/overture/railways.json';
const HALL = '-6965,15702', X0 = -705, X1 = -555, NORTH = 1060, SOUTH = 1600, TOP = 306, BALLAST = 33;
const xz = ([lon, lat]) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const dm = v => Math.round(v * 10), near = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
// Level of the yard: .14 % down to the south, as far as the elevation data allows at the far end
export const grade = z => z < 1130 ? 29.2 + (1130 - z) * .0143 : z < 1400 ? 29.2 : z < 1680 ? 29.2 - (z - 1400) * .0014 : 28.8 - (z - 1680) * .007;
const ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
// Below the main hall only between its two side buildings (x -690 to -599), the forecourt beside it has its own fit
export const share = (x, z) => Math.min(ramp(x, -701, -690), z < 1400 ? ramp(x, -590, -600) : ramp(x, -570, -590), ramp(z, 1060, 1090), ramp(z, 1820, 1700));

// The two side buildings of the main hall reach the ground (coll of seoul-station in landmarks-meta.json), a track ends 2.2 m off them
const solid = (x, z) => z > 1070 && z < 1390 && (x < -687.6 && x > -704.4 || x > -601.4 && x < -580);

const segments = cell => cell.flatMap(([, v]) => { const out = []; let x = 0, z = 0; for (let i = 0; i < v.length; i += 3) { const px = x, pz = z; x += v[i]; z += v[i + 1]; if (i) out.push([px / 10, pz / 10, x / 10, z / 10]); } return out; });

function find(tile) {
  const J = read(RAW), old = segments(tile.t[CELL]).filter(s => Math.min(s[1], s[3]) < SOUTH + 60 && Math.max(s[1], s[3]) > NORTH - 20);
  const tracks = [];
  for (const r of J.rails) {
    if (r.cls !== 'standard_gauge' || r.fl.some(([v]) => v.includes('is_tunnel')) || !r.fl.some(([v]) => v.includes('is_covered'))) continue;
    const P = r.pts.map(xz), run = [];
    for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; if (x > X0 && x < X1 && z > NORTH && z < SOUTH && !solid(x, z)) run.push([x, z, old.some(s => near(x, z, s) < .8)]); }
    }
    const parts = [[]];
    run.forEach((p, i) => { if (i && Math.hypot(p[0] - run[i - 1][0], p[1] - run[i - 1][1]) > 3) parts.push([]); parts.at(-1).push(p); });
    run.splice(0, Infinity, ...parts.sort((a, b) => b.length - a.length)[0]);
    // only the part without a drawn track, with one point on each side to join it
    const i0 = run.findIndex(p => !p[2]), i1 = run.findLastIndex(p => !p[2]);
    if (i0 < 0) continue;
    const part = run.slice(Math.max(0, i0 - 1), i1 + 2);
    if (Math.hypot(part.at(-1)[0] - part[0][0], part.at(-1)[1] - part[0][1]) < 12) continue;
    const flat = []; part.forEach((p, i) => { if (!(i % 4) || i === part.length - 1) flat.push(dm(p[0]), dm(p[1])); });
    tracks.push(flat);
  }
  const all = [...old, ...tracks.flatMap(f => { const s = []; for (let i = 2; i < f.length; i += 2) s.push([f[i - 2] / 10, f[i - 1] / 10, f[i] / 10, f[i + 1] / 10]); return s; })];
  const trackAt = (x, z) => Math.min(...all.map(s => near(x, z, s)));
  const platforms = [], lines = [];
  for (const q of J.platforms) {
    const P = q.pts.map(xz).slice(0, -1), z0 = Math.min(...P.map(p => p[1])), z1 = Math.max(...P.map(p => p[1]));
    if (P.some(p => p[0] < X0 || p[0] > X1) || z1 < 1580 || z1 > 1700) continue;
    let A = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) A += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    if (A < 0) P.reverse();
    const n = P.length, edges = P.map((a, i) => { const b = P[(i + 1) % n]; let hit = 0, all = 0; for (let k = .5; k < 20; k++) { const x = a[0] + (b[0] - a[0]) * k / 20, z = a[1] + (b[1] - a[1]) * k / 20; if (z < NORTH) continue; all++; if (trackAt(x, z) < 4.5) hit++; } return hit * 2 > all ? 1 : 0; }).join('');
    platforms.push([P.flat().map(dm), earcut(P.flat()), TOP, edges, q.covered ? 1 : 0, 0]);
    const mid = z => { const xs = []; P.forEach((a, i) => { const b = P[(i + 1) % n]; if ((a[1] > z) !== (b[1] > z)) xs.push(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); }); return xs.length === 2 && Math.abs(xs[0] - xs[1]) > 5 ? (xs[0] + xs[1]) / 2 : null; };
    lines.push({ z0, z1, mid });
  }
  // The pillars that miss every track stay. New ones stand on the middle of the platforms, 12 m apart
  const hall = tile.h[CELL].find(h => h[0].slice(0, 2).join() === HALL), pillars = [];
  for (const l of lines) for (let z = 1414; z < 1570; z += 12) { const x = z > l.z0 && z < l.z1 ? l.mid(z) : null; if (x !== null) pillars.push(dm(x), dm(z)); }
  const onNew = (x, z) => pillars.some((v, i) => !(i & 1) && Math.hypot(v / 10 - x, pillars[i + 1] / 10 - z) < 9);
  const c = hall[4], keep = []; for (let i = 0; i < c.length; i += 2) if (trackAt(c[i] / 10, c[i + 1] / 10) > 2.6 && !onNew(c[i] / 10, c[i + 1] / 10)) keep.push(c[i], c[i + 1]);
  return { note: 'Seoul Station south of the main hall (scripts/fit-seoul-station-yard.mjs). Lines and areas: OpenStreetMap contributors via Overture (ODbL). Heights and pillars are estimates.', tracks, platforms, pillars: [...pillars, ...keep] };
}

function main() {
  const CHECK = process.argv.includes('--check'), before = fs.readFileSync(at(TILE), 'utf8'), tile = JSON.parse(before);
  const data = fs.existsSync(at(OUT)) ? read(OUT) : find(tile);

  const code = f => { const v = []; let px = 0, pz = 0, ps = 0; for (let i = 0; i < f.length; i += 2) { const s = dm(grade(f[i + 1] / 10)) * 4; v.push(f[i] - px, f[i + 1] - pz, s - ps); [px, pz, ps] = [f[i], f[i + 1], s]; } return [0, v]; };
  const cells = tile.t[CELL], have = new Set(cells.map(c => c[1].slice(0, 2).join() + c[1].length));
  for (const f of data.tracks) { const c = code(f); if (!have.has(c[1].slice(0, 2).join() + c[1].length)) cells.push(c); }
  // The same area may be in the tile with a point less or another start: compare by its box
  const box = p => [0, 1].flatMap(k => { const v = p.filter((_, i) => i % 2 === k); return [Math.min(...v), Math.max(...v)]; }), same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 15);
  for (const q of data.platforms) { const i = tile.p[CELL].findIndex(o => same(box(o[0]), box(q[0]))); if (i < 0) tile.p[CELL].push(q); else tile.p[CELL][i][2] = q[2]; }
  tile.h[CELL].find(h => h[0].slice(0, 2).join() === HALL)[4] = data.pillars;
  const after = JSON.stringify(tile) + (before.endsWith('\n') ? '\n' : '');

  const bin = fs.readFileSync(at(TERRAIN)), ground = Buffer.from(bin), { cell, x0, z0, n } = decodeTerrainTile(bin);
  const saved = data.ground ||= [];
  if (!saved.length) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i * cell, z = z0 + j * cell, w = share(x, z), h = bin.readInt16LE(16 + 2 * (j * n + i));
    if (w > 0) { const to = Math.round(h + w * (dm(grade(z)) - h)); if (to !== h) saved.push([x, z, to]); }
  }
  for (const [x, z, h] of saved) ground.writeInt16LE(h, 16 + 2 * ((z - z0) / cell * n + (x - x0) / cell));
  // ballast instead of paving between the tracks below the halls
  for (let z = 1090; z <= 1580; z += cell) for (let x = -690; x <= (z < 1400 ? -600 : -570); x += cell) ground[16 + 2 * n * n + (z - z0) / cell * n + (x - x0) / cell] = BALLAST;

  console.log(`[seoul-station-yard] ${data.tracks.length} tracks, ${data.platforms.length} platforms, ${data.pillars.length / 2} pillars, ${saved.length} ground points`);
  if (CHECK) process.exit(after === before && ground.equals(bin) ? 0 : 1);
  fs.writeFileSync(at(OUT), JSON.stringify(data) + '\n');
  fs.writeFileSync(at(TILE), after);
  fs.writeFileSync(at(TERRAIN), ground);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
