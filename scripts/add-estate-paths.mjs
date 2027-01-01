// Footpaths (class 7) from the porches of the new estates to the nearest drive, street or path. The map has the towers but seldom the
//   ways between them, so people had to cross lawn and hedges to reach a door. The porches come from doorSpots of
//   public/props-ext/estate-gates.js, the same rule as in the game. Where a path runs is 추정 (estimated): straight out of the
//   porch, then the shortest free line of at most 90 m that touches no building and no gate. Paths may join each other.
//   A width of 2.4 m marks these paths (the paths of the map are 2.6 m wide), so a second run replaces them.
//   Footways of the map inside these estates get a width of 2.5 m: public/structs/road-structs.js lays block paving on both.
//   Run it after a step that moves towers, roads or gates. Then: node scripts/sync-chunk-index.mjs --write
//   node scripts/add-estate-paths.mjs [--check] [--list]
import { clearedZones, inRing } from './lib/seoul-sites.mjs';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk, CHUNK_SIZE } from '../src/chunk-format.js';
import { doorSpots } from '../public/props-ext/estate-gates.js';

const at = path => new URL('../' + path, import.meta.url), read = path => readFileSync(at(path)), json = path => JSON.parse(read(path));
const MANIFEST = 'public/chunks/manifest.json', ARCH = 'public/data/arch-map/index.json', PATH = 7, WIDE = 2.4, INSIDE = 2.5, REACH = 90, { hypot, max, min, floor, abs } = Math;
const manifest = json(MANIFEST), arch = json(ARCH), tiles = new Map(), was = new Map(), gates = json('public/data/estate-gates.json').gates.flatMap(g => g.at);
const ours = r => r.c === PATH && abs(r.w - WIDE) < .01;
function tile(key) {
  if (!tiles.has(key)) {
    const c = manifest.chunks[key] ? decodeChunk(read('public/chunks/' + manifest.chunks[key].file)) : null;
    if (c) {
      for (const b of c.buildings) { const X = b.pts.filter((_, i) => i % 2 === 0), Z = b.pts.filter((_, i) => i % 2); b.box = [min(...X), min(...Z), max(...X), max(...Z)]; }
      was.set(key, c.roads.filter(ours)); c.roads = c.roads.filter(r => !ours(r));
      for (const r of c.roads) if (r.c === PATH && abs(r.w - INSIDE) < .01) r.w = 2.6;
    }
    tiles.set(key, c);
  }
  return tiles.get(key);
}
const keyOf = (x, z) => floor(x / CHUNK_SIZE) + ',' + floor(z / CHUNK_SIZE);
const around = (x, z, r, what) => {
  const out = [];
  for (let tx = floor((x - r) / CHUNK_SIZE); tx <= floor((x + r) / CHUNK_SIZE); tx++) for (let tz = floor((z - r) / CHUNK_SIZE); tz <= floor((z + r) / CHUNK_SIZE); tz++) out.push(...tile(tx + ',' + tz)?.[what] || []);
  return out;
};
const inside = (x, z, P) => {
  let hit = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2)
    if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit;
  return hit;
};
const toLine = (x, z, P, closed) => {
  let d = Infinity;
  for (let i = 0; i < P.length - (closed ? 0 : 2); i += 2) {
    const j = (i + 2) % P.length, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1], t = max(0, min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
    d = min(d, hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z));
  }
  return d;
};
const inGate = (x, z) => gates.some(([gx, gz, yaw, w, L, R]) => {
  const dx = x - gx, dz = z - gz, a = dx * Math.cos(yaw) - dz * Math.sin(yaw), b = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  return abs(b) < 4 && a > -L - 1.5 && a < R + 1.5;
});
// Is the ground between two points clear for a path?
function clear(ax, az, bx, bz, lots, ways) {
  const n = Math.ceil(hypot(bx - ax, bz - az));
  for (let k = 0; k <= n; k++) {
    const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
    if (inGate(x, z) || lots.some(b => x > b.box[0] - 2 && x < b.box[2] + 2 && z > b.box[1] - 2 && z < b.box[3] + 2 && (inside(x, z, b.pts) || toLine(x, z, b.pts, true) < 1.7))) return false;
  }
  // a path ends at a street, drive or railway and never crosses it
  const side = (px, pz, qx, qz, x, z) => (qx - px) * (z - pz) - (qz - pz) * (x - px), l = hypot(bx - ax, bz - az) || 1, cx = bx - (bx - ax) / l * .1, cz = bz - (bz - az) / l * .1;
  for (const { pts: P } of ways) for (let i = 0; i + 3 < P.length; i += 2)
    if (side(ax, az, cx, cz, P[i], P[i + 1]) * side(ax, az, cx, cz, P[i + 2], P[i + 3]) < 0 && side(P[i], P[i + 1], P[i + 2], P[i + 3], ax, az) * side(P[i], P[i + 1], P[i + 2], P[i + 3], cx, cz) < 0) return false;
  return true;
}
// Points a path can lead to: every 4 m of the ways around
function* goals(x, z) {
  for (const r of around(x, z, REACH, 'roads')) {
    if (r.c < 1 || r.c > PATH || r.flags & 1 || r.w < 1) continue;
    for (let i = 0; i + 3 < r.pts.length; i += 2) {
      const ax = r.pts[i], az = r.pts[i + 1], dx = r.pts[i + 2] - ax, dz = r.pts[i + 3] - az, l = hypot(dx, dz), n = max(1, Math.ceil(l / 4));
      for (let k = 0; k <= n; k++) {
        let gx = ax + dx * k / n, gz = az + dz * k / n; const d = hypot(gx - x, gz - z), back = r.c < 5 ? r.w / 2 + 2.2 : r.w > 5.5 ? r.w / 2 : 0; // on the pavement of a street
        if (d > REACH + back || d < back + 1) continue;
        gx += (x - gx) / d * back; gz += (z - gz) / d * back;
        yield { x: gx, z: gz, d: d - back, r };
      }
    }
  }
}
const towers = json('public/data/building-colors.json').estates.flatMap(e => e.at.flatMap((v, i) => i % 2 ? [[e.at[i - 1], v]] : []));
let doors = [];
// Towers behind a hoarding have no walks yet, and the ground of an estate that is built on such a zone brings its own
const zones = clearedZones().filter(s => s.towers);
for (const [x, z] of towers) {
  if (zones.some(s => inRing(x, z, s.ring))) continue;
  // the registry keeps the middle of a tower rounded to a metre
  const b = around(x, z, 2, 'buildings').find(o => { let sx = 0, sz = 0; const n = o.pts.length / 2; for (let i = 0; i < n; i++) { sx += o.pts[i * 2] / n; sz += o.pts[i * 2 + 1] / n; } return hypot(sx - x, sz - z) < 1.2; });
  if (!b) continue;
  const free = (px, pz) => !around(px, pz, 0, 'buildings').some(o => o !== b && inside(px, pz, o.pts)) && !around(px, pz, 12, 'roads').some(r => r.c <= 5 && toLine(px, pz, r.pts) - r.w / 2 < 1);
  for (const d of doorSpots(b.pts, free)) doors.push({ x: d.x + d.nx * 4.6, z: d.z + d.nz * 4.6, tx: d.x + d.nx * 7.5, tz: d.z + d.nz * 7.5 });
}
// Footways of the map that run mostly within 25 m of these towers belong to the estate
const lots = new Map();
for (const [x, z] of towers) for (const b of around(x, z, 2, 'buildings')) if (x > b.box[0] && x < b.box[2] && z > b.box[1] && z < b.box[3])
  for (let i = floor((b.box[0] - 25) / 100); i <= floor((b.box[2] + 25) / 100); i++) for (let j = floor((b.box[1] - 25) / 100); j <= floor((b.box[3] + 25) / 100); j++) { const k = i + ',' + j; if (!lots.has(k)) lots.set(k, []); lots.get(k).push(b); }
