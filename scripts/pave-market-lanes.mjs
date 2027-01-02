// The covered market streets (public/props-ext/market-lanes.js) are walking streets: one flat paved floor from shop to shop. The map
// data has them as ordinary streets, so they were drawn with asphalt, raised kerbs and lane arrows under the roof. Here the stretch
// under the roof becomes a walking street (class 6) as wide as the roof. The rest of a street that runs on past the roof keeps its
// class and is added at the end of the list, because road numbers must not shift. A second run changes nothing.
// Side streets ended in the middle of the market. Now their surface ends at the edge of the floor, and a path (class 7), a hand wide,
// hidden under the paving, keeps them joined for people on foot. A street that crosses the market stays whole, unless the lane is `whole`.
// A lane with `was` has its line moved off the line of the map (to the middle between the house fronts): the street goes along with it.
// A junction in `hold` stays where the map has it: only the street of the lane is led from there to the end of `line`.
// A lane with `alley` is no street of the map: its floor is added.
//   node scripts/pave-market-lanes.mjs [--check]
// Afterwards, in this order: add-river-paths, build-turn-links, build-playgrounds, build-station-paint --write, bake-real-shops,
// gen-worker-tables, build-twin-validation, sync-chunk-index --write. Each of them signs or reads the roads of the tiles.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';
import { LANES, laneDistance } from '../public/props-ext/market-lanes.js';

const CHECK = process.argv.includes('--check'), WALK = 6, PATH = 7, STEP = .25, NEAR = 1.6;
const at = f => new URL('../' + f, import.meta.url), json = f => JSON.parse(fs.readFileSync(at(f)));
const MAN = 'public/chunks/manifest.json', ARCH = 'public/data/arch-map/index.json', man = json(MAN), arch = json(ARCH), out = new Map();

const keys = new Set();
for (const { line } of LANES) for (const [x, z] of line) for (const a of [-20, 20]) for (const b of [-20, 20]) keys.add(Math.floor((x + a) / 500) + '_' + Math.floor((z + b) / 500));

// The street cut where it passes an end of the roof: [{ inside, pts }]
function cut(pts, line) {
  const parts = [], roofed = (x, z) => laneDistance(x, z, line) < NEAR;
  let part = null;
  const put = (x, z, inside) => {
    if (part && part.inside !== inside) { part.pts.push(x, z); part = null; }
    if (!part) parts.push(part = { inside, pts: [] });
    part.pts.push(x, z);
  };
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const x = pts[i], z = pts[i + 1], dx = pts[i + 2] - x, dz = pts[i + 3] - z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP));
    // each piece is judged by its middle, so a vertex just at an end does not decide
    for (let k = 0; k < n; k++) {
      const inside = roofed(x + dx * (k + .5) / n, z + dz * (k + .5) / n);
      if (!k || inside !== part.inside) put(x + dx * k / n, z + dz * k / n, inside);
    }
  }
  part.pts.push(pts.at(-2), pts.at(-1));
  return parts;
}
const length = p => { let s = 0; for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s; };

