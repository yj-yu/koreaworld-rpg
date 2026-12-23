// Saemangeum Promotion Hall, Saemangeum-ro 6, Byeonsan-myeon, Buan, at the
// south end of the sea wall. Tourism listings give the address, a pin 46 m from
// here and an observatory deck on the third floor with telescopes. The plan is
// the mapped 2,328 m2 outline: a wing 92 m from tip to tip with a blunt arm to
// the south. Heights, sloping parapets, glass and panel layout, the lookout on
// the roof and the forecourt are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(339, [.6, .54, .42]), id = 'rural-buan-saemangeum', RY = .558;
const G = 4.7, F = G + .3;                                       // forecourt and hall floor
const white = 0xbfc1bd, grey = 0x868d90, dark = 0x394247, frame = 0x56626a, glass = 0x43606d, pale = 0x7d98a2, stone = 0x888177, roofC = 0x9aa1a2, blue = 0x33607f;
const c0 = Math.cos(RY), s0 = Math.sin(RY), mix = (a, c, t) => a + (c - a) * t;
// Outline from the map [x east, z south, parapet above the floor].
const P = [[5.4, -.6, 10], [-.8, 27.1, 8.2], [-10.8, 28, 8.2], [-21.5, 10.9, 9.4], [-46.2, -2.6, 13.4], [-12.8, -27.7, 9.8], [44.6, -27, 14.2]].map(([x, z, h]) => [x * c0 - z * s0, x * s0 + z * c0, F + h]);
const n = P.length, H = [-3.9 * c0 + 8.4 * s0, -3.9 * s0 - 8.4 * c0], HY = F + 10.6;

// One side: frame, length, parapet line.
const side = i => {
  const [x0, z0, h0] = P[(i + 1) % n], [x1, z1, h1] = P[i], len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
  return { len, top: u => mix(h0, h1, u / len), f: (u, y, d = 0) => [x0 + dx * u - dz * d, y, z0 + dz * u + dx * d] };
};
const quad = (f, u0, u1, a0, a1, t0, t1, d, hex, k = 0) => addQuad(b, f(u0, a0, d), f(u1, a1, d), f(u1, t1, d), f(u0, t0, d), hex, k);
// Panels between a level line and the sloping parapet, with open joints.
function clad(s, u0, u1, lo, d, hex, w = 1.5, h = 1.3, hi = 0) {
  const m = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / m, T = u => hi || s.top(u);
  quad(s.f, u0, u1, lo, lo, T(u0), T(u1), d, shade(hex, .52));
  for (let i = 0; i < m; i++) { const p = u0 + i * a + .014, q = p + a - .028; for (let y = lo; y < Math.max(T(p), T(q)) - .05; y += h) { const t0 = Math.min(y + h - .014, T(p)), t1 = Math.min(y + h - .014, T(q)); if (t0 - y < .08 || t1 - y < .08) continue; quad(s.f, p, q, y + .014, y + .014, t0, t1, d + .018, jitter(b, hex, .035)); } }
}
// Glass cells clipped by the parapet line.
function glaze(s, u0, u1, lo, off, { w = 1.6, h = 1.95, lit = .35, d = -.25, hi = 0, fin = 0 } = {}) {
  const m = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / m, T = u => hi || s.top(u) - off;
  for (let i = 0; i < m; i++) { const p = u0 + i * a, q = p + a; for (let y = lo; y < Math.max(T(p), T(q)) - .05; y += h) { const on = b.rng() < lit; quad(s.f, p, q, Math.min(y, T(p)), Math.min(y, T(q)), Math.min(y + h, T(p)), Math.min(y + h, T(q)), d, on ? shade(pale, .6 + b.rng() * .25) : jitter(b, glass, .13), on ? GLOW : 0); } }
  for (let y = lo; y < Math.max(T(u0), T(u1)); y += h) { let e0 = u0, e1 = u1; if (!hi) { const t0 = T(u0), t1 = T(u1), at = u0 + (u1 - u0) * (y - t0) / ((t1 - t0) || 1e-6); if (y > t0 && t1 > t0) e0 = at; if (y > t1 && t0 > t1) e1 = at; } bar(b, s.f, e0, e1, y - .035, y + .035, d, d + .1, frame); }
  for (let i = 0; i <= m; i++) { const u = Math.min(u1 - .03, Math.max(u0 + .03, u0 + i * a)), D = fin && i % 2 === 0 ? fin : .12; bar(b, s.f, u - .035, u + .035, lo, T(u), d, d + D, D > .12 ? white : frame); }
  for (const u of [u0, u1]) { const q = [s.f(u, lo, d), s.f(u, lo, 0), s.f(u, T(u), 0), s.f(u, T(u), d)]; if (u === u0) q.reverse(); addQuad(b, ...q.reverse(), shade(white, .8)); }
}
const plinth = (s, u0, u1, y0, y1, d) => { panel(b, s.f, u0, u1, y0, y1, d, shade(stone, .55)); const m = Math.round((u1 - u0) / 1.3), a = (u1 - u0) / m, k = Math.round((y1 - y0) / .62), h = (y1 - y0) / k; for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) panel(b, s.f, u0 + i * a + .014, u0 + (i + 1) * a - .014, y0 + j * h + .014, y0 + (j + 1) * h - .014, d + .015, jitter(b, stone, .1)); };

