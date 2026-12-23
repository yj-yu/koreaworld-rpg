// Aquarium on the 2012 Expo site in Yeosu. A tour listing gives the address
// Odongdo-ro 61-11, four storeys above ground, at 34.74626 N, 127.74871 E; the
// building tiles hold three joined blocks there (33, 26 and 15 m) with a low
// link between them. Outlines and heights follow the tiles. The cladding, the
// wave bands, windows, entrance and forecourt are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2012, [.5, .52, .46]), id = 'aqua-yeosu-expo', G = 3.4;   // floor; y = 0 is 2.5 m above sea level
const glass = 0x4a6673, frame = 0x6d777c, white = 0xc3c8c8, roofC = 0x8b8f8e, base = 0x74726d;
const sea = [0x33505f, 0x446774, 0x66868f, 0x92a8ac, 0xb3bfc0, white];
const A = [[-46.4, 20], [-72.7, 19.2], [-67.7, -16.4], [-64.7, -23.5], [-19.6, -21.9], [0, -1.1], [-1.8, 19.2]];
const B = [[-9.4, -17.3], [3.5, .3], [36, -6.2], [50.5, -10.3], [57.9, -33.4], [9, -28.5], [-12.6, -23.8]];
const C = [[2, 12.7], [2.3, 18.5], [18, 19.8], [34.2, 20.5], [70.9, 17.7], [49.9, -2.6], [37.1, -2.4], [19, -.1], [1.6, 3.1]];
const area = p => p.reduce((s, v, i) => { const w = p[(i + 1) % p.length]; return s + v[0] * w[1] - w[0] * v[1]; }, 0);
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { l, f: (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d] }; };
// Outline with the outside on the right-hand normal and the corners eased.
function eased(p, r) {
  const o = area(p) < 0 ? p : [...p].reverse(), out = [], n = o.length;
  o.forEach((v, i) => {
    const a = o[(i + n - 1) % n], c = o[(i + 1) % n], la = Math.hypot(a[0] - v[0], a[1] - v[1]), lc = Math.hypot(c[0] - v[0], c[1] - v[1]);
    const ka = Math.min(r, la * .45) / la, kc = Math.min(r, lc * .45) / lc;
    for (let k = 0; k <= 3; k++) { const t = k / 3, s = 1 - t; out.push([0, 1].map(j => s * s * (v[j] + (a[j] - v[j]) * ka) + 2 * s * t * v[j] + t * t * (v[j] + (c[j] - v[j]) * kc))); }
  });
  return out;
}
const swell = (s, k) => Math.sin(s * .085 + k * 1.3) * 1.5 + Math.sin(s * .037 + k * .8) * 1.3;
// One block: panels toned from deep water to foam, projecting wave ledges,
// scattered slot windows, parapet and roof.
function block(p, top, { r = 5, rows, seed = 0, waves = 3, low = G + .4, skip = () => false }) {
  const q = eased(p, r), n = q.length, h = (top - low) / rows; let s = seed;
  const c = q.reduce((a, v) => [a[0] + v[0] / n, a[1] + v[1] / n], [0, 0]);
  for (let i = 0; i < n; i++) {
    const { l, f } = edge(q[i], q[(i + 1) % n]), m = Math.max(1, Math.round(l / 3.5)), w = l / m;
    panel(b, f, 0, l, low, top, 0, 0x4c5a60); panel(b, f, 0, l, 0, low, .12, base); addQuad(b, f(0, low, .12), f(l, low, .12), f(l, low, 0), f(0, low, 0), base);
    for (let k = 0; k < m; k++) for (let j = 0; j < rows; j++) {
      const u = k * w, y = low + j * h, at = (y + h / 2 - low) / (top - low) * 6.4 - .7 + swell(s + u, 0) * .42;
      if (skip(f(u + w / 2, y + h / 2), y)) continue;
      const slot = m > 2 && j > 0 && j < rows - 1 && b.rng() < .07;
      if (slot) { panel(b, f, u + .1, u + w - .1, y + h * .25, y + h * .8, .05, jitter(b, glass, .2), b.rng() < .55 ? GLOW : 0); panel(b, f, u, u + w, y + .02, y + h * .22, .07, sea[4]); panel(b, f, u, u + w, y + h * .83, y + h, .07, sea[4]); continue; }
      panel(b, f, u + .025, u + w - .025, y + .025, y + h - .025, .07, jitter(b, sea[Math.max(0, Math.min(5, Math.round(at + (b.rng() - .5) * .9)))], .05));
    }
    for (let g = 0; g < waves; g++) { // ledges that rise and fall round the block
      const at = u => low + (top - low) * (.3 + g * .56 / Math.max(1, waves - 1)) + swell(s + u, g) * (top - low) / 34;
      for (let k = 0; k < m; k++) { const a = k * w, e = a + w, y = at(a), z = at(e), d = .75 - g * .12, H = .34;
        if (skip(f(a + w / 2, y), y)) continue;
        addQuad(b, f(a, y, d), f(e, z, d), f(e, z + H, d), f(a, y + H, d), white);
        addQuad(b, f(a, y + H, d - .004), f(e, z + H, d - .004), f(e, z + H + .25, .05), f(a, y + H + .25, .05), white);   // loose strips: the far model leaves them out
        addQuad(b, f(a, y, .05), f(e, z, .05), f(e, z, d - .008), f(a, y, d - .008), 0x8a9698);
        if (g === 1) addQuad(b, f(a, y + .1, d + .01), f(e, z + .1, d + .01), f(e, z + .2, d + .01), f(a, y + .2, d + .01), 0xb7cdd0, GLOW); } }
    panel(b, f, 0, l, top - .05, top + .7, .35, white); addQuad(b, f(0, top - .05, 0), f(l, top - .05, 0), f(l, top - .05, .35), f(0, top - .05, .35), 0x8a9698); addQuad(b, f(0, top + .7, .35), f(l, top + .7, .35), f(l, top + .7, -.5), f(0, top + .7, -.5), white); addQuad(b, f(l, top + .7, -.5), f(0, top + .7, -.5), f(0, top - .5, -.5), f(l, top - .5, -.5), shade(white, .8));
    const P = f(0, top - .5, -.5), Q = f(l, top - .5, -.5); addTri(b, P, Q, [c[0], top - .5, c[1]], jitter(b, roofC, .03));
    s += l;
  }
}
const lobby = (v, y) => v[2] > 17.5 && v[0] > -31 && v[0] < 21 && y < G + 4;
block(A, 33.8, { rows: 11, waves: 4, skip: lobby });
block(B, 27.8, { rows: 9, waves: 3, seed: 40 });
block(C, 17.3, { rows: 5, waves: 2, seed: 95, skip: lobby });

