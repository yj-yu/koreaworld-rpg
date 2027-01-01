// Jeju International Airport passenger terminal: the long bent building with its
// curved metal eave over a glass front, green flat roofs, the big hall at the
// south-west end, the vaulted extension in the east, the elevated departures
// road, the white footbridge with the ring at its end and the control tower.
// Plan, roof forms and colours were modelled by eye against an aerial view; no
// picture is copied. Heights, facades and small parts are estimates. The west
// concourse, the boarding hall and the apron come from public/airports. World
// axes (x east, z south), ground at the pivot is y = 1.
import { writeFileSync } from 'node:fs';
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { hareubang, runFrame } from './lib/jeju-kit.mjs';

const b = startModel(370, [.62, .56, .44]), id = 'jeju-airport-terminal', G = 1, coll = [];
// Plan points were read in map units of 0.273 m around the former pivot.
const p = (X, Y) => [(X - 550) * .2593 - 24, (Y - 550) * .2718 + 74.3];
const white = 0xd2d5d3, pale = 0xb4bbbc, metal = 0x9fa19e, green = 0x3b6a50, deep = 0x2f6646, wallc = 0xa9adab, glass = 0x35525f, conc = 0x9c9b94;
const r2 = v => +v.toFixed(2), solid = (pts, h, low) => coll.push({ pts: pts.map(q => q.map(r2)), h: r2(h), ...(low == null ? {} : { low: r2(low) }) });
function cap(pts, y, hex, tone = 0) { // flat roof over any outline
  for (const t of ShapeUtils.triangulateShape(pts.map(q => new Vector2(q[0], q[1])), [])) {
    const [a, c, e] = t.map(i => [pts[i][0], y, pts[i][1]]), up = (c[2] - a[2]) * (e[0] - a[0]) - (c[0] - a[0]) * (e[2] - a[2]);
    addTri(b, ...(up > 0 ? [a, c, e] : [a, e, c]), tone ? jitter(b, hex, tone) : hex);
  }
}
const edges = (pts, fn) => pts.forEach((q, i) => { const r = pts[(i + 1) % pts.length], { l, f } = runFrame(q, r); fn(f, l, i); });
// Raised block on a roof: walls, a coping and its own cap.
function block(pts, y0, y1, hex, roof, lip = .35) {
  edges(pts, (f, l) => { panel(b, f, 0, l, y0, y1 + lip, 0, hex); addQuad(b, f(l, y1, -.3), f(0, y1, -.3), f(0, y1 + lip, -.3), f(l, y1 + lip, -.3), shade(hex, .85)); addQuad(b, f(0, y1 + lip, .06), f(l, y1 + lip, .06), f(l, y1 + lip, -.3), f(0, y1 + lip, -.3), 0xb9bcb8); });
  cap(pts, y1, roof);
}
// Glass bands over a service storey, for the apron side and the gable ends.
function facade(f, l, top, { base = 5.4, bay = 5.5, lit = .3, rows = 2 } = {}) {
  const n = Math.max(1, Math.round(l / bay)), w = l / n;
  panel(b, f, 0, l, -5, base, 0, 0x85898a); bar(b, f, 0, l, base - .35, base, 0, .25, pale); panel(b, f, 0, l, top - 1.5, top, 0, wallc);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < rows; j++) { const y0 = base + (top - 1.5 - base) * j / rows, y1 = base + (top - 1.5 - base) * (j + 1) / rows, on = j === 0 && b.rng() < lit; panel(b, f, i * w + .12, (i + 1) * w - .12, y0 + .1, y1 - .08, .02, on ? 0x9aa49b : jitter(b, glass, .18), on ? GLOW : 0); }
    panel(b, f, i * w - .12, i * w + .12, base, top - 1.5, .05, 0x8d9699); panel(b, f, i * w + .8, i * w + w - .8, G, G + 3.1, .03, i % 3 ? 0x5a656a : 0x6f777a);
  }
  panel(b, f, 0, l, base + (top - 1.5 - base) / 2 - .08, base + (top - 1.5 - base) / 2 + .1, .04, 0x8d9699);
}