// The place on a line nearest to x, z: { d: distance, s: metres along it, x, z }
function foot(x, z, line) {
  let best = { d: Infinity }, s0 = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l)));
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, s: s0 + l * t, x: px, z: pz };
    s0 += l;
  }
  return best;
}
// Moves the streets of one tile from the line `was` to `line`. Side streets that an earlier run cut at the old floor are joined again first.
function move(roads, { was, line, w, hold = [] }) {
  const held = (x, z) => hold.some(h => Math.hypot(h[0] - x, h[1] - z) < .3);
  let led = 0;
  for (const r of roads) for (const end of [0, 1]) {
    const n = r.pts.length, e = end ? n - 2 : 0, b = end ? n - 4 : 2, x = r.pts[e], z = r.pts[e + 1];
    if (!held(x, z) || foot(r.pts[b], r.pts[b + 1], line).d > 4) continue;
    const f = foot(x, z, line);
    if (Math.hypot(f.x - r.pts[b], f.z - r.pts[b + 1]) < .3) continue;
    r.pts = [...r.pts]; r.pts.splice(end ? n - 2 : 2, 0, f.x, f.z); led = 1;
  }
  const old = (x, z) => !held(x, z) && foot(x, z, was).d < .3 && foot(x, z, line).d > .2;
  const on = r => { for (let i = 0; i < r.pts.length; i += 2) if (old(r.pts[i], r.pts[i + 1])) return true; return false; };
  if (!roads.some(on)) return led;
  for (let i = roads.length - 1; i >= 0 && roads[i].c === PATH && roads[i].w < .2; i--) {
    const p = [...roads[i].pts], [x, z] = p.slice(-2), near = (a, b) => Math.hypot(a - x, b - z) < .1;
    if (foot(p[0], p[1], was).d > .3) continue;
    const r = roads.find(q => q.c < WALK && (near(q.pts[0], q.pts[1]) || near(q.pts.at(-2), q.pts.at(-1))));
    if (!r) continue;
    if (p.length > 2 && foot(x, z, line).d < Math.max(NEAR, w / 2) + .3) p.splice(-2); // the old cut lies on the new floor
    if (near(r.pts[0], r.pts[1])) r.pts = [...p, ...r.pts.slice(2)];
    else { const back = []; for (let j = p.length - 2; j >= 0; j -= 2) back.push(p[j], p[j + 1]); r.pts = [...r.pts.slice(0, -2), ...back]; }
    roads.splice(i, 1);
  }
  const at = []; { let s = 0; line.forEach((q, i) => { if (i) s += Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]); at.push([s, ...q]); }); }
  for (const r of roads) {
    if (!on(r)) continue;
    const pts = []; let last = null;
    for (let i = 0; i < r.pts.length; i += 2) {
      const x = r.pts[i], z = r.pts[i + 1], f = foot(x, z, line), hit = !held(x, z) && foot(x, z, was).d < .3;
      // between two points of the lane the bends of its line
      if (hit && last) { const mid = at.filter(q => q[0] > Math.min(last.s, f.s) + .5 && q[0] < Math.max(last.s, f.s) - .5); for (const q of last.s < f.s ? mid : mid.reverse()) pts.push(q[1], q[2]); }
      pts.push(...hit ? [f.x, f.z] : [x, z]); last = hit ? f : null;
    }
    r.pts = pts;
  }
  return 1;
}