for (let i = 0; i < n; i++) {
  const s = side(i), l = s.len, low = i > 1 && i < 6 ? 1.4 : 3.9;
  plinth(s, 0, l, low, F + .5, .05); panel(b, s.f, 0, l, 0, low, .05, shade(stone, .7));
  if (i === 0) { // inner side of the south arm: glazed entrance hall
    glaze(s, 1.4, l - .4, F + .05, 1.3, { lit: .5, fin: .5 }); clad(s, 0, 1.4, F + .5, 0, white); clad(s, l - .4, l, F + .5, 0, white);
  } else if (i === 6) { // long side of the east wing over the forecourt
    glaze(s, .4, l * .7, F + .05, 1.5, { lit: .42, fin: .5 }); clad(s, l * .7, l, F + .5, 0, white); clad(s, 0, .4, F + .5, 0, white);
  } else if (i === 1) { // blunt end of the arm
    glaze(s, 1.2, l - 1.2, F + .7, 1.5, { lit: .4 }); clad(s, 0, 1.2, F + .5, 0, white); clad(s, l - 1.2, l, F + .5, 0, white);
  } else {
    // Sea and road sides: panels, two ribbons of windows, a lookout strip near the tip.
    const a = l * .1, c = l * .9; clad(s, 0, l, F + .5, 0, white, 1.7, 1.35);
    const lv = i === 5 || i === 4 ? [F + 1.2, F + 5.4] : [F + 1.2, F + 5.2];
    for (const y of lv) { const m = Math.round((c - a) / 1.7), w = (c - a) / m; for (let k = 0; k < m; k++) { const on = b.rng() < .3; panel(b, s.f, a + k * w, a + (k + 1) * w, y, y + 1.9, .045, on ? pale : jitter(b, glass, .2), on ? GLOW : 0); bar(b, s.f, a + k * w - .035, a + k * w + .035, y, y + 1.9, .045, .13, frame); }
      bar(b, s.f, a - .1, c + .1, y - .16, y, .02, .24, grey); bar(b, s.f, a - .1, c + .1, y + 1.9, y + 2.06, .02, .55, grey); for (const u of [a - .1, c]) bar(b, s.f, u, u + .1, y, y + 1.9, .02, .24, grey); }
  }
  // Parapet cap following the slope, a dark reveal below it.
  for (const [d0, d1, a, c, hex] of [[-.05, .22, -.5, .16, white], [-.02, .06, -.66, -.5, dark]]) {
    const t0 = s.top(0), t1 = s.top(l); quad(s.f, 0, l, t0 + a, t1 + a, t0 + c, t1 + c, d1, hex);
    addQuad(b, s.f(0, t0 + c, d1), s.f(l, t1 + c, d1), s.f(l, t1 + c, -.45), s.f(0, t0 + c, -.45), hex); addQuad(b, s.f(0, t0 + a, d0), s.f(l, t1 + a, d0), s.f(l, t1 + a, d1), s.f(0, t0 + a, d1), shade(hex, .7));
    addQuad(b, s.f(l, t1 + c, -.45), s.f(l, t1 - .6, -.45), s.f(0, t0 - .6, -.45), s.f(0, t0 + c, -.45), shade(hex, .8));
  }
  // Roof plane from the hub to this side, in folded metal strips.
  const [x0, z0, y0] = P[(i + 1) % n], [x1, z1, y1] = P[i], m = Math.max(2, Math.round(l / 2.6));
  for (let k = 0; k < m; k++) for (const [r0, r1] of [[0, .5], [.5, 1]]) { const q = (t, r) => [mix(H[0], mix(x0, x1, t), r), mix(HY, mix(y0, y1, t), r) - .35, mix(H[1], mix(z0, z1, t), r)]; const v = [q(k / m, r1), q((k + 1) / m, r1), q((k + 1) / m, r0), q(k / m, r0)], c = jitter(b, roofC, .04); if (r0 === 0) addTri(b, v[0], v[1], v[2], c); else addQuad(b, ...v, c); }
}
// Entrance in the corner of the forecourt.
{
  const s = side(6), f = s.f, u = 6.2; slabF(f, u - 3.4, u + 3.4, F + 3, F + 3.35, 0, 3.6, white); slabF(f, u - 3.45, u + 3.45, F + 3.1, F + 3.22, .1, 3.65, blue);
  for (const e of BOTH) { const p = f(u + e * 3, 0, 3.1); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G, y1: F + 3, r0: .14, r1: .14, sides: 10, hex: white, capTop: false }); }
  bar(b, f, u - 2.3, u + 2.3, F, F + 2.75, -.15, .5, frame);
  for (const e of BOTH) for (const k of [0, 1]) { const a = u + e * (.08 + k * 1.1), c = a + e * 1; panel(b, f, Math.min(a, c), Math.max(a, c), F + .1, F + 2.5, .52, 0x86a0a8, GLOW); const h = u + e * (k ? 1.32 : .98); bar(b, f, h - .02, h + .02, F + .9, F + 1.5, .52, .6, 0xb4b7b2); }
  panel(b, f, u - 2.2, u + 2.2, F + 1.2, F + 1.27, .53, 0x5a7f98);
  for (const e of [-2, 0, 2]) slabF(f, u + e - .3, u + e + .3, F + 2.965, F + 3.01, 1.4, 1.7, 0xffeccb, GLOW);
  slabF(f, u - 3.6, u + 3.6, G - .5, F, .06, 3.9, 0x969189); slabF(f, u - 3.9, u + 3.9, G - .5, G + .16, .06, 4.25, 0x8b877f);
  // Name in raised letters along the wing.
  bar(b, f, 15.4, 28.6, F + 6.15, F + 7.75, .26, .36, white); signText(b, f, '새만금홍보관', 22, F + 6.4, 1.1, { d: .4, bucket: 0, gap: .5, w: .12, hex: 0x28465c });
}
function slabF(f, u0, u1, y0, y1, d0, d1, hex, k = 0) { bar(b, f, u0, u1, y0, y1, d0, d1, hex, k); }

