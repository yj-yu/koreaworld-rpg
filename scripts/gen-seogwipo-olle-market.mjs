// Seogwipo Maeil Olle Market as it is seen from the air: a long cross of silver barrel
// vaults over the mapped lanes, green flat roofs beside the main vault, a dome with a green
// octagon at the upper crossing and a silver dome at the lower one. A published photo of the
// upper crossing shows square cream posts, boxed eaves, a glazed vault on white ribs, shops
// behind and stalls along both sides. World axes, x east, z south. The mapped buildings
// beside the lanes stay. Heights, stall positions, trade words and gates are estimates.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(620, [.74, .6, .4]), id = 'seogwipo-olle-market', G = 4.4;
const silver = 0x8b9398, silverLo = 0x59636a, milk = 0xe3e2d8, rib = 0xc6c8c4, green = 0x3f8272, cream = 0xc3b999, soffit = 0xb0a88c, dark = 0x454a4d;
// Lanes in stretches of about 7 m: ground at each station and the free width to the mapped
// buildings on the two sides (l, r), all in metres from the pivot.
const LANES = [
  { a: [-19.1,-147], b: [-8.4,-63.2], g: [-0.57,-0.19,-0.01,0,0,0,0,0,0,0,0,0,0], l: [6,6.1,6.2,6.3,6.4,6.4,6.3,6.4,5.9,6.1,5.5,5.7], r: [9,9,9,9,6.5,6.3,6.2,5.9,9,9,3.2,2.9] },
  { a: [-7.4,-55.4], b: [1.8,15.8], g: [0,0,0,0,0,0.01,0.01,0,-0.02,-0.13,-0.38], l: [6.3,9,6.6,6.4,6.4,6.4,9,6.1,5.9,5.8], r: [4,4,4,4.1,9,9,9,9,4.1,3.9] },
  { a: [2.8,23.6], b: [9.6,76], g: [-0.59,-0.65,-0.7,-0.76,-0.81,-0.87,-0.93,-1.11,-1.46], l: [5.2,4.1,4.7,4.6,4.2,4.4,4.2,4.1], r: [3,3.2,3.8,3.5,3.2,4,3.2,3.3] },
  { a: [-95,-101], b: [-18.5,-122.9], g: [-0.43,-0.15,0.19,0.49,0.7,0.73,0.63,0.5,0.38,0.15,0,-0.01], l: [7,6.5,6.3,7.1,7.9,7.4,9,9,9,9,9], r: [3.1,3,5.2,4.7,4.8,4.8,4.5,4.6,4.5,4.3,4.7] },
  { a: [-101.4,-31.5], b: [-11.8,-58.3], g: [2.99,3,3,3,3,2.98,2.7,2.28,1.8,1.37,1.01,0.68,0.24,0.04,0], l: [5.1,4.7,4.3,5.8,6,5.7,5.5,4.6,4.5,4.7,4.1,4.1,4.1,4.1], r: [3,3.5,3.9,4,4,9,5,5,5,5.1,4.6,3,3.3,4.4] },
  { a: [-4,-60.6], b: [21,-67.4], g: [0,0,0,0,0], l: [6.2,5.7,5.4,3.8], r: [3.7,4.5,9,9] },
  { a: [-91,40.6], b: [-1.6,20.6], g: [1.73,1.81,1.85,1.89,1.76,1.46,1.28,1.18,0.92,0.52,0.15,0,-0.01,-0.26], l: [3.2,3,4,3.9,3.7,3.6,3.9,3.9,3.7,3.5,3.2,2.9,2.4], r: [4.9,5,4.6,4.5,4.4,4.5,4.6,4.8,5,4.3,4.5,5,5.1] },
  { a: [6.3,18.5], b: [155.4,-25.9], g: [-0.68,-0.73,-0.63,-0.5,-0.38,-0.1,0.33,0.9,1.5,2.08,2.52,2.95,3.03,2.89,2.51,1.92,1.29,0.84,0.46,-0.32,-1.45,-2.17,-2.66], l: [4.3,3.2,3.3,2.8,3.4,2.7,4.1,4.2,4.2,4.2,5.2,5.5,3.7,3.6,3.3,3.4,3.6,3.2,3.4,3.5,4.4,4.4], r: [3,4.9,9,9,9,9,9,9,9,9,9,9,9,9,5.2,5.2,5.3,5.3,5.4,5.4,5.9,5.4] },
];
LANES.forEach((o, i) => { o.main = i < 3; o.R = o.main ? 2.85 : 3.3; o.L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]); });
const along = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l; return { l, f: (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d] }; };
const EAVE = 5.1;