// Outer edge of the curved eave, from the south-west tip round the bend to the east end.
const O = [p(470, 772), p(690, 407), p(702, 389), p(721, 374), p(748, 367), p(1540, 366)];
// The edge moved inwards (d > 0) or out over the road (d < 0), with mitred corners.
const nrm = O.slice(1).map((q, i) => { const dx = q[0] - O[i][0], dz = q[1] - O[i][1], l = Math.hypot(dx, dz); return [dz / l, -dx / l]; }); // to the building
const off = (i, d) => { const a = nrm[Math.max(0, i - 1)], c = nrm[Math.min(nrm.length - 1, i)], k = 1 + a[0] * c[0] + a[1] * c[1]; return [O[i][0] + (a[0] + c[0]) * d / k, O[i][1] + (a[1] + c[1]) * d / k]; };
const spans = nrm.length, at = (i, t, d) => { const q = off(i, d), r = off(i + 1, d); return [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]; };
const cuts = [24, 1, 2, 1, 38]; // bays along each straight
const run = fn => { for (let i = 0; i < spans; i++) for (let j = 0; j < cuts[i]; j++) fn((d, y, e) => { const q = at(i, (j + e) / cuts[i], d); return [q[0], y, q[1]]; }, i, j); };
const TOP = 14.4, D = 5.6, FD = 5.2;
// Eave: a quarter vault in standing seams, dark underside, thin bright lip.
const prof = [[0, 12.1], [1.2, 13.6], [3.4, 15.2], [6.4, 16.3], [10, 16.9], [13.6, 16.95]], tones = [0xb9b8b2, metal, 0xb3b1ab, 0x94958f, 0xa9a7a1];
const strip = (a, c, hex, step, bucket = 0) => { // one long band between two profile points
  for (let i = 0; i < spans; i++) for (let j = 0; j < Math.max(1, Math.round(cuts[i] / step)); j++) {
    const n = Math.max(1, Math.round(cuts[i] / step)), P = (q, e) => { const v = at(i, (j + e) / n, q[0]); return [v[0], q[1], v[1]]; };
    addQuad(b, P(a, 0), P(a, 1), P(c, 1), P(c, 0), typeof hex === 'number' ? jitter(b, hex, .03) : hex, bucket);
  }
};
for (let k = 1; k < prof.length; k++) strip(prof[k - 1], prof[k], tones[k - 1], 12);
strip([13.6, 16.95], [13.6, 14], 0x8f918d, 30); strip([0, 11.6], [0, 12.1], white, 30); strip([.02, 11.72], [.02, 11.86], 0xcfdcdf, 30, GLOW);
strip([FD, 12.6], [0, 11.6], 0x8f938f, 30);
for (const d of [1.2, 6.4]) { const y = d === 1.2 ? 13.6 : 16.3; strip([d - .1, y + .1], [d + .12, y + .16], 0x7f817d, 30); }
for (const e of [0, 1]) { const i = e ? spans - 1 : 0, q = prof.map(([d, y]) => { const v = at(i, e, d); return [v[0], y, v[1]]; }), foot = d => { const v = at(i, e, d); return [v[0], 11.4, v[1]]; };
  for (let k = 1; k < q.length; k++) { const s = [foot(prof[k - 1][0]), foot(prof[k][0]), q[k], q[k - 1]]; addQuad(b, ...(e ? s : s.reverse()), white); } }

