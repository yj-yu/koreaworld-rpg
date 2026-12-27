#!/usr/bin/env node
/**
 * level-reserve-regions.mjs, level ground for the reserve training centres outside Seoul (public/visit/reserve/regions/*.js).
 *   The yard of a centre (grounds/region.js YARD) is graded to `level` with sandy earth, banks of 1 : 2 lead from it to the ground as it stands.
 *   A way of earth leads from the gate to the nearest road of the map.
 *   Written as rows of cfg.pads in korea-atlas.json (terracePads in public/app-ext/korea-stream.js), each with the mark 'reserve-<id>' at its end,
 *   so a run replaces only the rows of its own centres. Everything here is an estimate made for the game.
 *   Usage: node scripts/level-reserve-regions.mjs [id ...]            shows how level the ground is and which height suits
 *          node scripts/level-reserve-regions.mjs [id ...] --write    writes the rows of these centres (all without an id)
 *          node scripts/level-reserve-regions.mjs --check             no network: every centre has its rows, no other row is marked
 *   The first two fetch elevation and map tiles like the game does: NODE_USE_ENV_PROXY=1 behind a proxy, MVT_DIR for map tiles on disk (scripts/lib/korea-ground.mjs).
 *   After a merge conflict take the atlas of main and run it again with --write.
 */
import fs from 'node:fs';
import { REGIONS } from '../public/visit/reserve/regions/index.js';
import { regionPlan } from '../public/visit/reserve/grounds/region.js';
import { TILE, CHUNK, trackCells, besideTrack } from '../public/structs/trackside/lines.js';

const FILE = 'public/data/korea-atlas.json', N = 105, CELL = 10, EARTH = 4, KEEP = 10, REACH = 70, BANK = .5, WATER = 3;
const args = process.argv.slice(2), ids = args.filter(a => !a.startsWith('--')), text = fs.readFileSync(FILE, 'utf8'), atlas = JSON.parse(text), tag = p => 'reserve-' + p.id, mark = row => row[10];
const world = (tx, tz, q) => [tx * 1000 - 20 + q % N * CELL, tz * 1000 - 20 + Math.floor(q / N) * CELL];
const off = ([x0, z0, x1, z1], x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)); // metres outside the yard
const tiles = ([x0, z0, x1, z1], m) => { const out = [], f = v => Math.floor(v / 1000); for (let tz = f(z0 - m - 20); tz <= f(z1 + m + 20); tz++) for (let tx = f(x0 - m - 20); tx <= f(x1 + m + 20); tx++) out.push([tx, tz]); return out; };
// cells of the yard that lie on a railway, from the tiles the game draws its tracks from
const TRACK = 6, rails = ([x0, z0, x1, z1]) => {
  const files = new Map(), on = []; for (const x of [x0, x1]) for (const z of [z0, z1]) { const f = `public/korea/rw_${Math.floor(x / TILE)}_${Math.floor(z / TILE)}.json`; if (!files.has(f) && fs.existsSync(f)) files.set(f, trackCells(JSON.parse(fs.readFileSync(f, 'utf8')), TRACK)); }
  for (let z = z0; z <= z1; z += CELL) for (let x = x0; x <= x1; x += CELL) if ([...files.values()].some(c => { const S = c.get(Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK)); return S && besideTrack(S, x, z, TRACK); })) on.push([x, z]);
  return on;
};

if (args.includes('--check')) {
  const crossed = REGIONS.filter(p => rails(regionPlan(p).yard).length).map(p => p.id);
  if (crossed.length) { console.error(`[level-reserve-regions] move these, a railway crosses the yard: ${crossed}`); process.exit(1); }
  const known = new Set(REGIONS.map(tag)), wrong = atlas.cfg.pads.filter(r => mark(r)?.startsWith?.('reserve-') && !known.has(mark(r))).map(mark);
  for (const p of REGIONS) {
    const { yard } = regionPlan(p);
    for (const [tx, tz] of tiles(yard, 0)) for (let q = 0; q < N * N; q++) {
      if (off(yard, ...world(tx, tz, q)) > 0) continue;
      const row = atlas.cfg.pads.find(r => r[0] === tx && r[1] === tz && mark(r) === tag(p)), cell = row?.[8].find(([o]) => row[2] + o === q);
      if (!cell || cell[1] !== EARTH || Math.abs(row[7] + cell[2] / 10 - p.level) > .001) { wrong.push(tag(p)); break; }
    }
  }
  if (wrong.length) { console.error(`[level-reserve-regions] run with --write: ${[...new Set(wrong)]}`); process.exit(1); }
  console.log(`[level-reserve-regions] ${REGIONS.length} centres stand on level ground`); process.exit(0);
}

