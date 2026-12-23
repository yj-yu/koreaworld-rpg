// Dongmun Traditional Market, Jeju: one covered alley with its entrance gate,
// basalt-faced piers, tangerine and fish stalls and stone guardians. A generic
// composition: gate, bays, storeys and stall layout are estimates. Signs are
// blank on purpose. Real ground is y = 1; the 6.6 m aisle stays walkable.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { hareubang, lavaFace } from './lib/jeju-kit.mjs';

const b = startModel(1945, [.72, .56, .34]), id = 'jeju-dongmun-market', G = 1;
const A = 3.7, O = 8.9, Z0 = -9.8, Z1 = 5, bays = 4, d = (Z1 - Z0) / bays, F2 = 4.35, TOP = 7.3;
const steel = 0x8e9698, dark = 0x4a4f52;
addBox(b, -O, O, 0, G - .02, Z0, Z1 + 2.2, 0x6c6a66);
paving(b, -A, A, Z0, Z1 + 2.2, G + .03, { size: 1.05, hex: 0x7d7a74 });
for (const s of BOTH) addBox(b, s * 3.05 - .12, s * 3.05 + .12, G, G + .04, Z0, Z1 + 2, 0x5b5d5e);

// Goods. Each tray is a sloping crate with a heap of fruit, fish or packets.
const fruit = [0xc97a25, 0xc98a2c, 0xb9681f];
const heap = (f, u, y, w, dep, kind) => {
  bar(b, f, u - w / 2, u + w / 2, y, y + .16, -dep, 0, [0x9a7650, 0x6f8c9a, 0x5a7d62, 0xb1623a][kind % 4]);
  if (kind === 1) { // Fish on ice.
    addQuad(b, f(u - w / 2 + .03, y + .17, -.03), f(u + w / 2 - .03, y + .17, -.03), f(u + w / 2 - .03, y + .27, -dep), f(u - w / 2 + .03, y + .27, -dep), 0xb7c5c8);
    for (let i = 0; i < 5; i++) { const x = u - w / 2 + .12 + i * (w - .24) / 4, c = jitter(b, i % 2 ? 0x8d989d : 0xa87f70, .15), z = -dep * .5, y1 = y + .27;
      addQuad(b, f(x - .055, y1, z + .16), f(x + .055, y1, z + .16), f(x + .04, y1 + .07, z - .16), f(x - .04, y1 + .07, z - .16), c);
      addQuad(b, f(x - .05, y1 + .06, z - .2), f(x + .05, y1 + .06, z - .2), f(x + .07, y1 + .08, z - .3), f(x - .07, y1 + .08, z - .3), shade(0x6f7a80, 1)); }
  } else if (kind === 0) { // Tangerines, stacked.
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) for (let k = 0; k < 2; k++) {
      if (k && j === 2) continue;
      const p = f(u + (i - (4 - j) / 2) * w / 5.4, y + .2 + j * .1, -.12 - k * .2 - j * .06);
      addPolyFrustum(b, { cx: p[0], cz: p[2], y0: p[1] - .06, y1: p[1] + .06, r0: .085, r1: .06, sides: 5, hex: jitter(b, fruit[(i + j + k) % 3], .1) });
    }
  } else for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) {
    const x = u - w / 2 + .05 + i * (w - .06) / 4, h = .16 + b.rng() * .14;
    bar(b, f, x, x + (w - .1) / 4 - .03, y + .12, y + .16 + h, -.25 - k * .27, -.05 - k * .27, jitter(b, [0xc9b98f, 0xa8543a, 0x7d8f4e, 0xd0a04c, 0x6b7f94][(i + k + kind) % 5], .1));
  }
};
const awn = [[0x9c4a34, 0xd2c8b4], [0x3f6c66, 0xd2c8b4], [0xb5762f, 0xd6ccb8], [0x41618a, 0xcfcabd]];
for (const s of BOTH) {
  // Aisle side shops, two storeys, plain rendered backs.
  addBox(b, s > 0 ? A + 1.7 : -O, s > 0 ? O : -A - 1.7, G, F2, Z0, Z1, 0x3a3835);
  addBox(b, s > 0 ? A : -O, s > 0 ? O : -A, F2, TOP, Z0, Z1, 0xa9a49a, 0, { bottom: true });
  addBox(b, s * (O + A) / 2 - (O - A) / 2 - .06, s * (O + A) / 2 + (O - A) / 2 + .06, TOP, TOP + .5, Z0 - .05, Z1 + .02, 0x8f8b83);
  const f = wallFrame(s > 0 ? 'left' : 'right', -A), o = wallFrame(s > 0 ? 'right' : 'left', O);
  // f runs along the aisle face, looking inwards; u is z for the east row.
  const U = z => s > 0 ? z : -z;
  for (let i = 0; i <= bays; i++) { const u = U(Z0 + i * d + (i === 0 ? .15 : i === bays ? -.15 : 0)); bar(b, f, u - .15, u + .15, G, TOP, -.05, .1, 0x8a857c); bar(b, o, -u - .16, -u + .16, G, TOP, 0, .12, 0x97928a); }
  for (let i = 0; i < bays; i++) {
    const m = U(Z0 + (i + .5) * d), w = d - .34, kind = (i * 2 + (s > 0 ? 0 : 1)) % 4, [c0, c1] = awn[(i + (s > 0 ? 0 : 2)) % 4];
    // Lit back wall with shelves inside the open shop front.
    panel(b, f, m - d / 2, m + d / 2, G, F2 - .02, -1.68, 0xb2a88f);
    for (const y of [1.5, 2.05, 2.6]) { bar(b, f, m - w / 2, m + w / 2, G + y - .5, G + y - .46, -1.66, -1.36, 0x7d6b55); for (let k = 0; k < 9; k++) { const x = m - w / 2 + .1 + k * (w - .15) / 9; bar(b, f, x, x + .24, G + y - .46, G + y - .46 + .16 + b.rng() * .18, -1.62, -1.42, jitter(b, [0xa8543a, 0xc9b98f, 0x5e7a55, 0xc08a35, 0x5e7488][k % 5], .15)); } }
    for (const k of [-1, 1]) panel(b, f, m + k * .9 - .55, m + k * .9 + .55, F2 - .28, F2 - .16, -1.6, 0xfff0cc, GLOW);
    // Stepped display: the second row stands behind and above the first.
    const back = (u, y, q) => f(u, y, q - .64);
    for (let k = 0; k < 3; k++) { const x = m - w / 2 + (k + .5) * w / 3; heap(f, x, G + .55, w / 3 - .06, .62, (kind + k) % 4); heap(back, x, G + .8, w / 3 - .06, .5, (kind + k + 2) % 4 === 1 ? 2 : (kind + k + 2) % 4); }
    for (const [y, q] of [[.55, -.02], [.8, -.66]]) bar(b, f, m - w / 2, m + w / 2, G, G + y, q - .6, q, [0x6d6256, 0x6c7f86][i % 2]);
    bar(b, f, m - w / 2, m + w / 2, F2 - .1, F2 + .52, 0, .12, 0x6b6f70);
    panel(b, f, m - w / 2 + .08, m + w / 2 - .08, F2 - .03, F2 + .45, .13, [0xb9c4bd, 0xc7a468, 0x86a5ab, 0xc58d6c][(i + (s > 0 ? 1 : 3)) % 4], GLOW);
    // Striped awning.
    const n = 10; for (let k = 0; k < n; k++) { const x0 = m - w / 2 + k * w / n, x1 = x0 + w / n, c = k % 2 ? c1 : c0; addQuad(b, f(x0, F2 - .52, .72), f(x1, F2 - .52, .72), f(x1, F2 - .12, .05), f(x0, F2 - .12, .05), c); addQuad(b, f(x0, F2 - .74, .72), f(x1, F2 - .74, .72), f(x1, F2 - .52, .72), f(x0, F2 - .52, .72), shade(c, .85)); }
    // Upper windows on both sides and a cooler on the outside wall.
    for (const [g, x] of [[f, m], [o, -m]]) for (const k of [-.85, .85]) {
      bar(b, g, x + k - .62, x + k + .62, F2 + 1, F2 + 2.2, 0, .06, 0xc2beb4); const on = b.rng() < .3;
      for (const q of [-.29, .29]) panel(b, g, x + k + q - .26, x + k + q + .26, F2 + 1.07, F2 + 2.13, .075, on ? 0xb5a27c : 0x3d535c, on ? GLOW : 0);
    }
    bar(b, o, -m - .4, -m + .4, F2 - .5, F2 + .1, 0, .34, 0xb9bab4); panel(b, o, -m - .3, -m + .2, F2 - .44, F2 + .04, .35, 0x54595a);
    bar(b, o, -m - w / 2 + .1, -m + w / 2 - .1, G, G + 2.6, 0, .05, [0x748088, 0x7f7a70][i % 2]); for (let y = .3; y < 2.6; y += .32) bar(b, o, -m - w / 2 + .1, -m + w / 2 - .1, G + y, G + y + .04, .05, .08, 0x5d666b);
  }
  // Row ends, rainwater pipe and a roof tank.
  { const x0 = s > 0 ? A : -A - 1.72, x1 = x0 + 1.72; addQuad(b, [x0, G, Z0 + .04], [x1, G, Z0 + .04], [x1, F2, Z0 + .04], [x0, F2, Z0 + .04], 0xa39a86); addQuad(b, [x1, G, Z1 - .04], [x0, G, Z1 - .04], [x0, F2, Z1 - .04], [x1, F2, Z1 - .04], 0xa39a86); }
  for (const side of ['front', 'back']) { const e = wallFrame(side, side === 'front' ? Z1 : -Z0), c = (side === 'front' ? s : -s) * (A + O) / 2; if (side === 'back') { bar(b, e, c - 1.7, c + 1.7, F2 + .9, F2 + 2.2, 0, .06, 0xc2beb4); for (const k of [-.85, .85]) panel(b, e, c + k - .75, c + k + .75, F2 + 1, F2 + 2.1, .075, 0x3d535c); lavaFace(b, e, c - (O - A) / 2, c + (O - A) / 2, G, F2, .04, { course: .36, size: .6 }); } }
  addStrut(b, [s * (O + .08), G, Z0 + .5], [s * (O + .08), TOP, Z0 + .5], .06, 0x7f8486);
  addPolyFrustum(b, { cx: s * 7.4, cz: -5.6, y0: TOP + .4, y1: TOP + 1.5, r0: .62, r1: .6, sides: 12, hex: 0x5c7c8c });
}