// Goods on a counter 1.1 m deep; f(u, y, d) with d towards the lane.
function goods(f, u0, u1, y, d0, d1, kind) {
  const n = Math.max(3, Math.round((u1 - u0) / .85)), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + .5) * w, hex = [[0xc27a2a, 0xb9681f, 0xc98a2c], [0x7f9455, 0x8d3a2b, 0xb8b496], [0x8d989d, 0x6f7f86, 0xa87f70], [0xa8543a, 0xc9b98f, 0x5e7488]][kind][i % 3];
    if (kind === 2) { panel(b, (a, h, q) => f(a, y + .02 + (h - y) * .3, d1 - .03 - (h - y)), u - w * .46, u + w * .46, y, y + d1 - d0 - .06, 0, 0xb4c1c4); for (let k = 0; k < 2; k++) { const c = u + (k - .5) * w * .45; addQuad(b, f(c - .07, y + .2, d1 - .15), f(c + .07, y + .2, d1 - .15), f(c + .04, y + .38, d0 + .2), f(c - .04, y + .38, d0 + .2), jitter(b, hex, .12)); } continue; }
    const p = f(u, 0, (d0 + d1) / 2); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: y, y1: y + .34, r0: w * .5, r1: w * .2, sides: 6, hex: jitter(b, hex, .12) });
  }
}
const SHOP = [['감귤', 0, 0xb9702a], ['떡집', 3, 0x8d5148], ['생선', 2, 0x3f6c86], ['채소', 1, 0x5a7a4c], ['건어물', 2, 0x4d6a78], ['반찬', 3, 0x9a7b3c], ['과일', 0, 0xa8543a], ['오메기떡', 3, 0x70503a]];
const coll = []; let no = 0;

