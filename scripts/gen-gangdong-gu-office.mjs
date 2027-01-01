// Gangdong-gu Office, 25 Seongnae-ro, Seoul: the main building with its white net and the second building beside it.
// node scripts/gen-gangdong-gu-office.mjs --write | --check
//
// The outlines are the mapped ones (OpenStreetMap, ODbL). Street photographs of 2025 and 2026 were looked at for the
// shape, never copied. Storey heights, the back walls, the roof plant, the exact net and lights are estimates.
// Details: scripts/streets/gangdong-gu-office.md
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { hash, pack } from './lib/namsan-hotels.mjs';
import { mix, pair } from './lib/severance-towers.mjs';
import { civicKit } from './lib/civic-detail.mjs';
import { heightAt } from './bake-props.mjs';
import { installSlab, hideParcels } from './lib/slab-site.mjs';

const { floor, round, max, min, hypot, PI, sin, cos } = Math;
const id = 'gangdong-gu-office', name = '강동구청 청사', english = 'Gangdong-gu Office';
const X = 12856, Z = 4050, dem = heightAt(X, Z), G = (x, z) => heightAt(x, z) - dem;
const F = 3.35, TOP = 6 * F, F2 = 4.05, TOP2 = 4 * F2, BASE = -2.2;
// Plaza directions: u along the front from its west end, v out towards Seongnae-ro.
const ring = [[12841.9, 4007.6], [12863.8, 4020.2], [12865, 4018.5], [12869.4, 4021], [12868.4, 4023.2], [12872.7, 4024.8], [12874.5, 4021.9], [12896.2, 4034.9], [12890.6, 4044.7], [12892.9, 4046.3], [12888.8, 4053.1], [12886.4, 4051.6], [12883.9, 4056.5], [12831.7, 4026.2], [12834, 4021.6], [12831.9, 4020.2], [12835.8, 4012.5], [12838.5, 4013.9]];
const second = [[12896, 4052], [12940.6, 4077.1], [12933.5, 4089.7], [12888.8, 4064.7]], link = [[12889.4, 4052.4], [12893.2, 4046.6], [12898, 4049.4], [12894.2, 4056]];
const W0 = ring[13], E0 = ring[12], L = hypot(E0[0] - W0[0], E0[1] - W0[1]), U = [(E0[0] - W0[0]) / L, (E0[1] - W0[1]) / L], at = (u, v) => [W0[0] + U[0] * u - U[1] * v, W0[1] + U[1] * u + U[0] * v];

const k = civicKit({ id, x: X, z: Z }, [
  ['trim', [226, 228, 226]], ['frame', [96, 108, 116]], ['slat', [70, 74, 78]], ['steel', [158, 162, 164]], ['net', [236, 238, 236]],
  ['white', [232, 233, 230]], ['lime', [158, 182, 62]], ['black', [34, 36, 40]], ['sign', [40, 42, 46], [226, 226, 216]], ['green', [66, 104, 60]], ['cedar2', [150, 106, 68]],
], { glass: 0x86acc8 });
const { cell, uv, png, strip, roof, face, put, tiled, write, detail, pane, beam, box, glassy, hedge, drum } = k;
// Large stone or metal panels, 12 m by 6 m: white on the main building, grey on the second.
const sheet = tone => (u, v, i, j) => { const a = floor(i / 24.8), b = floor(j / 12.4), line = i % 24.8 < .8 || j % 12.4 < .8; return pair(tone.map(c => c * (line ? .86 : .97 + .05 * hash(a + 3, b * 5 + 1)) * (.985 + .03 * hash(i >> 1, j >> 1))), [6, 6, 7]); };
cell('wall', 0, 608, 248, 124, sheet([216, 219, 219])); cell('wall2', 252, 516, 248, 124, sheet([184, 184, 180]));
// Upright sun blades between the windows of the second building.
cell('louvre', 252, 644, 60, 90, (u, v, i, j) => { const edge = i < 5 || i > 54; return pair(edge ? [158, 182, 62] : [56, 62, 70].map(c => c * (j % 6 < 1.6 ? .6 : .9 + .25 * ((j % 6) / 6))), [4, 5, 4]); });
// Dark glass panel of the net, in a thin light frame, with a grid of cells.
cell('cells', 320, 644, 60, 90, (u, v, i, j) => { const rim = i < 3 || i > 56 || j < 3 || j > 86, grid = i % 14 < 1 || j % 14 < 1; return pair(rim ? [196, 202, 206] : grid ? [72, 84, 102] : mix([30, 38, 54], [52, 66, 88], hash(floor(i / 14), floor(j / 14)) * .6 + v * .4), [4, 5, 8]); });
cell('turf', 0, 736, 124, 88, (u, v, i, j) => pair(mix([86, 128, 54], [118, 156, 72], hash(i, j) * .5 + hash(i >> 3, j >> 3) * .5), [4, 6, 3]));
cell('stripe', 128, 736, 120, 88, (u, v, i, j) => pair((i % 30 < 15 ? [196, 194, 188] : [124, 124, 124]).map(c => c * (j % 11 < 1 || i % 15 < 1 ? .86 : .96 + .06 * hash(i >> 1, j >> 1))), [5, 5, 5]));
cell('pave', 252, 738, 120, 84, (u, v, i, j) => pair([182, 176, 166].map(c => c * (j % 7 < 1 || (i + (floor(j / 7) % 2) * 7) % 14 < 1 ? .84 : .92 + .12 * hash(floor((i + (floor(j / 7) % 2) * 7) / 14), floor(j / 7)))), [5, 5, 5]));

