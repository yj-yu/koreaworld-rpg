// Halla Library, Onam-ro 221, Jeju. The building tiles hold an outline of about
// 67 x 34 m beside the bus stop named after the library; the walls follow it,
// with the 7 m recess of the north side read as the entrance. A visitor page
// gives a basement and three floors. Heights, materials, window pattern, canopy,
// roof lights and forecourt are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, paving, shade, startModel } from './lib/honam-kit.mjs';
import { lavaFace, lavaWall, runFrame } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2008, [.62, .5, .3]), id = 'lib-jeju-halla', G = 3.5; // ground-floor level
const stone = 0xb3aea2, pale = 0xc6c1b4, lava = 0x62605d, glass = 0x415a66, frame = 0x4b5156, wood = 0x8a6646, slab = 0xa19d93, roof = 0x77766f;

// Wall with real openings: stone panels between them, deep reveals, framed glass.
function wall(f, U0, U1, Y0, Y1, holes = [], { hex = stone, w = 3, h = 1.7, deep = .35 } = {}) {
  const ys = [...new Set([Y0, Y1, ...holes.flatMap(o => [o.y0, o.y1])])].sort((a, c) => a - c);
  for (let j = 1; j < ys.length; j++) {
    const [a, c] = [ys[j - 1], ys[j]], cut = holes.filter(o => o.y0 < c - .01 && o.y1 > a + .01).sort((p, q) => p.u0 - q.u0), n = Math.max(1, Math.round((c - a) / h));
    let u = U0;
    for (const o of [...cut, { u0: U1, u1: U1 }]) {
      if (o.u0 - u > .02) {
        panel(b, f, u, o.u0, a, c, -.03, shade(hex, .5));
        const m = Math.max(1, Math.round((o.u0 - u) / w)), s = (o.u0 - u) / m, r = (c - a) / n;
        for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) panel(b, f, u + i * s + .01, u + (i + 1) * s - .01, a + k * r + .01, a + (k + 1) * r - .01, 0, jitter(b, hex, .045));
      }
      u = Math.max(u, o.u1);
    }
  }
  for (const o of holes) {
    const { u0, u1, y0, y1, cols = 1, rows = 1, lit = .45 } = o, d = -(o.deep ?? deep), q = shade(hex, .8);
    addQuad(b, f(u0, y0, 0), f(u0, y0, d), f(u0, y1, d), f(u0, y1, 0), q); addQuad(b, f(u1, y0, d), f(u1, y0, 0), f(u1, y1, 0), f(u1, y1, d), q);
    addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), shade(hex, .6)); addQuad(b, f(u0, y0, 0), f(u1, y0, 0), f(u1, y0, d), f(u0, y0, d), shade(hex, 1.1));
    const s = (u1 - u0) / cols, r = (y1 - y0) / rows;
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) { const on = b.rng() < lit; panel(b, f, u0 + i * s, u0 + (i + 1) * s, y0 + k * r, y0 + (k + 1) * r, d, on ? shade(0x647f88, .72 + b.rng() * .3) : jitter(b, glass, .2), on ? GLOW : 0); }
    for (let i = 0; i <= cols; i++) { const x = Math.min(u1 - .06, Math.max(u0, u0 + i * s - .03)); bar(b, f, x + .004, x + .06, y0 + .004, y1 - .004, d, d + .1, frame); }
    for (let k = 0; k <= rows; k++) { const y = Math.min(y1 - .06, Math.max(y0, y0 + k * r - .03)); bar(b, f, u0 + .004, u1 - .004, y + .004, y + .056, d, d + .08, frame); }
  }
}
const poly = (pts, y, hex) => { // flat roof, cut into strips along x (outline is convex enough per strip)
  const xs = [...new Set(pts.map(p => p[0]))].sort((a, c) => a - c);
  for (let i = 1; i < xs.length; i++) {
    const [x0, x1] = [xs[i - 1], xs[i]], m = (x0 + x1) / 2, z = [];
    pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length]; if ((p[0] - m) * (q[0] - m) < 0) { const at = x => p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); z.push([at(x0), at(x1), at(m)]); } });
    z.sort((a, c) => a[2] - c[2]);
    for (let k = 0; k + 1 < z.length; k += 2) addQuad(b, [x0, y, z[k + 1][0]], [x1, y, z[k + 1][1]], [x1, y, z[k][1]], [x0, y, z[k][0]], hex);
  }
};
// Clipped shrub from separate faces, so it drops out of the far view.
const bush = (x, y, z, r, h, hex) => { const p = Array.from({ length: 4 }, () => Array.from({ length: 10 }, () => .92 + b.rng() * .16)), q = (i, j) => { const a = i / 10 * 6.28319, t = -.5 + j * .5, m = j > 3 ? 1 : p[j][i % 10], c = Math.cos(Math.min(1.5, t)); return [x + Math.cos(a) * c * r * m, y + Math.sin(Math.min(1.5, t)) * h * m, z + Math.sin(a) * c * r * m]; };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) { const v = [q(i + 1, j), q(i, j), q(i, j + 1), q(i + 1, j + 1)].map((w, k) => [w[0] + (k % 3 ? .002 : -.002), w[1] + (k > 1 ? -.002 : .002), w[2]]); addQuad(b, ...v, jitter(b, hex, .1)); } };
const main = [[-17, 12], [.8, 12], [.8, 10.2], [7.8, 10.2], [7.8, 12], [33.1, 12], [33.1, -7.7], [23.7, -7.7], [23.7, -20.3], [-17.2, -21.2]];
const wing = [[-33.4, -2.5], [-17.1, -2.5], [-17.1, -21.2], [-33.8, -21.7]];
const F1 = G + 4.6, F2 = F1 + 4.4, F3 = F2 + 4.4, top = F3 + 1, W = F2 + .9;
const run = (P, i) => { const { l, f } = runFrame(P[i], P[(i + 1) % P.length]); return [l, f]; };
// Slots of uneven width, like book spines on a shelf.
const spines = (a, e, y0, y1, seed) => { const o = []; let u = a, k = seed; while (u < e - 1) { const w = [.55, .9, .55, 1.4, .7][k % 5], s = (k * 7 % 4) * .55; o.push({ u0: u, u1: u + w, y0: y0 + s * .5, y1: y1 - (k * 3 % 3) * .6, lit: .5 }); u += w + [.75, .6, 1.15, .7][k % 4]; k++; } return o; };
const strip = (a, e, y0, y1, step = 1.6, more = {}) => ({ u0: a, u1: e, y0, y1, cols: Math.round((e - a) / step), ...more });