for (const o of LANES) {
  const { f, l } = along(o.a, o.b), n = o.l.length, s = l / n, m = o.g.length;
  // The roof follows the ground, smoothed over two stretches.
  const E = o.g.map((_, i) => { let t = 0, c = 0; for (let k = -2; k <= 2; k++) if (o.g[i + k] !== undefined) { t += o.g[i + k]; c++; } return G + EAVE + Math.max(t / c, o.g[i] - .4); });
  const SEG = o.main ? 6 : 5, bow = n => Array.from({ length: n + 1 }, (_, k) => { const a = Math.PI * k / n; return [-Math.cos(a), Math.sin(a)]; }), arc = bow(SEG), low = bow(4);
  for (let i = 0; i < n; i++) {
    const u = i * s, e = u + s, Y = E[i], Z = E[i + 1], g = G + o.g[i];
    // Silver shells, each a little wider at its start, so that they lap like the real ones.
    for (let k = 0; k < SEG; k++) {
      const [A, B] = [arc[k], arc[k + 1]], P = (q, v, y, r) => f(v, y + .45 + q[1] * r * .98, q[0] * r);
      addQuad(b, P(B, u, Y, o.R + .1), P(B, e, Z, o.R - .1), P(A, e, Z, o.R - .1), P(A, u, Y, o.R + .1), jitter(b, k === 0 || k === SEG - 1 ? silverLo : k === 2 || k === SEG - 3 ? 0xa3a9ac : silver, .06));
    }
    for (let k = 0; k < 4; k++) { // milky lining and one white rib a stretch
      const [A, B] = [low[k], low[k + 1]], P = (q, v, y, r) => f(v, y + .45 + q[1] * r * .98, q[0] * r), lit = (k === 1 || k === 2) && i % 2 === 0;
      addQuad(b, P(A, u, Y, o.R - .4), P(A, e, Z, o.R - .4), P(B, e, Z, o.R - .4), P(B, u, Y, o.R - .4), jitter(b, milk, .03), lit ? GLOW : 0);
      addQuad(b, P(A, u, Y, o.R - .48), P(A, u + .22, Y, o.R - .48), P(B, u + .22, Y, o.R - .48), P(B, u, Y, o.R - .48), rib);
    }
    for (const q of BOTH) {
      // Boxed eaves on the lane side, flat side roof out to the buildings.
      const free = q < 0 ? o.l[i] : o.r[i], out = Math.min(o.main ? 6.3 : 4.3, Math.max(o.R + .35, free - .05)), x0 = q * (o.R - .2), x1 = q * out;
      const quad = (pts, hex, k) => addQuad(b, ...(q > 0 ? pts : pts.reverse()), hex, k), H = .5, drop = o.main ? .75 : .5;
      quad([f(u, Y + H, x1), f(e, Z + H, x1), f(e, Z + H, x0), f(u, Y + H, x0)], jitter(b, green, .06));
      quad([f(u, Y - drop, x0), f(e, Z - drop, x0), f(e, Z - drop + .02, x1), f(u, Y - drop + .02, x1)], soffit);
      quad([f(e, Z - drop, x0), f(u, Y - drop, x0), f(u, Y + H, x0), f(e, Z + H, x0)], cream);
      if (free > out + .3) quad([f(u, Y - drop, x1), f(e, Z - drop, x1), f(e, Z + H, x1), f(u, Y + H, x1)], shade(cream, .85));
      if (i % 2 === 0 && free > o.R + .5) { const p = f(u + .11, 0, q * (o.R + .2)); addBox(b, p[0] - .12, p[0] + .12, g - .5, Y - drop, p[2] - .12, p[2] + .12, cream, 0, { top: false }); }
      // Shops and stalls where the lane leaves room.
      if (!o.main || free < 5.2 || free > 8) continue;
      const g1 = G + o.g[i + 1], base = Math.max(g, g1) + .04, face = free - .12, t = (v, y, d) => f(q > 0 ? e - v : u + v, y, q * (face - d)), [name, kind, hex] = SHOP[no++ % SHOP.length], rich = no % 3 === 1, a0 = .35, a1 = s - .35;
      panel(b, t, a0, a1, base - .4, base + 2.75, .02, rich ? 0xa9977a : [0x8d8574, 0x77807f, 0x9c8a68][no % 3], no % 2 ? GLOW : 0);
      rich ? bar(b, t, a0 - .1, a1 + .1, base + 2.85, base + 3.65, 0, .3, hex, GLOW) : panel(b, t, a0 - .1, a1 + .1, base + 2.85, base + 3.65, .2, hex);
      for (const c of [a0, a1]) panel(b, t, c - .12, c + .12, base - .4, base + 2.85, .1, 0x7d6a55);
      const d0 = .55, d1 = Math.min(1.7, face - o.R - .55);
      bar(b, t, a0 + .3, a1 - .3, base - .4, base + .72, d0, d1, [0x9a7650, 0x7a868a, 0x6d6256][no % 3]);
      if (rich) { signText(b, t, name, s / 2, base + 3, .5, { d: .32, bucket: GLOW, gap: .25 }); goods(t, a0 + .35, a1 - .35, base + .72, d0, d1, kind); }
      else for (let k = 0; k < 3; k++) panel(b, (v, y, d) => t(v, base + .74 + (y - base) * .25, d1 - .04 - (y - base)), a0 + .4 + k * (a1 - a0 - .8) / 3, a0 + .25 + (k + 1) * (a1 - a0 - .8) / 3, base, base + d1 - d0 - .1, 0, jitter(b, [0xb9702a, 0x7f9455, 0x9a4a38, 0xb8a97c, 0x6f7f86][(no + k) % 5], .15));
      coll.push({ pts: [t(a0, 0, 0), t(a1, 0, 0), t(a1, 0, d1), t(a0, 0, d1)].map(v => [+v[0].toFixed(2), +v[2].toFixed(2)]), h: +(base + 1 - G).toFixed(2) });
    }
    if (o.main && i % 3 === 1) { // boards hung across the lane, as in the photo
      const y = Y - .55, w = o.R - .25, x = (u + e) / 2; for (const [a, c, d] of [[-w, -.5, 0], [.5, w, 0]]) { const F = (v, h) => f(x, h, -v), B = (v, h) => f(x - .06, h, v), hex = i % 2 ? 0xb8933c : 0x4d7f94; panel(b, F, a, c, y, y + .5, d, hex); panel(b, B, -c, -a, y, y + .5, d, hex); }
    }
  }
}
// Domes on the two crossings: ribs, glazing and an apex cap; the upper one rises from a green octagon.
// Vaults run in from the directions in `open`, so the lower glazing is left out there.
function dome(cx, cz, y, R, h, sides, ring, glassHex, open) {
  const P = (r, k, up) => { const a = 2 * Math.PI * k / sides; return [cx + Math.cos(a) * r, y + up, cz + Math.sin(a) * r]; }, N = 5;
  const near = a => open.some(o => Math.cos(a - o) > .9);
  for (let k = 0; k < sides; k++) for (let j = 0; j < N; j++) {
    if (j < 2 && near(2 * Math.PI * (k + .5) / sides)) continue;
    const a = Math.PI / 2 * j / N, c = Math.PI / 2 * (j + 1) / N, r0 = R * Math.cos(a), r1 = j === N - 1 ? .01 : R * Math.cos(c), h0 = h * Math.sin(a), h1 = h * Math.sin(c), q = [P(r0, k + 1, h0), P(r0, k, h0), P(r1, k, h1), P(r1, k + 1, h1)], hex = j < 2 ? glassHex : silver;
    if (j === N - 1) { addTri(b, q[0], q[1], q[2], jitter(b, 0xaab0b2, .05)); addTri(b, ...[q[1], q[0], q[2]].map(v => [v[0], v[1] - .12, v[2]]), milk); } else { addQuad(b, ...q, jitter(b, hex, .06)); addQuad(b, ...[q[1], q[0], q[3], q[2]].map(v => [v[0], v[1] - .12, v[2]]), jitter(b, milk, .03), (k + j) % 3 ? 0 : GLOW); }
  }
  // Boxed flat roof in the corners between the vaults.
  for (let k = 0; k < 16; k++) { const m = 2 * Math.PI * (k + .5) / 16; if (near(m)) continue; const p = (r, j) => { const a = 2 * Math.PI * j / 16; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; }, A = p(ring, k), B = p(ring, k + 1), C = p(R - .25, k + 1), D = p(R - .25, k), at = (v, yy) => [v[0], yy, v[1]], T = G + 5.62, S = G + 4.35;
    addQuad(b, at(B, T), at(A, T), at(D, T), at(C, T), jitter(b, 0x2f6b58, .05)); addQuad(b, at(A, S), at(B, S), at(C, S), at(D, S), soffit); addQuad(b, at(B, S), at(A, S), at(A, T), at(B, T), cream); addQuad(b, at(D, S), at(C, S), at(C, y + .1), at(D, y + .1), cream); }
}
const dirs = v => v.map(([x, z]) => Math.atan2(z, x));
dome(-7.9, -59.4, G + 5.6, 5.7, 5.2, 20, 8.6, 0x4f8d7e, dirs([[1.4, 11], [-10.6, -83], [-95.4, 28.6], [24, -6.6]])); dome(2.3, 19.7, G + 5.3, 5.3, 4.9, 20, 6, silverLo, dirs([[6.9, 53], [-1.4, -11], [-90, 21], [159, -47]]));
for (const [x, z] of [[-13.1, -54.9], [-3.3, -53.9], [-12.6, -64.4], [-2.6, -64], [-1.9, 24.5], [7.3, 23.5], [-2.8, 15.6], [6.3, 14.3]]) addBox(b, x - .24, x + .24, G - 1.1, G + 5.2, z - .24, z + .24, cream, 0, { top: false });