/** One storey of wall with n window groups between l and r. */
function punched(s, l, r, y, h, n, { wall = 'wall', wide = .74, sill = .95, high = 1.65, seed = 0, deep = .3, blades = false, sash = 3, skip = () => false } = {}) {
  const Y = y + h, a0 = y + sill, a1 = min(Y - .2, a0 + high), pitch = (r - l) / n, half = pitch * wide / 2;
  tiled(s, l, r, y, a0, 0, wall, 12, 6); tiled(s, l, r, a1, Y, 0, wall, 12, 6);
  let from = l;
  for (let i = 0; i < n; i++) {
    const m = l + pitch * (i + .5), b = m - half, c = m + half; if (skip(i)) continue;
    tiled(s, from, b, a0, a1, 0, wall, 12, 6); from = c;
    const q = hash(i + seed * 7, round(y * 3)), o = floor(hash(i * 3 + seed, round(y)) * 3) / 3.7;
    put(s, b, c, a0, a1, -deep, 'room' + floor(q * 8), o, o + .27, .12, .7);
    s.cap(b, c, a0, -deep, 0, uv('trim')); s.cap(b, c, a1, 0, -deep, uv('grey')); s.end(b, a0, a1, -deep, 0, uv('pale')); s.end(c, a0, a1, 0, -deep, uv('pale'));
    pane([s.p(b, a0, -.14), s.p(b, a1, -.14), s.p(c, a1, -.14), s.p(c, a0, -.14)], 'glass');
    detail(() => { for (let g = 0; g <= sash; g++) { const e = b + (c - b) * g / sash; s.surface(max(b, e - .035), min(c, e + .035), a0, a1, -.1, uv('frame')); } s.surface(b, c, a0 + .48, a0 + .54, -.1, uv('frame')); });
    if (blades) { const w = pitch - half * 2 + .1, e = c + (pitch - half * 2) / 2; if (i < n - 1 || e + w / 2 < r) { s.extrusion(e - w / 2, e + w / 2, a0 - .1, a1 + .1, 0, .22, uv('black')); put(s, e - w / 2, e + w / 2, a0 - .1, a1 + .1, .23, 'louvre'); } }
  }
  tiled(s, from, r, a0, a1, 0, wall, 12, 6);
}
const foot = (s, c = 'concrete') => s.surface(0, s.length, BASE, 0, 0, uv(c));
const coping = (p, q, y, h = .9, c = 'trim') => { const s = strip(p, q); s.extrusion(0, s.length, y - .05, y + h, -.25, .05, uv(c)); strip(q, p).surface(0, s.length, y, y + h, -.25, uv(c)); };
const tops = uv('deck').slice(0, 3);