const marked = new Set(); let inner = 0;
for (const [key, c] of tiles) for (const r of c?.roads || []) if (r.c === PATH && !r.flags && abs(r.w - 2.6) < .01) {
  let n = 0, yes = 0;
  for (let i = 0; i + 3 < r.pts.length; i += 2) {
    const dx = r.pts[i + 2] - r.pts[i], dz = r.pts[i + 3] - r.pts[i + 1], m = max(1, Math.ceil(hypot(dx, dz) / 6));
    for (let k = 0; k < m; k++) { const x = r.pts[i] + dx * (k + .5) / m, z = r.pts[i + 1] + dz * (k + .5) / m; n++; if (lots.get(floor(x / 100) + ',' + floor(z / 100))?.some(b => x > b.box[0] - 25 && x < b.box[2] + 25 && z > b.box[1] - 25 && z < b.box[3] + 25)) yes++; }
  }
  if (yes > n * .6) { r.w = INSIDE; marked.add(key); inner++; }
}
const total = doors.length, lengths = []; let open = 0;
for (let round = 0; round < 6 && doors.length; round++) {
  const left = [];
  for (const d of doors) {
    if (!tile(keyOf(d.x, d.z))) { open++; continue; }
    if (around(d.x, d.z, 3, 'roads').some(r => r.c <= PATH && !(r.flags & 1) && toLine(d.x, d.z, r.pts) < r.w / 2 + .5)) { lengths.push(0); continue; } // a way passes the door
    const lots = around(d.x, d.z, REACH, 'buildings').filter(b => b.box[0] < d.x + REACH && b.box[2] > d.x - REACH && b.box[1] < d.z + REACH && b.box[3] > d.z - REACH);
    const ways = around(d.x, d.z, REACH, 'roads').filter(r => r.c !== PATH && !(r.flags & 1));
    const straight = clear(d.x, d.z, d.tx, d.tz, lots, ways), sx = straight ? d.tx : d.x, sz = straight ? d.tz : d.z;
    const goal = [...goals(sx, sz)].sort((a, b) => a.d - b.d || a.x - b.x).find(g => clear(sx, sz, g.x, g.z, lots, ways));
    if (!goal) { left.push(d); continue; }
    const pts = [d.x, d.z, ...straight ? [sx, sz] : [], goal.x, goal.z];
    tile(keyOf(d.x, d.z)).roads.push({ c: PATH, flags: 0, w: WIDE, pts: Float32Array.from(pts) }); lengths.push(goal.d + 3);
  }
  if (left.length === doors.length) break;
  doors = left;
}
const out = new Map(); let bytes = 0;
for (const [key, c] of tiles) {
  if (!c || !c.roads.some(ours) && !was.get(key).length && !marked.has(key)) continue;
  const { file } = manifest.chunks[key], path = 'public/chunks/' + file, old = read(path), raw = Buffer.from(encodeChunk(c.tx, c.tz, c.buildings, c.roads));
  if (raw.equals(old)) continue;
  bytes += raw.length - old.length; out.set(path, raw);
  const sha = createHash('sha256').update(raw).digest(), inst = `public/data/arch-inst/${key.replace(',', '_')}.bin`;
  if (existsSync(at(inst))) { const q = read(inst); sha.copy(q, 16, 0, 32); out.set(inst, q); }
  if (arch.chunks[file]) arch.chunks[file].chunkSha256 = sha.toString('hex');
  Object.assign(manifest.chunks[key], { bytes: raw.length, r: c.roads.length });
}
console.log(`${total} porches, ${lengths.filter(l => l).length} paths, ${Math.round(lengths.reduce((a, b) => a + b, 0))} m, ${lengths.filter(l => !l).length} on a way already, ${doors.length} without a free line, ${open} outside the Seoul tiles, ${inner} footways of the map inside, ${out.size} files, ${bytes} bytes`);
if (process.argv.includes('--check')) { if (out.size) { console.error('Run node scripts/add-estate-paths.mjs'); process.exit(1); } } else if (out.size) {
  out.set(ARCH, JSON.stringify(arch)); out.set(MANIFEST, JSON.stringify(manifest));
  for (const [path, data] of out) writeFileSync(at(path), data);
}
