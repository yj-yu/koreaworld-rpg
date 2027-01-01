// What public/visit/naksan.js needs to know about the map, worked out once: node scripts/naksan/plan.mjs -> public/visit/naksan-line.js
//   the wall with the way outside it, the outer walls that carry a picture, stone walls at the foot of houses, low houses with a pitched roof, and the steep lanes that are stairs.
//   PICTURES name a spot and a direction read off road view (Kakao Map: July 2026, stairs April 2015); the picture hangs on the nearest wall of the map that looks that way. est: spot chosen, not seen.
//   Which house has which roof is an estimate: the aerial picture shows mostly blue sheet and grey tile, some red and green.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../../src/chunk-format.js';
import { GATES, LENGTH, at, where } from './line.mjs';
import { section, SQUARE } from './ground.mjs';

process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
const { hypot, atan2, sin, cos, PI, abs, min, max } = Math, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
export const PICTURES = [
  ['goldfish', 2600, -1188, 0, 5.4, 1.8, .55], ['wings', 2583, -1184, 60, 3.9, 1.95, .5], ['clock', 2580, -1286, 270, 6, 3, .15], ['sunflower', 2600, -1168, 270, 2.1, 2.1, .3],
  ['linefish', 2588, -1228, 180, 1.7, 1.7, .5], ['roses', 2590, -1220, 0, 2, 2, .3], ['carp', 2622, -1199, 180, 4.2, 2.1, .4, 1], ['sewing', 2570, -1176, 90, 4.4, 2.2, .3, 1],
  ['hill', 2664, -1222, 90, 4.2, 2.1, .4, 1], ['camel', 2636, -1238, 180, 4.2, 2.1, .4, 1], ['hush', 2587, -1203, 180, 1.7, 1.7, .5, 1],
];
const STONES = [[2571, -1248, 270, 2.2], [2571, -1240, 270, 2], [2624, -1254, 270, 2.6], [2604, -1240, 270, 2.8], [2618, -1228, 270, 2.6], [2616, -1183, 270, 4.2], [2642, -1191, 270, 3.6], [2652, -1278, 270, 3.4], [2600, -1170, 270, 2.2], [2600, -1160, 270, 2.2], [2655, -1257, 270, 2], [2612, -1200, 180, 3]];
const B = [], R = [];
for (const k of ['5_-4', '5_-3', '5_-2']) { const b = readFileSync(`public/chunks/c_${k}.bin`), c = decodeChunk(Uint8Array.from(b).buffer); c.buildings.forEach((q, i) => { const p = [], P = q.pts; for (let j = 0; j < P.length; j += 2) p.push([P[j], P[j + 1]]); if (p.length > 2) B.push({ id: `${k}/${i}`, h: q.h, p }); }); R.push(...c.roads); }
const areaOf = p => { let a = 0; p.forEach(([x, z], i) => { const [u, v] = p[(i + 1) % p.length]; a += x * v - u * z; }); return a / 2; };
const edges = []; for (const b of B) { const s = areaOf(b.p) > 0 ? 1 : -1; b.p.forEach(([x, z], i) => { const [u, v] = b.p[(i + 1) % b.p.length], L = hypot(u - x, v - z); if (L > 1.4) edges.push({ b, x: (x + u) / 2, z: (z + v) / 2, L, nx: (v - z) / L * s, nz: -(u - x) / L * s, a: [x, z], c: [u, v] }); }); }
const inside = (x, z, p) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) o = !o; } return o; };
/** nearest free outer wall that looks to `head` and is long enough */
function snap(x, z, head, w) {
  const hx = sin(head * PI / 180), hz = -cos(head * PI / 180); let best, D = 1e9;
  for (const e of edges) { const dot = e.nx * hx + e.nz * hz; if (dot < .45 || e.L < w * .8) continue; const ux = (e.c[0] - e.a[0]) / e.L, uz = (e.c[1] - e.a[1]) / e.L, t = max(-e.L / 2 + min(w, e.L) / 2, min(e.L / 2 - min(w, e.L) / 2, (x - e.x) * ux + (z - e.z) * uz)), px = e.x + ux * t, pz = e.z + uz * t, d = hypot(px - x, pz - z) + (1 - dot) * 5;
    if (d < D && d < 16 && ![.8, 1.8].some(o => B.some(b => b !== e.b && inside(px + e.nx * o, pz + e.nz * o, b.p)))) { D = d; best = { x: r2(px + e.nx * .06), z: r2(pz + e.nz * .06), yaw: r2(atan2(e.nx, e.nz)), w: r2(min(w, e.L - .1)), id: e.b.id }; } }
  return best;
}
const pictures = PICTURES.map(([id, x, z, h, w, t, y, est]) => { const s = snap(x, z, h, w); if (!s) throw Error(id + ' finds no wall'); return { id, x: s.x, z: s.z, yaw: s.yaw, w: s.w, h: r2(t * s.w / w), up: y, ...(est && { est }) }; });
// Shop fronts of the village (../../public/visit/naksan-signs.js): the middle of the wall of the map each one stands on, matched to road view of July 2026 by eye.
export const SHOPS = [['bricks', 2574.5, -1271], ['verb', 2572.8, -1261.4], ['seoul', 2555.5, -1234.9], ['black', 2556, -1224.5], ['corner', 2550.9, -1233.8], ['orange', 2568.2, -1201.3], ['turquoise', 2575.6, -1198.2], ['beige', 2580.6, -1193.9], ['hair', 2588.6, -1200],
  ['super', 2592.3, -1198.5], ['sea', 2686.7, -1156.8], ['yellow', 2682.2, -1150.4], ['holly', 2684, -1142.4], ['gable', 2681.1, -1106], ['painter', 2672.7, -1082.8], ['horse', 2675.2, -1089.3]];