// Mouths: tiled piers beside the lane and a bowed name board under the end of the vault.
function gate(at, dir, w, g, text, size) {
  const d = Math.hypot(...dir), nx = dir[0] / d, nz = dir[1] / d, f = (u, y, o = 0) => [at[0] + nz * u + nx * o, y, at[1] - nx * u + nz * o], r = (u, y, o = 0) => f(-u, y, -o), y0 = G + g + 4.7, n = 8;
  for (const s of BOTH) { for (const [t, k] of [[f, s], [r, -s]]) { bar(b, t, k * w - .4, k * w + .4, G + g - .7, y0 + .2, 0, .4, 0x8f8d86); bar(b, t, k * w - .46, k * w + .46, G + g - .7, G + g + .6, 0, .47, 0x55575a); panel(b, t, k * w - .16, k * w + .16, G + g + 2.6, G + g + 3.6, .42, 0xe6cf9c, GLOW); }
    coll.push({ pts: [f(s * w - .46, 0, .47), f(s * w + .46, 0, .47), f(s * w + .46, 0, -.47), f(s * w - .46, 0, -.47)].map(v => [+v[0].toFixed(2), +v[2].toFixed(2)]), h: +(g + 4.9).toFixed(2) }); }
  const W = w + .5, bow = u => 1.05 * (1 - (u / W) ** 2);
  for (const t of [f, r]) for (let i = 0; i < n; i++) { const a = -W + i * 2 * W / n, c = a + 2 * W / n; addQuad(b, t(a, y0 + bow(a), .45), t(c, y0 + bow(c), .45), t(c, y0 + 1.5 + bow(c), .45), t(a, y0 + 1.5 + bow(a), .45), 0x2f5f6b); if (t === f) { addQuad(b, f(a, y0 + 1.5 + bow(a), .45), f(c, y0 + 1.5 + bow(c), .45), f(c, y0 + 1.5 + bow(c), -.45), f(a, y0 + 1.5 + bow(a), -.45), rib); addQuad(b, f(a, y0 + bow(a), -.45), f(c, y0 + bow(c), -.45), f(c, y0 + bow(c), .45), f(a, y0 + bow(a), .45), rib); }
    for (const h of [0, 1.42]) addQuad(b, t(a, y0 + h + bow(a), .5), t(c, y0 + h + bow(c), .5), t(c, y0 + h + .12 + bow(c), .5), t(a, y0 + h + .12 + bow(a), .5), 0xc08a3a); }
  signText(b, (u, y, o) => f(u, y + bow(u), .48 + (o || 0)), text, 0, y0 + .42, size, { bucket: GLOW, gap: .14 });
}
gate([9.7, 76.7], [7, 53], 3.75, -1.6, '서귀포매일올레시장', .74); gate([-19.2, -147.8], [-10.6, -83], 3.75, -.7, '서귀포매일올레시장', .74);
gate([156, -26], [159, -47], 3.9, -2.4, '매일올레시장', .85); gate([-91.6, 40.7], [-90, 21], 3.9, 1.67, '매일올레시장', .85); gate([-102, -31.3], [-95, 28.6], 3.9, 2.96, '올레시장', .9);
{ const p = LANES[7].b; addBox(b, p[0] - .3, p[0] + .3, 0, G - 3.5, p[1] - .3, p[1] + .3, 0x55575a); } // buried foot, the lowest point
if (process.env.COLL) (await import('node:fs')).writeFileSync(process.env.COLL, JSON.stringify(coll));
await finishModel(b, id, { quantum: .006, fine: 1, indoors: 14 });