// Third floor lookout: glass drum on the roof with a railed deck.
const [hx, hz] = H, D0 = F + 9.2, D1 = F + 10.9, S = 28, ring = (r, y, i) => { const a = i / S * 2 * Math.PI; return [hx + Math.sin(a) * r, y, hz + Math.cos(a) * r]; };
for (let i = 0; i < S; i++) {
  const band = (r0, y0, r1, y1, hex, k = 0) => addQuad(b, ring(r0, y0, i), ring(r0, y0, i + 1), ring(r1, y1, i + 1), ring(r1, y1, i), hex, k);
  band(8.1, D0, 8.1, D1 - .02, jitter(b, white, .03)); band(8.1, D1 - .02, 8.25, D1 - .02, grey); band(8.25, D1 - .02, 8.25, D1 + .14, white); band(8.25, D1 + .14, 5.3, D1 + .14, jitter(b, 0x8b8a83, .05));
  const on = b.rng() < .5; band(5.4, D1 + .14, 5.4, D1 + .6, white); band(5.4, D1 + .6, 5.4, D1 + 3.1, on ? shade(pale, .9 + b.rng() * .3) : jitter(b, glass, .18), on ? GLOW : 0); band(5.4, D1 + 3.1, 6.7, D1 + 3.2, shade(white, .8)); band(6.7, D1 + 3.2, 6.7, D1 + 3.6, white); band(6.7, D1 + 3.6, 3.4, D1 + 4.05, jitter(b, roofC, .04)); band(3.4, D1 + 4.05, 3.4, D1 + 4.3, blue);
  addTri(b, ring(3.4, D1 + 4.3, i), ring(3.4, D1 + 4.3, i + 1), [hx, D1 + 4.6, hz], jitter(b, roofC, .04));
  addStrut(b, ring(5.42, D1 + .6, i), ring(5.42, D1 + 3.1, i), .05, frame); addStrut(b, ring(5.43, D1 + 1.7, i), ring(5.43, D1 + 1.7, i + 1), .035, frame);
  addStrut(b, ring(8.05, D1 + .14, i), ring(8.05, D1 + 1.25, i), .03, grey); for (const h of [.45, .85, 1.25]) addStrut(b, ring(8.05, D1 + .14 + h - .1, i), ring(8.05, D1 + .14 + h - .1, i + 1), h > 1 ? .035 : .018, grey);
  if (i % 7 === 3) { const p = ring(7.4, D1 + .14, i), q = ring(7.75, D1 + 1.45, i), o = ring(7.1, D1 + 1.38, i); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: D1 + .14, y1: D1 + 1.35, r0: .12, r1: .05, sides: 7, hex: dark }); addStrut(b, o, q, .11, blue); }
}
addPolyFrustum(b, { cx: hx, cz: hz, y0: D1 + 4.5, y1: D1 + 5.4, r0: .08, r1: .04, sides: 6, hex: grey });

