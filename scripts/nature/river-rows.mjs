#!/usr/bin/env node
// What stands beside the cycle paths of the Hangang parks where the real place has more than lawn: the rose walk of Gwangnaru (white iron fence,
//   rose beds, arches, timber rail, a row of tall poplars), the yellow and white concrete blocks of Ichon, a clump of poplars at Banpo.
// What and where: read by eye off road views of 2024 to 2026 and satellite pictures, never stored. Kinds, sides and the two ends of each stretch
//   come from there; spacing, sizes, and metres from the path are estimates. The line itself follows the paths of the chunks (OpenStreetMap, ODbL),
//   so run this again after the paths have changed.
// Output: public/data/nature/river-rows.json { rose, trees, ichon, banpo: { at: [x, z], R, runs: [[kind, x*10, z*10, ...]], spots: [[kind, x*10, z*10, yaw*100, a]] } }
//   runs: fence (white iron), rail (timber), bed (roses, 1.4 m wide), kerb, hedge (golden) or hedge2 (green); spots: poplar (a: height*10), arch (a: half width*100), slow (sign), block
// Usage: node scripts/nature/river-rows.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../../src/chunk-format.js';
import { hanGround } from '../lib/han-ground.mjs';
import { hash } from '../../public/nature/kit.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'public/data/nature/river-rows.json'), { hypot, floor, round, min, max, atan2, abs } = Math;
// stretches as x, z, ... in metres, in the direction the offsets below are meant (right of it is +)
const GWANG_S = [12567.2, 2151.6, 12697, 1700.9, 12729.2, 1593.9, 12729.0, 1589.9];
const GWANG_N = [12750.0, 1508.0, 12770.9, 1446.8, 12800.0, 1382.8];
const ICHON = [-648.6, 5499.3, -635.6, 5499.2, -625.2, 5502.0, -500.8, 5559.5, -424.1, 5589.6, -326.7, 5623.2, -267.8, 5636.7, -221.6, 5645.2, -99.7, 5663.4, 56.6, 5684.3, 180.9, 5693.1, 271.6, 5695.5];
const ICHON_HEDGE = [-96.7, 5663.8, 2.4, 5676.9];
const BANPO = [936.8, 6669.3, 971.1, 6662.7];

const chunks = new Map(), { ground, dry } = hanGround(ROOT);
const chunk = (i, j) => { const k = i + '_' + j; if (!chunks.has(k)) { const f = path.join(ROOT, `public/chunks/c_${k}.bin`); let c = { roads: [], buildings: [] }; if (fs.existsSync(f)) { const b = fs.readFileSync(f); c = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); } chunks.set(k, c); } return chunks.get(k); };
const pairs = v => { const P = []; for (let i = 0; i + 1 < v.length; i += 2) P.push([v[i], v[i + 1]]); return P; };
const round3 = (x, z) => { const o = []; for (let i = floor((x - 45) / 500); i <= floor((x + 45) / 500); i++) for (let j = floor((z - 45) / 500); j <= floor((z + 45) / 500); j++) o.push(chunk(i, j)); return o; };
// segments of the ways near (x, z): { a, b, w, c }
const segs = (x, z) => round3(x, z).flatMap(c => c.roads).flatMap(r => { const P = pairs(r.pts), o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; if (min(a[0], b[0]) < x + 25 && max(a[0], b[0]) > x - 25 && min(a[1], b[1]) < z + 25 && max(a[1], b[1]) > z - 25) o.push({ a, b, w: r.w, c: r.c }); } return o; });
const foot = (x, z, { a, b }) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, t = max(0, min(l, ((x - a[0]) * dx + (z - a[1]) * dz) / l)); return { x: a[0] + dx / l * t, z: a[1] + dz / l * t, d: hypot(x - a[0] - dx / l * t, z - a[1] - dz / l * t), u: dx / l, v: dz / l }; };
const inOrNear = (x, z, P, r) => { let c = false, d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = [P[j], P[i]]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; d = min(d, foot(x, z, { a, b }).d); } return c || d < r; };
const built = (x, z, r) => round3(x, z).some(c => c.buildings.some(b => inOrNear(x, z, pairs(b.pts), r)));
const isCycle = w => w > 2.95 && w < 3.15;

