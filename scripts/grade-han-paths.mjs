#!/usr/bin/env node
/**
 * grade-han-paths.mjs: level ground under the cycle paths of the Hangang parks (terrain data only, runtime JS 0 B).
 *
 * Problem: the terrain has a height every 10 m and the levee crosses that grid at an angle. A path along the foot of the levee stood on
 *   the crest in one cell and on the bank in the next, so it rose and fell by several metres every 10 to 30 m.
 *   --rebuild (after a change of the paths or of the levee): works the heights out and writes data/hangang/han-path-ground.json.
 *     - A path takes the usual level of the ground 25 m to both sides along it, at GRADE at most. The lanes inside the parks count as paths. Where one meets another street or a bridge it keeps
 *       the height there and climbs at CLIMB at most.
 *     - Every corner of the grid cells under the path gets that height. The next corners are cut back to a slope of BANK.
 *     - Not touched: streets (TILT m at most) with their verges (LOCK), ground by a large building (over SMALL m2) or one outside the parks, water (ground beside it is not raised either), ground fitted to the survey, and the paths of the Jungnangcheon mouth.
 *   Default: puts the stored heights into the terrain. Baked props move with the ground. Idempotent.
 *   The levels are ESTIMATES worked out from the terrain, no survey of the paths was used.
 * Order: after raise-han-levee.mjs (which keeps below these heights) and fill-han-parks.mjs, before the bakes that stand on the parks.
 * Usage: node scripts/grade-han-paths.mjs [--check] [--rebuild]
 */
import fs from 'node:fs';
import path from 'node:path';
import { yeouidoGround } from './lib/yeouido-ground.mjs';
import { decodeChunk, decodeTerrainTile, quadFlip, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { hanGround } from './lib/han-ground.mjs';
import { pathGround } from './lib/han-path-ground.mjs';
import { banpoGrade } from './lib/banpo-grade.mjs';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), at = f => path.join(PUB, 'chunks', f), CHECK = process.argv.includes('--check'), WATER = 3;
const { floor, round, hypot, min, max, abs, ceil } = Math, J = f => JSON.parse(fs.readFileSync(f, 'utf8')), ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const manifest = J(at('manifest.json')), { terrain, origin: O } = manifest;