// ---- main building ---------------------------------------------------------------------------------------------------
const edges = ring.map((p, i) => strip(p, ring[(i + 1) % ring.length])), front = edges[12];
edges.forEach((s, i) => {
  foot(s); const l = s.length;
  if (i === 12) return;
  // The west corner is a tower of blue glass.
  if (i >= 14) { for (let j = 0; j < 6; j++) glassy(s, 0, l, j * F, F, { seed: i * 3 + j, rails: 2, sash: 1.35, deep: .07 }); return; }
  for (let j = 0; j < 6; j++) { if (l < 5.6 || i === 13) tiled(s, 0, l, j * F, j * F + F, 0, 'wall', 12, 6); else punched(s, 0, l, j * F, F, round(l / 4.2), { seed: i, wide: .6 }); }
});
// South front. s runs from the east, a viewer counts m from the west.
const A = m => L - m, N = 14;
for (let j = 1; j < 6; j++) punched(front, 0, L, j * F, F, N, { seed: 40, sill: j === 5 ? .6 : .9, high: j === 5 ? 1.75 : 1.65 });
punched(front, 0, A(33), 0, F, 6, { seed: 41 }); punched(front, A(17), L, 0, F, 4, { seed: 42 });
ring.forEach((p, i) => coping(p, ring[(i + 1) % ring.length], TOP));
roof(ring, TOP, tops);
{ // The net: crossing rods on a light frame before the wall, with dark panels hung in it where the photographs show them.
  const D = .95, y0 = F + .6, y1 = TOP - 2.15, P = (m, y, d = D) => front.p(A(m), y, d), a = [.47, -.883], b = [.883, .47], stepM = 2.2, dm = 1.04, dy = 1.95, w = .5, h = .88;
  const hang = (j, m) => { if (m < 2 || m > L - 1.6) return false; if (j === 0) return m < 36 || m > 46; if (m > 48) return hash(round(m * 2), j + 5) > .42 && m > 48 + j; return m > 5 + j * 1.9 && m < 33 - j * 1.9 || m < 36 - j && hash(round(m * 2), j) > .66; };
  let count = 0;
  for (let j = 0; j < 7; j++) for (let i = -8; i < 30; i++) {
    const m = 1.6 + i * stepM + j * dm, y = y1 - .95 - j * dy; if (y - h < y0 - .7 || !hang(j, m)) continue;
    const c = (s, t, d = D + .1) => P(m + b[0] * s * w + a[0] * t * h, y + b[1] * s * w + a[1] * t * h, d); count++;
    const q = [c(-1, 1), c(-1, -1), c(1, -1), c(1, 1)]; face(q, uv('cells')); face([c(1, 1, D + .04), c(1, -1, D + .04), c(-1, -1, D + .04), c(-1, 1, D + .04)], uv('black'));
  }
  assert.ok(count > 70 && count < 160, 'panels ' + count);
  const line = (m, dir) => { // rod through (m, y1) going down; clip to the frame
    const t = (y1 - y0) / .883, p = [m, y1], q = [m + dir * .47 * t, y0], lo = 1, hi = L - .6; let [x, X1] = [p[0], q[0]], [ya, yb] = [p[1], q[1]];
    const cut = (v, e) => ya + (yb - ya) * (v - x) / (X1 - x) + e * 0; if (max(x, X1) < lo || min(x, X1) > hi) return;
    let s = [x, ya], e = [X1, yb]; for (const v of [lo, hi]) { const o = v === lo ? z => z < lo : z => z > hi; if (o(s[0])) s = [v, cut(v, 0)]; if (o(e[0])) e = [v, cut(v, 0)]; }
    beam(P(...s), P(...e), .085, 'net');
  };
  detail(() => { for (let m = -8; m < L + 8; m += 2.2) { line(m + .5, 1); line(m + .5, -1); } });
  for (const y of [y0, y1]) beam(P(.9, y), P(L - .5, y), .14, 'net'); for (const m of [.9, L - .5]) beam(P(m, y0), P(m, y1), .14, 'net');
  for (const y of [y0, (y0 + y1) / 2, y1]) for (let m = .9; m < L; m += (L - 1.4) / 7) beam(P(m, y, 0), P(m, y), .1, 'steel');
}
{ // Name over the top windows at the west end.
  const t = '강동구청', K = .125; write((m, y) => front.p(A(3.4 + m), y, .1), t, K, TOP - 1.05, 'sign');
}
{ // Entrance: a white canopy, doors under it, two columns.
  const l = A(33), r = A(17), y = G(...at(25, 2)) + .12, H = 3.5;
  front.surface(l, r, H + .1, F + .001, 0, uv('trim')); put(front, l, r, y, H, -1.1, 'lobby', 0, 1); front.cap(l, r, H, 0, -1.1, uv('soffit')); front.end(l, y, H, -1.1, 0, uv('trim')); front.end(r, y, H, 0, -1.1, uv('trim'));
  pane([front.p(l, y, -.5), front.p(l, H, -.5), front.p(r, H, -.5), front.p(r, y, -.5)], 'glass');
  detail(() => { for (let i = 0; i <= 10; i++) { const a = l + (r - l) * i / 10; front.surface(max(l, a - .05), min(r, a + .05), y, H, -.42, uv('frame')); } front.surface(l, r, y + 2.5, y + 2.6, -.42, uv('frame')); });
  front.extrusion(l - .6, r + .6, H, H + 1.25, .02, 4.4, uv('white'), uv('deck'), uv('soffit'));
  for (const a of [l + .4, r - .4]) { const p = front.p(a, 0, 3.8); drum(p[0], p[2], y - 1, H, .24, .24, 'trim', '', 10); }
}
// Roof: a vault of solar glass on steel ribs at the west end, a low plant storey in the middle, planting at the east end.
{
  const a0 = 4, a1 = 19.5, c = -6.2, R = 5.1, n = 9, V = (m, i) => { const t = PI * (.06 + .88 * i / n); return front.p(A(m), TOP + .6 + sin(t) * 3.3, c + R * cos(t)); };
  for (let i = 0; i < n; i++) for (let m = a0, g = 0; m < a1 - .1; m += (a1 - a0) / 4, g++) { const M = m + (a1 - a0) / 4, q = [V(m, i), V(m, i + 1), V(M, i + 1), V(M, i)]; face(q, uv('cells', 0, 1, .96, .04)); face(q.slice().reverse(), uv('black')); }
  for (let g = 0; g <= 8; g++) { const m = a0 + (a1 - a0) * g / 8; detail(() => { for (let i = 0; i < n; i++) beam(V(m, i), V(m, i + 1), .16, 'steel'); }); if (g % 2 === 0) for (const i of [0, n]) { const p = V(m, i); beam([p[0], TOP, p[2]], p, .14, 'steel'); } }
  const hut = (m0, m1, d0, d1, h) => { const q = [[m0, d1], [m1, d1], [m1, d0], [m0, d0]].map(([m, d]) => { const p = front.p(A(m), 0, d); return [p[0], p[2]]; }); q.forEach((p, i) => { const s = strip(p, q[(i + 1) % 4]), l = s.length; tiled(s, 0, l, TOP, TOP + h, 0, 'wall', 12, 6); const g = max(1, round(l / 5)); for (let t = 0; t < g; t++) { const e = l * (t + .5) / g; put(s, e - 1.7, e + 1.7, TOP + 1.1, TOP + 1.65, .03, 'room2', 0, .3, .3, .5); } }); roof(q, TOP + h, tops); q.forEach((p, i) => coping(p, q[(i + 1) % 4], TOP + h, .3)); };
  hut(22.5, 43, -12.5, -4.2, 3.3);
  for (let i = 0; i < 4; i++) { const q = [[46.5 + i * 3.1, -4.6], [49.1 + i * 3.1, -4.6], [49.1 + i * 3.1, -2], [46.5 + i * 3.1, -2]].map(([m, d]) => { const p = front.p(A(m), 0, d); return [p[0], p[2]]; }); box(q, TOP, TOP + .6, 'cedar2', 'leaves'); hedge(q, TOP + .6, 1 + .5 * hash(i, 3), i + 2); }
}