// every `step` metres along the stretch: the cycle path there, its direction, the ways near it and, to its left, the walk beside it and the track beyond
function stations(axis, step) {
  const P = pairs(axis), out = []; let s = 0, next = 0;
  for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); for (; next <= s + l; next += step) {
    const t = (next - s) / l, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, U = (b[0] - a[0]) / l, V = (b[1] - a[1]) / l, S = segs(x, z); let best = null;
    for (const q of S) if (q.c === 7 && isCycle(q.w)) { const f = foot(x, z, q); if (f.d < 9 && abs(f.u * U + f.v * V) > .9 && (!best || f.d < best.d)) best = f; }
    if (!best) continue; const g = best.u * U + best.v * V < 0 ? -1 : 1, u = best.u * g, v = best.v * g, off = []; // along (u, v), to the right (-v, u)
    for (const q of S) if (q.c === 7 && !isCycle(q.w)) { const A = (q.a[0] - best.x) * u + (q.a[1] - best.z) * v, B = (q.b[0] - best.x) * u + (q.b[1] - best.z) * v; if (A * B > 0 || A === B) continue; const m = A / (A - B), dx = q.a[0] + (q.b[0] - q.a[0]) * m - best.x, dz = q.a[1] + (q.b[1] - q.a[1]) * m - best.z; if (abs(A - B) / hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) > .9) off.push([dz * u - dx * v, q.w / 2]); }
    out.push({ s: next, x: best.x, z: best.z, u, v, S, walk: off.filter(o => o[0] < -2 && o[0] > -6).sort((a, b) => b[0] - a[0])[0], track: off.filter(o => o[0] < -6.3 && o[0] > -13).sort((a, b) => b[0] - a[0])[0] });
  } s += l; }
  // offsets of the walk and the track: the middle one of eleven, so that one odd joint does not bend the fence
  const mid = (key, or) => out.map((_, i) => { const L = out.slice(max(0, i - 5), i + 6).map(q => q[key]?.[0]).filter(Number.isFinite).sort((a, b) => a - b); return L.length > 3 ? L[L.length >> 1] : or; });
  const W = mid('walk', -3.2), T = mid('track', null); out.forEach((q, i) => { q.w = W[i]; q.t = T[i] ?? W[i] - 5.4; }); return out;
}
const at = (q, o) => [q.x - q.v * o, q.z + q.u * o];
// clear of every way that crosses here, of buildings and of the river
const clear = (q, [x, z], r) => dry(x, z, .3) && !built(x, z, r + .4) && !q.S.some(e => { const f = foot(x, z, e); return f.d < e.w / 2 + r && (abs(f.u * q.u + f.v * q.v) < .93 || e.c < 7); });
function run(out, kind, Q, offset, r = .25, least = 3) {
  let L = []; const end = () => { if (L.length >= least) out.push([kind, ...L.flat().map(v => round(v * 10))]); L = []; };
  for (const q of Q) { const o = offset(q), p = o == null ? null : at(q, o); if (!p || !clear(q, p, r)) { end(); continue; } if (L.length && hypot(p[0] - L.at(-1)[0], p[1] - L.at(-1)[1]) > 4.5) end(); L.push(p); } end();
}
const spot = (out, kind, q, o, r, a = 0, turn = 0) => { const p = at(q, o); if (clear(q, p, r)) out.push([kind, round(p[0] * 10), round(p[1] * 10), round((atan2(q.u, q.v) + turn) * 100), round(a)]); };
const pick = (Q, s) => Q.reduce((a, q) => abs(q.s - s) < abs(a.s - s) ? q : a);