main.forEach((p, i) => {
  const [l, f] = run(main, i);
  if (i === 0) { // left front: basalt ground floor, large reading-room window above
    for (const [a, e] of [[0, 1.6], [7, 8.6], [14, 17.8]]) lavaFace(b, f, a, e, G - 1.2, F1, 0, { course: .42, size: .8, hex: lava });
    wall(f, 1.6, 14, G, F1, [strip(1.6, 7, G + .5, F1 - .5, 1.35), strip(8.6, 14, G + .5, F1 - .5, 1.35)], { hex: lava, deep: .5 });
    lavaFace(b, f, 0, l, G - 1.6, G, .01, { course: .4, size: .8, hex: lava });
    wall(f, 0, l, F1, top, [strip(1.2, 16.6, F1 + .9, F3 - .7, 1.4, { rows: 3, deep: .7, lit: .5 })], { hex: pale });
    bar(b, f, 1.2, 16.6, F2 - .3, F2 + .15, -.7, -.1, pale);
    for (let u = 1.9; u < 16.4; u += .7) bar(b, f, u - .05, u + .05, F1 + .9, F3 - .7, -.45, .06, wood);
  } else if (i === 2) { // entrance hall
    wall(f, 0, l, G, top - .4, [{ u0: .15, u1: l - .15, y0: G + .02, y1: G + 3, cols: 5, lit: .7, deep: .5 }, { u0: .15, u1: l - .15, y0: G + 3.3, y1: F3, cols: 5, rows: 6, lit: .55, deep: .5 }], { hex: frame });
    for (const u of [2.85, 4.15]) for (const k of BOTH) bar(b, f, u + k * .15 - .02, u + k * .15 + .02, G + .8, G + 1.7, -.42, -.34, 0x9da3a4);
  } else if (i === 4) { // right front: open shelves of glass below, spine slots above
    lavaFace(b, f, 0, l, G - 2, G, .01, { course: .4, size: .8, hex: lava });
    wall(f, 0, l, G, F1, [strip(.7, 8.3, G + .3, F1 - .6, 1.5, { lit: .6, rows: 2 }), strip(9.1, 16.7, G + .3, F1 - .6, 1.5, { lit: .6, rows: 2 }), strip(17.5, 24.6, G + .3, F1 - .6, 1.42, { lit: .6, rows: 2 })], { hex: lava, deep: .6 });
    wall(f, 0, l, F1, top, [...spines(1.4, 24.2, F1 + .7, F2 - .35, 1), ...spines(1.1, 24.2, F2 + .65, F3 - .4, 6)]);
  } else if (i === 5 || i === 7) {
    lavaFace(b, f, 0, l, i === 5 ? G - 3 : G - 3.4, F1, 0, { course: .8, size: 1.9, hex: lava });
    if (i === 5) for (const u of [3, 8.4, 13.8]) { panel(b, f, u, u + 3.6, G + .9, G + 3.5, .02, jitter(b, glass, .15), GLOW); for (let k = 0; k < 4; k++) bar(b, f, u + k * 1.18, u + k * 1.18 + .06, G + .9, G + 3.5, .02, .1, frame); bar(b, f, u - .1, u + 3.7, G + 3.5, G + 3.62, 0, .3, slab); bar(b, f, u - .1, u + 3.7, G + .78, G + .9, 0, .12, slab); }
    wall(f, 0, l, F1, top, [strip(1.5, l - 1.5, F1 + 1, F1 + 3.2, 1.7), strip(1.5, l - 1.5, F2 + 1, F2 + 3.2, 1.7)]);
  } else if (i === 8) { // garden side: long glazed reading rooms with sun shades
    lavaFace(b, f, 0, l, G - 3.4, G, .01, { course: .8, size: 1.9, hex: lava });
    wall(f, 0, l, G, top, [[G + .4, F1 - .6], [F1 + .5, F2 - .6], [F2 + .5, F3 - .6]].flatMap(([y0, y1], k) => [0, 1, 2, 3].map(c => strip(.8 + c * 10.1, 9.6 + c * 10.1, y0, y1, 1.75))), { hex: pale, h: 2.2, w: 5 });
    for (const y of [F1 - .55, F2 - .55, F3 - .55]) { bar(b, f, .5, l - .5, y, y + .12, 0, 1.1, slab); for (const d of [.45, .8]) bar(b, f, .5, l - .5, y - .5, y - .38, d, d + .06, wood); }
  } else if (i === 9) { // above and beside the wing
    lavaFace(b, f, 18.7, l, G - 1, F1, 0, { course: .7, size: 1.7, hex: lava });
    wall(f, 0, l, F1, top, [strip(20.5, 31.5, F1 + 1, F1 + 3.2, 1.6), strip(3, 17, F2 + 1.4, F2 + 3.2, 1.6), strip(20.5, 31.5, F2 + 1, F2 + 3.2, 1.6)]);
  } else wall(f, 0, l, G - 3, top, i === 6 ? [strip(1.2, 8.2, F1 + 1, F1 + 3.2)] : []);
  // Parapet coping and its inner face.
  bar(b, f, -.05, l + .05, top, top + .14, -.45, .08, slab); addQuad(b, f(l, F3 + .2, -.4), f(0, F3 + .2, -.4), f(0, top, -.4), f(l, top, -.4), shade(stone, .8));
});
poly(main, F3 + .25, roof);
wing.forEach((p, i) => { // children's wing, two floors, timber fins
  if (i === 1) return; const [l, f] = run(wing, i);
  lavaFace(b, f, 0, l, G - 3.4, G + (i === 0 ? 0 : 1), 0, { course: .7, size: 1.7, hex: lava });
  const y = i === 0 ? G : G + 1;
  wall(f, 0, l, y, W, i === 0 ? [strip(1, 15.3, G + .3, F1 - .6, 1.6, { rows: 2, lit: .6 }), strip(1, 15.3, F1 + .5, F2 - .5, 1.6, { lit: .6 })] : [strip(1.4, l - 1.4, G + 1.2, F1 - .7, 1.7), strip(1.4, l - 1.4, F1 + .8, F2 - .6, 1.7)], { hex: pale });
  if (i === 0) for (let u = 1.3; u < 15.3; u += .56) bar(b, f, u - .045, u + .045, F1 + .1, F2 + .1, .12, .3, b.rng() < .3 ? 0x6f7c60 : wood);
  if (i === 0) for (const y of [F1 + .25, F2 - .3]) bar(b, f, .9, 15.4, y, y + .08, 0, .13, frame);
  bar(b, f, -.05, l + .05, W, W + .14, -.4, .1, slab); addQuad(b, f(l, F2 + .2, -.36), f(0, F2 + .2, -.36), f(0, W, -.36), f(l, W, -.36), shade(stone, .8));
});
poly(wing, F2 + .2, roof);