if (process.argv.includes('--rebuild')) {
  const GRADE = .04, CLIMB = .08, BANK = .6, STEP = 2, REACH = 25, LOCK = [3, 3, 3, 3, 3, 2], TILT = .12, HALF = 2.4, SMALL = 350;
  const { ground, wet, tileAt } = hanGround(ROOT, true); // the patches carry their own beds, scripts/lay-han-levee.mjs
  const ring = o => { const P = []; for (let i = 0; i < o.length; i += 2) P.push([(o[i + 1] - O.lon) * O.kx, (O.lat - o[i]) * O.kz]); return P; }, area = P => abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const list = J(path.join(PUB, 'data/han-parks.json')).parks, parks = list.flatMap(p => p.o.map(ring)), towns = list.flatMap(p => p.h.map(ring)).filter(P => area(P) > 4e4); // a hole of that size is no part of the park (Yeouido lies inside its ring)
  const boxes = parks.map(P => [min(...P.map(p => p[0])), max(...P.map(p => p[0])), min(...P.map(p => p[1])), max(...P.map(p => p[1]))]);
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1, u = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)); return hypot(a[0] + dx * u - x, a[1] + dz * u - z); };
  const inP = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
  const nearWater = (x, z) => { for (let a = -120; a <= 120; a += 40) for (let b = -120; b <= 120; b += 40) if (wet(x + a, z + b)) return true; return false; };
  const beside = (P, x, z, d) => P.some((p, k) => segD(x, z, p, P[(k + 1) % P.length]) < d), town = (x, z) => towns.some(P => inP(P, x, z));
  const inside = (x, z) => {
    if (x > 4300 && x < 7000 && z < 3400) return false; // the mouth of Jungnangcheon to Ttukseom is worked on elsewhere
    if (x > -16000 && x < -8500 && z > -4500 && z < 1500) return nearWater(x, z);
    return parks.some((P, i) => { const [a, b, c, d] = boxes[i]; return x > a - 60 && x < b + 60 && z > c - 60 && z < d + 60 && (inP(P, x, z) || beside(P, x, z, 60)); }) && !towns.some(P => inP(P, x, z) && !beside(P, x, z, 40));
  };
  const inPark = (x, z) => inside(x, z) && !town(x, z) && parks.some((P, i) => { const [a, b, c, d] = boxes[i]; return x > a && x < b && z > c && z < d && inP(P, x, z); });
  const grid = c => { const m = new Map(); return { add(p, q, v, pad = 0) { for (let i = floor((min(p[0], q[0]) - pad) / c); i <= floor((max(p[0], q[0]) + pad) / c); i++) for (let j = floor((min(p[1], q[1]) - pad) / c); j <= floor((max(p[1], q[1]) + pad) / c); j++) { const k = i + ',' + j; (m.get(k) || m.set(k, []).get(k)).push(v); } }, at: (x, z) => m.get(floor(x / c) + ',' + floor(z / c)) || [] }; };
  // the triangle under a point: its corners [x, z, share of the height]. The cells are split along one diagonal or the other.
  const flipAt = (x, z) => { const t = tileAt(x, z); return !!t && quadFlip(t.heights, t.cover, floor((z - t.z0) / t.cell) * t.n + floor((x - t.x0) / t.cell), t.n); };
  const tri = (x, z, flip = flipAt(x, z)) => { const i = floor(x / 10) * 10, j = floor(z / 10) * 10, a = (x - i) / 10, b = (z - j) / 10; return (flip ? a > b ? [[i, j, 1 - a], [i + 10, j, a - b], [i + 10, j + 10, b]] : [[i, j, 1 - b], [i, j + 10, b - a], [i + 10, j + 10, a]] : a + b <= 1 ? [[i, j, 1 - a - b], [i + 10, j, a], [i, j + 10, b]] : [[i + 10, j + 10, a + b - 1], [i, j + 10, 1 - a], [i + 10, j, 1 - b]]); };
  const under = new Map(), bed = (p, q, w) => { // corner below a street -> its largest share of the height of that street
    const L = hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, n = ceil(L / 2), m = ceil(w / 2);
    for (let k = 0; k <= n; k++) for (let s = -m; s <= m; s++) for (const [x, z, a] of tri(p[0] + ux * L * k / n - uz * w * s / m, p[1] + uz * L * k / n + ux * w * s / m)) { const c = x + ',' + z; if (a > (under.get(c) || 0)) under.set(c, a); }
  };
  const streets = grid(25), blds = grid(25), paths = [];
  for (const { file, tx, tz } of Object.values(manifest.chunks)) {
    if (tx < -34 || tx > 28 || tz < -12 || tz > 18) continue;
    const c = decodeChunk(ab(fs.readFileSync(at(file))));
    for (const r of c.roads) {
      const P = []; for (let i = 0; i < r.pts.length; i += 2) P.push([r.pts[i], r.pts[i + 1]]);
      const bridge = !!(r.flags & RFLAG_BRIDGE);
      // the lanes inside a park are levelled together with the paths, every other street keeps its ground
      for (let i = 1; i < P.length && (r.c <= 5 || bridge); i++) {
        const [a, b] = [P[i - 1], P[i]], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 20)), at = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
        for (let k = 0; k < n; k++) { const p = at(k), q = at(k + 1); if (r.c >= 4 && !bridge && inPark((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) paths.push({ P: [p, q], half: r.w / 2 + .8 }); else { streets.add(p, q, { a: p, b: q, w: r.w / 2, c: r.c, bridge }, 20); if (!bridge) bed(p, q, r.w / 2 + .3); } }
      }
      if (r.c === 7 && !bridge && [3, 3.1, 2.1].some(w => abs(r.w - w) < .01)) paths.push({ P, half: HALF });
    }
    for (const b of c.buildings) { const P = []; for (let i = 0; i < b.pts.length; i += 2) P.push([b.pts[i], b.pts[i + 1]]); if (area(P) > SMALL || !inPark(...P[0])) blds.add([min(...P.map(p => p[0])), min(...P.map(p => p[1]))], [max(...P.map(p => p[0])), max(...P.map(p => p[1]))], P, 5); }
  }
  // cycle paths added by hand also where they are not drawn yet: add-river-paths.mjs leaves a gap at a step in the ground
  for (const [kind, ...v] of ['river-paths-more', 'park-cycleways'].flatMap(f => J(path.join(ROOT, `data/roads/${f}.json`)).ways)) if (kind) { for (let i = 2; i < v.length; i++) v[i] += v[i - 2]; const P = []; for (let i = 0; i < v.length; i += 2) P.push([v[i] / 10, v[i + 1] / 10]); paths.push({ P, half: HALF }); }
  // 1. the paths as a net of points every 2 m, joined where they meet
  const N = [], near = grid(4);
  const link = (i, j, d) => { N[i].e.push([j, d]); N[j].e.push([i, d]); };
  for (const { P, half } of paths) {
    let last = -1;
    for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / STEP));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; if (!inside(x, z)) { last = -1; continue; }
        const v = N.push({ x, z, h: ground(x, z), half, e: [] }) - 1; if (last >= 0) link(last, v, hypot(x - N[last].x, z - N[last].z)); last = v;
      } }
  }
  N.forEach((p, i) => near.add([p.x, p.z], [p.x, p.z], i, 2.6));
  N.forEach((p, i) => { for (const j of near.at(p.x, p.z)) if (j > i + 1 && hypot(N[j].x - p.x, N[j].z - p.z) < 2.6) link(i, j, hypot(N[j].x - p.x, N[j].z - p.z)); });
  // 2. levels
  const street = (x, z, pad) => streets.at(x, z).find(s => segD(x, z, s.a, s.b) < s.w + pad);
  const spread = (start, grade, sign) => { // lowest (sign 1) or highest (-1) surface through the start heights with that grade
    const v = start.map(h => h === null ? Infinity : h * sign), heap = v.map((h, i) => [h, i]).filter(q => q[0] < Infinity).sort((a, b) => a[0] - b[0]), B = new Map(); let lo = Infinity;
    const put = (h, i) => { const k = round(h * 50); (B.get(k) || B.set(k, []).get(k)).push(i); lo = min(lo, k); }; for (const [h, i] of heap) put(h, i);
    let hi = max(...B.keys()); for (let k = lo; k <= hi; k++) { const L = B.get(k); if (!L) continue; for (let n = 0; n < L.length; n++) { const i = L[n]; if (round(v[i] * 50) !== k) continue; for (const [j, d] of N[i].e) if (v[i] + d * grade < v[j] - .01) { v[j] = v[i] + d * grade; const q = round(v[j] * 50); (B.get(q) || B.set(q, []).get(q)).push(j); hi = max(hi, q); } } }
    return v.map(h => h * sign);
  };
  const usual = N.map((p, i) => { const seen = new Map([[i, 0]]), Q = [i], H = []; for (let k = 0; k < Q.length; k++) { const q = Q[k], d = seen.get(q); H.push(N[q].h); for (const [j, l] of N[q].e) if (!seen.has(j) && d + l <= REACH) { seen.set(j, d + l); Q.push(j); } } H.sort((a, b) => a - b); return H[floor(H.length * .35)]; });
  const lo = spread(usual, GRADE, 1), hi = spread(usual, GRADE, -1); let Y = lo.map((h, i) => (h + hi[i]) / 2);
  const shore = (x, z) => { for (const a of [-14, 0, 14]) for (const b of [-14, 0, 14]) if (wet(x + a, z + b)) return true; return false; };
  const cap = (x, z) => { const t = tileAt(x, z), i = round((x - t.x0) / t.cell), j = round((z - t.z0) / t.cell), q = j * t.n + i, f = t.wf?.[q] || 0, k = t.cover[q]; return f > 0 && f < .5 && (k === 2 || k === 6 || k === 8) ? 3.55 + (.5 - f) * 16 : shore(x, z) ? max(4.1, ground(x, z) + .2) : Infinity; }; // the bank as drawn is never higher, and the paving of the shore stays free
  const corners = p => { const o = new Set(); for (const [a, b] of [[0, 0], [p.half, 0], [-p.half, 0], [0, p.half], [0, -p.half]]) { const i = floor((p.x + a) / 10) * 10, j = floor((p.z + b) / 10) * 10; for (const q of [[0, 0], [10, 0], [0, 10], [10, 10]]) o.add(i + q[0] + ',' + (j + q[1])); } return [...o]; };
  const C = N.map(corners), xz = k => k.split(',').map(Number);
  const caps = C.map(L => min(...L.map(k => cap(...xz(k))))); Y = spread(Y.map((h, i) => min(h, max(caps[i], 4.1))), GRADE, 1);
  const fixed = N.map(p => street(p.x, p.z, 1.5) ? p.h : null);
  if (fixed.some(h => h !== null)) { const top = spread(fixed, CLIMB, 1), low = spread(fixed, CLIMB, -1); Y = Y.map((h, i) => N[i].e.length && Number.isFinite(top[i]) ? max(min(h, top[i]), low[i]) : h); }
  // 3. corners of the grid
  // ground fitted to the survey stays: the lanes at Mangwon passage (tests/mangwon.mjs), the Banpo south approaches (grade-banpo.mjs) and the two tiles of grade-river-lanes.mjs with their halo. So does the ground of props that were placed on a level spot
  const banpo = new Set(banpoGrade.flatMap(([x, z, ...h]) => h.map((v, i) => x + i * 10 + ',' + z))), props = new Set(propTerrainVertices(ROOT).reduce((o, v, i, A) => (i % 2 ? o.push(A[i - 1] + ',' + v) : 0, o), [])), surveyed = (x, z) => banpo.has(x + ',' + z) || props.has(x + ',' + z) || hypot(x + 7207, z - 1279) < 150 || [[-4, 3], [12, 2]].some(([i, j]) => x > i * 1e3 - 30 && x < i * 1e3 + 1030 && z > j * 1e3 - 30 && z < j * 1e3 + 1030);
  // the bank is drawn lower than the tiles have it, a street beside it is laid on the height of the tiles: such a corner stays
  const tiles = new Map(), raw = k => { const [x, z] = xz(k), id = floor(x / 1e3) + '_' + floor(z / 1e3); if (!tiles.has(id)) tiles.set(id, decodeTerrainTile(ab(fs.readFileSync(at(`height_${id}.bin`))))); const t = tiles.get(id); return t.heights[round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell)]; };
  const locked = new Map(), lock = k => { if (!locked.has(k)) { const [x, z] = xz(k); locked.set(k, under.get(k) > .5 || under.has(k) && raw(k) > stored(k) + .05 || surveyed(x, z) || wet(x, z) || streets.at(x, z).some(s => segD(x, z, s.a, s.b) < s.w + (s.bridge ? 1 : LOCK[s.c] ?? 2)) || blds.at(x, z).some(P => inP(P, x, z) || P.some((p, i) => segD(x, z, p, P[(i + 1) % P.length]) < 4))); } return locked.get(k); };
  const T = new Map(), stored = k => { const [x, z] = xz(k), t = tileAt(x, z); return t.heights[round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell)]; }; let held = 0;
  N.forEach((p, i) => { for (const k of C[i]) { const [x, z] = xz(k), d = hypot(p.x - x, p.z - z), was = T.get(k); if (lock(k)) { held++; continue; } if (!was || d < was[0]) T.set(k, [d, Y[i]]); } });
  // Where a street keeps some corners of a cell, the free ones make up for it: they move until the path under them has the planned slope.
  const V = [...T.keys()], idx = new Map(V.map((k, i) => [k, i])), filled = new Map(J(path.join(ROOT, 'data/han-park-low-ground.json')).cells.map(([x, z, h]) => [x + ',' + z, h])), least = V.map(k => filled.get(k) ?? 3.9), v = V.map((k, i) => max(least[i], min(T.get(k)[1], cap(...xz(k))))), top = V.map(k => cap(...xz(k))), start = v.slice(), use = V.map(() => []);
  const free = k => TILT / (under.get(k) || 1e-9), lo1 = V.map((k, i) => max(least[i], T.get(k)[1] - REACH / 2, stored(k) - free(k))), hi1 = V.map((k, i) => max(lo1[i], min(T.get(k)[1] + REACH / 2, top[i], stored(k) + free(k)))); v.forEach((h, i) => { v[i] = max(lo1[i], min(hi1[i], h)); });
  const mix = N.map(p => tri(p.x, p.z).map(([x, z, w]) => { const k = x + ',' + z; return [idx.get(k) ?? -1, w, idx.has(k) ? 0 : stored(k)]; }));
  const sum = L => { let h = 0; for (const [i, w, h0] of L) h += w * (i < 0 ? h0 : v[i]); return h; }, terms = [];
  const term = (L, y, w) => { const t = { L, y, w }; terms.push(t); for (const [i, a] of L) if (i >= 0) use[i].push([t, a]); };
  N.forEach((p, i) => { term(mix[i], Y[i], .002); for (const [j, d] of p.e) if (j > i && d > .5) term([...mix[i], ...mix[j].map(([k, w, h]) => [k, -w, h])], (Y[i] - Y[j]) / 2, 1 / d); });
  for (let n = 0; n < 150; n++) for (let i = 0; i < v.length; i++) { let a = .002, b = .002 * (start[i] - v[i]); for (const [t, w] of use[i]) { a += t.w * w * w; b += t.w * w * (t.y - sum(t.L)); } v[i] = max(lo1[i], min(hi1[i], v[i] + b / a)); }
  const out = new Map(V.map((k, i) => [k, v[i]])); let cut = 0;
  for (const [k, h] of [...out]) { const [x, z] = xz(k); for (const [a, b] of [[10, 0], [-10, 0], [0, 10], [0, -10], [10, 10], [10, -10], [-10, 10], [-10, -10]]) { const q = x + a + ',' + (z + b); if (T.has(q) || lock(q)) continue; const top = max(h + hypot(a, b) * BANK, stored(q) - free(q)), now = out.get(q) ?? stored(q); if (now > top) { out.set(q, top); cut++; } } }
  const old = pathGround(); for (const [k, h] of old) if (!out.has(k)) out.set(k, h / 10); // a second run builds on the first
  const keep = [...out].filter(([k, h]) => old.has(k) || abs(h - stored(k)) > .05).map(([k, h]) => [...xz(k), round(h * 10)]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const rows = []; for (const [x, z, h] of keep) { const r = rows.at(-1), i = r && r[1] === z ? (x - r[0]) / 10 : -1; if (i > 0 && i < 12) { while (r.length - 2 < i) r.push(null); r.push(h); } else rows.push([x, z, h]); }
  fs.writeFileSync(path.join(ROOT, 'data/hangang/han-path-ground.json'), '{\n "note": "Ground under the cycle paths of the Hangang parks, estimated from the terrain by scripts/grade-han-paths.mjs --rebuild. Rows: x, z, then heights in 0.1 m every 10 m eastwards.",\n "rows": [\n' + rows.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n ]\n}\n');
  console.log(`[han-paths] ${N.length} points, ${keep.length} corners set (${cut} on the slopes beside), corners held by streets, buildings or water ${(100 * held / C.reduce((n, L) => n + L.length, 0)).toFixed(1)}%`);
}