// Glazed link between the blocks, seen over the entrance and at both ends.
const DT = 11, D = [[[-19.6, -21.9], [-11.6, -21.9], [-9.4, -17.3], [0, -1.1]], [[-9.4, -17.3], [3.5, .3], [1.6, 3.1], [0, -1.1]], [[3.5, .3], [36, -6.2], [37.1, -2.4], [1.6, 3.1]], [[1.6, 3.1], [2, 12.7], [-1.2, 12.6], [0, -1.1]]];
for (const q of D) { const o = area(q) < 0 ? q : [...q].reverse(); addQuad(b, ...o.map(v => [v[0], DT, v[1]]), 0x55707b); }
for (const [p, q] of [[[-11.6, -21.9], [-19.6, -21.9]], [[37.1, -2.4], [36, -6.2]], [[-1.6, 17.4], [2.2, 17.4]]]) { const { l, f } = edge(p, q), n = Math.max(2, Math.round(l / 1.6)); curtainWall(b, f, 0, l, G, DT, { cols: n, rows: 4, glass, frame, lit: .5 }); bar(b, f, 0, l, 0, G, -.1, .1, base); bar(b, f, 0, l, DT, DT + .4, -.2, .2, white); }
addQuad(b, [-1.8, DT, 17.4], [2.3, DT, 17.4], [2.3, DT, 12.6], [-1.8, DT, 12.6], 0x55707b);
// Rooftops: plant rooms with louvres and a long rooflight over the main tank.
for (const [x, z, w, d, y, h] of [[-52, -8, 6, 4, 33.3, 2.2], [-28, 8, 4, 3, 33.3, 1.9], [-60, 9, 3, 3, 33.3, 1.7], [22, -17, 6, 4, 27.3, 2], [42, -22, 4, 3, 27.3, 1.8], [30, 9, 5, 3, 16.8, 2], [50, 9, 3, 3, 16.8, 1.6]]) {
  addBox(b, x - w, x + w, y - .05, y + h, z - d, z + d, 0x9aa09f); for (const [n, e, o] of [['front', d, w], ['back', d, w], ['left', w, d], ['right', w, d]]) for (let k = 0; k < 5; k++) panel(b, wallFrame(n, e, x, z), -o + .3, o - .3, y + .3 + k * .28, y + .44 + k * .28, .03, 0x646c6e); }