const shops = SHOPS.map(([id, x, z]) => { const e = [...edges].sort((p, q) => hypot(p.x - x, p.z - z) - hypot(q.x - x, q.z - z))[0]; if (hypot(e.x - x, e.z - z) > 1) throw Error(id + ' finds no wall'); return { id, x: r2(e.x - e.nz * e.L / 2 + e.nx * .05), z: r2(e.z + e.nx * e.L / 2 + e.nz * .05), yaw: +atan2(e.nx, e.nz).toFixed(3), L: r2(e.L), h: r1(e.b.h) }; });
const stones = STONES.map(([x, z, h, t]) => { const s = snap(x, z, h, 1.5); if (!s) return; const e = edges.filter(q => q.b.id === s.id && abs(atan2(q.nx, q.nz) - s.yaw) < .02).sort((p, q) => hypot(p.x - s.x, p.z - s.z) - hypot(q.x - s.x, q.z - s.z))[0]; return { x: r2(e.x + e.nx * .02), z: r2(e.z + e.nz * .02), yaw: s.yaw, w: r2(e.L), h: t }; }).filter((s, i, l) => s && l.findIndex(q => q && hypot(q.x - s.x, q.z - s.z) < 1) === i);
// ---- pitched roofs: houses close to a rectangle, up to two storeys
const hash = (x, z) => { const s = sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }, roofs = [];
for (const b of B) {
  const n = b.p.length, cx = b.p.reduce((a, p) => a + p[0], 0) / n, cz = b.p.reduce((a, p) => a + p[1], 0) / n, a = abs(areaOf(b.p)); if (cx < 2535 || cx > 2705 || cz < -1315 || cz > -1030 || b.h > 7.6 || a < 22 || a > 150) continue;
  let best; for (const e of edges.filter(e => e.b === b)) { const t = atan2(e.c[1] - e.a[1], e.c[0] - e.a[0]), c = cos(t), s = sin(t), U = b.p.map(([x, z]) => x * c + z * s), V = b.p.map(([x, z]) => -x * s + z * c), u0 = min(...U), u1 = max(...U), v0 = min(...V), v1 = max(...V), A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) best = { A, t, w: u1 - u0, d: v1 - v0, x: (u0 + u1) / 2 * c - (v0 + v1) / 2 * s, z: (u0 + u1) / 2 * s + (v0 + v1) / 2 * c }; }
  if (!best || a / best.A < .74) continue; if (best.d > best.w) { [best.w, best.d] = [best.d, best.w]; best.t += PI / 2; } if (best.d > 9.5) continue;
  const k = hash(cx, cz); roofs.push([r1(cx), r1(cz), r2(best.x), r2(best.z), r2(-best.t), r1(best.w), r1(best.d), k < .42 ? 0 : k < .8 ? 1 : k < .92 ? 2 : 3]);
}
// ---- stairs: steep pieces of the footpaths of the village
const ground = await (async () => { const { surface } = await import('../lib/han-meter.mjs'), { decodeSurfaceTile } = await import('../../src/streamer.js'), T = {}; return (x, z) => { const k = Math.floor(x / 1000) + '_' + Math.floor(z / 1000); T[k] ??= decodeSurfaceTile(new Uint8Array(readFileSync(`public/chunks/height_${k}.bin`))); return surface(T[k], x, z); }; })();
const stairs = [];
const paved = (x, z) => R.some(r => { if (r.c > 5 || r.flags & 3) return false; const P = r.pts; for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], t = max(0, min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (hypot(x - P[i] - dx * t, z - P[i + 1] - dz * t) < r.w / 2 + .6) return true; } return false; });
for (const r of R) { if (r.c !== 7 || r.flags & 3) continue; let run = [];
  const flush = () => { if (run.length > 3) { const a = run[0], b = run.at(-1); if (abs(ground(...a) - ground(...b)) > 1) stairs.push({ ...(a[1] < -1330 && { park: 1 }), w: r1(min(2.4, r.w * .85)), pts: run.map(p => p.map(r1)) }); } run = []; };
  for (let i = 0; i + 3 < r.pts.length; i += 2) { const [x, z, u, v] = r.pts.slice(i, i + 4), L = hypot(u - x, v - z), n = max(1, Math.round(L / 1.5)); for (let k = 0; k < n; k++) { const p = [x + (u - x) * k / n, z + (v - z) * k / n], q = [x + (u - x) * (k + 1) / n, z + (v - z) * (k + 1) / n];
    if (paved(...p) || paved(...q) || p[0] < 2540 || p[0] > 2712 || p[1] < -1640 || p[1] > -1060 || abs(where(...p).d) < 6 && p[0] > 2640) { flush(); continue; } if (abs(ground(...p) - ground(...q)) / hypot(q[0] - p[0], q[1] - p[1]) > .15) { if (!run.length) run.push(p); run.push(q); } else flush(); } } flush(); }
