// Jukdo market, Pohang: a gate and 40 m of roofed street at the river road end.
// Published: arcades cover nearly the whole market since the 2000s, about 2,500 shops.
// The street line and neighbouring plots follow the map. Estimated: gate, roof frame, stalls, sizes.
import { surface, tube, lathe, addBox, slab, GLASS, GLOW, mulberry32 } from '../leveled-kit.mjs';
import { createLeveled, letters, turnModel, lerp, add, post, beam } from './common.mjs';

export function build() {
  const L = createLeveled({ matte: { rough: .7 }, emissive: [1, .84, .55], seed: 7 }), { b, d } = L, rnd = mulberry32(71);
  const STEEL = 0xc3c9c9, BLUE = 0x2f6f98, W = 4.75, Z0 = -20, Z1 = 19.2, E = 5.1, RISE = 2.3;
  // Local frame: +z is the gate end (river road), x across the street.
  const arch = (u, r = 0) => { const a = Math.PI * u; return [-Math.cos(a) * (W + .35 + r), E + Math.sin(a) * (RISE + r)]; };
  // Vault in milky sheets with a raised vent along the crown.
  const bays = 10;
  for (let k = 0; k < bays; k++) {
    const z0 = lerp(Z0, Z1, k / bays), z1 = lerp(Z0, Z1, (k + 1) / bays);
    for (const [u0, u1] of [[0, .4], [.6, 1]]) surface(b, (u, v) => { const [x, y] = arch(lerp(u0, u1, u)); return [x, y, lerp(z1 - .02, z0 + .02, v)]; }, 6, 1, k % 2 ? 0xc6d2d1 : 0xccd7d5);
  }
  surface(b, (u, v) => { const [x, y] = arch(lerp(.37, .63, u), .42); return [x, y, lerp(Z1, Z0, v)]; }, 5, 1, 0xb9c3c4);
  for (const z of [Z0, Z1]) for (let i = 0; i < 12; i++) if (i < 5 || i > 6) { const p = arch(i / 12), q = arch((i + 1) / 12), y = E - .02; b.pushQuad(0, [p[0], y, z], [p[0], p[1], z], [q[0], q[1], z], [q[0], y, z], 0xb7c1c2); }
  for (let k = 0; k <= bays; k++) {
    const z = lerp(Z0 + .1, Z1 - .1, k / bays), P = Array.from({ length: 13 }, (_, i) => { const [x, y] = arch(i / 12, -.1); return [x, y, z]; });
    tube(b, P, .07, STEEL, { sides: 4 }); tube(b, [[-W - .3, E, z], [W + .3, E, z]], .045, STEEL, { sides: 4 });
    for (const s of [-1, 1]) { addBox(b, s * (W + .1) - .1, s * (W + .1) + .1, -2, E + .1, z - .1, z + .1, STEEL); tube(d, [[s * W, E - 1, z], [s * (W - 1), E, z]], .035, STEEL, { sides: 4 }); addBox(d, s * (W + .1) - .16, s * (W + .1) + .16, 0, .5, z - .16, z + .16, 0xd0a93a); }
    for (const u of [.25, .5, .75]) { const [x, y] = arch(u, -.12); tube(d, [[x, E, z], [x, y, z]], .025, STEEL, { sides: 3 }); }
    // Lamps hung from the tie bar.
    if (k < bays) { const zz = z + 1.95; tube(d, [[0, E, zz], [0, E - .55, zz]], .012, 0x4d5252, { sides: 3 }); addBox(b, -.6, .6, E - .68, E - .56, zz - .09, zz + .09, 0xfff0cc, GLOW, { bottom: true }); }
  }
  for (const u of [0, .2, .8, 1]) { const [x, y] = arch(u, -.1); tube(b, [[x, y, Z0], [x, y, Z1]], .045, STEEL, { sides: 4 }); }
  for (const s of [-1, 1]) addBox(b, s * (W + .3), s * (W + .52), E - .12, E + .12, Z0, Z1, 0x9ba5a7, 0, { bottom: true });
  // Shop fronts: awning, back wall with lit shelves, sloping ice counter, tubs, tanks, crates.
  const AWN = [0x3a6f94, 0xb5503f, 0x4d8466, 0xc8c3b4, 0xc19a45], TUB = [0xa9402f, 0x3b6c98, 0xa9402f, 0xc9c7bd], FISH = [0x8d9aa3, 0xa85f43, 0x6e8087, 0xb98d6c];
  for (const s of [-1, 1]) for (let k = 0; k < bays; k++) {
    const z0 = lerp(Z0, Z1, k / bays) + .16, z1 = lerp(Z0, Z1, (k + 1) / bays) - .16, X = v => s * v, col = AWN[(k * 2 + (s > 0 ? 1 : 0)) % 5], fish = (k + (s > 0 ? 1 : 0)) % 3;
    const box = (to, x0, x1, y0, y1, a, c, hex, bk = 0) => addBox(to, X(x0), X(x1), y0, y1, a, c, hex, bk);
    // Back wall, blank sign board over the front, striped awning.
    b.pushQuad(0, [X(5.06), 0, z0], [X(5.06), E - .1, z0], [X(5.06), E - .1, z1], [X(5.06), 0, z1], 0x8f918b);
    b.pushQuad(k % 3 === 2 ? 0 : GLOW, [X(5.03), 1.4, z0 + .2], [X(5.03), 2.5, z0 + .2], [X(5.03), 2.5, z1 - .2], [X(5.03), 1.4, z1 - .2], k % 3 === 2 ? 0x9aa09b : 0xb8ab88);
    // Outside: sheet ribs, a high strip window and a base course.
    b.pushQuad(GLASS, [X(5.09), 3.1, z0 + .5], [X(5.09), 3.9, z0 + .5], [X(5.09), 3.9, z1 - .5], [X(5.09), 3.1, z1 - .5], 0x5a7078); b.pushQuad(0, [X(5.1), -1, z0], [X(5.1), .6, z0], [X(5.1), .6, z1], [X(5.1), -1, z1], 0x77766f);
    for (let i = 1; i < 6; i++) { const z = lerp(z0, z1, i / 6); b.pushQuad(0, [X(5.075), .6, z - .04], [X(5.075), 3, z - .04], [X(5.075), 3, z + .04], [X(5.075), .6, z + .04], 0x7c7f7a); }
    for (const y of [1.65, 2.05]) box(d, 4.75, 5.02, y, y + .03, z0 + .2, z1 - .2, 0xb9b3a3);
    for (let i = 0; i < 9; i++) for (const y of [1.68, 2.08]) if (rnd() > .25) { const z = lerp(z0 + .35, z1 - .35, i / 8); box(d, 4.8, 4.98, y, y + .14 + rnd() * .16, z - .11, z + .11, [0xb5503f, 0xd0b060, 0x4d8466, 0xd3cfc4][i * 7 % 4]); }
    box(b, 4.42, 4.55, 3.05, 4, z0, z1, [0xd2d0c8, 0x35617e, 0xd2d0c8, 0xa9493b][(k + (s > 0 ? 2 : 0)) % 4]);
    box(d, 4.4, 4.43, 3.25, 3.8, z0 + .5, z1 - .5, [0x35617e, 0xd2d0c8, 0xa9493b, 0xd2d0c8][(k + (s > 0 ? 2 : 0)) % 4]);
    const n = 6;
    for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), c = lerp(z0, z1, (i + 1) / n), h = i % 2 ? 0xd6d3c9 : col; b.pushQuad(0, [X(4.45), 3.02, a], [X(3), 2.5, a], [X(3), 2.5, c], [X(4.45), 3.02, c], h); b.pushQuad(0, [X(3), 2.5, a], [X(3), 2.3, a], [X(3), 2.3, c], [X(3), 2.5, c], h); }
    box(b, 3.55, 3.65, 2.42, 2.5, z0 + 1, z1 - 1, 0xfff0cc, GLOW);
    if (fish < 2) {
      // Sloping counter with ice and fish.
      b.pushQuad(0, [X(4.3), 1, z0 + .1], [X(3.05), .72, z0 + .1], [X(3.05), .72, z1 - .1], [X(4.3), 1, z1 - .1], 0xc9d3d6, [0, 1, 0]);
      box(b, 3.05, 3.12, 0, .8, z0 + .1, z1 - .1, 0x9fb0b6); for (const z of [z0 + .1, z1 - .14]) b.pushQuad(0, [X(3.05), 0, z], [X(3.05), .74, z], [X(4.3), 1.02, z], [X(4.3), 0, z], 0x9fb0b6);
      for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { const z = lerp(z0 + .35, z1 - .35, i / 9), x = 3.25 + j * .4, y = .755 + j * .09, l = .15, h = FISH[(i >> 1) % 4 + 0]; d.pushTri(0, [X(x - .16), y + .03, z], [X(x + .05), y + .06, z - .05], [X(x + .05), y + .06, z + .05], h, [0, 1, 0]); d.pushTri(0, [X(x + .05), y + .06, z - .05], [X(x + .2), y + .05, z], [X(x + .05), y + .06, z + .05], h, [0, 1, 0]); }
    } else {
      // Live tanks, two high.
      for (const y of [.15, 1.05]) { box(b, 3.3, 4.2, y, y + .7, z0 + .2, z1 - .2, 0x5b93a6, GLASS); box(b, 3.26, 4.24, y + .7, y + .78, z0 + .16, z1 - .16, 0xb9c0c0); for (let i = 0; i <= 3; i++) { const z = lerp(z0 + .2, z1 - .2, i / 3); box(d, 3.27, 3.31, y, y + .7, z - .025, z + .025, 0xb9c0c0); } }
      box(b, 3.3, 4.2, 0, .15, z0 + .2, z1 - .2, 0x6b7070);
    }
    // Round basins on the floor in front.
    for (let i = 0; i < 4; i++) if (rnd() > .2) { const z = lerp(z0 + .45, z1 - .45, i / 3), c = TUB[(i + k) % 4]; lathe(b, X(2.72), z, [[.24, .02], [.31, .24]], c, { sides: 9 }); lathe(d, X(2.72), z, [[.31, .24], [.335, .25], [.29, .235]], c, { sides: 9 }); lathe(b, X(2.72), z, [[.3, .19], [.01, .21]], FISH[(i * 3 + k) % 4], { sides: 9 }); }
    for (let i = 0; i < 2; i++) if (rnd() > .4) { const z = z0 + .5 + i * 2.2, y = i ? .3 : .42; box(d, 4.4, 4.9, 0, y, z - .3, z + .3, 0xd3d0c5); box(d, 4.4, 4.9, y + .02, y * 2, z - .28, z + .28, 0x8aa0a8); }
  }
  // Gate: two clad towers, deep curved sign box, wave ribbons and a leaping fish.
  const zg = 20.6;
  for (const s of [-1, 1]) {
    addBox(b, s * 4.35, s * 5.5, -2, 9.2, zg - .75, zg + .75, 0xd6d4cc); addBox(b, s * 4.25, s * 5.6, -2, .9, zg - .85, zg + .85, 0x7d7f7d);
    addBox(b, s * 4.25, s * 5.6, 9.2, 9.45, zg - .85, zg + .85, BLUE);
    for (let i = 0; i < 5; i++) { const x0 = s * 4.45, x1 = s * 5.4, y = 1.4 + i * .95; b.pushQuad(0, [x0, y, zg + .78], [x0, y + .42, zg + .78], [x1, y + .72, zg + .78], [x1, y + .3, zg + .78], i % 2 ? 0x5d9cb4 : BLUE); }
    addBox(d, s * 4.9 - .02, s * 4.9 + .02, .9, 9.2, zg - .77, zg - .755, 0xa9aba6);
    for (const y of [3, 5, 7]) addBox(d, s * 4.35, s * 5.5, y - .02, y + .02, zg - .77, zg - .755, 0xa9aba6);
    addBox(b, s * 4.7, s * 5.15, 6.8, 6.95, zg + .75, zg + .98, 0xfff0cc, GLOW);
  }
  const n = 16, bow = (i, k) => { const t = i / n, x = lerp(-4.35, 4.35, t), c = Math.sin(Math.PI * t); return [x, k ? 8.4 + 1.15 * c : 5.75 + .35 * c]; };
  for (let i = 0; i < n; i++) {
    const a = bow(i, 0), c = bow(i + 1, 0), p = bow(i, 1), q = bow(i + 1, 1), F = zg + .62, B = zg - .62;
    b.pushQuad(0, [a[0], a[1], F], [p[0], p[1], F], [q[0], q[1], F], [c[0], c[1], F], 0x2d5f86, [0, 0, 1]); b.pushQuad(0, [a[0], a[1], B], [p[0], p[1], B], [q[0], q[1], B], [c[0], c[1], B], 0x2d5f86, [0, 0, -1]);
    b.pushQuad(0, [p[0], p[1], F], [p[0], p[1], B], [q[0], q[1], B], [q[0], q[1], F], 0xd6d4cc, [0, 1, 0]); b.pushQuad(0, [a[0], a[1], F], [a[0], a[1], B], [c[0], c[1], B], [c[0], c[1], F], 0xc2c4be, [0, -1, 0]);
  }
  for (const k of [0, 1]) tube(b, Array.from({ length: n + 1 }, (_, i) => [...bow(i, k), zg + .66]), .1, 0xd6d4cc, { sides: 5 });
  tube(b, Array.from({ length: n + 1 }, (_, i) => { const p = bow(i, 0); return [p[0] * .96, p[1] + .24, zg + .7]; }), .035, 0xffe9b8, { sides: 4, bucket: GLOW });
  letters(b, '죽도시장', 0, 6.62, zg + .66, 1.72, 0xf6ecd2, GLOW, { gap: 1.16, w: .125 });
  // Fish on the crown: squid ink blue back, pale belly, curved body.
  const body = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [lerp(-1.9, 1.75, t), 10.55 + Math.sin(t * Math.PI) * .75 - t * .1, zg]; });
  const R = t => .06 + .52 * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) ** .8;
  surface(b, (u, v) => { const f = v * 14, i = Math.min(13, f | 0), c = body[i].map((q, m) => lerp(q, body[i + 1][m], f - i)), a = -u * Math.PI * 2, r = R(1 - v); return [c[0], c[1] + Math.sin(a) * r * 1.15, c[2] + Math.cos(a) * r * .62]; }, 14, 14, (u, v) => (Math.sin(-u * Math.PI * 2) < -.25 ? 0xd3d6d2 : 0x3f7392));
  const tail = body.at(-1), fin = (...p) => { b.pushTri(0, ...p, 0x35637f); };
  fin([tail[0] - .15, tail[1], zg], [tail[0] + .95, tail[1] + .85, zg], [tail[0] + .45, tail[1], zg]); fin([tail[0] - .15, tail[1], zg], [tail[0] + .45, tail[1], zg], [tail[0] + .95, tail[1] - .75, zg]);
  fin([-.7, 11.65, zg], [.3, 12.35, zg], [.75, 11.6, zg]); for (const s of [-1, 1]) { fin([-.75, 10.95, zg + s * .3], [-.1, 10.55, zg + s * .75], [-.35, 11.05, zg + s * .33]); lathe(d, -1.45, zg + s * .3, [[.001, 10.98]], 0, { sides: 3 }); addBox(d, -1.45, -1.33, 10.93, 11.05, zg + s * .2, zg + s * .3, 0x22292d); }
  for (const x of [-.9, .7]) tube(b, [[x, 9.35, zg], [x, 10.6, zg]], .07, STEEL, { sides: 5 });
  // Drain strip and paving lines on the street.
  for (const s of [-1, 1]) addBox(b, s * 2.32, s * 2.42, 0, .02, Z0, Z1, 0x6d706d);
  return turnModel(L, .966, -.259);
}
