// Jeonbuk National University old main gate plaza, Jeonju. Reports of December
// 2026 put a Gate of History, a history path, a clock tower, a stone for the
// April 1960 uprising and gardens on the old main gate site. They give no
// drawings. The aerial picture, taken before the works, fixes the old gateway: a
// drive some 12 m wide between a shed and a guard house, open to the boundary
// road. Every form and size here is estimated. Ground is y = 1.5 at the pivot
// and falls to the south-east, so the finished model is sheared to the slope.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, column, finishModel, jitter, panel, paving, shade, startModel, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob, addKoreanPine } from './lib/heritage-park-kit.mjs';

const b = startModel(1947), id = 'jeonju-jbnu-main-gate', G = 1.5, Y = G + .12;
const stone = 0xaca59a, dark = 0x5d5a57, wood = 0x7a5a40, rust = 0x5c4a40;
const green = { shadeHex: '#2f4427', midHex: '#48623a', sunHex: '#5d7747' };

// Plaza: the old roadway stays level and clear, 8 m wide, in granite setts.
const W0 = -9.2, W1 = 19;
addBox(b, W0, W1, 0, Y - .02, -9.6, 9.6, 0x77726a);
paving(b, -3.8, 3.8, -9.6, 9.6, Y, { size: .62, hex: 0x8b867e, bed: false });
for (const s of BOTH) {
  paving(b, s < 0 ? W0 : 4.1, s < 0 ? -4.1 : W1, -9.6, 9.6, Y, { size: .95, hex: 0xaaa296, bed: false });
  addBox(b, s * 3.95 - .13, s * 3.95 + .13, Y - .02, Y + .012, -9.6, 9.6, dark);
}
// History path: bronze year plates without text let into the paving.
for (let i = 0; i < 9; i++) {
  addBox(b, 6.1, 7.1, Y, Y + .012, -8.7 + i * 2.05, -7.5 + i * 2.05, 0x5a4a36);
  addBox(b, 6.18, 7.02, Y + .012, Y + .02, -8.62 + i * 2.05, -7.58 + i * 2.05, 0x7a6342);
}
// Gate of History: four stone posts, a deep beam and timber slats under it.
const post = (x, w, top) => {
  addBox(b, x - w / 2 - .12, x + w / 2 + .12, G - .3, Y + .25, -w / 2 - .12, w / 2 + .12, dark);
  const n = Math.round((top - Y - .25) / .52), h = (top - Y - .25) / n;
  addBox(b, x - w / 2 + .04, x + w / 2 - .04, Y + .2, top, -w / 2 + .04, w / 2 - .04, shade(stone, .4));
  for (let i = 0; i < n; i++) for (const side of ['front', 'back', 'left', 'right']) {
    const f = wallFrame(side, w / 2, x, 0), y = Y + .25 + i * h, cut = i % 3 === 2 ? 0 : (i % 2 ? .16 : -.16) * w;
    panel(b, f, -w / 2 + .008, cut - .008, y + .01, y + h - .01, 0, jitter(b, stone, .09));
    panel(b, f, cut + .008, w / 2 - .008, y + .01, y + h - .01, 0, jitter(b, stone, .09));
  }
  addBox(b, x - w / 2 - .06, x + w / 2 + .06, top, top + .16, -w / 2 - .06, w / 2 + .06, shade(stone, 1.1), 0, { bottom: true });
};
const B0 = 7.35, B1 = 8.45;
for (const s of BOTH) {
  post(s * 4.9, 1.5, B0); post(s * 8.3, 1.15, 5.9);
  const [x0, x1] = [s * 5.65, s * 7.73].sort((p, q) => p - q);
  addBox(b, x0, x1, 5.1, 5.7, -.34, .34, rust, 0, { bottom: true });
  // Screen of upright timber fins between the posts, open to walkers below.
  for (let i = 1; i < 7; i++) { const x = x0 + (x1 - x0) * i / 7; addBox(b, x - .045, x + .045, 4.1, 5.1, -.16, .16, jitter(b, wood, .12), 0, { bottom: true }); }
}
for (const z of [-.62, .42]) addBox(b, -6.4, 6.4, B0 + .16, B1, z, z + .2, rust, 0, { bottom: true });
addBox(b, -6.55, 6.55, B1, B1 + .14, -.86, .86, 0x494543, 0, { bottom: true });
for (const s of BOTH) addBox(b, s * 6.3 - .06, s * 6.3 + .06, B0 + .16, B1, -.42, .42, rust, 0, { bottom: true });
for (let i = 0; i <= 32; i++) { const x = -4 + i * 8 / 32; addBox(b, x - .05, x + .05, B0 - .28, B0 + .5, -.4, .4, jitter(b, wood, .12), 0, { bottom: true }); }
addBox(b, -4, 4, B0 + .52, B0 + .56, -.05, .05, 0xf5dfab, GLOW, { bottom: true });
for (const [side, s] of [['front', 1], ['back', -1]]) {
  const f = wallFrame(side, .62);
  bar(b, f, -2.6, 2.6, B0 + .28, B0 + 1.0, 0, .05, 0x3f3732); signText(b, f, '전북대학교', 0, B0 + .4, .5, { d: .062, hex: 0xd9d2bf, gap: .2 });
  for (const k of BOTH) for (let i = 0; i < 3; i++) panel(b, f, k * (3.3 + i * 1) - .02, k * (3.3 + i * 1) + .02, B0 + .16, B1, .012, 0x40352f);
  for (const x of [-4.9, 4.9]) addBox(b, x - .3, x + .3, Y, Y + .07, s * 1.05 - .07, s * 1.05 + .07, 0xf5dfab, GLOW);
}
// Clock tower: brick shaft with stone corners and four dials.
{
  const x = 17, z = -7.4, w = .95, top = 10.6;
  stoneBase(b, x - 1.45, x + 1.45, G, Y + .7, z - 1.45, z + 1.45, { hex: stone, course: .3, block: .7 });
  addBox(b, x - w + .02, x + w - .02, Y + .7, top, z - w + .02, z + w - .02, 0x54342a);
  for (const side of ['front', 'back', 'left', 'right']) {
    const f = wallFrame(side, w, x, z);
    for (let i = 0; i < 33; i++) { const y = Y + .74 + i * .264; for (let j = 0; j < 3; j++) { const u = -.72 + j * .48 + (i % 2 ? .06 : 0); panel(b, f, u + .01, Math.min(.72, u + .47), y, y + .245, 0, jitter(b, 0x7c5b4c, .15)); } }
    for (const k of BOTH) for (let i = 0; i < 17; i++) bar(b, f, k * .84 - .11, k * .84 + .11, Y + .72 + i * .52, Y + 1.22 + i * .52, 0, i % 2 ? .035 : .06, jitter(b, stone, .07));
    bar(b, f, -.16, .16, 3.6, 7.9, 0, .02, 0x3d4a50);
    for (let i = 0; i < 7; i++) bar(b, f, -.2, .2, 3.6 + i * .7, 3.66 + i * .7, 0, .05, stone);
    // Dial, hour marks and hands.
    const cy = 9.65, at = (a, r, d) => f(Math.sin(a) * r, cy + Math.cos(a) * r, d);
    for (let i = 0; i < 24; i++) {
      const p = i / 12 * Math.PI, q = (i + 1) / 12 * Math.PI;
      addTri(b, f(0, cy, .07), at(q, .68, .07), at(p, .68, .07), HUE.paper, GLOW);
      addQuad(b, at(p, .66, .1), at(q, .66, .1), at(q, .78, .1), at(p, .78, .1), 0x4b4038);
      addQuad(b, at(p, .78, .1), at(q, .78, .1), at(q, .78, 0), at(p, .78, 0), 0x3d342e);
    }
    const hand = (a, r0, r1, t, d) => { const n = [Math.cos(a) * t, -Math.sin(a) * t], P = (r, k) => f(Math.sin(a) * r + n[0] * k, cy + Math.cos(a) * r + n[1] * k, d); addQuad(b, P(r1, -1), P(r0, -1), P(r0, 1), P(r1, 1), 0x2b2724); };
    for (let i = 0; i < 12; i++) hand(i / 6 * Math.PI, .52, .62, i % 3 ? .012 : .024, .076);
    hand(5.27, -.08, .34, .03, .084); hand(1.05, -.1, .5, .02, .09);
  }
  addBox(b, x - 1.2, x + 1.2, top, top + .22, z - 1.2, z + 1.2, stone, 0, { bottom: true });
  addBox(b, x - 1.02, x + 1.02, top + .22, top + .62, z - 1.02, z + 1.02, 0x7c5b4c);
  addBox(b, x - 1.3, x + 1.3, top + .62, top + .78, z - 1.3, z + 1.3, stone, 0, { bottom: true });
  const e = top + .78, c = [x, 13.1, z], q = [[-1.22, 1.22], [1.22, 1.22], [1.22, -1.22], [-1.22, -1.22]].map(([p, r]) => [x + p, e, z + r]);
  for (let i = 0; i < 4; i++) addTri(b, q[i], q[(i + 1) % 4], c, jitter(b, 0x4d5a5a, .08));
  addPolyFrustum(b, { cx: x, cz: z, y0: 12.95, y1: 13.5, r0: .06, r1: .025, sides: 6, hex: 0x8f7a4a });
}
// Memorial boulder on a stepped plinth, blank.
{
  const x = 12.7, z = 5;
  stoneBase(b, x - 1.5, x + 1.5, G, Y + .28, z - .95, z + .95, { hex: stone, course: .28, block: .8 });
  stoneBase(b, x - 1.15, x + 1.15, Y + .28, Y + .55, z - .65, z + .65, { hex: dark, course: .28, block: .8 });
  const n = 12, ring = (y, a, c, w) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, k = 1 + .09 * Math.sin(i * 2.7 + w); return [x + Math.cos(t) * a * k, y + .05 * Math.sin(i * 1.9 + w), z + Math.sin(t) * c * k]; });
  const R = [ring(Y + .5, .92, .42, 0), ring(Y + 1.1, 1.0, .46, 1), ring(Y + 1.75, .85, .4, 2), ring(Y + 2.2, .5, .25, 3)];
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) addQuad(b, R[j][(i + 1) % n], R[j][i], R[j + 1][i], R[j + 1][(i + 1) % n], jitter(b, 0x8b867c, .1));
  for (let i = 0; i < n; i++) addTri(b, [x, Y + 2.32, z], R[3][(i + 1) % n], R[3][i], 0x969187);
  bar(b, (u, y, d) => [x + u, y, z + .47 + d], -.5, .5, Y + .95, Y + 1.5, -.1, .04, 0x3f3b38);
}
// Garden beds with steel edging, benches, trees and lamp posts.
const bed = (x0, x1, z0, z1, seed) => {
  addBox(b, x0, x1, G, Y + .42, z0, z1, rust);
  addBox(b, x0 + .08, x1 - .08, Y + .42, Y + .45, z0 + .08, z1 - .08, 0x4c4136);
  const nx = Math.round((x1 - x0) / 1.05), nz = Math.max(1, Math.round((z1 - z0) / 1.05));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (b.rng() < .82)
    addBlob(b, { x: x0 + (i + .5) * (x1 - x0) / nx, y: Y + .6, z: z0 + (j + .5) * (z1 - z0) / nz, rx: .52, ry: .34 + b.rng() * .2, rz: .5, sub: 0, seed: seed + i * 7 + j, ...green });
};
bed(-8.9, -7.4, 3, 6.4, 20); bed(8.6, 14.6, -5.4, -3.4, 60); bed(8.6, 14.6, -9, -7.6, 90); bed(-8.9, -7.4, -9, -3, 120); bed(16, 18.6, 2.6, 7.6, 150);
addKoreanPine(b, { x: 17.3, z: 5, y: Y + .3, scale: .8, seed: 9 });
for (const [x, z] of [[10.2, -1.7], [13.4, -1.7], [9.3, 8.2], [16.6, -1.7]]) {
  for (const s of BOTH) addBox(b, x + s * .75 - .09, x + s * .75 + .09, Y, Y + .4, z - .22, z + .22, dark);
  for (let i = 0; i < 4; i++) addBox(b, x - 1, x + 1, Y + .4, Y + .46, z - .26 + i * .135, z - .15 + i * .135, jitter(b, wood, .1), 0, { bottom: true });
}
for (const s of BOTH) for (const z of [-7.9, 7.9]) {
  const x = s < 0 ? -6.4 : 7.8;
  column(b, x, z, Y, 5.4, .06, { hex: 0x474b4d, foot: 0x474b4d, sides: 8, footH: .3 });
  addPolyFrustum(b, { cx: x, cz: z, y0: 5.4, y1: 5.72, r0: .13, r1: .17, sides: 8, hex: 0xffecc4, bucket: GLOW });
  addPolyFrustum(b, { cx: x, cz: z, y0: 5.72, y1: 5.8, r0: .26, r1: .2, sides: 8, hex: 0x474b4d, capBot: true });
}
for (const z of [-9.1, 9.1]) for (const x of [-3, -1, 1, 3].filter(v => Math.abs(v) > 2)) column(b, x * 1.42, z, Y, Y + .8, .1, { hex: 0x8b8f91, foot: dark, sides: 8, footH: .08 });
// Lay the whole square on the slope, down to the east and up to the road; the
// gate beam and the clock tower stay level.
for (const q of b.buckets) for (let i = 0; i < q.pos.length; i += 3) {
  const [x, y, z] = [q.pos[i], q.pos[i + 1], q.pos[i + 2]], gate = Math.abs(x) < 9.1 && Math.abs(z) < 1.3, tower = x > 15.4 && z < -5.7 && y > Y + .02;
  if (y > .02) q.pos[i + 1] += .9 + (tower ? -1.28 : (-.066 * x + .022 * z) * (gate ? Math.max(0, Math.min(1, (4 - y) / 2)) : 1));
}
await finishModel(b, id, { fine: 1 });