const CYCLE = 1.5, WALK = 1.3, rose = { runs: [], spots: [] }, trees = { runs: [], spots: [] }, ichon = { runs: [], spots: [] }, banpo = { runs: [], spots: [] };
// open: where zebra crossings lead from the walk over the cycle path, metres along the stretch
for (const [axis, arches, signs, gold, open] of [[GWANG_S, [46, 72, 565], [452], [41, 75], [[0, 6], [108, 118], [416, 424]]], [GWANG_N, [], [128], null, []]]) {
  const Q = stations(axis, 2), shut = f => q => open.some(([a, b]) => q.s >= a && q.s <= b) ? null : f(q), gap = q => -q.w - WALK - CYCLE; // room between walk and cycle path
  run(rose.runs, 'fence', Q, shut(q => -CYCLE - max(.16, min(.35, gap(q) / 2))));
  run(rose.runs, 'bed', Q, shut(q => gap(q) > 1.9 ? -CYCLE - .5 - (gap(q) - .5) / 2 : null), .5); // between fence and walk, where the map leaves room
  run(rose.runs, 'kerb', Q, q => q.w - WALK - .06);
  run(rose.runs, 'bed', Q, shut(q => q.w - q.t - 2 * WALK > 1.7 ? q.w - WALK - .2 - .75 : null), .7);
  run(rose.runs, 'rail', Q, shut(q => q.t - WALK - .45));
  if (gold) run(rose.runs, 'hedge', Q.filter(q => q.s >= gold[0] && q.s <= gold[1]), () => CYCLE + .75, .4);
  for (const s of arches) { const q = pick(Q, s); spot(rose.spots, 'arch', q, min(q.w, -CYCLE - .3 - WALK - .12), 0, (WALK + .12) * 100); }
  for (const s of signs) { const q = pick(Q, s); spot(rose.spots, 'slow', q, -CYCLE - .12, .1); }
  for (const q of stations(axis, 5)) { const h = hash(round(q.x), round(q.z), 3), k = hash(round(q.x), round(q.z), 4); if (k > .07) spot(trees.spots, 'poplar', { ...q, x: q.x + q.u * (h - .5) * 1.4, z: q.z + q.v * (h - .5) * 1.4 }, q.t - WALK - 2.4 - k * .6, 1, 165 + 60 * h); }
}
for (const q of stations(ICHON, 3)) spot(ichon.spots, 'block', q, CYCLE + .65, .5);
run(ichon.runs, 'hedge2', stations(ICHON_HEDGE, 2), () => -CYCLE - 1.1, .5);
for (const [i, q] of stations(BANPO, 6).entries()) spot(banpo.spots, 'poplar', q, -8.8, 1, 150 + 40 * hash(i, 9));

const text = '{\n"version": 1, "estimated": true,\n"source": "scripts/nature/river-rows.mjs: paths of the chunks (OpenStreetMap contributors, ODbL); what stands there read by eye, spacing and sizes estimated",\n' + Object.entries({ rose, trees, ichon, banpo }).map(([k, { runs, spots }]) => {
  const L = [...runs.flatMap(r => pairs(r.slice(1))), ...spots.map(s => [s[1], s[2]])].map(p => p.map(v => v / 10)), X = L.map(p => p[0]), Z = L.map(p => p[1]), x = round((min(...X) + max(...X)) / 2), z = round((min(...Z) + max(...Z)) / 2);
  return `"${k}": {"at": [${x}, ${z}], "R": ${Math.ceil(max(...L.map(p => hypot(p[0] - x, p[1] - z))))}, "runs": ${JSON.stringify(runs).replaceAll('],[', '],\n[')}, "spots": ${JSON.stringify(spots)}}`; }).join(',\n') + '\n}\n';
JSON.parse(text);
if (process.argv.includes('--check')) { if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('river-rows.json is out of date: node scripts/nature/river-rows.mjs'); process.exit(1); } } else fs.writeFileSync(OUT, text);
const n = {}; for (const g of [rose, trees, ichon, banpo]) { for (const r of g.runs) n[r[0]] = (n[r[0]] || 0) + (r.length - 1) / 2; for (const s of g.spots) n[s[0]] = (n[s[0]] || 0) + 1; }
console.log(`[river-rows] ${text.length} bytes`, n, Object.entries({ rose, trees, ichon, banpo }).map(([k, g]) => k + ' ' + g.runs.length + ' runs').join(', '));