// Roof: long north light over the stacks, plant screen, hatch.
{ const x0 = -8, x1 = 18, z0 = -8, z1 = -2, y = F3 + .2; addBox(b, x0, x1, y, y + .5, z0, z1, slab);
  const n = 13; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n; addQuad(b, [a + .06, y + .5, z1], [c - .06, y + .5, z1], [c - .06, y + 2.1, z1 - 1.6], [a + .06, y + 2.1, z1 - 1.6], jitter(b, 0x52707c, .15), i % 3 ? 0 : GLOW); }
  addQuad(b, [x0, y + .48, z1 - .03], [x1, y + .48, z1 - .03], [x1, y + 2.08, z1 - 1.63], [x0, y + 2.08, z1 - 1.63], frame);
  addQuad(b, [x1, y + .5, z0], [x0, y + .5, z0], [x0, y + 2.1, z1 - 1.6], [x1, y + 2.1, z1 - 1.6], 0x868a88);
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const q = [[x, y + .5, z1], [x, y + .5, z0], [x, y + 2.1, z1 - 1.6]]; if (s < 0) q.reverse(); addQuad(b, ...q, q[2], pale); }
  for (const [x, z, w, d, h] of [[-13, -15, 5, 3.4, 1.5], [-6, -15.4, 3, 2.6, 1.2], [4, -15, 6, 3.2, 1.6], [26, -2, 4, 3, 1.3]]) { addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, 0x8f9392); for (const k of BOTH) addPolyFrustum(b, { cx: x + k * w * .24, cz: z, y0: y + h, y1: y + h + .18, r0: w * .16, r1: w * .16, sides: 10, hex: 0x5f6466 }); }
}
// Entrance canopy, sign and forecourt.
addBox(b, -.6, 11.4, G + 3.75, G + 4.15, 9.8, 17.2, pale); addBox(b, -.4, 11.2, G + 3.7, G + 3.76, 10, 17, 0x7a5d43);
for (const x of [.5, 10.3]) addBox(b, x - .22, x + .22, G - .5, G + 3.75, 15.6, 16.05, 0x6b6c6b);
for (const x of [2.5, 5.4, 8.3]) panel(b, (u, y, d) => [x + u, G + 3.69 + d, 13.5 + y], -.25, .25, -1.5, 1.5, 0, 0xd8c9a2, GLOW);
signText(b, (u, y, d) => [5.4 + u, y, 17.2 + d], '한라도서관', 0, G + 4.3, 1.15, { d: .05, hex: 0xe4e0d4, w: .14 });
for (const x of [2.7, 5.4, 8.1]) addBox(b, x - 2.4, x + 2.4, G + 4.15, G + 4.27, 17.05, 17.18, 0x4b5156);
paving(b, -4, 15, 12.05, 21, G, { size: 1.5, hex: 0x99958b });
for (const [x0, x1, z0, z1] of [[-4, 15, 11.9, 21]]) addBox(b, x0, x1, 0, G - .02, z0, z1, 0x7f7c74);
for (let i = 0; i < 7; i++) addBox(b, -4, 15, .3, G - .16 * (i + 1), 21 + i * .36, 21.36 + i * .36, i % 2 ? 0x9b968b : 0xa8a398);
for (const x of [0, 5.5, 11]) handrail(b, [[x, G, 21], [x, G - 1.12, 23.52]], { h: .95, step: 1.3 });
{ // ramp along the left side
  addQuad(b, [-15, G - 1.05, 19], [-4, G, 19], [-4, G, 17], [-15, G - 1.05, 17], 0x8f8b82); addQuad(b, [-15, .2, 19], [-4, .2, 19], [-4, G, 19], [-15, G - 1.05, 19], 0x7f7c74); addQuad(b, [-4, .2, 17], [-15, .2, 17], [-15, G - 1.05, 17], [-4, G, 17], 0x7f7c74);
  for (const z of [17.1, 18.9]) handrail(b, [[-15, G - 1.05, z], [-4, G, z]], { h: .9, step: 1.8, rails: 2 }); }
