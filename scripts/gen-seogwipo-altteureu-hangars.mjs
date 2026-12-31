// Three of the nineteen surviving wartime aircraft shelters of Altteureu
// Airfield, Sangmo-ri. The heritage wiki of the Academy of Korean Studies gives
// a dome-type concrete shelter 20 m wide, 4 m high and 10.5 m long. The way the
// shell narrows to the rear, its thickness, the turf on top, the bearing and
// the places of the two outer shelters are estimated.
import { BOTH, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, mulberry32, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1943), id = 'seogwipo-altteureu-hangars', G = 4;
const conc = 0x8d897f, stain = 0x6b675f, soil = 0x655a4b, turf = 0x787153, basalt = 0x4d4d4e;
const mix = (a, c, t) => a + (c - a) * t, m3 = (p, q, t) => p.map((v, i) => mix(v, q[i], t));

// One shelter: a low flat arch lofted from the wide mouth to the narrow tail.
function shelter(cx, cz, g, turn, { n = 30, seed = 1, front = true, floor = .024 } = {}) {
  const r = mulberry32(seed), c = Math.cos(turn), s = Math.sin(turn);
  const at = (x, y, z) => [cx + x * c + z * s, g + y, cz - x * s + z * c];
  const lump = Array.from({ length: 12 }, () => Array.from({ length: n + 1 }, () => r() - .5));
  // station 0 = mouth (z 5.25), 1 = tail (z -5.25): half width and height of the outside, then the inside
  // End both feet below ground, even when sin(pi) rounds above zero.
  const arc = (W, H, i, sq) => { const a = Math.PI * i / n, C = Math.cos(a), S = i === n ? 0 : Math.sin(a); return [-W * Math.sign(C) * Math.abs(C) ** (2 / sq), H * S ** (2 / sq)]; };
  const outer = (t, i) => { const [x, y] = arc(mix(10, 5.4, t ** 1.25), mix(4, 2.05, t ** 1.4), i, 2.35), k = lump[Math.round(t * 7)][i]; return at(x * (1 + k * .012), y > 0 ? y * (1 + k * .035) : -1.6, mix(5.25, -5.25, t)); };
  const inner = (t, i) => { const [x, y] = arc(mix(9.15, 4.6, t ** 1.25), mix(3.18, 1.35, t ** 1.4), i, 2.5); return at(x, y > 0 ? y : -.2, mix(5.25, -4.6, t)); };
  const T = 7, tint = (base, k) => shade(base, .9 + r() * .2 + k);
  for (let k = 0; k < T; k++) for (let i = 0; i < n; i++) {
    const t0 = k / T, t1 = (k + 1) / T, top = i > n * .2 && i < n * .8;
    // turf and earth lie on the crown, bare streaked concrete shows at the haunches and the lip
    const wave = Math.sin(i * .55 + k * 1.3 + seed) + Math.sin(i * .23 - k * .9 + seed * 2), green = k > 0 && (top ? wave > -1.7 : wave > .9);
    const hex = green ? shade(turf, .93 + wave * .07 + r() * .06) : shade(conc, .86 + wave * .04 + r() * .06);
    addQuad(b, outer(t0, i), outer(t0, i + 1), outer(t1, i + 1), outer(t1, i), hex);
    if (k < 5) addQuad(b, inner(t0 * 1.4, i), inner(Math.min(1, t1 * 1.4), i), inner(Math.min(1, t1 * 1.4), i + 1), inner(t0 * 1.4, i + 1), shade(stain, 1.2 + r() * .1 - t0 * .4));
  }
  for (let i = 0; i < n; i++) {
    // mouth: cast face, a darker drip band under its rim
    const A = inner(0, i), B = inner(0, i + 1), C = outer(0, i + 1), D = outer(0, i), m = (p, q, f) => p.map((v, j) => mix(v, q[j], f));
    addQuad(b, A, B, m(B, C, .3), m(A, D, .3), tint(stain, -.04)); addQuad(b, m(A, D, .3), m(B, C, .3), C, D, tint(conc, .06));
    if (i < n / 2) { const j = n - i; addQuad(b, inner(1, i), inner(1, j), inner(1, j - 1), inner(1, i + 1), shade(stain, .8)); addQuad(b, outer(1, j), outer(1, i), outer(1, i + 1), outer(1, j - 1), tint(turf, -.04)); }
  }
  // turf hangs over the lip in uneven tufts
  for (let i = Math.round(n * .22); i < n * .78; i++) {
    const p = outer(0, i), q = outer(0, i + 1), e = outer(.09, i), f = outer(.09, i + 1), up = v => [v[0], v[1] + .1, v[2]], d = .1 + r() * .22;
    addQuad(b, up(p), up(q), up(f), up(e), tint(turf, .02)); for (let h = 0; h < 3; h++) { const u0 = h / 3, u1 = (h + 1) / 3, P = m3(up(p), up(q), u0), Q = m3(up(p), up(q), u1), l = v => { const e0 = .1 + r() * d; return [v[0], v[1] - e0, v[2] + .03]; }; addQuad(b, l(P), l(Q), Q, P, tint(h % 2 ? soil : turf, -.06)); }
  }
  // Keep the floor just above the decimetre pads drawn in jeju-ground.js.
  // The western arch starts 5 cm below its pad.
  addQuad(b, at(-9.3, floor, 5.3), at(9.3, floor, 5.3), at(4.8, floor, -4.7), at(-4.8, floor, -4.7), shade(soil, .72));
  addQuad(b, at(-9, -.7, 10), at(9, -.7, 10), at(9.3, floor, 5.3), at(-9.3, floor, 5.3), shade(soil, .95));
  for (const k of BOTH) for (let i = 0; i < 6; i++) {
    const t0 = i / 6, t1 = (i + 1) / 6, w0 = mix(10, 5.4, t0 ** 1.25), w1 = mix(10, 5.4, t1 ** 1.25), z0 = mix(5.1, -5.6, t0), z1 = mix(5.1, -5.6, t1), h0 = i ? 1.5 : 1.1, h1 = 1.5;
    const q = [at(k * (w0 + 2.4), -1.2, z0), at(k * (w1 + 2.4), -1.2, z1), at(k * (w1 - .55), h1, z1), at(k * (w0 - .55), h0, z0)];
    addQuad(b, ...(k > 0 ? q : q.reverse()), tint(turf, i % 2 ? -.06 : .03));
    if (!i) { const e = [at(k * (w0 - .4), -1.2, z0), at(k * (w0 + 2.4), -1.2, z0), at(k * (w0 - .55), h0, z0)]; addTri(b, ...(k > 0 ? e : [e[1], e[0], e[2]]), tint(soil, 0)); }
  }
  for (const k of BOTH) { const e = [at(k * 4.2, -1.2, -8), at(k * 7.8, -1.2, -5.6), at(k * 4.85, 1.5, -5.6)]; addTri(b, ...(k > 0 ? [e[1], e[0], e[2]] : e), tint(turf, -.03)); }
  addQuad(b, at(4.2, -1.2, -8), at(-4.2, -1.2, -8), at(-4.85, 1.5, -5.6), at(4.85, 1.5, -5.6), tint(turf, 0));
  addQuad(b, at(4.85, 1.5, -5.6), at(-4.85, 1.5, -5.6), at(-4.6, 1.75, -4.6), at(4.6, 1.75, -4.6), tint(turf, .05));
  if (front) for (let i = 0; i < 7; i++) { const x = (r() - .5) * 17, w = .16 + r() * .28; const p = at(x, .02, 6 + r() * 2.4); addBlob(b, { x: p[0], y: p[1] - .1, z: p[2], rx: w * 1.3, ry: w, rz: w, sub: 0, hex: basalt, jit: .3, seed: seed * 31 + i }); }
}
shelter(0, 0, G, 0, { seed: 3 });
shelter(-92, 20, G - 2.15, .5, { seed: 8, n: 22, front: false, floor: .074 });
shelter(80, 62, G - 2.1, -.45, { seed: 5, n: 22, front: false });

