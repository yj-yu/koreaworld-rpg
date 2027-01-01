#!/usr/bin/env node
/**
 * build-hangang-lanes.mjs, the two boat lanes of the Han for public/hanriver/boat-routes.js -> public/data/hangang-lanes.json.
 * Eastbound and westbound, right hand traffic about the middle of the river, from the first to the last boat pier. Each lane is the cheapest way
 * through the water of the game that keeps clear of the bridge piers and banks (scripts/lib/han-obstacles.mjs). The lanes are an estimate, not a chart.
 * Usage: node scripts/build-hangang-lanes.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { obstacles, CELL, X0, Z0 } from './lib/han-obstacles.mjs';
import { routes, KIND } from '../public/hanriver/boat-routes.js';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/hangang-lanes.json'), CHECK = process.argv.includes('--check');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/hangang-water.json'), 'utf8')), O = obstacles(data), { D, NX, NZ } = O;
const spine = data.spine, KEEP = 45, NEAR = 9, SIDE = 75; // metres: wished distance to obstacles, least distance, distance of a lane from the middle
// signed offset from the middle of the river: + to the right of an eastbound boat (south)
const offset = (x, z) => { let b = [1e18, 0]; for (let k = 0; k + 1 < spine.length; k++) { const [ax, az] = spine[k], [bx, bz] = spine[k + 1]; if (x < Math.min(ax, bx) - 900 || x > Math.max(ax, bx) + 900) continue; const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), qx = x - ax - dx * t, qz = z - az - dz * t, d = Math.hypot(qx, qz); if (d < b[0]) b = [d, Math.sign(dx * qz - dz * qx) * d]; } return b[1]; };
const at = (s) => { let acc = 0; for (let k = 0; k + 1 < spine.length; k++) { const [ax, az] = spine[k], [bx, bz] = spine[k + 1], l = Math.hypot(bx - ax, bz - az); if (s <= acc + l) return [ax + (bx - ax) * (s - acc) / l, az + (bz - az) * (s - acc) / l]; acc += l; } };
const S = data.piers.map(p => p.s), from = at(Math.min(...S) - 500), to = at(Math.max(...S) + 500);

function route(side) {
  const free = p => { let q = p, r = 0; while (O.clear(...q) < 30 && r < 600) { r += 10; for (let a = 0; a < 16; a++) { const c = [p[0] + r * Math.cos(a * Math.PI / 8), p[1] + r * Math.sin(a * Math.PI / 8)]; if (O.clear(...c) >= 30) { q = c; break; } } } return q; };
  const a = O.at(...free(from)), b = O.at(...free(to)), bx = b % NX, bz = (b / NX) | 0, cost = new Float64Array(NX * NZ).fill(Infinity), shut = new Uint8Array(NX * NZ), prev = new Int32Array(NX * NZ).fill(-1), off = new Float32Array(NX * NZ).fill(NaN);
  const H = [], push = (f, k) => { let i = H.length; H.push([f, k]); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const r = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= H[i][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return r; };
  cost[a] = 0; push(0, a); const N = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if ((i || j) && !(Math.abs(i) !== 1 && Math.abs(j) !== 1 && (i || j) && (i % 2 === 0 && j % 2 === 0))) N.push([i, j, Math.hypot(i, j)]);
  while (H.length) {
    const [, k] = pop(); if (k === b) break; const x = k % NX, z = (k / NX) | 0; if (shut[k]) continue; shut[k] = 1;
    for (const [i, j, l] of N) {
      const u = x + i, v = z + j; if (u < 0 || v < 0 || u >= NX || v >= NZ) continue; const q = v * NX + u; if (shut[q] || D[q] < NEAR) continue;
      let o = off[q]; if (o !== o) o = off[q] = offset(X0 + (u + .5) * CELL, Z0 + (v + .5) * CELL);
      const c = cost[k] + l * (1 + 30 * Math.max(0, 1 - D[q] / KEEP) ** 2 + 1.2 * Math.min(1, Math.abs(o - side * SIDE) / 150) ** 2 + (o * side < 25 ? 1.5 : 0)); if (c < cost[q]) { cost[q] = c; prev[q] = k; push(c + Math.hypot(u - bx, v - bz), q); }
    }
  }
  if (prev[b] < 0) throw new Error('no way through'); const P = []; for (let k = b; k >= 0; k = prev[k]) P.push([X0 + (k % NX + .5) * CELL, Z0 + (((k / NX) | 0) + .5) * CELL]); P.reverse();
  // even points 25 m apart, then ease the corners where there is room
  const Q = [P[0]]; let need = 25; for (let i = 1; i < P.length; i++) { let [x, z] = Q.at(-1), d = Math.hypot(P[i][0] - x, P[i][1] - z); if (d >= need) Q.push(P[i]); }
  for (let it = 0; it < 120; it++) for (let i = 1; i + 1 < Q.length; i++) { const x = (Q[i - 1][0] + Q[i + 1][0]) / 2 * .5 + Q[i][0] * .5, z = (Q[i - 1][1] + Q[i + 1][1]) / 2 * .5 + Q[i][1] * .5; if (O.clear(x, z) >= Math.min(26, O.clear(...Q[i]))) Q[i] = [x, z]; }
  return Q;
}
const r1 = v => Math.round(v * 10) / 10, east = route(1), west = route(-1).reverse(), out = { source: 'estimate: cheapest way through the game\'s own river between bridge piers, scripts/build-hangang-lanes.mjs', lanes: [east, west].map(L => L.map(p => p.map(r1))) };
// where each trip enters and leaves its lane, and which way it turns there: the shortest that clears everything by a boat's width
const high = obstacles(data, { air: 11.4 }), HULL = { bus: 17.5, cruise: 33 }, joins = {}, LENGTHS = [60, 90, 120, 160, 200, 250, 300, 360, 430, 520, 620, 750, 900];
const room = (P, name) => { let c = 1e9; const S = name === 'cruise' ? high : O; for (const [x, z, h] of P) for (let u = -HULL[name]; u <= HULL[name]; u += HULL[name] / 6) c = Math.min(c, S.clear(x + Math.cos(h) * u, z + Math.sin(h) * u)); return c; };
routes(data, out, (name, i, make) => {
  const best = [null, null];
  for (const e of [0, 1]) for (const d of LENGTHS) for (let w = 0; w < 4; w++) for (const r of name === 'cruise' ? [85, 65] : [60, 45, 32]) {
    const t = make(e ? [120, 0, 60, d, w, r] : [d, w, r, 120, 0, 60]); if (d > t.gap * .45) continue; const P = e ? t.P.slice(t.ends[1] - 1) : t.P.slice(0, t.ends[0]);
    // the first and last metres lie beside the pontoon, 16 m off it
    const c = room(P, name), len = P.length > 1 ? P.slice(1).reduce((s, p, k) => s + Math.hypot(p[0] - P[k][0], p[1] - P[k][1]), 0) - (d * .9) + (KIND[name].R - r) * 3 : 1e9, score = len + 60 * Math.max(0, KIND[name].half + 9 - c) + (c < KIND[name].half + 3 ? 1e5 : 0);
    if (!best[e] || score < best[e][0]) best[e] = [score, c, d, w, r];
  }
  (joins[name] ||= [])[i] = [...best[0].slice(2), ...best[1].slice(2)]; if (!CHECK) console.log(name, i, joins[name][i].join(' '), 'clearance', best[0][1].toFixed(1), best[1][1].toFixed(1)); return make(joins[name][i]);
});
out.joins = joins; const txt = JSON.stringify(out);
if (CHECK) { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== txt) { console.error('[hangang-lanes] --check: stale, run node scripts/build-hangang-lanes.mjs'); process.exit(1); } console.log('[hangang-lanes] --check: clean'); process.exit(0); }
fs.writeFileSync(OUT, txt); for (const L of out.lanes) console.log('lane', L.length, 'points, least clearance', Math.min(...L.map(p => O.clear(...p))).toFixed(1), 'm'); console.log('[hangang-lanes]', txt.length, 'B');