// Glass front above the road, fins, and the recessed arrivals storey below it.
let bay = 0;
run((P, i, j) => {
  bay++;
  const row = (d, y0, y1, e0, e1, hex, k = 0) => addQuad(b, P(d, y0, e0), P(d, y0, e1), P(d, y1, e1), P(d, y1, e0), hex, k);
  const ys = [D, 8, 10.3, 12.6];
  for (let q = 0; q < 3; q++) for (const e of [0, .5]) { const on = b.rng() < [.7, .3, .1][q]; row(FD, ys[q] + .06, ys[q + 1] - .06, e + .015, e + .485, on ? shade(HUE.glassPale, .85 + b.rng() * .4) : jitter(b, glass, .2), on ? GLOW : 0); }
  row(FD + .05, D, 12.6, 0, 1, 0x7f8a8f);
  const door = bay % 9 === 5;
  // Fin on the bay line and, below, a pier with a stone-coloured face.
  { const a = P(FD - .55, 0, 0), c = P(FD, 0, 0); addQuad(b, [a[0], D, a[2]], [c[0], D, c[2]], [c[0], 12.4, c[2]], [a[0], 12.2, a[2]], white); }
  row(FD + 1.6, G - .2, D - .5, 0, 1, 0x6d7679); if (!door) row(FD + 1.55, G + .5, 3.9, .08, .92, bay % 3 ? jitter(b, 0x47616b, .15) : 0x8b8f84, bay % 3 ? 0 : GLOW);
  if (bay % 2 === 0) { row(FD + .95, G - .2, D - .5, -.1, .1, 0x67645f); }
  if (door) { // lit doors, a projecting canopy and a vestibule on the road deck
    row(FD + 1.5, G, 3.5, .06, .94, 0x9fb0ad, GLOW); row(FD + 1.42, G, 3.5, .47, .53, 0x7b8488); row(FD + 1.42, 3.5, 4.3, .02, .98, 0x4d7f9c, GLOW);
    for (const e of [.05, .95]) { const a = P(FD - 1.9, 0, e), c = P(FD, 0, e); addQuad(b, [a[0], D, a[2]], [c[0], D, c[2]], [c[0], 8.7, c[2]], [a[0], 8.7, a[2]], 0x5f7a84); }
    row(FD - 1.9, D + .05, 8.1, .05, .95, 0x92a6a6, GLOW); row(FD - 1.92, D, 8.1, .48, .52, 0x7b8488); row(FD - 1.92, 8.1, 8.8, .02, .98, 0x46687a);
    { const a = [P(FD - 1.95, 8.8, .02), P(FD - 1.95, 8.8, .98), P(FD, 8.8, .98), P(FD, 8.8, .02)]; addQuad(b, ...a, white); }
  }
});
// Pavement of the arrivals kerb and the elevated departures road with its parapet and columns.
strip([-1.4, G + .12], [FD + 1.6, G + .12], 0x85847e, 12); strip([-1.4, -4], [-1.4, G + .12], 0x9b9890, 30);
strip([-1.2, D], [FD, D], 0x98968e, 10); strip([-14.6, D - .14], [-1.2, D - .14], 0x565859, 10); strip([-1.2, D - .14], [-1.2, D], 0xaaa79e, 30);
strip([-14.8, D - .95], [-14.8, D + .85], 0xb7b5ae, 30); strip([-14.8, D + .85], [-14.5, D + .85], 0xc4c2bb, 30);
for (const [d0, d1, y0, y1] of [[-14.5, -14.5, D + .85, D - .14], [FD + 1.6, -14.8, D - .9, D - .95]]) strip([d0, y0], [d1, y1], 0x8b8983, 30);
for (const d of [-8.2]) for (let i = 0; i < spans; i++) for (let j = 0; j < cuts[i]; j += 2) { const P = (q, e) => { const v = at(i, Math.min(1, (j + e) / cuts[i]), q); return [v[0], D - .12, v[1]]; }; addQuad(b, P(d - .1, 0), P(d - .1, 1), P(d + .1, 1), P(d + .1, 0), 0xb9b7ad); }
run((P, i, j) => { if (j % 4 || (i > 0 && i < 4)) return; for (const d of [-13.6, -1.9]) { const q = P(d, 0, .5); addPolyFrustum(b, { cx: q[0], cz: q[2], y0: -5, y1: D - .9, r0: .5, r1: .5, sides: 8, hex: 0xa6a49d }); } const q = P(-13.9, 0, .5); if (Math.hypot(q[0] - 20, q[2] - 35) < 22) return; addStrut(b, [q[0], D + .8, q[2]], [q[0], D + 6.4, q[2]], .07, 0x8a9194); const a = P(-11.9, D + 6.5, .5); addStrut(b, [q[0], D + 6.4, q[2]], a, .05, 0x8a9194); addPolyFrustum(b, { cx: a[0], cz: a[2], y0: a[1] - .14, y1: a[1], r0: .28, r1: .28, sides: 6, hex: 0xf0e5c4, bucket: GLOW, capBot: true }); });
// Ramps that bring the road down at both ends.
for (const [i, e, L, turn] of [[0, 0, 56, -.35], [spans - 1, 1, 60, .3]]) {
  const q = at(i, e, -8), s = e ? 1 : -1, d0 = nrm[i], dir = [-d0[1] * s, d0[0] * s], n = 7; let c = q, a = Math.atan2(dir[1], dir[0]), prev = null;
  for (let k = 0; k <= n; k++) {
    const y = D - .14 - (D - G + .1) * (k / n) ** 1.15, nx = Math.sin(a), nz = -Math.cos(a), W = 6.6, l = [c[0] + nx * W, y, c[1] + nz * W], r = [c[0] - nx * W, y, c[1] - nz * W], lift = (v, h) => [v[0], h, v[2]];
    if (prev) { const [pl, pr] = prev; addQuad(b, pr, r, l, pl, jitter(b, 0x565859, .04)); for (const [u, v] of [[pl, l], [pr, r]]) { addQuad(b, lift(u, -6), lift(v, -6), lift(v, v[1] + .8), lift(u, u[1] + .8), 0xaeaca5); } solid([[pl[0], pl[2]], [l[0], l[2]], [r[0], r[2]], [pr[0], pr[2]]], (prev[0][1] + y) / 2 ); }
    prev = [l, r]; a += turn / n * -s; c = [c[0] + Math.cos(a) * L / n, c[1] + Math.sin(a) * L / n];
  }
}