for (let i = 0; i < 9; i++) { const x = -46 + i * 3; addQuad(b, [x, 33.5, -6], [x + 2.8, 33.5, -6], [x + 2.8, 34.5, -9], [x, 34.5, -9], 0x7d8e93); addQuad(b, [x, 33.5, 6 - 9 + .1], [x + 2.8, 33.5, -2.9], [x + 2.8, 34.4, -6], [x, 34.4, -6], jitter(b, glass, .1), GLOW); }

// Lobby glazing across the foot of both blocks, doors at the joint.
const ZL = 20.5, F = wallFrame('front', ZL), L0 = -30.5, L1 = 20.5, LT = G + 6.6;
addBox(b, L0, L1, 0, G + .05, 17.5, ZL, base);
curtainWall(b, F, L0, -6.2, G + .35, LT - .5, { cols: 12, rows: 3, glass, frame, lit: .42, bar: .07, depth: .14 });
curtainWall(b, F, 6.2, L1, G + .35, LT - .5, { cols: 7, rows: 3, glass, frame, lit: .42, bar: .07, depth: .14 });
curtainWall(b, F, -6.2, 6.2, G + 3.1, LT - .5, { cols: 6, rows: 1, glass, frame, lit: .7, bar: .07, depth: .14 });
panel(b, F, L0, L1, G - .1, G + .38, .05, 0x6b6f70);
for (const [s, x] of [['left', -L0], ['right', L1]]) curtainWall(b, wallFrame(s, x, 0, 19.2), -1.35, 1.35, G + .1, LT - .5, { cols: 2, rows: 3, glass, frame, lit: .5 });
for (const x of [-4.65, -1.55, 1.55, 4.65]) { bar(b, F, x - 1.5, x + 1.5, G, G + 3.1, 0, .22, 0x4d575c); for (const s of BOTH) { panel(b, F, x + (s < 0 ? -1.36 : .05), x + (s < 0 ? -.05 : 1.36), G + .1, G + 2.6, .235, 0x8fa3a6, GLOW); bar(b, F, x + s * .16 - .025, x + s * .16 + .025, G + .85, G + 1.75, .24, .32, 0xb0b6b6); } panel(b, F, x - 1.36, x + 1.36, G + 2.7, G + 3, .235, 0x7b9096, GLOW); }
bar(b, F, L0 - .3, L1 + .3, LT - .5, LT + .25, -1.5, .5, white); addQuad(b, [L0 - .3, LT + .25, 20], [L1 + .3, LT + .25, 20], [L1 + .3, LT + .25, 18.4], [L0 - .3, LT + .25, 18.4], roofC);
// Swept canopy on raking props, with the name on its edge.
const cw = x => 23.4 + 5.2 * Math.cos((x + 1) / 21 * Math.PI / 2) ** .8, cy = x => LT - 1.55 + .9 * (Math.abs(x + 1) / 21) ** 2, N = 20;
for (let i = 0; i < N; i++) { const x = -22 + i * 42 / N, e = x + 42 / N, za = i ? cw(x) : 22.2, zb = i < N - 1 ? cw(e) : 22.2, ya = cy(x), yb = cy(e);
  addQuad(b, [x, ya + .55, za], [e, yb + .55, zb], [e, yb + .8, ZL], [x, ya + .8, ZL], 0xa9afaf); addQuad(b, [x, ya, ZL], [e, yb, ZL], [e, yb, zb], [x, ya, za], 0xb1b3ae);
  addQuad(b, [x, ya, za], [e, yb, zb], [e, yb + .55, zb], [x, ya + .55, za], white);
  if (i % 3 === 1) addPolyFrustum(b, { cx: (x + e) / 2, cz: 23.2, y0: ya - .05, y1: ya + .02, r0: .3, r1: .3, sides: 8, hex: 0xe9dfc4, bucket: GLOW, capBot: true, capTop: false }); }
