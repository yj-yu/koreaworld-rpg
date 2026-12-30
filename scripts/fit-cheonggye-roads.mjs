#!/usr/bin/env node
// Cheonggyecheon-ro on both banks gives back the strip the cycle tracks lie on (청계천 자전거 전용도로).
// Both carriageways were drawn 9 to 14 m wide on the mapped line, over the surveyed tracks and in places over the stream wall. The kerb
// towards the water moves to KERB m outside the surveyed track, where it lies nearer than that; the kerb towards the houses
// stays if LEAST m of carriageway are left between them. The road gets narrower, as surveyed.
// Every vertex other streets share with the two roads moves along, so crossings and bridges stay joined. mapRoads follows for the traffic.
// It starts beside Cheonggye Plaza (PLAZA). The crossings of Mojeongyo are fitted to these ribbons: run fit-mojeongyo-crossings.mjs after it.
// Run once on roads that are not fitted yet: node scripts/fit-cheonggye-roads.mjs --write [--reach=from,to]    (--check: is every kerb where it belongs)
// Afterwards: build-cheonggyecheon, trim-cheonggyecheon-paths, build-road-paint and the bakes that read roads.
import assert from 'node:assert/strict';
import { longLine, normalAt, longTrack, BEFORE, STEP } from './lib/cheonggye-line.mjs';
import { editSeoulRoads } from './lib/edit-seoul-roads.mjs';
import { RFLAG_BRIDGE, RFLAG_EXPLICIT } from '../src/chunk-decode.js';

const write = process.argv.includes('--write'), check = process.argv.includes('--check');
assert.ok(write !== check, 'Use --write or --check');
// distances here count from the west end of the plaza: PLAZA metres above the head of the stream
const PLAZA = BEFORE * STEP, reach = process.argv.find(a => a.startsWith('--reach='))?.slice(8).split(',').map(Number) || [-PLAZA, 5190];
const KERB = .35, FROM = reach[0] + PLAZA, TO = reach[1] + PLAZA;
const ABUT = 2.7, LEAST = 6.4, EASE = 40, START = 12, NEAR = 2.6, { abs, hypot, max, min, round } = Math;
const S = longLine(), track = longTrack(), N = track.north.length;
// nearest sample line: distance along s, signed offset o (south positive)
const locate = (x, z) => { let b = -1, d = 1e18; for (let i = 0; i < N; i++) { const e = (S[i][0] - x) ** 2 + (S[i][1] - z) ** 2; if (e < d) { d = e; b = i; } } if (d > 3600) return null;
  let r = null; for (const i of [b - 1, b]) { if (i < 0 || i + 1 >= N) continue; const A = S[i], C = S[i + 1], l = hypot(C[0] - A[0], C[1] - A[1]), u = [(C[0] - A[0]) / l, (C[1] - A[1]) / l], t = max(0, min(1, ((x - A[0]) * u[0] + (z - A[1]) * u[1]) / l)), e = hypot(x - A[0] - u[0] * l * t, z - A[1] - u[1] * l * t); if (!r || e < r.e) r = { e, s: (i + t) * STEP, o: (x - A[0]) * -u[1] + (z - A[1]) * u[0] }; } return r; };
const fill = a => { const o = a.slice(); let p = -1; for (let i = 0; i <= o.length; i++) if (i === o.length || o[i] != null) { for (let k = p + 1; k < i; k++) o[k] = p < 0 ? o[i] : i === o.length ? o[p] : o[p] + (o[i] - o[p]) * (k - p) / (i - p); p = i; } return o; };
const smooth = (a, r) => a.map((_, i) => { const w = a.slice(max(0, i - r), i + r + 1); return w.reduce((s, v) => s + v, 0) / w.length; });
const at = (a, s) => { const i = min(a.length - 2, max(0, Math.floor(s / STEP))), t = s / STEP - i; return a[i] + (a[i + 1] - a[i]) * t; };
const point = (s, o) => { const i = min(N - 2, Math.floor(s / STEP)), t = s / STEP - i, a = normalAt(S, i), b = normalAt(S, i + 1), n = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [S[i][0] + (S[i + 1][0] - S[i][0]) * t + n[0] * o, S[i][1] + (S[i + 1][1] - S[i][1]) * t + n[1] * o]; };