// Main block behind the eave: green flat roofs, a raised tier, two concrete plant decks.
const inner = i => off(i, 13.4), M = [p(566, 531), ...[1, 2, 3, 4].map(inner), [p(1136, 0)[0], inner(4)[1]], [p(1136, 0)[0], p(0, 110)[1]], p(540, 115), p(390, 410), p(446, 482)];
cap(M, TOP, green); edges(M, (f, l, i) => { if (i === 6 || i === 7) facade(f, l, TOP); if (i === 6 || i === 7) { bar(b, f, 0, l, TOP - .1, TOP + .7, -.35, .12, 0xb9bdb9); addQuad(b, f(l, TOP, -.35), f(0, TOP, -.35), f(0, TOP + .7, -.35), f(l, TOP + .7, -.35), 0x9da19d); } });
for (const [X0, Y0, X1, Y1] of [[712, 118, 712, 230], [930, 118, 930, 198], [480, 262, 640, 178]]) { const { l, f } = runFrame(p(X0, Y0), p(X1, Y1)); addQuad(b, f(0, TOP + .04, .12), f(l, TOP + .04, .12), f(l, TOP + .04, -.12), f(0, TOP + .04, -.12), 0x5d8570); }
block([p(600, 440), p(640, 392), p(664, 362), p(700, 334), p(740, 320), p(830, 318), p(830, 233), p(668, 233), p(595, 277), p(547, 408)], TOP, TOP + .9, 0xa3aaa4, deep, .4);
block([p(432, 452), p(560, 522), p(592, 460), p(515, 425), p(530, 395), p(470, 368)], TOP, TOP + 3.2, 0xb0aea6, conc);
block([p(740, 230), p(833, 230), p(833, 313), p(1093, 308), p(1093, 243), p(1010, 243), p(1010, 200), p(765, 205), p(765, 185), p(740, 185)], TOP, TOP + 3.1, 0xb0aea6, 0xa19f97);
{ const q = p(920, 256); addBox(b, q[0] - .12, q[0] + .12, TOP + 3.12, TOP + 3.18, q[1] - 14, q[1] + 14, 0x7f7d77); }
for (const [X, Y, w, d, h, a] of [[525, 318, 10, 6, 2.4, 1], [545, 355, 8, 3, 1.8, 1], [603, 186, 16, 1.8, 1.3, 1], [790, 170, 12, 3, 1.6, 0], [842, 127, 14, 3.2, 1.8, 0], [790, 256, 6, 2.6, 2.4, 0], [1060, 158, 12, 5, 1.8, 0], [1050, 222, 18, 7, 1.4, 0], [555, 398, 3, 5, 3.4, 0], [470, 312, 5, 3, 1.6, 1]]) {
  const [x, z] = p(X, Y), c = a ? .86 : 1, s = a ? -.5 : 0, f = (u, y, v) => [x + u * c - v * s, y, z + u * s + v * c], Q = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
  for (let k = 0; k < 4; k++) { const m = Q[k], n = Q[(k + 1) % 4]; addQuad(b, f(m[0], TOP, m[1]), f(n[0], TOP, n[1]), f(n[0], TOP + h, n[1]), f(m[0], TOP + h, m[1]), 0xa4a8a4); } addQuad(b, ...Q.map(m => f(m[0], TOP + h, m[1])), 0x8d9492);
  if (w > 9) for (let k = 0; k < 3; k++) { const u = (k - 1) * w / 3.3, q = f(u, 0, 0); addPolyFrustum(b, { cx: q[0], cz: q[2], y0: TOP + h, y1: TOP + h + .25, r0: Math.min(1, d * .35), r1: Math.min(1, d * .35), sides: 8, hex: 0x5d6567 }); }
}
solid(M, TOP); for (let i = 0; i < spans; i++) { solid([off(i, FD), off(i + 1, FD), off(i + 1, 13.8), off(i, 13.8)], 16.5); solid([off(i, 0), off(i + 1, 0), off(i + 1, FD), off(i, FD)], 15.5, 11.6); solid([off(i, -14.8), off(i + 1, -14.8), off(i + 1, FD), off(i, FD)], D, D - .95); }