// Arcade: steel arches with milky panels and an open ridge vent.
const R = A + .35, E = TOP - .05, rise = 1.5, N = 10, pt = (t, z, up = 0) => { const a = Math.PI * t; return [-Math.cos(a) * R, E + Math.sin(a) * rise + up, z]; };
const Zf = Z1 + 1.5, cells = 12;
for (let j = 0; j < cells; j++) for (let k = 0; k < N; k++) {
  const z0 = Z0 + j * (Zf - Z0) / cells, z1 = z0 + (Zf - Z0) / cells, lit = k > 2 && k < 7 && j % 3 === 1;
  addQuad(b, pt(k / N, z1), pt((k + 1) / N, z1), pt((k + 1) / N, z0), pt(k / N, z0), lit ? 0xd8d6c6 : jitter(b, 0xb2bdbd, .06), lit ? GLOW : 0);
}
for (let j = 0; j <= cells; j++) { const z = Z0 + j * (Zf - Z0) / cells;
  for (let k = 0; k < N; k++) addStrut(b, pt(k / N, z, -.06), pt((k + 1) / N, z, -.06), j % 3 ? .035 : .07, 0xc5c9c7);
  if (j % 3 === 0) { addStrut(b, pt(0, z, -.02), pt(1, z, -.02), .05, 0xc5c9c7); for (const t of [.25, .5, .75]) { const p = pt(t, z); addStrut(b, [p[0], E, z], p, .03, 0xc5c9c7); } } }