const { koreaGround } = await import('./lib/korea-ground.mjs'), chosen = REGIONS.filter(p => !ids.length || ids.includes(p.id));
let rows = atlas.cfg.pads.filter(r => !(mark(r) && (chosen.some(p => tag(p) === mark(r)) || !ids.length && String(mark(r)).startsWith('reserve-'))));
for (const p of chosen) {
  const { yard } = regionPlan({ level: 0, ...p }), m = REACH + 40, g = await koreaGround(yard[0] - m, yard[1] - m, yard[2] + m, yard[3] + m, { natural: true, chunks: true }), high = [], wet = [];
  for (let z = yard[1]; z <= yard[3]; z += CELL) for (let x = yard[0]; x <= yard[2]; x += CELL) { high.push(g.H(x, z)); if (g.cover(x, z) === WATER) wet.push([x, z]); }
  high.sort((a, b) => a - b); const middle = high[high.length >> 1];
  // what the map draws on the yard: a centre is put where there is nothing
  const over = (pts, r) => pts.some(([x, z], i) => { const [a, b] = pts[i + 1] || pts[i], n = Math.ceil(Math.hypot(a - x, b - z) / 4) || 1; for (let k = 0; k <= n; k++) if (off(yard, x + (a - x) * k / n, z + (b - z) * k / n) < r) return true; return false; });
  const roads = g.chunks.roads.filter(r => over(r.pts, (r.w || 4) / 2)).length, houses = g.chunks.buildings.filter(b => over([...b.pts, b.pts[0]], 1)).length, track = rails(yard).length;
  console.log(`${p.id}: ground ${high[0].toFixed(1)} to ${high.at(-1).toFixed(1)}, middle ${middle.toFixed(1)}, level ${p.level ?? 'missing'}${roads || houses || track || wet.length ? `  IN THE WAY: ${roads} roads, ${houses} houses, ${track} cells of railway, ${wet.length} wet cells` : ''}`);
  if (!Number.isFinite(p.level)) { if (args.includes('--write')) throw Error(p.id + ' has no level'); continue; }
  // the way from the gate: straight to the nearest point of a road with no house in between, rising or falling evenly
  const G = regionPlan(p).gate; let way = null;
  const inside = (q, x, z) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) !== (q[j][1] > z) && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
  const blocked = (x, z, l) => { const u = (x - G.x) / l, v = (z - G.z) / l; for (let s = 0; s < l; s += 2) for (const w of [-3, 0, 3]) if (g.chunks.buildings.some(b => inside(b.pts, G.x + u * s - v * w, G.z + v * s + u * w))) return true; return false; };
  for (const r of g.chunks.roads) r.pts.forEach(([x, z], i) => { const [a, b] = r.pts[i + 1] || [x, z], dx = a - x, dz = b - z, t = Math.max(0, Math.min(1, ((G.x - x) * dx + (G.z - z) * dz) / (dx * dx + dz * dz || 1))), X = x + dx * t, Z = z + dz * t, l = Math.hypot(X - G.x, Z - G.z); if (!r.bridge && l < (way?.l ?? REACH) && !blocked(X, Z, l)) way = { x: X, z: Z, l }; });
  if (way) way.y = g.H(way.x, way.z); console.log(way ? `   ${way.l.toFixed(0)} m from the gate to a road at ${way.y.toFixed(1)} m` : '   no road near the gate');
  const onWay = (x, z) => { if (!way) return null; const dx = way.x - G.x, dz = way.z - G.z, t = Math.max(0, Math.min(1, ((x - G.x) * dx + (z - G.z) * dz) / (way.l * way.l))); return Math.hypot(x - G.x - dx * t, z - G.z - dz * t) < 7.5 ? p.level + (way.y - p.level) * t : null; };
  for (const [tx, tz] of tiles(yard, REACH)) {
    if (g.manifest.terrain.tiles.includes(`${tx},${tz}`)) throw Error(`${p.id}: tile ${tx}_${tz} is one of the detailed Seoul tiles, cfg.pads does not reach it`);
    const cells = [], paint = [], rise = y => Math.round((y - p.level) * 10) || 0; let anchor = -1;
    for (let q = 0; q < N * N; q++) {
      const [x, z] = world(tx, tz, q), d = off(yard, x, z); if (d >= REACH) continue;
      if (d <= KEEP) { paint.push([q, EARTH, 0]); if (anchor < 0 && g.cover(x, z) !== WATER) anchor = q; continue; }
      const step = onWay(x, z); if (step !== null && g.cover(x, z) !== WATER) { paint.push([q, EARTH, rise(step)]); continue; }
      const h = g.H(x, z), y = Math.min(p.level + (d - KEEP) * BANK, Math.max(p.level - (d - KEEP) * BANK, h));
      if (g.cover(x, z) !== WATER && Math.abs(y - h) >= .05) cells.push([q, rise(y)]);
    }
    if (anchor < 0) anchor = cells[0]?.[0] ?? -1; if (anchor < 0) continue;
    rows.push([tx, tz, anchor, cells.map(([q, r]) => [q - anchor, r]), 0, [], [], p.level, paint.map(([q, c, r]) => [q - anchor, c, r]), 0, tag(p)]);
  }
}
if (args.includes('--write')) { atlas.cfg.pads = rows; fs.writeFileSync(FILE, JSON.stringify(atlas) + (text.endsWith('\n') ? '\n' : '')); console.log(`written, ${rows.filter(mark).length} marked rows`); }
process.exit(0); // the streamer keeps timers alive