// Vault over a four-cornered hall: arch across from side a to side c.
function vault([s, e, n, w], y0, rise, seg, ribs, hex, tone, skew = 0) { // s->e is the low front edge, w->n the back
  const mixp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], Y = t => y0 + rise * (Math.sin(Math.PI * (.06 + .88 * t)) - Math.sin(Math.PI * .06)) + skew * t;
  const P = (u, t) => { const q = mixp(mixp(s, e, u), mixp(w, n, u), t); return [q[0], Y(t), q[1]]; };
  for (let i = 0; i < ribs; i++) for (let k = 0; k < seg; k++) addQuad(b, P(i / ribs, k / seg), P((i + 1) / ribs, k / seg), P((i + 1) / ribs, (k + 1) / seg), P(i / ribs, (k + 1) / seg), jitter(b, tone && i % 2 ? tone : hex, .03));
  for (const u of [0, 1]) for (let k = 0; k < seg; k++) { const a = P(u, k / seg), c = P(u, (k + 1) / seg), q = [[a[0], y0 - 2.5, a[2]], [c[0], y0 - 2.5, c[2]], c, a]; addQuad(b, ...(u ? q : q.reverse()), wallc); }
  return P;
}
// South-west hall: a wide metal vault behind the eave and a blue-grey glazed one beside it.
const S = off(0, 12.5), E = p(568, 533), N = p(449, 481), W = p(338, 695), Wb = p(288, 667), Nb = p(393, 461);
const V = vault([S, E, N, W], 17, 3.4, 6, 14, 0x8f908b, 0x878882, -.6); vault([W, N, Nb, Wb], 15.6, 3, 6, 12, 0x6d7f92, 0x5f7184);
for (let i = 0; i < 14; i += 1) for (let k = 0; k < 6; k += 2) addStrut(b, V(i / 14, k / 6), V(i / 14, (k + 2) / 6), .1, 0xa3a49e);
{ const Q = [S, E, N, W]; for (const [q, r, top] of [[W, S, 17], [Wb, W, 15.6], [Nb, Wb, 15.6]]) { const { l, f } = runFrame(q, r); facade(f, l, top); } for (const [q, r] of [[N, Nb]]) { const { l, f } = runFrame(q, r); panel(b, f, 0, l, 0, 16, 0, wallc); }
  { const { l, f } = runFrame(E, N); panel(b, f, 0, l, 10, 17, 0, wallc); } solid(Q, 19.5); solid([W, N, Nb, Wb], 17.8); }