const rows = []; for (let s = 0; s < LENGTH; s += 4) rows.push(s); rows.push(LENGTH);
const lane = s => { const p = at(s), nx = p.uz, nz = -p.ux; let best = -99; for (const r of R) { if (r.c > 5 || r.flags & 3) continue; const P = r.pts; for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], det = dx * nz - nx * dz; if (abs(det) < 1e-6) continue; const ex = P[i] - p.x, ez = P[i + 1] - p.z, d = (dx * ez - ex * dz) / det, t = (nx * ez - nz * ex) / det; if (t >= 0 && t <= 1 && d < -5.8 && d > -17) best = max(best, d + r.w / 2 + .25); } } return best > -90 ? +best.toFixed(1) : 0; };
const line = rows.map(s => { const p = at(s), q = section(s); return [r2(s), r2(p.x), r2(p.z), p.ux, p.uz, r2(q.way), r2(q.edge), r2(q.top), r2(q.low), r2(q.foot), r2(q.bed), lane(s)].map(v => +v.toFixed(3)); });
writeFileSync('public/visit/naksan-line.js', `// Written by scripts/naksan/plan.mjs. Do not edit.
//   WALL: [metres along, x, z, direction x, z, middle of the way outside, foot of the ivy, heights of the lane inside, the way outside, the foot of the stone and the grass above the retaining wall, edge of the lane inside or 0] of the Seoul City Wall from Naksan-gil to Heunginjimun Park
export const WALL = ${JSON.stringify(line)};
export const GATE = ${r2(where(...GATES[0]).s)}, LANE = 436, SQUARE = ${JSON.stringify(SQUARE)};
export const PICTURES = ${JSON.stringify(pictures)};
// fronts of shops: left end seen from the street, where the wall looks, its length and height
export const SHOPS = ${JSON.stringify(shops)};
export const STONES = ${JSON.stringify(stones)};
//   ROOFS: middle of the house on the map, middle, turn, length, depth, kind (0 blue sheet, 1 grey tile, 2 red tile, 3 green sheet)
export const ROOFS = ${JSON.stringify(roofs)};
export const STAIRS = ${JSON.stringify(stairs)};
`);
// ---- ground that this place lays out itself: hedges, fences, lamps and poles of the map keep off it
const own = []; for (let s = 6; s < 434; s += 14) { const q = section(s), p = at(s, (q.way + q.half + 3) / 2); own.push([r1(p.x), r1(p.z), r1((q.way + q.half + 3) / 2 + .2)]); }
writeFileSync('public/props-ext/naksan-ways.js', `// Written by scripts/naksan/plan.mjs. Do not edit. The way along the wall [x, z, reach] and the square of Naksan Park: what stands there comes from ../visit/naksan-build.js.
const WAY = ${JSON.stringify(own)}, SQUARE = ${JSON.stringify(SQUARE.line)};
/** True on ground where nothing of the map's own planting, lamps and poles may stand */
export function onNaksan(x, z) {
  if (x < 2530 || x > 2745 || z < -1565 || z > -1120) return false; if ((x - 2697) ** 2 + (z + 1141) ** 2 < 12) return true;          // the coffee van
  for (let i = 1; i < WAY.length; i++) { const [ax, az, r] = WAY[i - 1], dx = WAY[i][0] - ax, dz = WAY[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < (r + (WAY[i][2] - r) * t) ** 2) return true; }
  let o = false; for (let i = 0, j = SQUARE.length - 1; i < SQUARE.length; j = i++) { const [a, b] = SQUARE[i], [c, d] = SQUARE[j]; if (b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) o = !o; } return o;
}
`);
console.log(line.length, 'rows', pictures.length, 'pictures', stones.length, 'stone walls', roofs.length, 'roofs', stairs.length, 'stairs'); for (const p of pictures) console.log(p.id, p.x, p.z, p.yaw, p.w);