// ---- second building -------------------------------------------------------------------------------------------------
const sides = second.map((p, i) => strip(p, second[(i + 1) % 4])), [back, east, south, west] = sides, L2 = south.length, A2 = m => L2 - m, M0 = 11.2, M1 = 39.6;
sides.forEach(s => foot(s)); second.forEach((p, i) => coping(p, second[(i + 1) % 4], TOP2, 1.2, 'pale')); roof(second, TOP2, tops);
for (let j = 0; j < 4; j++) {
  punched(back, 0, back.length, j * F2, F2, 16, { wall: 'wall2', seed: 60, wide: .68, sash: 2 });
  for (const s of [west, east]) punched(s, 0, s.length, j * F2, F2, 3, { wall: 'wall2', seed: 61, wide: .3, sash: 1, skip: i => i !== 1 });
  const wing = { wall: 'wall2', seed: 62, wide: .62, high: 1.75, sash: 2, blades: true };
  if (j === 3) { punched(south, 0, L2, j * F2, F2, 17, wing); continue; }
  punched(south, A2(M0), L2, j * F2, F2, 4, { ...wing, seed: 63 }); punched(south, 0, A2(M1), j * F2, F2, 4, { ...wing, seed: 64 });
  // The middle is white, with piers and wide windows, over an open ground floor.
  if (j) { punched(south, A2(M1), A2(M0), j * F2, F2, 8, { seed: 65, wide: .78, sill: .75, high: 2.3, sash: 2 }); for (let i = 0; i <= 8; i++) { const a = A2(M1) + (M1 - M0) * i / 8; south.extrusion(max(0, a - .32), min(L2, a + .32), j * F2, (j + 1) * F2, 0, .3, uv('white')); } }
}
for (const s of [west, east]) for (const a of [.22, .78]) s.extrusion(s.length * a - .25, s.length * a + .25, F2, TOP2 - .6, 0, .28, uv('pale'));
{
  const l = A2(M1), r = A2(M0), p = south.p((l + r) / 2, 0, 3), y = G(p[0], p[2]) + .45, H = 3.55;
  put(south, l, (l + r) / 2, y, H, -2.2, 'lobby'); put(south, (l + r) / 2, r, y, H, -2.2, 'lobby'); south.cap(l, r, H, 0, -2.2, uv('soffit')); south.cap(l, r, y, -2.2, 0, uv('granite', 0, 1, .3, 0)); south.end(l, y, H, -2.2, 0, uv('grey')); south.end(r, y, H, 0, -2.2, uv('grey')); south.surface(l, r, H, F2, 0, uv('white')); south.surface(l, r, BASE, y, 0, uv('concrete'));
  pane([south.p(l, y, -1.6), south.p(l, H, -1.6), south.p(r, H, -1.6), south.p(r, y, -1.6)], 'glass');
  detail(() => { for (let i = 0; i <= 18; i++) { const a = l + (r - l) * i / 18; south.surface(max(l, a - .05), min(r, a + .05), y, H, -1.52, uv('frame')); } south.surface(l, r, y + 2.45, y + 2.56, -1.52, uv('frame')); });
  // Long white balcony with plants over the entrance, wider than the middle.
  const c0 = A2(M1 + 5), c1 = A2(M0 - 2.5); south.extrusion(c0, c1, H, H + 1.55, .02, 3.9, uv('white'), uv('deck'), uv('soffit'));
  for (let i = 0; i < 9; i++) { const a = c0 + 1 + (c1 - c0 - 2) * i / 9, b = a + (c1 - c0 - 2) / 9 - .3, q = [south.p(b, 0, 2.9), south.p(b, 0, 3.7), south.p(a, 0, 3.7), south.p(a, 0, 2.9)].map(v => [v[0], v[2]]); hedge(q.reverse(), H + 1.5, .35 + .5 * hash(i, 9), i * 5); }
  for (let i = 0; i <= 6; i++) { const q = south.p(l + .3 + (r - l - .6) * i / 6, 0, 3.3); drum(q[0], q[2], y - 1.2, H, .2, .2, 'trim', '', 8); }
  for (let i = 0; i < 3; i++) south.extrusion(l - .4, r + .4, y - .15 * (i + 1) - .9, y - .15 * i, 0, 3.9 + i * .36, uv('granite', 0, 1, .2, 0), uv('granite', 0, 1, .3, 0));
  const t = '제2청사', K = .1; write((m, h) => south.p(A2(2 + m), h, .1), t, K, TOP2 - .35, 'sign');
  const q = [[20, -6.8], [31, -6.8], [31, -3], [20, -3]].map(([m, d]) => { const v = south.p(A2(m), 0, d); return [v[0], v[2]]; }); box(q, TOP2, TOP2 + 2.6, 'pale', 'deck');
  for (const m of [6, 10, 15, 35]) { const v = south.p(A2(m), 0, -1.6); drum(v[0], v[2], TOP2, TOP2 + .7, .5, .6, 'cedar2', '', 8); drum(v[0], v[2], TOP2 + .7, TOP2 + 1.5, .9, .7, 'leaves', 'leaves', 8); }
}
// Low wing that joins the two buildings.
link.forEach((p, i) => { const s = strip(p, link[(i + 1) % 4]); s.surface(0, s.length, BASE, 0, 0, uv('concrete')); for (let j = 0; j < 3; j++) punched(s, 0, s.length, j * F2, F2, 2, { wall: 'wall2', seed: 70 + i, sash: 2 }); coping(p, link[(i + 1) % 4], 3 * F2, .6, 'pale'); }); roof(link, 3 * F2, tops);