// Dry-laid basalt field walls on either side of the path to the mouth.
function wall(x0, z0, x1, z1, g0, g1) {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / .52);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    const t = (i + (j % 2 ? .5 : 0) + .5) / n, x = mix(x0, x1, t), z = mix(z0, z1, t), y = G + mix(g0, g1, t) + j * .34, w = .27 + b.rng() * .06;
    if (b.rng() < (j === 2 ? .3 : 0)) continue;
    const e = () => (b.rng() - .5) * .14;
    addPolyFrustum(b, { cx: x + e() * .5, cz: z + e(), y0: y - (j ? .04 : .9), y1: y + .33 + e() * .5, r0: w * 1.2, r1: w * .9, sides: 5, hex: shade(basalt, .8 + b.rng() * .5) && [0x47484a, 0x57575a, 0x3f4042, 0x625f5c][Math.floor(b.rng() * 4)], angleOff: b.rng() * 6 });
  }
}
wall(-5.5, 15.5, -21, 13, -.5, -.6); wall(5.5, 15.5, 21, 13.4, -.4, -.1);

// Notice board at the path.
{
  const f = wallFrame('front', 13.2, 8.6), y = G - .35;
  for (const u of [-1.25, 1.13]) bar(b, f, u, u + .12, y - .8, y + 2.05, -.08, .06, 0x4b4238);
  bar(b, f, -1.3, 1.3, y + .75, y + 2, -.03, .07, 0x3e4647); panel(b, wallFrame('back', -13.16, 8.6), -1.3, 1.3, y + .75, y + 2, 0, 0x3e4647);
  bar(b, f, -1.42, 1.42, y + 2, y + 2.12, -.18, .24, 0x5a4a3a);
  signText(b, f, '알뜨르비행장', 0, y + 1.5, .27, { d: .085, hex: 0xd8d3c4, w: .13 });
  signText(b, f, '비행기 격납고', 0, y + 1.1, .2, { d: .085, hex: 0xc3bda9, w: .13 });
}
await finishModel(b, id, { quantum: .004, fine: 1 });