const yeouido = yeouidoGround(ROOT), want = pathGround(), points = new Set(), files = [];
for (const key of terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number); if (tx < -18 || tx > 15 || tz < -7 || tz > 10) continue;
  const file = path.join(PUB, terrain.template.replace('{tx}', tx).replace('{tz}', tz)), buf = fs.readFileSync(file), { n, cell, x0, z0 } = decodeTerrainTile(ab(buf)); let any = false;
  for (let q = 0; q < n * n; q++) {
    const k = round(x0 + (q % n) * cell) + ',' + round(z0 + floor(q / n) * cell), h = want.get(k);
    if (h === undefined || yeouido(...k.split(',').map(Number)) || buf[16 + n * n * 2 + q] === WATER || buf.readInt16LE(16 + q * 2) === h) continue;
    buf.writeInt16LE(h, 16 + q * 2); points.add(k); any = true;
  }
  if (any) files.push([file, buf]);
}
console.log(`[han-paths] ${points.size} of ${want.size} corners on ${files.length} tiles moved${CHECK ? ' (check)' : ''}`);
if (CHECK) process.exit(points.size ? 1 : 0);
if (points.size) {
  const by = (x, z) => [0, 10].some(a => [0, 10].some(b => points.has(floor(x / 10) * 10 + a + ',' + (floor(z / 10) * 10 + b)))), bake = J(at('bake.json')), rows = bake.filter(r => by(r[1], r[3]));
  const before = hanGround(ROOT), was = rows.map(r => before.ground(r[1], r[3])); for (const [f, b] of files) fs.writeFileSync(f, b);
  const { ground } = hanGround(ROOT), touched = new Map(); let moved = 0;
  rows.forEach((r, i) => { const up = ground(r[1], r[3]) - was[i], off = r[2] - was[i]; if (abs(up) < .05 || off < -.3 || off > .6) return; r[2] = round((r[2] + up) * 10) / 10; moved++; touched.set(floor(r[1] / 1e3) + '_' + floor(r[3] / 1e3), []); });
  const bare = r => typeof r.at(-1) === 'string' ? r.slice(0, -1) : r; for (const r of bake) touched.get(floor(r[1] / 1e3) + '_' + floor(r[3] / 1e3))?.push(bare(r));
  if (moved) { fs.writeFileSync(at('bake.json'), JSON.stringify(bake)); for (const [k, list] of touched) fs.writeFileSync(at(`bake_${k}.json`), JSON.stringify(list)); }
  console.log(`[han-paths] ${moved} props moved with the ground`);
}