// Link between the hall, the green-roofed block and the west concourse of public/airports.
{ const q = [Nb, p(446, 482), p(390, 410), p(318, 440), p(262, 530), p(330, 585)]; edges(q, (f, l) => panel(b, f, 0, l, -4, 11.6, 0, wallc)); cap(q, 11.5, green); solid(q, 11.5); }

// Vaulted extension at the east end, with a glazed strip behind the eave.
{ const x0 = p(1136, 0)[0], x1 = p(1540, 0)[0], z0 = p(0, 110)[1], zm = p(0, 232)[1], z1 = inner(4)[1];
  vault([[x0, zm], [x1, zm], [x1, z0], [x0, z0]], 14, 3.6, 6, 18, 0x93948f, 0x8b8c86);
  addQuad(b, [x0, 16.4, z1], [x1, 16.4, z1], [x1, 16.4, zm], [x0, 16.4, zm], 0x9a9c98); for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) { const u = x0 + 2 + i * (x1 - x0 - 3) / 12, z = zm + 2.4 + k * (z1 - zm - 3) / 2; addBox(b, u, u + 6, 16.3, 16.95, z, z + (z1 - zm) / 2 - 3, 0x55717c); }
  for (const [q, r, top] of [[[x1, z1 + 8], [x1, z0], 14], [[x1, z0], [x0, z0], 14]]) { const { l, f } = runFrame(q, r); facade(f, l, top); }
  for (const x of [x0, x1]) { const f = runFrame([x, z1], [x, zm]); for (const w of [f.f]) { panel(b, w, 0, f.l, 12, 16.4, 0, wallc); } }
  { const { l, f } = runFrame([x1, zm], [x0, zm]); panel(b, f, 0, l, 13.5, 16.4, 0, wallc); }
  solid([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], 17); }

// Boarding bridges on the apron side: rotunda, sleeve, cab and drive legs.
for (const [X, Y, dx, dz, L] of [[735, 110, .25, -1, 19], [1000, 110, .35, -1, 20], [1255, 110, .5, -1, 21], [1370, 110, .5, -1, 21], [1500, 110, .1, -1, 20], [462, 268, -.95, -.32, 20]]) {
  const o = p(X, Y), k = Math.hypot(dx, dz), u = [dx / k, dz / k], a = [o[0] + u[0] * 3.4, o[1] + u[1] * 3.4], c = [a[0] + u[0] * L, a[1] + u[1] * L], y = 5.2;
  addPolyFrustum(b, { cx: a[0], cz: a[1], y0: 0, y1: y, r0: .6, r1: .6, sides: 8, hex: 0x969b9c }); addPolyFrustum(b, { cx: a[0], cz: a[1], y0: y, y1: y + 3.2, r0: 2.6, r1: 2.6, sides: 10, hex: white, capBot: true });
  for (const [q, r, wd, h0, h1] of [[[o[0] - u[0], o[1] - u[1]], a, 1.5, y + .1, y + 2.9], [a, c, 1.55, y - .3, y + 2.6]]) { const { l, f } = runFrame(q, r); for (const s of BOTH) { const g = (v, yy, d = 0) => s > 0 ? f(v, yy, wd + d) : f(l - v, yy, -wd - d); panel(b, g, 0, l, h0, h1, 0, white); panel(b, g, .6, l - .5, h0 + 1, h0 + 2.1, .03, 0x4f6a74); } addQuad(b, f(0, h1, wd), f(l, h1, wd), f(l, h1, -wd), f(0, h1, -wd), 0xc3c7c5); addQuad(b, f(0, h0, -wd), f(l, h0, -wd), f(l, h0, wd), f(0, h0, wd), 0x7f8587); }
  addPolyFrustum(b, { cx: c[0], cz: c[1], y0: y - .5, y1: y + 2.8, r0: 2.3, r1: 2.3, sides: 8, hex: 0xb9bdbb, capBot: true }); for (const s of BOTH) { const x = c[0] - u[0] * 4 - u[1] * s * 1.2, z = c[1] - u[1] * 4 + u[0] * s * 1.2; addBox(b, x - .22, x + .22, .2, y, z - .22, z + .22, 0x7a8183); }
}