for (const k of keys) {
  const f = `public/chunks/c_${k}.bin`;
  if (!fs.existsSync(at(f))) continue;
  const b = fs.readFileSync(at(f)), c = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), more = [];
  let changed = 0;
  for (const lane of LANES) if (lane.was && move(c.roads, lane)) { changed++; console.log(`[pave-market-lanes] ${lane.id}: the street moves to the middle between the houses`); }
  for (const r of c.roads) for (const { id, w, line } of LANES) {
    if (r.c < 3 || r.c > 5) continue;
    const parts = cut([...r.pts], line), roof = parts.filter(p => p.inside);
    // a side street only touches the market with its end
    if (roof.length !== 1 || length(roof[0].pts) < 8) continue;
    for (const p of parts) if (!p.inside && length(p.pts) > 1) more.push({ ...r, pts: p.pts });
    console.log(`[pave-market-lanes] ${id}: ${length(roof[0].pts).toFixed(0)} m of a class ${r.c} street, ${r.w.toFixed(1)} m wide, is a walking street of ${w} m`);
    r.pts = roof[0].pts; r.c = WALK; r.w = w; changed++;
  }
  // an alley the map does not have (`alley`), in the tile of its middle
  for (const { id, w, line, alley } of LANES) {
    const [x, z] = [0, 1].map(k => (line[0][k] + line.at(-1)[k]) / 2);
    if (!alley || Math.floor(x / 500) + '_' + Math.floor(z / 500) !== k || c.roads.some(r => r.c === WALK && r.pts.length === line.length * 2 && Math.hypot(r.pts[0] - line[0][0], r.pts[1] - line[0][1]) < .2)) continue;
    c.roads.push({ ...c.roads.find(r => r.c >= 4 && r.c <= WALK), c: WALK, w, pts: line.flat() }); changed++; console.log(`[pave-market-lanes] ${id}: an alley of ${w} m is added`);
  }
  // a floor of an earlier run takes the width its roof has now
  for (const r of c.roads) for (const { w, line } of LANES) {
    if (r.c !== WALK || Math.abs(r.w - w) < .06 || length(r.pts) < 8) continue;
    let on = 0; for (let i = 0; i < r.pts.length; i += 2) if (laneDistance(r.pts[i], r.pts[i + 1], line) < .3) on++;
    if (on === r.pts.length / 2) { r.w = w; changed++; }
  }
  c.roads.push(...more);
  for (const { id, w, line, whole } of LANES) {
    const arms = [];
    for (const r of c.roads) for (const back of [false, true]) {
      const p = []; for (let i = 0; i < r.pts.length; i += 2) p.push([r.pts[i], r.pts[i + 1]]);
      if (back) p.reverse();
      if (r.c < 3 || r.c > WALK || laneDistance(...p[0], line) > NEAR || laneDistance(...p[1], line) < NEAR) continue;
      const l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
      arms.push({ r, p, back, u: (p[1][0] - p[0][0]) / l, v: (p[1][1] - p[0][1]) / l });
    }
    for (const a of arms) {
      const { r, p, back, u, v } = a;
      if (!whole && r.c < WALK && arms.some(b => b !== a && b.r.c < WALK && Math.hypot(b.p[0][0] - p[0][0], b.p[0][1] - p[0][1]) < 1 && b.u * u + b.v * v < -.9)) continue;
      // walk out to the edge of the floor
      let i = 1, s = 0, l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), x, z;
      for (;;) {
        [x, z] = [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * s / l, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * s / l];
        if (laneDistance(x, z, line) >= w / 2 - .3) break;
        s += STEP;
        if (s >= l) { if (++i >= p.length) break; s = 0; l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); }
      }
      if (i >= p.length) continue;
      const rest = [[x, z], ...p.slice(i)], inner = [...p.slice(0, i), [x, z]];
      if (length(rest.flat()) < 2) continue;
      c.roads.push({ ...r, c: PATH, w: .1, pts: inner.flat() });
      r.pts = (back ? rest.reverse() : rest).flat(); changed++;
      console.log(`[pave-market-lanes] ${id}: a class ${r.c} side street ends at the edge of the floor`);
    }
  }
  if (!changed) continue;
  const raw = Buffer.from(encodeChunk(c.tx, c.tz, c.buildings, c.roads)), dg = createHash('sha256').update(raw).digest();
  const inst = `public/data/arch-inst/${k}.bin`, name = `c_${k}.bin`, key = k.replace('_', ',');
  out.set(f, raw);
  if (fs.existsSync(at(inst))) { const q = fs.readFileSync(at(inst)); dg.copy(q, 16, 0, 32); out.set(inst, q); }
  if (arch.chunks[name]) arch.chunks[name].chunkSha256 = dg.toString('hex');
  man.chunks[key] = { ...man.chunks[key], bytes: raw.length };
}
if (!out.size) { console.log('[pave-market-lanes] nothing to do'); process.exit(0); }
if (CHECK) { console.error('[pave-market-lanes] streets under a market roof are not paved. Run node scripts/pave-market-lanes.mjs'); process.exit(1); }
out.set(ARCH, JSON.stringify(arch)); out.set(MAN, JSON.stringify(man));
for (const [f, b] of out) fs.writeFileSync(at(f), b);