const { map, tile, save } = editSeoulRoads(), before = structuredClone(map);
const chunks = new Map();
for (const [x, z] of S.slice(0, N)) for (const a of [-60, 60]) for (const b of [-60, 60]) { const k = [Math.floor((x + a) / 500), Math.floor((z + b) / 500)]; if (map.chunks[k.join()]) chunks.set(k.join(), k); }
const roads = [...chunks.values()].flatMap(k => tile(...k).roads);
const line = { '-1': [], 1: [] };
for (const r of roads) {
  if (r.c !== 2 || r.flags & (RFLAG_BRIDGE | RFLAG_EXPLICIT)) continue;
  const p = r.pts, a = locate(p[0], p[1]), b = locate(p.at(-2), p.at(-1)); if (!a || !b || a.o * b.o <= 0 || min(abs(a.o), abs(b.o)) < 7 || max(abs(a.o), abs(b.o)) > 41 || abs(a.s - b.s) < 12 || max(a.s, b.s) > TO + 1 || max(a.s, b.s) < FROM + 5 || min(a.s, b.s) < FROM - 70) continue;
  line[Math.sign(a.o)].push({ r, a, b });
}
const fits = {};
for (const sg of [-1, 1]) {
  const kerb = smooth(fill(track[sg < 0 ? 'north' : 'south'].map(v => v && v[1] + KERB)), 2), inner = kerb.slice(), centre = Array(N).fill(null), wide = Array(N).fill(null), old = Array(N).fill(null), was = Array(N).fill(null);
  for (const L of line[sg]) {
    const p = L.r.pts, lo = min(L.a.s, L.b.s), hi = max(L.a.s, L.b.s), q = []; for (let k = 0; k < p.length; k += 2) { const v = locate(p[k], p[k + 1]); if (v) q.push([v.s, abs(v.o)]); } q.sort((m, n) => m[0] - n[0]);
    for (let i = Math.ceil(lo / STEP); i * STEP <= hi; i++) { const k = max(1, q.findIndex(v => v[0] >= i * STEP)), [m, n] = [q[k - 1], q[k]]; old[i] = m[1] + (n[1] - m[1]) * (n[0] > m[0] ? (i * STEP - m[0]) / (n[0] - m[0]) : 0); }
    const room = []; for (let i = Math.ceil(lo / STEP); i * STEP <= hi; i++) { inner[i] = max(kerb[i], old[i] - L.r.w / 2); room.push(old[i] + L.r.w / 2 - inner[i]); } room.sort((m, n) => m - n);
    L.w = round(max(LEAST, min(L.r.w, room[room.length >> 1] ?? L.r.w)) * 10) / 10; for (let i = Math.ceil(lo / STEP); i * STEP <= hi; i++) { wide[i] = L.w; was[i] = L.r.w; }
  }
  const o = fill(old), w = smooth(fill(wide), 1), rim = smooth(inner, 2), w0 = smooth(fill(was), 1);
  for (let i = 0; i < N; i++) { const e = max(0, min(1, (i * STEP - FROM) / (FROM ? EASE : START), (TO - i * STEP) / EASE)); const now = o[i] - w0[i] / 2; centre[i] = !FROM && i * STEP < START ? o[i] + (max(kerb[i], rim[i]) + w[i] / 2 - o[i]) * e : now + (max(kerb[i], rim[i]) - now) * e + w[i] / 2; } // the kerb eases over, not the middle, but the end at Sejong-daero stays joined
  fits[sg] = { kerb, o, centre, w };
}
if (check) {
  let worst = 0, n = 0, place = ''; for (const sg of [-1, 1]) for (const L of line[sg]) for (let s = min(L.a.s, L.b.s) + 5; s < max(L.a.s, L.b.s) - 5; s += 5) { if (s < FROM + EASE || s > TO - EASE || !track[sg < 0 ? 'north' : 'south'][round(s / STEP)]) continue; const f = fits[sg], over = at(f.kerb, s) - KERB - (at(f.o, s) - L.r.w / 2); n++; if (over > worst) { worst = over; place = `${sg < 0 ? 'north' : 'south'} at ${round(s - PLAZA)}`; } }
  assert.ok(n > 1700, 'Find both carriageways'); assert.ok(worst < .6, `The carriageway lies ${worst.toFixed(2)} m over the cycle track, ${place}`); console.log(`[cheonggye-roads] --check: clean (${n} samples, at most ${worst.toFixed(2)} m over the track)`); process.exit(0);
}
const shift = (x, z) => { const q = locate(x, z); if (!q || q.s < FROM - 1 || q.s > TO + 1) return null; const f = fits[Math.sign(q.o) || 1], o = at(f.o, q.s); if (abs(abs(q.o) - o) > NEAR) return null; const d = (at(f.centre, q.s) - o) * Math.sign(q.o), a = point(q.s, 0), b = point(q.s, 1); return [(b[0] - a[0]) * d, (b[1] - a[1]) * d]; };
// the two carriageways themselves: new points every four samples between the moved ends
const own = new Set(); let moved = 0;
for (const sg of [-1, 1]) for (const L of line[sg]) {
  const f = fits[sg], up = L.a.s < L.b.s, lo = min(L.a.s, L.b.s), hi = max(L.a.s, L.b.s), p = L.r.pts, ends = [[p[0], p[1]], [p.at(-2), p.at(-1)]].map(([x, z]) => { const d = shift(x, z) || [0, 0]; return [x + d[0], z + d[1]]; });
  const mid = []; for (let i = Math.ceil((lo + 9) / 20) * 20; i < hi - 9; i += 20) mid.push(point(i, sg * at(f.centre, i))); if (!up) mid.reverse();
  L.r.pts = Float32Array.from([ends[0], ...mid, ends[1]].flat()); L.r.w = L.w; own.add(L.r);
}
// streets that end on them
for (const r of roads) if (!own.has(r)) { const p = r.pts; for (const k of [0, p.length - 2]) { const key = [p[k], p[k + 1]]; const d = shift(...key); if (!d || hypot(...d) < .05) continue; if (!joints(...key)) continue; p[k] += d[0]; p[k + 1] += d[1]; moved++; } }
// Mojeongyo: the points its crown is fitted to stand over the abutments, which move with the channel
if (FROM < PLAZA) for (const r of roads) if (r.flags & RFLAG_EXPLICIT && r.flags & RFLAG_BRIDGE && r.pts.length > 4 && hypot(r.pts[2] - 114, r.pts[3] + 280) < 6) for (let k = 3; k < r.pts.length - 2; k += 2) r.pts[k] += ABUT;
function joints(x, z) { return [...'ab'].some(e => [-1, 1].some(sg => line[sg].some(L => hypot(point(L[e].s, L[e].o)[0] - x, point(L[e].s, L[e].o)[1] - z) < 1.2))); }
// the traffic's own lines (whole metres)
const ids = [];
for (const [i, r] of map.mapRoads.entries()) {
  let hit = false, along = 0; const q = r.slice(); let most = 0;
  for (let k = 2; k < r.length; k += 2) { if (r[k] < -60 || r[k] > 5200 || r[k + 1] < -800 || r[k + 1] > 0) continue; const d = shift(r[k], r[k + 1]); if (!d) continue; along++; q[k] = round(r[k] + d[0]); q[k + 1] = round(r[k + 1] + d[1]); most = max(most, hypot(...d)); if (q[k] !== r[k] || q[k + 1] !== r[k + 1]) hit = true; }
  if (!hit) continue; map.mapRoads[i] = q; ids.push(i);
  if (along * 2 === r.length - 2 && r[0] === 2 && map.mapW[i]) { const m = locate((q[2] + q.at(-2)) / 2, (q[3] + q.at(-1)) / 2); if (m) map.mapW[i] = round(min(map.mapW[i], at(fits[Math.sign(m.o) || 1].w, m.s)) * 10) / 10; }
}
for (const sg of [-1, 1]) { const f = fits[sg], d = f.centre.map((v, i) => v - f.o[i]).slice(FROM / STEP, TO / STEP); console.log(sg < 0 ? 'north' : 'south', line[sg].length, 'pieces, centre moves', min(...d).toFixed(1), 'to', max(...d).toFixed(1), 'widths', [...new Set(line[sg].map(L => L.w))].join(' ')); }
console.log(moved, 'street ends moved,', ids.length, 'traffic lines');
save(true, { before, maxMove: 6, ids });