// ---- the open yard ---------------------------------------------------------------------------------------------------
{
  // Paving, drive and lawn are cut along the 10 m terrain triangles, so that they lie on the ground without gaps.
  const lift = .05, clip = (poly, a, b, c) => { const out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], f = a * p[0] + b * p[1] - c, g = a * q[0] + b * q[1] - c; if (f <= 0) out.push(p); if (f * g < 0) { const t = f / (f - g); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return out; };
  const local = ([x, z]) => { const a = x - W0[0], b = z - W0[1]; return [a * U[0] + b * U[1], -a * U[1] + b * U[0]]; };
  function carpet(poly, tile, mw, mh, up = lift) { // poly in metres u, v. tile repeats every mw by mh metres
    const us = poly.map(p => p[0]), vs = poly.map(p => p[1]);
    for (let i = floor(min(...us) / mw); i * mw < max(...us); i++) for (let j = floor(min(...vs) / mh); j * mh < max(...vs); j++) {
      let cellPoly = clip(clip(clip(clip(poly, -1, 0, -i * mw), 1, 0, (i + 1) * mw), 0, -1, -j * mh), 0, 1, (j + 1) * mh); if (cellPoly.length < 3) continue;
      const w = cellPoly.map(p => at(...p)), x0 = floor(min(...w.map(p => p[0])) / 10), x1 = floor(max(...w.map(p => p[0])) / 10), z0 = floor(min(...w.map(p => p[1])) / 10), z1 = floor(max(...w.map(p => p[1])) / 10);
      for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) for (const s of [1, -1]) {
        let q = clip(clip(clip(clip(w, -1, 0, -a * 10), 1, 0, (a + 1) * 10), 0, -1, -b * 10), 0, 1, (b + 1) * 10); q = clip(q, s, s, s * ((a + b + 1) * 10)); if (q.length < 3) continue;
        const pts = q.map(p => [p[0], G(...p) + up, p[1]]), tex = q.map(p => { const [u, v] = local(p), c = uv(tile, min(1, max(0, u / mw - i)), 1, min(1, max(0, v / mh - j)), 1); return [c[0][0], c[0][1]]; });
        for (let t = 1; t + 1 < q.length; t++) { const tri = [0, t, t + 1], up3 = (pts[t][0] - pts[0][0]) * (pts[t + 1][2] - pts[0][2]) - (pts[t][2] - pts[0][2]) * (pts[t + 1][0] - pts[0][0]); if (Math.abs(up3) < .02) continue; const o = up3 < 0 ? tri : [0, t + 1, t]; face(o.map(n => pts[n]), o.map(n => tex[n])); }
      }
    }
  }
  const oval = (u, v, a, b, n = 20) => Array.from({ length: n }, (_, i) => [u + a * cos(2 * PI * i / n), v + b * sin(2 * PI * i / n)]);
  carpet([[-3, 1.2], [62, 1.2], [62, 35.6], [-3, 35.6]], 'pave', 6, 4.2);
  carpet([[-3, 5.2], [64, 5.2], [64, 11], [-3, 11]], 'stripe', 9.6, 5.8, lift + .025);
  carpet(oval(27, 20.5, 21, 7.6), 'turf', 9, 6.4, lift + .04);
  // Parking before the second building.
  carpet([[64, 9.6], [121, 9.6], [121, 35.6], [64, 35.6]], 'pave', 6, 4.2);
  const beds = [[-1.5, 30.5, 8, 33.5], [11, 31, 22, 34], [25, 31, 37, 34], [40, 31, 52, 34], [54.5, 27, 60.5, 33.5], [66, 32.5, 84, 35], [96, 32.5, 119, 35], [-1.3, 13, .6, 26], [52, 13.5, 59, 20], [62, 12, 64.5, 30], [1.5, 1.6, 15, 3.4], [36, 1.6, 57, 3.4]];
  beds.forEach(([a, c, b, d], i) => { const q = [at(a, c), at(b, c), at(b, d), at(a, d)], y = max(...q.map(p => G(...p))), n = max(1, round((b - a) / 5)); box(q, y - .8, y + .28, 'granite', 'leaves'); for (let t = 0; t < n; t++) { const l = a + (b - a) * t / n + .2, r = a + (b - a) * (t + 1) / n - .2; hedge([at(l, c + .2), at(r, c + .2), at(r, d - .2), at(l, d - .2)], y + .25, .45 + .55 * hash(i, t), i * 9 + t, (i + t) % 6 ? 'leaves' : 'flowers'); } });
  for (const [a, b] of [[8, 29.4], [17, 29.4], [31, 29.4], [43, 29.4], [6, 12.4], [47, 12.4]]) { const y = G(...at(a, b)); box([at(a - 1, b - .25), at(a + 1, b - .25), at(a + 1, b + .25), at(a - 1, b + .25)], y + .36, y + .46, 'cedar2'); for (const o of [-.75, .75]) box([at(a + o - .06, b - .2), at(a + o + .06, b - .2), at(a + o + .06, b + .2), at(a + o - .06, b + .2)], y - .1, y + .36, 'black'); }
  { // The big screen at the corner turns its picture to the lawn and its grey back to the lane.
    const [a, b, c, d] = [-2.7, 14.6, -1.5, 22.8], y = G(...at(a, c)), q = [[a, b], [c, b], [c, d], [a, d]].map(p => at(...p)), q2 = [[a + .15, b + .3], [c - .1, b + .3], [c - .1, d - .3], [a + .15, d - .3]].map(p => at(...p)); box(q, y - .5, y + .9, 'steel'); box(q2, y + .9, y + 5.9, 'grey'); box(q, y + 5.9, y + 6.05, 'steel');
    for (let i = 1; i < 4; i++) { const v = b + (d - b) * i / 4; beam([...[at(a + .13, v)].map(p => [p[0], y + .9, p[1]])[0]], [...[at(a + .13, v)].map(p => [p[0], y + 5.9, p[1]])[0]], .05, 'black'); }
    const r = [at(c - .07, d - .7), at(c - .07, b + .7)]; face([[r[0][0], y + 1.6, r[0][1]], [r[1][0], y + 1.6, r[1][1]], [r[1][0], y + 5.4, r[1][1]], [r[0][0], y + 5.4, r[0][1]]], uv('black'));
  }
  { // Shelter with a long bench by the street.
    const a = 47.5, b = 27, w = 8.4, d = 2.6, y = G(...at(a, b)), T = y + 2.7, q = [[a, b], [a + w, b], [a + w, b + d], [a, b + d]].map(p => at(...p));
    q.forEach((p, i) => { beam([p[0], y - .3, p[1]], [p[0], T, p[1]], .13, 'cedar2'); const r = q[(i + 1) % 4]; beam([p[0], T, p[1]], [r[0], T, r[1]], .16, 'cedar2'); });
    for (let i = 1; i < 12; i++) { const s = at(a + w * i / 12, b), t = at(a + w * i / 12, b + d); beam([s[0], T + .06, s[1]], [t[0], T + .06, t[1]], .09, 'cedar2'); }
    box([at(a + .5, b + .2), at(a + w - .5, b + .2), at(a + w - .5, b + .8), at(a + .5, b + .8)], y + .32, y + .46, 'cedar2');
  }
  for (let i = 0; i < 3; i++) { const [x, z] = at(38 + i * 1.7, 12.6), y = G(x, z); drum(x, z, y - .2, y + 10, .07, .045, 'trim', '', 6); drum(x, z, y - .2, y + .3, .28, .24, 'steel', 'steel', 8); }
  // Bays painted on the parking yard.
  for (const [v0, v1] of [[14.5, 19.5], [25, 30]]) for (let m = 67; m <= 118; m += 2.6) { const q = [at(m - .06, v0), at(m + .06, v0), at(m + .06, v1), at(m - .06, v1)]; face(q.map(p => [p[0], G(...p) + lift + .03, p[1]]).reverse(), uv('white')); }
}