const beds = [[-16.5, -5, 12.5, 15.6], [16, 32.5, 12.6, 15.5]];
for (const [x0, x1, z0, z1] of beds) { const y = G - (x0 > 0 ? .1 : .55); lavaWall(b, [[x0, z0], [x0, z1], [x1, z1], [x1, z0]].reverse(), 1.2, y - 1.2 + .3, { t: .35, size: .7, course: .5 }); addBox(b, x0 + .15, x1 - .15, .6, y + .15, z0, z1 - .15, 0x5d5142);
  for (let x = x0 + 1; x < x1 - .6; x += 1.45) bush(x, y + .4, (z0 + z1) / 2 + (b.rng() - .5) * .8, .85 + b.rng() * .2, .6 + b.rng() * .15, b.rng() < .5 ? 0x4b5a3b : 0x586343); }
// Benches, book return, lamps.
for (const x of [-2.4, 13.4]) for (const z of [15, 18.6]) { addBox(b, x - .24, x + .24, G + .38, G + .46, z - .9, z + .9, wood); for (const k of BOTH) addBox(b, x - .2, x + .2, G, G + .38, z + k * .65 - .06, z + k * .65 + .06, 0x5b5b59); }
addBox(b, .9, 1.7, G, G + 1.35, 12.6, 13.3, 0x47606a); panel(b, (u, y, d) => [1.3 + u, y, 13.3 + d], -.28, .28, G + .95, G + 1.1, .01, 0x23282b);
for (const x of [-3.6, 14.6]) { addStrut(b, [x, G - .1, 20.6], [x, G + 3.6, 20.6], .06, 0x54585a); addBox(b, x - .16, x + .16, G + 3.6, G + 3.95, 20.44, 20.76, 0xd9cba6, GLOW); addBox(b, x - .2, x + .2, G + 3.95, G + 4.02, 20.4, 20.8, 0x54585a); }
await finishModel(b, id, { quantum: .002, fine: 1 });