for (const x of [-16, -8.5, 6.5, 14]) for (const s of BOTH) addStrut(b, [x, G, 23.4], [x + s * 1.1, cy(x) + .1, 23.4 + (s + 1) * .6], .11, white);
{ const S = wallFrame('front', 20.72, -1); bar(b, S, -12.6, 12.6, LT + .25, LT + 3.3, -1.5, .12, 0x35586a); signText(b, S, '여수 엑스포 해양아쿠아리움', 0, LT + 1.45, 1.5, { d: .15, bucket: GLOW, gap: .26, w: .12 }); }

// Forecourt: slabs over a buried bed, steps at the low west end, planters.
addBox(b, -34, 26, 0, G - .03, ZL - 1, 34, 0x77746c);
paving(b, -33.9, 25.9, ZL, 33.9, G, { size: 1.4, hex: 0x99958a, bed: false }); addBox(b, -1.9, -1.2, G, G + .02, 21.2, 33.6, 0x9d8748);
for (let i = 0; i < 9; i++) addBox(b, -34 - (i + 1) * .36, -34 - i * .36, 0, G - (i + 1) * .17, 22, 33.5, shade(0x99958a, i % 2 ? 1.05 : .92));
handrail(b, [[-34, G, 21.6], [-34, G, 20.7]], { rails: 2 });
for (const z of [22, 27.7, 33.5]) handrail(b, [[-37.2, G - 1.6, z], [-34, G, z]], { rails: 2, step: 1.6 });
let seed = 5;
for (const [x, z] of [[-26, 25.5], [-26, 31], [20, 25.5], [20, 31]]) { addBox(b, x - 3, x + 3, G, G + .5, z - .9, z + .9, 0x8b8980); addBox(b, x - 2.8, x + 2.8, G + .5, G + .54, z - .7, z + .7, 0x4b4236);
  for (let k = 0; k < 5; k++) addBlob(b, { x: x - 2.2 + k * 1.1, y: G + .8, z: z + (k % 2 ? .15 : -.15), rx: .7, ry: .45, rz: .6, midHex: k % 2 ? 0x44563a : 0x53623f, jit: .22, sub: 0, seed: seed += 7 });
  for (let k = 0; k < 3; k++) addBox(b, x - 2.4, x + 2.4, G + .42, G + .47, z + 1.05 + k * .17, z + 1.18 + k * .17, 0x7d6047, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * 2 - .05, x + s * 2 + .05, G, G + .42, z + 1.05, z + 1.5, 0x4d555a); }
for (const x of [-18, -11, 9, 15]) { addPolyFrustum(b, { cx: x, cz: 32.6, y0: G, y1: G + 5.2, r0: .09, r1: .06, sides: 8, hex: 0x535c61 }); addBox(b, x - .6, x + .6, G + 5.2, G + 5.3, 32.45, 32.75, 0x535c61, 0, { bottom: true }); addBox(b, x - .5, x + .5, G + 5.16, G + 5.21, 32.5, 32.7, 0xf0dfba, GLOW, { bottom: true }); }
for (let i = 0; i < 12; i++) if (i < 5 || i > 6) addPolyFrustum(b, { cx: -16 + i * 2.7, cz: 33.4, y0: G, y1: G + .75, r0: .1, r1: .09, sides: 8, hex: 0x7a8082 });
await finishModel(b, id, { quantum: .004, fine: 1 });