for (const t of [.1, .3, .5, .7, .9]) addStrut(b, pt(t, Z0, .03), pt(t, Zf, .03), .035, steel);
for (let i = 0; i < 6; i++) { const z = Z0 + 1.4 + i * 2.5; addStrut(b, [0, E, z], [0, E - .75, z], .015, dark); addPolyFrustum(b, { cx: 0, cz: z, y0: E - 1.05, y1: E - .75, r0: .3, r1: .1, sides: 8, hex: 0x5b6163 }); addPolyFrustum(b, { cx: 0, cz: z, y0: E - 1.08, y1: E - 1.05, r0: .24, r1: .24, sides: 8, hex: 0xffe7b4, bucket: GLOW, capBot: true }); }

// Entrance gate: basalt piers, a bowed steel truss and a blank illuminated sign.
const gz = Z1 + 1.1, pier = wallFrame('front', gz + .62);
for (const s of BOTH) {
  const c = s * 4.45, w = .72;
  addBox(b, c - w + .02, c + w - .02, G - .5, 6.4, gz - .6, gz + .6, 0x3c3b3d);
  for (const [side, u0, u1, dist, cx, cz] of [['front', -w, w, .62, c, gz], ['back', -w, w, .62, c, gz], ['left', -.62, .62, w, c, gz], ['right', -.62, .62, w, c, gz]])
    lavaFace(b, wallFrame(side, dist, cx, cz), u0, u1, G, 6.3, 0, { course: .33, size: .5 });
  addBox(b, c - w - .1, c + w + .1, 6.3, 6.5, gz - .72, gz + .72, 0x77736c);
  // Wall panel between pier and shop row, with a lit notice case (no text).
  addBox(b, s > 0 ? c + w : -O, s > 0 ? O : c - w, G, TOP, Z1, Z1 + .3, 0xb0aba0);
  const e = wallFrame('front', Z1 + .3), m = s * 7.05;
  lavaFace(b, e, m - 1.8, m + 1.8, G, G + 1.1, .04, { course: .28, size: .45 });
  bar(b, e, m - 1.45, m + 1.45, G + 1.45, G + 3.1, 0, .1, dark);
  for (let i = 0; i < 3; i++) panel(b, e, m - 1.35 + i * .92, m - .5 + i * .92, G + 1.55, G + 3, .11, [0xb5a883, 0x8fa9a5, 0xb88f66][i], i === 1 ? GLOW : 0);
  bar(b, e, m - 1.7, m + 1.7, F2 + .05, F2 + .75, 0, .16, 0x5f676a); panel(b, e, m - 1.6, m + 1.6, F2 + .12, F2 + .68, .17, s > 0 ? 0xc58a48 : 0x7c9aa0, GLOW);
  for (const k of [-.85, .85]) { bar(b, e, m + k - .66, m + k + .66, F2 + 1.15, F2 + 2.35, 0, .06, 0xc2beb4); panel(b, e, m + k - .58, m + k + .58, F2 + 1.23, F2 + 2.27, .07, 0x3d535c); }
  hareubang(b, s * 6.35, 6.55, G, 1.02);
}
const L = 5.35, bow = (u, y) => y + .95 * (1 - (u / L) ** 2), seg = 14;
for (let i = 0; i < seg; i++) {
  const u0 = -L + i * 2 * L / seg, u1 = u0 + 2 * L / seg, z = gz + .5;
  const q = (y, zz) => [[u0, bow(u0, y), zz], [u1, bow(u1, y), zz]];
  const face = (lo, hi, zz, hex, k = 0) => { const [a, c] = q(lo, zz), [p, r] = q(hi, zz); addQuad(b, a, c, r, p, hex, k); };
  face(6.5, 8.05, z, 0x294a58); face(6.62, 7.93, z + .02, 0x3f6d78);
  const [a, c] = q(6.5, z), [p, r] = q(6.5, z - .5), [g, h] = q(8.05, z), [m, t] = q(8.05, z - .5);
  addQuad(b, p, r, c, a, 0x2b3a40); addQuad(b, g, h, t, m, 0x9aa1a2); addQuad(b, r, p, m, t, 0x59646a);
  for (const y of [6.5, 8.05]) { const [v, w] = q(y, z + .06); addStrut(b, v, w, .07, 0xc3c7c4); }
  if (i > 1 && i < seg - 2) addStrut(b, [u0 + .3, bow(u0, 6.45), z - .25], [u0 + .3, bow(u0, 6.2), z - .1], .02, dark);
}
for (const s of BOTH) { const y0 = bow(L, 6.5), y1 = bow(L, 8.05); const q = [[s * L, y0, gz + .5], [s * L, y0, gz], [s * L, y1, gz], [s * L, y1, gz + .5]]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x59646a); }
// Pale abstract stripes stand in for lettering; three tangerines crown the sign.
for (let i = 0; i < 6; i++) { const u = -2.55 + i * 1.02, y = bow(u, 7.02); addBox(b, u - .36, u + .36, y, y + .52, gz + .53, gz + .56, 0xd9d2bd, GLOW); }
for (const [u, y, r] of [[-.62, 8.72, .5], [.62, 8.7, .48], [0, 8.98, .56]]) {
  const z = gz + .3 + (u ? 0 : .2);
  addBlob(b, { x: u, y: Math.min(y, 9.28 - r), z, rx: r, ry: r * .88, rz: r, hex: 0xc47a26, sub: 2, jit: .02, flattenBottom: 1, seed: 5 });
  const top = Math.min(y, 9.28 - r) + r * .86;
  addStrut(b, [u, top - .03, z], [u + .03, top + .09, z], .03, 0x5b5a38);
  for (const k of BOTH) addQuad(b, [u, top + .02, z - .03], [u + k * .16, top + .05, z + .1], [u + k * .36, top + .02, z + .04], [u + k * .18, top + .06, z - .08], 0x4d6b38);
}
// Stainless stools, crates and a handcart at the edge of the aisle.
for (const [x, z, c] of [[-2.55, 4.1, 0], [2.6, .4, 2], [-2.6, -3.3, 3], [2.6, -6.9, 0]]) { const f = wallFrame('front', z, x); for (let k = 0; k < 2; k++) heap(f, 0, G + .03 + k * .3, .62, .5, k ? c : 3); }
await finishModel(b, id, { indoors: 9, slack: .015 });
