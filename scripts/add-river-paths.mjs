#!/usr/bin/env node
/**
 * add-river-paths.mjs: the cycle paths and footpaths of data/roads/river-paths.json, river-paths-more.json, park-cycleways.json and park-passage-links.json (OpenStreetMap, ODbL) on the river banks of Seoul.
 *
 * Problem: the chunks hold about half of the paths beside Dorimcheon, Yangjaecheon and other streams, and a cycle path looked the same as a footpath.
 *   1. A ground path (class 7, 2.6 m) that runs along a cycle path of the map becomes 3.1 m wide, a one-way path (a pair of them, 3 to 4 m apart) 2.1 m.
 *   2. Stretches of the map with no way within APART metres are added: 3 m for a cycle path, 2.7 m for a footpath.
 *   The width is the mark: 3, 3.1 and 2.1 m (one way, no centre line) are cycle paths (public/structs/road-structs.js marks them, road.1.1.glsl paints their lines), 2.7 and 3 m are the added ones, so a second
 *   run replaces them. Street fits leave added paths out and read 3.1 and 2.1 as 2.6 (public/structs/road-paint.js).
 *   A cycle path less than APART beside a walk is moved off it, by 1.2 m at most, so that both are drawn.
 *   Long paths that carried the bridge flag from end to end hung a little above the ground and lay over the same path on the ground. Their stretches over
 *   open ground that the map shows too are laid on the ground (80 km), only the real bridges keep the flag.
 *   A walk that still overlaps a cycle path is moved off it until SLIT metres lie between the two edges, its ends stay. Two surfaces at one height show as a sawtooth edge.
 * A new stretch ends at a street, a building, the water and at a wall or step in the ground. It is cut at the 500 m chunk borders.
 * Estimates: the widths (a two-way cycle path is at least 3 m wide by the rule for cycle facilities), the height (the path lies on the terrain).
 * Usage: node scripts/add-river-paths.mjs [--check], then node scripts/sync-chunk-index.mjs --write. Run it before add-estate-paths.mjs.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk, fineHeight, CHUNK_SIZE, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-format.js';
import { riverGrid } from './lib/river-water.mjs';
import { offYeouidoFloor, onYeouidoFloor } from './lib/yeouido-floor.mjs';
import { inCgcBand } from '../src/cheonggyecheon.js';

const ROOT = path.resolve(import.meta.dirname, '..'), at = p => path.join(ROOT, p), json = p => JSON.parse(readFileSync(at(p), 'utf8'));
const PATH = 7, PLAIN = 2.6, CYCLE = 3.1, ONE_WAY = 2.1, NEW_CYCLE = 3, NEW_FOOT = 2.7, STEP = 2, APART = 2.9, CLOSE = 1.7, SHORT = 16, STEEP = .45, { hypot, floor, ceil, max, min, abs, round } = Math;
const is = (r, w) => r.c === PATH && abs(r.w - w) < .01, porch = r => is(r, 2.4), ours = r => is(r, NEW_CYCLE) || is(r, NEW_FOOT);
const manifest = json('public/chunks/manifest.json'), arch = json('public/data/arch-map/index.json'), water = riverGrid(ROOT), tiles = new Map(), was = new Map();
for (const [key, { file }] of Object.entries(manifest.chunks)) {
  const raw = readFileSync(at('public/chunks/' + file)), c = decodeChunk(Uint8Array.from(raw).buffer);
  was.set(key, raw); c.roads = c.roads.filter(r => !ours(r)); for (const r of c.roads) if (is(r, CYCLE) || is(r, ONE_WAY)) r.w = PLAIN; tiles.set(key, c);
}
// Lines in 20 m squares: distance to the nearest one and how it runs there
const lines = () => {
  const cells = new Map(), S = 20;
  return {
    add(p, tag) {
      for (let i = 0; i + 3 < p.length; i += 2) {
        const s = [p[i], p[i + 1], p[i + 2], p[i + 3], tag];
        for (let a = floor((min(s[0], s[2]) - 12) / S); a <= floor((max(s[0], s[2]) + 12) / S); a++) for (let b = floor((min(s[1], s[3]) - 12) / S); b <= floor((max(s[1], s[3]) + 12) / S); b++) { const k = a + ',' + b; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); }
      }
    },
    near(x, z, dx, dz, test) { // nearest within 12 m, dx, dz: heading that has to match within 25 degrees
      let d = Infinity, tag, px = x, pz = z;
      for (const [ax, az, bx, bz, t] of cells.get(floor(x / S) + ',' + floor(z / S)) || []) {
        const ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez || 1; if (dx !== undefined && abs(ex * dx + ez * dz) < .9 * Math.sqrt(L)) continue;
        const u = max(0, min(1, ((x - ax) * ex + (z - az) * ez) / L)), q = hypot(ax + ex * u - x, az + ez * u - z); if (q < d && (!test || test(q, t))) { d = q; tag = t; px = ax + ex * u; pz = az + ez * u; }
      }
      return { d, tag, px, pz };
    },
  };
};
const map = ['river-paths', 'river-paths-more', 'park-cycleways', 'park-passage-links'].flatMap(f => json(`data/roads/${f}.json`).ways.map(w => [w, f === 'park-passage-links', f === 'river-paths'])).map(([[kind, ...v], link, first]) => { const p = v.slice(); for (let i = 2; i < p.length; i++) p[i] += p[i - 2]; return { kind, link, first, p: p.map(q => q / 10) }; })
  .flatMap(w => w.first ? [w] : offYeouidoFloor(w.p).map(p => ({ ...w, p }))); // the surveyed floor of the Yeouido park has these paths already
const spans = lines(), cycle = lines(), foot = lines(), ways = lines(), streets = lines();
for (const w of map) (w.kind ? cycle : foot).add(w.p, 0);
const sample = (p, step) => {
  const out = [];
  for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = hypot(dx, dz); if (!L) continue; const n = max(1, ceil(L / step)); for (let k = i && out.length ? 1 : 0; k <= n; k++) out.push([p[i] + dx * k / n, p[i + 1] + dz * k / n, dx / L, dz / L]); }
  return out;
};
for (const c of tiles.values()) for (const r of c.roads) if (r.c <= 5 && !(r.flags & RFLAG_BRIDGE)) streets.add(r.pts, r.w / 2);
// Buildings, and campuses with a map of their own, by the 20 m squares their box touches
const built = new Map();
for (const P of [...[...tiles.values()].flatMap(c => c.buildings.map(b => b.pts)), ...manifest.zones.map(z => z.poly || [])]) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = min(x0, P[i]); x1 = max(x1, P[i]); z0 = min(z0, P[i + 1]); z1 = max(z1, P[i + 1]); }
  for (let a = floor((x0 - 2) / 20); a <= floor((x1 + 2) / 20); a++) for (let b = floor((z0 - 2) / 20); b <= floor((z1 + 2) / 20); b++) { const k = a + ',' + b; if (!built.has(k)) built.set(k, []); built.get(k).push(P); }
}
const walled = (x, z, r) => (built.get(floor(x / 20) + ',' + floor(z / 20)) || []).some(P => {
  let hit = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const ex = P[i] - P[j], ez = P[i + 1] - P[j + 1], u = max(0, min(1, ((x - P[j]) * ex + (z - P[j + 1]) * ez) / (ex * ex + ez * ez || 1)));
    if (hypot(P[j] + ex * u - x, P[j + 1] + ez * u - z) < r) return true;
    if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit;
  }
  return hit;
});
// Retaining walls of the 1 m survey patches. Gentler steps are graded under the path (lay-han-levee.mjs).
// In Yeouido (2,601 numbers a patch) the bed of a street or mapped path beside it stays, so an added path stops
// short of what is left steeper than a tenth: data/roads/river-path-stops.json, more of them with --stops (then lay-han-levee.mjs, and again until none is new).
const patched = new Map(water.tiles.filter(t => t.d.fine).map(t => [floor(t.d.x0 / 1000 + .05) + ',' + floor(t.d.z0 / 1000 + .05), t.d]));
const fine = (x, z) => { const t = patched.get(floor(x / 1000) + ',' + floor(z / 1000)); return t && fineHeight(t, x, z); };
const STOPS = 'data/roads/river-path-stops.json', stops = json(STOPS), stopped = new Set(stops.points.filter(p => !onYeouidoFloor(...p)).map(String)), known = stopped.size, NEW = process.argv.includes('--stops');
const sheer = (x, z) => {
  if (onYeouidoFloor(x, z)) return false; // the floor lies over the step
  if (stopped.has([round(x), round(z)] + '')) return true;
  const t = patched.get(floor(x / 1000) + ',' + floor(z / 1000)), h = t?.fine.get(floor(x / 50) * 2048 + floor(z / 50)); if (!h) return false;
  const yeouido = h.length === 2601; if (yeouido && !NEW) return false;
  for (const [a, b] of [[1, 0], [0, 1], [.7, .7], [.7, -.7]]) if (abs(fine(x + a, z + b) - fine(x - a, z - b)) / 2 > (yeouido ? .084 : 1)) { if (yeouido) stopped.add([round(x), round(z)] + ''); return true; } return false; // NaN at an outer edge: not steep
};
// The survey ground of Yeouido is level only along the lines it was fitted to. Half a metre beside them it may be rough, so no path moves there (tests/yeouido-slopes.mjs).
const rough = (x, z) => {
  if (patched.get(floor(x / 1000) + ',' + floor(z / 1000))?.fine.get(floor(x / 50) * 2048 + floor(z / 50))?.length !== 2601) return false;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of [[1, 0], [0, 1], [.7, .7], [.7, -.7]]) if (abs(fine(x + i * .5 + a, z + j * .5 + b) - fine(x + i * .5 - a, z + j * .5 - b)) / 2 > .09) return true;
  return false;
};
const thin = P => { // points within 0.15 m of the chord go
  const keep = new Set([0, P.length - 1]), todo = [[0, P.length - 1]];
  while (todo.length) { const [a, b] = todo.pop(), [ax, az] = P[a], dx = P[b][0] - ax, dz = P[b][1] - az, L = hypot(dx, dz) || 1; let far = .15, k = -1; for (let i = a + 1; i < b; i++) { const d = abs((P[i][0] - ax) * dz - (P[i][1] - az) * dx) / L; if (d > far) { far = d; k = i; } } if (k > 0) { keep.add(k); todo.push([a, k], [k, b]); } }
  return P.filter((_, i) => keep.has(i));
};
const clear = (x, z, half) => !inCgcBand(x, z, half) && water.cover(x, z) !== 3 && !sheer(x, z) && !walled(x, z, half + .3) && streets.near(x, z, undefined, undefined, (d, t) => d < t + half + .3).d === Infinity; // the two walled streams draw their own paths on their floors
// A way of the map that crosses one small bridge came as a bridge over its whole length, up to 600 m. It lay on the ground beside or under the added path, and both
// broke through each other in triangles. Its stretches over open ground become ground paths here. A bridge keeps REST metres of its approach.
const REST = 4, GROUND = 16; let grounded = 0;
for (const c of tiles.values()) {
  const extra = [];
  for (const r of c.roads) {
    if (!is(r, PLAIN) || !(r.flags & RFLAG_BRIDGE)) continue;
    const S = []; for (const q of sample(r.pts, STEP)) S.push([...q, S.length ? S.at(-1)[4] + hypot(q[0] - S.at(-1)[0], q[1] - S.at(-1)[1]) : 0]);
    const lies = S.map(([x, z, dx, dz], i) => { const n = S[i + 1] || S[i - 1]; return clear(x, z, PLAIN / 2) && !rough(x, z) && min(cycle.near(x, z, dx, dz).d, foot.near(x, z, dx, dz).d) < CLOSE && (!n || abs(water.height(n[0], n[1]) - water.height(x, z)) <= STEEP * max(1, hypot(n[0] - x, n[1] - z))); });
    const runs = [];
    for (let i = 0; i < S.length; i++) {
      if (!lies[i]) continue;
      let a = i, b = i; while (b + 1 < S.length && lies[b + 1]) b++; i = b;
      const from = a ? S[a][4] + REST : 0, to = b < S.length - 1 ? S[b][4] - REST : S.at(-1)[4]; if (to - from >= GROUND) runs.push([from, to]);
    }
    if (!runs.length) continue;
    const end = S.at(-1)[4], cuts = [], parts = []; let at0 = 0; for (const [a, b] of runs) { if (a > at0) cuts.push([at0, a, true]); cuts.push([a, b, false]); at0 = b; } if (at0 < end) cuts.push([at0, end, true]);
    for (const [a, b, bridge] of cuts) {
      const P = []; let l = 0; const point = (x, z) => P.push(round(x * 10) / 10, round(z * 10) / 10);
      for (let i = 0; i + 1 < r.pts.length; i += 2) {
        const d = i ? hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]) : 0, mix = s => { const t = d ? (s - l) / d : 0; point(r.pts[i - 2] + (r.pts[i] - r.pts[i - 2]) * t, r.pts[i - 1] + (r.pts[i + 1] - r.pts[i - 1]) * t); };
        if (i && a > l && a < l + d) mix(a); if (i && b > l && b < l + d) mix(b); l += d; if (l >= a - 1e-6 && l <= b + 1e-6) point(r.pts[i], r.pts[i + 1]);
      }
      if (P.length > 3) parts.push({ c: PATH, flags: bridge ? r.flags : r.flags & ~RFLAG_BRIDGE, w: PLAIN, pts: Float32Array.from(P) }); if (!bridge) grounded += b - a;
    }
    Object.assign(r, parts[0]); extra.push(...parts.slice(1)); // the other records keep their numbers
  }
  const first = c.roads.findIndex(porch); c.roads.splice(first < 0 ? c.roads.length : first, 0, ...extra);
}
let turned = 0, turnedLength = 0;
for (const c of tiles.values()) for (const r of c.roads) {
  if (is(r, PLAIN) && (!r.flags || r.flags === RFLAG_ONEWAY)) {
    const S = sample(r.pts, 4); let hit = 0;
    for (const [x, z, dx, dz] of S) { const d = cycle.near(x, z, dx, dz).d; if (d < 2.6 && d <= foot.near(x, z, dx, dz).d + .3) hit++; }
    if (hit > S.length * .6) { r.w = r.flags ? ONE_WAY : CYCLE; turned++; turnedLength += (S.length - 1) * 4; }
  }
}
// A walk that overlaps the cycle path beside it moves off until SLIT metres of grass lie between their edges: drawn over one another, the two tore each other's edge into teeth.
// The ends stay where they meet other ways. At a chunk border both halves of the walk take the same new point on the border.
const CAFES = [170, 6690, 280, 6790]; // the paths to the lookout cafes on Dongjak Bridge are on its deck (tests/han-bridges.mjs)
const SLIT = .25, beside = lines(), moved = new Map(), rank = new Map(); let shifted = 0;
for (const c of tiles.values()) for (const r of c.roads) if (!(r.flags & RFLAG_BRIDGE) && (is(r, CYCLE) || is(r, ONE_WAY))) { beside.add(r.pts, r); rank.set(r, rank.size); }
for (const c of tiles.values()) for (const r of c.roads) {
  if (!is(r, PLAIN) && !is(r, CYCLE) || r.flags & RFLAG_BRIDGE) continue;
  if (r.pts.every((v, i) => v >= CAFES[i % 2] && v <= CAFES[2 + i % 2])) continue;
  const mine = rank.get(r) ?? Infinity, other = (d, t) => rank.get(t) < mine; // of two cycle paths the later one moves
  const S = sample(r.pts, 3), off = S.map(([x, z, dx, dz]) => {
    const q = beside.near(x, z, dx, dz, other); if (q.d < .6 || q.d > 4) return null;
    const need = (q.tag.w + r.w) / 2 + SLIT; if (q.d > need - .35) return null;
    const k = need / q.d, n = [q.px + (x - q.px) * k, q.pz + (z - q.pz) * k]; if (abs((x - q.px) * dx + (z - q.pz) * dz) > .3 * q.d) return null; // past the end of the cycle path
    return clear(...n, r.w / 2) && !rough(...n) && beside.near(...n, dx, dz, other).d > need - .15 ? n : null;
  });
  let any = 0; const P = [];
  for (let i = 0; i < S.length; i++) {
    const [x, z, dx, dz] = S[i], n = off[i], ends = !i || i === S.length - 1; let to = null;
    if (ends) {
      const key = round(x * 10) + ',' + round(z * 10), ax = abs(x / CHUNK_SIZE - round(x / CHUNK_SIZE)) < 2e-4, az = abs(z / CHUNK_SIZE - round(z / CHUNK_SIZE)) < 2e-4;
      if (moved.has(key)) to = moved.get(key); else if (n && ax !== az && abs(ax ? dx : dz) > .5) { const t = ax ? (x - n[0]) / dx : (z - n[1]) / dz; to = [n[0] + dx * t, n[1] + dz * t]; moved.set(key, to); }
    } else if (n && (off[i - 1] || off[i + 1])) to = n;
    if (to) { any++; if (!ends) shifted += 3; P.push(to); } else P.push([x, z]);
  }
  if (any > 1) { const keep = []; P.forEach((p, i) => { const was = S[i], corner = i && i < S.length - 1 && abs(was[2] - S[i + 1][2]) + abs(was[3] - S[i + 1][3]) < 1e-6 && !off[i] && !off[i - 1] && !off[i + 1]; if (!corner) keep.push(p); }); r.pts = Float32Array.from(thin(keep).flatMap(([x, z]) => [round(x * 10) / 10, round(z * 10) / 10])); }
}
for (const c of tiles.values()) for (const r of c.roads) if (r.c > 5 && !(r.flags & RFLAG_BRIDGE) && !porch(r)) ways.add(r.pts, r.w / 2); else if (is(r, PLAIN)) spans.add(r.pts, 0); // paths to porches follow later and lead to these
const added = [0, 0];
process.on('exit', () => { if (stopped.size === known && known === stops.points.length || process.argv.includes('--check')) return; stops.points = [...stopped].map(k => k.split(',').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]); writeFileSync(at(STOPS), JSON.stringify(stops) + '\n'); console.log(`[river-paths] ${stopped.size - known} new stops in Yeouido, ${stopped.size} in all`); });
for (const kind of [1, 0]) for (const w of map) {
  if (w.kind !== kind) continue;
  const S = sample(w.p, STEP); if (kind) for (const s of S) { if (onYeouidoFloor(s[0], s[1])) continue; const q = ways.near(s[0], s[1], s[2], s[3]); if (q.d > CLOSE && q.d <= APART && abs(q.tag - PLAIN / 2) < .01) { const k = (APART + .05) / q.d; s[0] = q.px + (s[0] - q.px) * k; s[1] = q.pz + (s[1] - q.pz) * k; } } // beside a walk
  const half = (kind ? NEW_CYCLE : NEW_FOOT) / 2;
  const open = S.map(([x, z], i) => {
    if (!clear(x, z, half)) return false;
    const n = S[i + 1] || S[i - 1]; return !n || abs(water.height(n[0], n[1]) - water.height(x, z)) <= STEEP * max(1, hypot(n[0] - x, n[1] - z));
  });
  const free = S.map(([x, z], i) => open[i] && (w.link || ways.near(x, z).d > APART && !(spans.near(x, z, S[i][2], S[i][3]).d < CLOSE))), runs = []; // the way to a passage reaches the path it leads to
  for (let i = 0; i < S.length; i++) {
    if (!free[i]) continue;
    let a = i, b = i; while (b + 1 < S.length && free[b + 1]) b++; i = b;
    const length = (b - a) * STEP; if (length < (w.link ? STEP : SHORT)) continue;
    // on to the way it leaves or joins
    for (let k = 0; k < 2 && a > 0 && open[a - 1]; k++) a--; for (let k = 0; k < 2 && b + 1 < S.length && open[b + 1]; k++) b++;
    runs.push(thin(S.slice(a, b + 1).map(([x, z]) => [round(x * 10) / 10, round(z * 10) / 10])));
  }
  for (const P of runs) {
    let part = [P[0]], cell = null; const flush = () => {
      if (part.length > 1 && cell && tiles.has(cell)) { tiles.get(cell).roads.push({ c: PATH, flags: 0, w: kind ? NEW_CYCLE : NEW_FOOT, pts: Float32Array.from(part.flat()) }); for (let i = 1; i < part.length; i++) added[kind] += hypot(part[i][0] - part[i - 1][0], part[i][1] - part[i - 1][1]); }
    };
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1], [bx, bz] = P[i], cuts = [0, 1];
      for (const [p, q] of [[ax, bx], [az, bz]]) for (let g = ceil(min(p, q) / CHUNK_SIZE) * CHUNK_SIZE; g <= max(p, q); g += CHUNK_SIZE) if (p !== q) cuts.push((g - p) / (q - p));
      cuts.sort((a, b) => a - b);
      for (let k = 1; k < cuts.length; k++) {
        const [t, u] = [cuts[k - 1], cuts[k]]; if (u - t < 1e-6) continue;
        const m = (t + u) / 2, key = floor((ax + (bx - ax) * m) / CHUNK_SIZE) + ',' + floor((az + (bz - az) * m) / CHUNK_SIZE), s = [ax + (bx - ax) * t, az + (bz - az) * t], e = [ax + (bx - ax) * u, az + (bz - az) * u];
        if (key !== cell) { flush(); part = [s]; cell = key; }
        part.push(e);
      }
    }
    flush(); ways.add(P.flat(), half);
  }
}
const out = new Map(); let bytes = 0;
for (const [key, c] of tiles) {
  c.roads = [...c.roads.filter(r => !porch(r)), ...c.roads.filter(porch)]; // where add-estate-paths.mjs puts them
  const { file } = manifest.chunks[key], old = was.get(key), raw = Buffer.from(encodeChunk(c.tx, c.tz, c.buildings, c.roads)); if (raw.equals(old)) continue;
  bytes += raw.length - old.length; out.set('public/chunks/' + file, raw);
  const sha = createHash('sha256').update(raw).digest(), inst = `public/data/arch-inst/${key.replace(',', '_')}.bin`;
  if (existsSync(at(inst))) { const q = readFileSync(at(inst)); sha.copy(q, 16, 0, 32); out.set(inst, q); }
  if (arch.chunks[file]) arch.chunks[file].chunkSha256 = sha.toString('hex');
  Object.assign(manifest.chunks[key], { bytes: raw.length, r: c.roads.length });
}
console.log(`[river-paths] ${(grounded / 1000).toFixed(1)} km of bridges laid on the ground, ${(shifted / 1000).toFixed(1)} km of walks moved off the cycle path, ${turned} paths (${(turnedLength / 1000).toFixed(1)} km) are cycle paths, added ${(added[1] / 1000).toFixed(1)} km of cycle paths and ${(added[0] / 1000).toFixed(1)} km of footpaths, ${out.size} files, ${bytes} bytes`);
if (process.argv.includes('--check')) { if (out.size) { console.error('Run node scripts/add-river-paths.mjs'); process.exit(1); } } else if (out.size) {
  out.set('public/data/arch-map/index.json', JSON.stringify(arch)); out.set('public/chunks/manifest.json', JSON.stringify(manifest));
  for (const [p, data] of out) writeFileSync(at(p), data);
}