// Forecourt slab filling the angle of the building, with kerb and steps.
const A = P[0], B = P[1], E = [mix(P[6][0], A[0], .22), mix(P[6][1], A[1], .22)], O = [mix(A[0], (B[0] + E[0]) / 2, 1.42), mix(A[1], (B[1] + E[1]) / 2, 1.3)];
{
  const cell = (t, r) => { const bx = mix(A[0], B[0], t), bz = mix(A[1], B[1], t), ex = mix(E[0], O[0], t), ez = mix(E[1], O[1], t); return [mix(bx, ex, r), G + .02, mix(bz, ez, r)]; };
  const NT = 16, NR = 22; for (let i = 0; i < NT; i++) for (let k = 0; k < NR; k++) { const stripe = (i + 2 * k) % 9 === 0; addQuad(b, cell((i + 1) / NT, k / NR), cell((i + 1) / NT, (k + 1) / NR), cell(i / NT, (k + 1) / NR), cell(i / NT, k / NR), jitter(b, stripe ? 0x6f7476 : 0x918d85, .06)); }
  for (const [p, q] of [[B, O], [O, E]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, f = (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d]; for (let k = 0; k < 3; k++) { const y1 = G + .08 - k * .32; bar(b, f, 0, l, 2.8, y1, -.4 + k * .42, k * .42 + .02, k ? jitter(b, 0x8d8980, .05) : 0xa29d93); } }
  // Planters with clipped evergreens, benches, lamps, flagpoles.
  let seed = 11; for (const [t, r] of [[.8, .3], [.84, .5], [.42, .82], [.62, .93]]) { const [x, , z] = cell(t, r); addBox(b, x - 1.9, x + 1.9, G, G + .55, z - .6, z + .6, 0x7d786f); for (let k = 0; k < 4; k++) addBlob(b, { x: x - 1.25 + k * .83, y: G + .78, z, rx: .5, ry: .34, rz: .44, midHex: k % 2 ? 0x46523a : 0x535c40, seed: seed++ }); for (let k = 0; k < 3; k++) addBox(b, x - 1.1, x + 1.1, G + .42, G + .47, z + .85 + k * .17, z + .99 + k * .17, 0x7b6047, 0, { bottom: true }); for (const e of BOTH) addBox(b, x + e * .8 - .04, x + e * .8 + .04, G, G + .42, z + .87, z + 1.3, dark); }
  for (const [t, r] of [[.95, .15], [.97, .5], [.97, .95], [.5, .97], [.1, .97]]) { const [x, , z] = cell(t, r); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + 4, r0: .08, r1: .055, sides: 8, hex: frame }); addPolyFrustum(b, { cx: x, cz: z, y0: G + 4, y1: G + 4.3, r0: .2, r1: .24, sides: 8, hex: 0xffeccb, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: G + 4.3, y1: G + 4.4, r0: .32, r1: .2, sides: 8, hex: frame, capBot: true }); }
  for (const t of [.5, .57, .64]) { const [x, , z] = cell(t, .5); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + 8.5, r0: .07, r1: .035, sides: 8, hex: 0xa3a8a8 }); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .3, r0: .24, r1: .2, sides: 8, hex: stone }); }
  const [x, , z] = cell(.9, .72), f = wallFrame('front', .3, x, z); addBox(b, x - 3, x + 3, G, G + .3, z - .6, z + .6, 0x77716a); addBox(b, x - 2.7, x + 2.7, G + .3, G + 1.7, z - .3, z + .3, 0x8f897e); signText(b, f, '새만금', 0, G + .62, .8, { d: .015, hex: 0x2b2d2e, gap: .4 });
}
await finishModel(b, id, { fine: 1, quantum: .002 });