// ---- write -----------------------------------------------------------------------------------------------------------
const asset = await pack(k, () => png({ colours: 256, dither: .6 }));
console.log(JSON.stringify({ triangles: asset.tris, plain: asset.low, bytes: asset.buffer.length }));
const w = ([x, z]) => [x - X, z - Z];
const coll = [{ pts: ring, h: TOP }, { pts: second, h: TOP2 }, { pts: link, h: 3 * F2 }].map(c => ({ ...c, pts: c.pts.map(w) }));
const far = (p, q, depth, y, h, hex) => { [p, q] = [w(p), w(q)]; const l = hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return [(p[0] + q[0]) / 2 - uz * depth / 2, y, (p[1] + q[1]) / 2 + ux * depth / 2, l, h - y, depth, Math.atan2(-uz, ux), hex]; };
const shapes = [far(ring[0], ring[7], 19.5, BASE, TOP + .9, 0xc4c8ca), far(second[0], second[1], 14.5, BASE, TOP2 + 1.2, 0xa8a8a4)];
hideParcels('25_8', [{ index: 282, key: '971a7efb3bd75cb7a9ae1a3f327021bf44da8267d5422c28dd5704b955bfc9c3' }, { index: 278, key: '17161b88af978ecdc7bd7eaf8f31f4094691af489b679c5c4c9c37035f29eb9c' }]);
// Trees of the yard [u, v, height] come from the game's own pool of street trees. Places by eye, heights and kind are estimates
const treePts = [[1.5, 14.8, 9], [3, 18.5, 10], [1.4, 22.3, 10], [3.8, 25.6, 9], [1, 28, 8], [5, 13.6, 7.5], [22.5, 34.4, 9.5], [8, 32, 7], [14, 33, 6.5], [31, 32.6, 7], [36, 28.6, 6.5], [40.5, 32.4, 9], [45, 30.6, 8], [49.4, 32.6, 8], [55.5, 31, 8], [58.5, 28, 7], [63.2, 13.6, 6], [63.2, 20, 6.5], [63.3, 27, 7], ...[67, 76, 82.5, 97, 106, 115].map((u, i) => [u, 33.8, 6 + i % 3 * .6])].map(([u, v, h]) => { const [x, z] = at(u, v); return [+(x - X).toFixed(2), +(z - Z).toFixed(2), h]; });
const site = { id, name, english, gu: '강동구', x: X, z: Z, h: +(TOP + .9).toFixed(2), r: 95, trees: 'zelk', treePts, pins: [{ x: 12862, z: 4031, h: 21, name, english }] };
installSlab(site, asset, coll, shapes, [2, 2]);
if (process.argv.includes('--write')) writeFileSync(`contributions/assets/${id}.json`, JSON.stringify({
  id, kind: 'landmark', name: 'Gangdong-gu Office (강동구청 청사)', files: [`models/heroes/${id}.glb`], license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
  author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true, origin: [127.1237, 37.53],
  notes: 'Original procedural model by scripts/gen-gangdong-gu-office.mjs on parcels 25_8 #282 and #278, Gangdong-gu, Seoul. The outlines follow OpenStreetMap (OpenStreetMap contributors, ODbL); six storeys of the main building are published by the district, four storeys of the second by Seoul Shinmun (2017-10-19). Street photographs were looked at for the white net with dark panels, blue glass corner, vault on the roof, sun blades, white middle, balcony, steps, drive and lawn. Storey heights, back walls, roof plant, places of beds and benches and lights are estimates. Names are place identifiers in neutral strokes. No imagery, emblem or third-party geometry embedded.',
}, null, 2) + '\n');
