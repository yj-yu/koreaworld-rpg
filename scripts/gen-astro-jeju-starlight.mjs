// Jeju Starlight World Park (제주별빛누리공원), Seondolmokdong-gil 60, Jeju. The
// building tiles hold one crescent of 104 x 36 m (2,150 m2) by the bus stop
// named after the park. A visitor page gives a basement and three floors,
// 4,329 m2, a planetarium with a hemispherical screen on the second floor, a main
// observing room with a 600 mm reflector and an auxiliary one on the third, and
// a plaza with planets and a sundial. Which part of the outline holds which dome,
// the facade, heights and plaza layout are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { lavaFace, runFrame } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2009, [.5, .52, .5]), id = 'astro-jeju-starlight', G = 4.6; // plaza and entrance floor
const stone = 0xb9bcbb, metal = 0xa9b0b3, lava = 0x62605d, glass = 0x3d5866, frame = 0x4a5257, slab = 0xc3c6c4, roof = 0x7a7c7a, dome = 0xb4babd;

// Wall with real openings: stone panels between them, deep reveals, framed glass.
function wall(f, U0, U1, Y0, Y1, holes = [], { hex = stone, w = 2.4, h = 1.5, deep = .35 } = {}) {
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
// Inner curve of the crescent, eased through the mapped corners.
const arc = Array.from({ length: 11 }, (_, i) => { const t = i / 10, x = -47.3 + 70 * t; return [x, 15.2 + (8.4 - 15.2) * t - 16.5 * t * (1 - t) * 1.0]; });
const P = [[-54.9, 8.3], ...arc, [22.7, -8], [47.8, -8.6], [15.9, -15.1], [-26.3, -14.9], [-27.2, -.3], [-49.4, -1.7]];
const F1 = G + 4.6, F2 = F1 + 4.4, top = F2 + 1.1, n = P.length;
const run = i => { const { l, f } = runFrame(P[i], P[(i + 1) % n]); return [l, f]; };
P.forEach((p, i) => {
  if (i === 11 || i === 12) return; const [l, f] = run(i), front = i >= 1 && i <= 10, door = i === 5 || i === 6;
  lavaFace(b, f, 0, l, front ? G - 1.6 : 0, front ? G + .02 : G + .6, 0, front ? { course: .7, size: 1.5, hex: lava } : { course: 1.5, size: 3.4, hex: lava });
  const y = front ? G : G + .6, H = [];
  if (door) H.push({ u0: .12, u1: l - .12, y0: G + .02, y1: G + 2.9, cols: 4, lit: .8, deep: .6 }, { u0: .12, u1: l - .12, y0: G + 3.15, y1: F2 - .3, cols: 4, rows: 4, lit: .6, deep: .6 });
  else if (front) H.push({ u0: .25, u1: l - .25, y0: G + .45, y1: F1 - .75, cols: 3, lit: .45, deep: .5 }, { u0: 0, u1: l, y0: F1 + 1.1, y1: F1 + 3.1, cols: 3, lit: .5 });
  else if (l > 8) { const m = Math.round(l / 7.5); for (let k = 0; k < m; k++) for (const [a, c] of [[G + 1.6, F1 - 1], [F1 + 1.1, F1 + 3.1]]) H.push({ u0: l * k / m + .6, u1: l * (k + 1) / m - .6, y0: a, y1: c, cols: 3, lit: .3 }); }
  wall(f, 0, l, y, top, H, { hex: front ? stone : metal, w: 4.5, h: 2.3 });
  bar(b, f, -.03, l + .03, F1 + .1, F1 + .42, 0, front ? .7 : .12, slab); // floor lines draw the curve
  bar(b, f, -.05, l + .05, top - .1, top + .2, -.5, front ? 1.1 : .25, slab);
  addQuad(b, f(l, F2 + .2, -.45), f(0, F2 + .2, -.45), f(0, top, -.45), f(l, top, -.45), shade(stone, .75));
  if (front && !door) for (const u of [l / 3, l * 2 / 3]) bar(b, f, u - .04, u + .04, F1 + .42, top - .1, .55, .72, metal);
});
poly(P, F2 + .25, roof);
addBox(b, 22.6, 46, G, F2 + .24, -8.2, 5, roof); addBox(b, 40, 47.75, 0, top - .02, -8.5, 1.5, metal); // link behind the planetarium drum

const ring = (cx, cz, r, k, a0 = 0) => Array.from({ length: k + 1 }, (_, i) => { const a = a0 - i / k * Math.PI * 2; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
// Panelled hemisphere with raised ribs; slit: shutter of an observing dome.
function cupola(cx, cz, y, r, { seg = 28, rows = 8, hex = dome, slit = null, squash = 1 } = {}) {
  const at = (a, t, k = 0) => { const q = t * Math.PI / 2; return [cx + Math.cos(a) * Math.cos(q) * (r + k), y + Math.sin(q) * (r + k) * squash, cz + Math.sin(a) * Math.cos(q) * (r + k)]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = i / seg * 6.28319, c = (i + 1) / seg * 6.28319, s = j / rows, t = (j + 1) / rows; addQuad(b, at(c, s), at(a, s), at(a, t), at(c, t), jitter(b, hex, .05)); }
  for (let i = 0; i < seg; i += 2) for (let j = 0; j < rows - 1; j++) { const a = i / seg * 6.28319, w = .028, s = j / rows, t = (j + 1) / rows; addQuad(b, at(a + w * .6, s, .05), at(a - w * .6, s, .05), at(a - w * .6, t, .05), at(a + w * .6, t, .05), shade(hex, .72)); }
  if (slit !== null) { const ux = Math.cos(slit), uz = Math.sin(slit), w = r * .24, g = (t, s, k) => { const q = t * Math.PI / 2, d = Math.cos(q) * (r + k); return [cx + ux * d - uz * s, y + Math.sin(q) * (r + k) * squash, cz + uz * d + ux * s]; };
    for (let j = 0; j < 9; j++) { const s = .04 + j * .125, t = s + .125; addQuad(b, g(s, w, .16), g(s, -w, .16), g(t, -w, .16), g(t, w, .16), shade(hex, 1.12));
      for (const k of BOTH) { const q = [g(s, k * w, 0), g(s, k * w, .24), g(t, k * w, .24), g(t, k * w, 0)]; addQuad(b, ...q, shade(hex, .55)); addQuad(b, ...q.reverse(), shade(hex, .55)); addQuad(b, g(s, k * w + .09, .24), g(s, k * w - .09, .24), g(t, k * w - .09, .24), g(t, k * w + .09, .24), shade(hex, .6)); }
      addQuad(b, g(s, .03, .175), g(s, -.03, .175), g(t, -.03, .175), g(t, .03, .175), 0x4a5054); } }
}
function drum(cx, cz, r, y0, y1, k, fn) { const R = ring(cx, cz, r, k, Math.PI / 2 + Math.PI / k); for (let i = 0; i < k; i++) { const { l, f } = runFrame(R[i], R[i + 1]); fn(l, f, i); } }

// Planetarium: a drum on basalt with a wide silver hemisphere.
const px = 34.6, pz = 5.2, pr = 12.2;
drum(px, pz, pr, 0, 0, 28, (l, f, i) => {
  lavaFace(b, f, 0, l, 0, F1 - .4, 0, { course: .95, size: 2.4, hex: lava });
  wall(f, 0, l, F1 - .4, F2 + .8, i % 2 ? [{ u0: l / 2 - .28, u1: l / 2 + .28, y0: F1 + .7 + (i * 5 % 3) * .5, y1: F1 + 2.6 + (i * 3 % 4) * .4, lit: 1 }] : [], { hex: metal, w: 3, h: 1.7 });
  bar(b, f, -.04, l + .04, F1 - .55, F1 - .3, 0, .35, slab); bar(b, f, -.06, l + .06, F2 + .7, F2 + 1.05, -.6, .55, slab);
});
addPolyFrustum(b, { cx: px, cz: pz, y0: F2 + .6, y1: F2 + .9, r0: pr - .3, r1: pr - .3, sides: 28, hex: roof });
drum(px, pz, 9.3, 0, 0, 28, (l, f) => panel(b, f, 0, l, F2 + .8, F2 + 1.9, 0, 0x6d777c)); drum(px, pz, 9.4, 0, 0, 28, (l, f) => bar(b, f, -.03, l + .03, F2 + 1.75, F2 + 2, -.4, .12, slab));
cupola(px, pz, F2 + 1.9, 9.1, { rows: 7, squash: .84 });
// Observing floor: long glazed room, sliding-roof room and two domes.
const O = [[-16, 1.5], [12, 1.5], [12, -11.5], [-16, -11.5]], T3 = F2 + 4;
O.forEach((p, i) => { const { l, f } = runFrame(p, O[(i + 1) % 4]); wall(f, 0, l, F2 + .2, T3, i % 2 ? [{ u0: 2, u1: l - 2, y0: F2 + 1.4, y1: F2 + 3, cols: 5 }] : [{ u0: 1, u1: l - 1, y0: F2 + .6, y1: T3 - .7, cols: 11, lit: .3 }], { hex: stone }); bar(b, f, -.1, l + .1, T3, T3 + .28, -.4, i === 0 ? 1.4 : .3, slab); });
addBox(b, -16, 12, T3 - .1, T3 + .12, -11.5, 1.5, roof);
drum(4.6, -5, 4.5, 0, 0, 20, (l, f) => { panel(b, f, 0, l, T3 + .1, T3 + 2.1, 0, jitter(b, metal, .05)); bar(b, f, -.02, l + .02, T3 + 1.9, T3 + 2.15, -.3, .16, 0x5e666a); });
cupola(4.6, -5, T3 + 2.1, 4.45, { seg: 20, rows: 6, slit: 1.15 });
drum(-7.6, -6.4, 2.7, 0, 0, 16, (l, f) => { panel(b, f, 0, l, T3 + .1, T3 + 1.5, 0, jitter(b, metal, .05)); bar(b, f, -.02, l + .02, T3 + 1.32, T3 + 1.55, -.25, .13, 0x5e666a); });
cupola(-7.6, -6.4, T3 + 1.5, 2.65, { seg: 16, rows: 5, slit: 2.1 });
handrail(b, [[-15.8, T3 + .2, 1.6], [11.8, T3 + .2, 1.6]], { step: 2.3 });
handrail(b, [[-44, F2 + .25, 7.5], [-30, F2 + .25, 5], [-17, F2 + .25, 4.2]], { step: 2.6 });
// Roll-off roof room on the west wing: rails and a ribbed cover.
{ const x0 = -40, x1 = -30, z0 = -.5, z1 = 6, y = F2 + .25; addBox(b, x0, x1, y, y + 2.2, z0, z1, stone); addBox(b, x0 - .3, x1 + .3, y + 2.3, y + 2.75, z0 - .3, z1 + .3, metal); for (let x = x0; x <= x1; x += 1) addBox(b, x - .05, x + .05, y + 2.75, y + 2.86, z0 - .3, z1 + .3, 0x7d8588); for (const z of [z0, z1 - .15]) { addBox(b, x1, x1 + 9, y + 2, y + 2.2, z, z + .15, 0x5e666a); for (const x of [x1 + 4.5, x1 + 8.8]) addBox(b, x - .08, x + .08, y, y + 2, z, z + .15, 0x5e666a); } panel(b, (u, v, d) => [x0 + 5 + u, v, z1 + d], -3.4, -2.4, y, y + 2.05, .02, 0x596167); }
// Entrance canopy and name.
const cx = -9.5, cz = 9.2; { const f = (u, y, d = 0) => [cx + u, y, cz + 5 + d];
  for (let i = 0; i < 12; i++) { const u = -8 + i * 16 / 12, v = u + 16 / 12, e = x => 5 - 1.5 * (x / 8) ** 2; const q = (x, z, y) => [cx + x, y, z]; const a = cz + e(u), c = cz + e(v);
    addQuad(b, q(u, a, G + 4.1), q(v, c, G + 4.1), q(v, 5.6, G + 4.1), q(u, 5.6, G + 4.1), slab); addQuad(b, q(u, 5.6, G + 3.68), q(v, 5.6, G + 3.68), q(v, c, G + 3.68), q(u, a, G + 3.68), 0x8b9092); addQuad(b, q(u, a, G + 3.68), q(v, c, G + 3.68), q(v, c, G + 4.1), q(u, a, G + 4.1), metal); }
  for (const u of [-7.4, 7.4]) { const z = cz + 3.1; addQuad(b, [cx + u, G + 3.68, 5.6], [cx + u, G + 3.68, z + .6], [cx + u, G + 4.1, z + .6], [cx + u, G + 4.1, 5.6], metal); addPolyFrustum(b, { cx: cx + u * .9, cz: z, y0: G - .4, y1: G + 3.7, r0: .2, r1: .2, sides: 10, hex: 0x8d9599 }); }
  for (const u of [-4.5, 0, 4.5]) panel(b, (x, y, d) => [cx + u + x, G + 3.66 + d, cz + 2 - y], .4, -.4, -.4, .4, 0, 0xd8cfae, GLOW);
  signText(b, (u, y, d) => [cx + u, y, cz + 4.2 + d], '제주별빛누리공원', 0, G + 4.2, 1.15, { d: .05, hex: 0xe6e8e4, w: .14 }); addBox(b, cx - 5.4, cx + 5.4, G + 4.1, G + 4.22, cz + 4.1, cz + 4.2, 0x5e666a); }
// Solar-system plaza: round paving, orbit rings, planets on posts, sundial.
const sx = -10, sz = 25.5, disc = (r0, r1, y, hex, k = 48) => { for (let i = 0; i < k; i++) { const a = i / k * 6.28319, c = (i + 1) / k * 6.28319, q = (r, t) => [sx + Math.cos(t) * r, y, sz + Math.sin(t) * r]; addQuad(b, q(r1, c), q(r1, a), q(r0, a), q(r0, c), typeof hex === 'function' ? hex(i) : hex); } };
addPolyFrustum(b, { cx: sx, cz: sz, y0: G - 3, y1: G - .02, r0: 13, r1: 13, sides: 32, hex: 0x6d6b66 });
{ const e = (r, k, y) => [sx + Math.cos(Math.PI * (k / 12 * .84 + .08)) * r, y, sz + Math.sin(Math.PI * (k / 12 * .84 + .08)) * r]; for (let k = 0; k < 12; k++) { const p = e(13.05, k + 1, 0), q = e(13.05, k, 0), { l, f } = runFrame([p[0], p[2]], [q[0], q[2]]); lavaFace(b, f, 0, l, G - 3, G - .12, 0, { course: .48, size: 1, hex: lava }); bar(b, f, -.03, l + .03, G - .14, G + .06, -.4, .1, 0xa5a196); }
  handrail(b, Array.from({ length: 13 }, (_, k) => e(12.8, k, G)), { h: 1.05, step: 2.9, rails: 2 }); }
for (let r = 0; r < 13; r += 2.6) disc(r + .01, r + 2.45, G, i => shade(i % 2 ? 0x96938b : 0x8b8982, 1 + ((i * 7) % 5 - 2) * .025), r < 3 ? 16 : 32);
for (const r of [5.1, 7.7, 10.3]) disc(r - .02, r + .13, G + .015, 0x4a5a63, 32);
addBox(b, -26, 6, G - 2.6, G - .03, 5, 17, 0x6d6b66); for (let i = 0; i < 16; i++) for (let k = 0; k < 6; k++) { const x = -26 + i * 2, z = 5 + k * 2; addQuad(b, [x + .02, G - .01, z + 1.98], [x + 1.98, G - .01, z + 1.98], [x + 1.98, G - .01, z + .02], [x + .02, G - .01, z + .02], jitter(b, 0x918e86, .05)); }
const ball = (x, y, z, r, hex, bucket = 0, k = 12) => { for (let j = 0; j < k / 2; j++) for (let i = 0; i < k; i++) { const q = (i, j) => { const a = i / k * 6.28319, t = (j / (k / 2) - .5) * Math.PI; return [x + Math.cos(a) * Math.cos(t) * r, y + Math.sin(t) * r, z + Math.sin(a) * Math.cos(t) * r]; }; const v = [q(i + 1, j), q(i, j), q(i, j + 1), q(i + 1, j + 1)].map((w, m) => [w[0] + (m % 3 ? .002 : -.002), w[1] + (m > 1 ? -.002 : .002), w[2]]); addQuad(b, ...v, typeof hex === 'function' ? hex(j, i) : hex, bucket); } };
ball(sx, G + 1.5, sz, 1.45, 0xc98a3c, GLOW, 16); addPolyFrustum(b, { cx: sx, cz: sz, y0: G, y1: G + .5, r0: 1.5, r1: 1.1, sides: 20, hex: lava });
[[5.1, .5, .26, 0x8d857b], [5.1, 3.4, .38, 0xb59a68], [7.7, 1.6, .42, 0x47708a], [7.7, 4.4, .34, 0x9a5238], [10.3, 2.5, .95, j => j % 2 ? 0xb08d6a : 0x9b7450], [10.3, 5.5, .8, 0xb5a077], [10.3, .2, .55, 0x7fa3a8], [10.3, 3.9, .52, 0x4a6391]].forEach(([r, a, s, hex], i) => {
  const x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r, y = G + 1.5 + s; addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .35, r0: .42, r1: .36, sides: 10, hex: lava }); addStrut(b, [x, G + .3, z], [x, y, z], .055, 0x8d9599); ball(x, y, z, s, hex);
  addQuad(b, [x - .24, G + .85, z + .16], [x + .24, G + .85, z + .16], [x + .24, G + 1.15, z + .04], [x - .24, G + 1.15, z + .04], 0x39444a);
  if (i === 5) for (let k = 0; k < 24; k++) { const q = (r, k) => { const t = k / 24 * 6.28319; return [x + Math.cos(t) * r, y + Math.sin(t) * r * .3, z + Math.sin(t) * r]; }, e = [q(1.7, k + 1), q(1.7, k), q(1.1, k), q(1.1, k + 1)]; addQuad(b, ...e, 0xa08f70); addQuad(b, ...e.reverse(), 0xa08f70); } });
{ const x = 11, z = 21; addPolyFrustum(b, { cx: x, cz: z, y0: G - 3, y1: G, r0: 3, r1: 3, sides: 24, hex: 0x827f78 }); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .7, r0: 1.5, r1: 1.4, sides: 24, hex: lava }); addPolyFrustum(b, { cx: x, cz: z, y0: G + .7, y1: G + .82, r0: 1.6, r1: 1.6, sides: 24, hex: 0xb2ada0 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI, c = Math.cos(a), s = Math.sin(a), q = (r, w) => [x + c * r - s * w, G + .835, z + s * r + c * w]; addQuad(b, q(1.5, .025), q(1.5, -.025), q(1.1, -.025), q(1.1, .025), 0x35393b); }
  for (const s of BOTH) { const q = [[x + s * .03, G + .82, z + .9], [x + s * .03, G + .82, z - .8], [x + s * .03, G + 1.9, z - .8]]; if (s < 0) q.reverse(); addQuad(b, ...q, q[2], 0x7c6a44); } }
for (const [x, z] of [[-24.5, 16], [4.5, 16], [-20.5, 30.5], [.5, 30.5]]) { addStrut(b, [x, G - .5, z], [x, G + 3.4, z], .06, 0x5e666a); ball(x, G + 3.55, z, .2, 0xe0d6b4, GLOW, 8); }
for (const x of [-15.5, -4.5]) for (const z of [15.6]) { addBox(b, x - 1, x + 1, G + .38, G + .47, z - .23, z + .23, 0x86654a); for (const k of BOTH) addBox(b, x + k * .7 - .08, x + k * .7 + .08, G, G + .38, z - .19, z + .19, 0x5b5b59); }
for (let i = 0; i < 9; i++) { const t = i / 8, x = -43 + 15 * t; bush(x, G - .25, 16.4 - 5 * t + .6, .95, .8, i % 2 ? 0x4b5a3b : 0x566042); }
for (let i = 0; i < 6; i++) bush(12 + i * 1.7, G - .5, 9.4 + i * .25, .95, .85, i % 2 ? 0x4b5a3b : 0x566042);
await finishModel(b, id, { quantum: .002, fine: 1 });