// White footbridge from the bend over the road: a flared deck with round holes and a ring.
{ const y = 10.7, t = .55, A = p(704, 382), C = p(815, 566), dx = C[0] - A[0], dz = C[1] - A[1], L = Math.hypot(dx, dz), u = [dx / L, dz / L], v = [-u[1], u[0]], R = 10.2, r = 5.6;
  const hw = s => 5.3 + 5.2 * Math.max(0, 1 - s / 24) ** 1.6 + .6 * Math.max(0, (s - L + 18) / 12), P = (s, w, h) => [A[0] + u[0] * s + v[0] * w, h, A[1] + u[1] * s + v[1] * w], n = 11, end = L - 8.2;
  for (let i = 0; i < n; i++) { const a = end * i / n, c = end * (i + 1) / n, ha = hw(a), hc = hw(c);
    addQuad(b, P(a, ha, y), P(c, hc, y), P(c, -hc, y), P(a, -ha, y), jitter(b, 0xd9dad8, .02)); addQuad(b, P(a, -ha, y - t), P(c, -hc, y - t), P(c, hc, y - t), P(a, ha, y - t), 0xa9acaa);
    for (const s of BOTH) { addQuad(b, P(a, s * ha, y - t), P(c, s * hc, y - t), P(c, s * hc, y + 1.05), P(a, s * ha, y + 1.05), white); addStrut(b, P(a, s * ha, y + 1.1), P(c, s * hc, y + 1.1), .07, 0xc3c7c5); }
    solid([P(a, ha, 0), P(c, hc, 0), P(c, -hc, 0), P(a, -ha, 0)].map(q => [q[0], q[2]]), y, y - t); }
  const m = 28, ring = (rad, k, h) => { const a = k / m * Math.PI * 2; return [C[0] + Math.cos(a) * rad, h, C[1] + Math.sin(a) * rad]; };
  for (let k = 0; k < m; k++) { addQuad(b, ring(R, k + 1, y + .02), ring(R, k, y + .02), ring(r, k, y + .02), ring(r, k + 1, y + .02), 0xdadbd9); addQuad(b, ring(R, k, y - t), ring(R, k + 1, y - t), ring(r, k + 1, y - t), ring(r, k, y - t), 0xa9acaa);
    const mid = ring(R, k + .5, 0), s = (mid[0] - A[0]) * u[0] + (mid[2] - A[1]) * u[1]; addQuad(b, ring(R, k + 1, y - t), ring(R, k, y - t), ring(R, k, s < end ? y : y + 1.05), ring(R, k + 1, s < end ? y : y + 1.05), white); addQuad(b, ring(r, k, y - t), ring(r, k + 1, y - t), ring(r, k + 1, y + 1.05), ring(r, k, y + 1.05), white); }
  for (const [X, Y, q] of [[745, 463, .55], [758, 461, .55], [769, 471, .8], [753, 487, .7], [770, 488, 1], [768, 503, .8], [786, 498, 1], [779, 519, 1.1], [794, 518, .9], [806, 534, 1], [789, 538, 1.05]]) { const c = p(X, Y); addPolyFrustum(b, { cx: c[0], cz: c[1], y0: y - .1, y1: y + .05, r0: q, r1: q, sides: 10, hex: 0x3e4546 }); }
  for (const [s, w] of [[20, -2.5], [20, 2.5], [end - 6, 0]]) { const q = P(s, w, 0); addPolyFrustum(b, { cx: q[0], cz: q[2], y0: -6, y1: y - t, r0: .55, r1: .75, sides: 10, hex: 0xc9ccca }); solid([[q[0] - .5, q[2] - .5], [q[0] + .5, q[2] - .5], [q[0] + .5, q[2] + .5], [q[0] - .5, q[2] + .5]], y); }
  // Lift tower and winding stair inside the ring.
  addPolyFrustum(b, { cx: C[0], cz: C[1], y0: -6, y1: y + 3, r0: 2, r1: 2, sides: 12, hex: 0x7d959c }); addPolyFrustum(b, { cx: C[0], cz: C[1], y0: y + 3, y1: y + 3.25, r0: 2.4, r1: 2.4, sides: 12, hex: white, capBot: true });
  addQuad(b, P(L - 6, 1.2, y), P(L - 1.7, 1.2, y), P(L - 1.7, -1.2, y), P(L - 6, -1.2, y), 0xcfd1cf); for (let k = 0; k < 26; k++) { const a = k * .3, g = (rad, da, h) => [C[0] + Math.cos(a + da) * rad, h, C[1] + Math.sin(a + da) * rad], h = y - 1 - k * .42; addQuad(b, g(4.6, .32, h), g(4.6, 0, h), g(2, 0, h), g(2, .32, h), 0xb9bcba); addQuad(b, g(4.6, 0, h - .3), g(4.6, .32, h - .3), g(4.6, .32, h + .9), g(4.6, 0, h + .9), 0xc9ccca); }
  solid(Array.from({ length: 8 }, (_, k) => [C[0] + Math.cos(k * .785) * 2.1, C[1] + Math.sin(k * .785) * 2.1]), y + 3); }

// Control tower south-west of the hall: tapering shaft, flared cab and radome.
{ const [x, z] = p(322, 985), ring = (y0, y1, r0, r1, hex, sides = 16, k = 0) => addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0, r1, sides, hex, bucket: k });
  ring(-6, 4, 5.4, 5.2, 0xb7b4ad); ring(4, 13, 4.2, 3.7, 0x9c4a40); ring(13, 28, 3.7, 3.1, 0xd0d1cd); ring(28, 31, 3.1, 6.6, 0xc4c7c4); ring(31, 32.3, 6.6, 6.6, white); ring(32.3, 34.2, 5.8, 6.2, glass); ring(34.2, 34.5, 6.2, 6.3, 0x9fb0ad, 16, GLOW); ring(34.5, 36, 6.3, 6.6, glass); ring(36, 36.8, 7, 7, white); ring(36.8, 38, 3, 2.6, 0xc4c7c4);
  ring(38, 39, 1.7, 2.1, 0xe0e0dc, 12); ring(39, 40.3, 2.1, 1.5, 0xe0e0dc, 12); ring(40.3, 41, 1.5, .4, 0xe0e0dc, 12); for (let k = 0; k < 8; k++) { const a = k * .785; addStrut(b, [x + Math.cos(a) * 5.9, 32.3, z + Math.sin(a) * 5.9], [x + Math.cos(a) * 6.6, 36, z + Math.sin(a) * 6.6], .1, white); }
  addStrut(b, [x + 4, 36.8, z], [x + 4, 42, z], .06, 0x8a9194); solid(Array.from({ length: 8 }, (_, k) => [x + Math.cos(k * .785) * 5, z + Math.sin(k * .785) * 5]), 37); }

// Name in standing letters on the eave, once on each wing, and two stone guardians at the kerb.
for (const [i, t, size] of [[0, .45, 3], [spans - 1, .32, 3.4]]) { const q = at(i, 0, 2.6), r = at(i, 1, 2.6), { l, f } = runFrame(q, r); signText(b, (u, y, d) => f(l * t + u, y, d), '제주국제공항', 0, 14.95, size, { d: .25, hex: 0x2f5f88, bucket: GLOW }); for (let k = -3; k <= 3; k++) { const a = f(l * t + k * size * .92, 14.4, 0); addStrut(b, a, [a[0], 15.5, a[2]], .06, 0x777c7d); } }
for (const j of [.3, .36]) { const q = at(0, j, .4); hareubang(b, q[0], q[1], G + .12, 1.15); }
if (process.env.COLL) writeFileSync(process.env.COLL, JSON.stringify(coll));
await finishModel(b, id, { quantum: .01, fine: 1 });
