// Jeonju World Cup Stadium (2001). Published: four separate roofs shaped like
// the hapjukseon folding fan, hung by cables from four corner masts that stand
// for the sotdae, twelve strings after the gayageum, ring and main steel
// trusses, composite roof panels with clear polycarbonate parts, precast
// stands, six storeys, 42,477 seats. The plan of the four roofs follows the
// open map outline. Tier sections, heights of masts and roofs, facade, seat
// colours and lamps are estimated. x is east, z is south.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, finishModel, jitter, mulberry32, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(2001, [.8, .74, .6]), id = 'jeonju-worldcup-stadium', rng = mulberry32(12);
const P = 7.4, D = 11.6, CX = 4, CZ = -2;               // pitch, deck round the bowl, pitch centre
const IA = 41, IB = 59;                                 // inner half axes of the bowl
const mix = (a, c, t) => a + (c - a) * t, clamp = t => Math.min(1, Math.max(0, t));
const ease = (a, c, t) => { t = clamp((t - a) / (c - a)); return t * t * (3 - 2 * t); };
// Quad turned to face the direction `to`.
function face(q, to, hex, bucket = 0) {
  const u = q[2].map((v, i) => v - q[0][i]), v = q[3].map((w, i) => w - q[1][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  addQuad(b, ...(n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0 ? [...q].reverse() : q), hex, bucket);
}
const rod = (p, q, r, hex) => addStrut(b, p, q, r, hex);

// Plan of the bowl by angle: 0 east, 90 degrees south.
const N = 64, ang = i => i / N * Math.PI * 2, power = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
const inner = a => [CX + IA * power(Math.cos(a), 6), CZ + IB * power(Math.sin(a), 6)];
const outer = a => { const c = Math.cos(a), s = Math.sin(a);
  return [CX + (c > 0 ? 88 : 80) * power(c, 3), CZ + (s > 0 ? 98 : 101) * power(s, 3)]; };
const at = (a, t) => { const p = inner(a), q = outer(a); return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; };
// Upper stand: full height on the four sides, lower across the corners.
const side = a => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return Math.max(ease(.72, .96, c), .86 * ease(.8, .97, s)); };
const LOW = P + 1.3, MID = 15.4, SUITE = 19.2, high = a => mix(25, 33.6, side(a));
const T1 = .43, T2 = .5, T3 = .93;
const seat = [0x4f7a5a, 0x5f8a62, 0xb7a558, 0xa8a49a];

const wall = (i, t0, t1, y0, y1, dir, hex, bucket = 0) => {
  const a = ang(i), c = ang(i + 1), h = (v, e) => typeof v === 'function' ? v(e) : v, p = at(a, t0), q = at(c, t0), r = at(a, t1), s = at(c, t1);
  const o = [p[0] - CX, 0, p[1] - CZ].map(v => v * dir);
  face([[p[0], h(y0, a), p[1]], [q[0], h(y0, c), q[1]], [s[0], h(y1, c), s[1]], [r[0], h(y1, a), r[1]]], dir ? o : [0, 1, 0], hex, bucket);
};
// A stand block: a sloping aisle at each end and real seat rows between them.
function tier(i, rows, t0, t1, y0, y1, colour) {
  const a = ang(i), c = ang(i + 1), m = at(a, .5), dir = [CX - m[0], 0, CZ - m[1]], h = (v, e) => typeof v === 'function' ? v(e) : v, up = .012;
  const pt = (w, f, k) => { const p = at(a, mix(t0, t1, f)), q = at(c, mix(t0, t1, f)); return [mix(p[0], q[0], w), mix(mix(h(y0, a), h(y1, a), k), mix(h(y0, c), h(y1, c), k), w), mix(p[1], q[1], w)]; };
  face([pt(0, 0, 0), pt(1, 0, 0), pt(1, 1, 1), pt(0, 1, 1)], [dir[0], 60, dir[2]], jitter(b, 0x858a7a, .04));
  for (let j = 0; j < rows; j++) {
    const f = j / rows, g = (j + 1) / rows, A = .085, B = .915, lift = p => [p[0], p[1] + up, p[2]];
    face([pt(A, f, f), pt(B, f, f), pt(B, f, g), pt(A, f, g)], dir, colour(j));
    face([lift(pt(A, f, g)), lift(pt(B, f, g)), lift(pt(B, g, g)), lift(pt(A, g, g))], [0, 1, 0], shade(0x98958d, .88 + rng() * .14));
  }
}
for (let i = 0; i < N; i++) {
  const mid = ang(i + .5), block = Math.floor(i / 2);
  const pick = k => j => shade(seat[(block + k + (rng() < .16 ? 1 : 0)) % 7 === 0 ? 2 : (block + k + j) % 9 === 0 ? 3 : rng() < .5 ? 0 : 1], .86 + rng() * .26);
  wall(i, 0, 0, P - .1, LOW, -1, 0x6b6f70);
  tier(i, 7, 0, T1, LOW, MID, pick(0));
  // Suites between the tiers, then the upper stand and its back walk.
  wall(i, T1, T2, MID, MID, 0, 0x8a8881);
  wall(i, T2, T2, MID, SUITE, -1, i % 4 ? 0x3b525d : 0x918d84, i % 4 === 2 ? GLOW : 0);
  tier(i, 8, T2, T3, SUITE, high, pick(3));
  wall(i, T3, 1, high, high, 0, 0x9b9890);
  wall(i, 1, 1, high, e => high(e) + 1.1, 1, 0xb3afa5);

  // Outside: deck concourse behind raking frames, glazed floors, louvred top.
  const p = at(ang(i), 1), q = at(ang(i + 1), 1), l = Math.hypot(q[0] - p[0], q[1] - p[1]), o = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l];
  const strip = (d0, d1, u0, u1, y0, y1, hex, bucket = 0, to = o) => {
    const g = (u, d, v) => [mix(p[0], q[0], u) + o[0] * d, typeof v === 'number' ? v : mix(v[0], v[1], u), mix(p[1], q[1], u) + o[2] * d];
    face([g(u0, d0, y0), g(u1, d0, y0), g(u1, d1, y1), g(u0, d1, y1)], to, hex, bucket);
  };
  const Y = [high(ang(i)), high(ang(i + 1))], f1 = D + 5, f2 = D + 9.6, gate = i % 16 === 0 || i % 16 === 15;
  strip(-4, -4, 0, 1, D, f1, gate ? 0x59656a : 0x6f6c66);
  if (gate) strip(-3.9, -3.9, .12, .88, D + .1, D + 3.4, 0x8f9590, GLOW);
  else if (i % 2) { strip(-3.9, -3.9, .2, .8, D + .1, D + 2.9, 0x4c5a60); strip(-3.88, -3.88, .2, .8, D + 3.1, D + 3.6, 0xd8cda8, GLOW); }
  strip(-4, .9, 0, 1, f1, f1, 0x8a867d, 0, [0, -1, 0]);
  strip(.9, .9, 0, 1, f1 - .2, f1 + 1.1, jitter(b, 0xb2ada2, .04)); strip(.9, 0, 0, 1, f1 + 1.1, f1 + 1.1, 0xb8b4aa, 0, [0, 1, 0]);
  for (let m = 0; m < 2; m++) strip(0, 0, m / 2 + .01, (m + 1) / 2 - .01, f1 + 1.1, f2, jitter(b, 0x415a66, .18), rng() < .28 ? GLOW : 0);
  strip(-.12, -.12, 0, 1, f1 + 1, f2 + .1, 0x8f9695);
  strip(.7, .7, 0, 1, f2, f2 + 1.1, jitter(b, 0xb2ada2, .04)); strip(0, .7, 0, 1, f2, f2, 0x8a867d, 0, [0, -1, 0]);
  const lift = t => Y.map(v => mix(f2 + 1.1, v, t)), rows = 3;
  strip(-.15, -.15, 0, 1, f2 + 1, Y, 0x868884);
  for (let r = 0; r < rows; r++) strip(.42, .05, 0, 1, lift(r / rows), lift((r + .74) / rows), r % 2 ? 0xa4a7a3 : 0xadafaa);
  if (i % 2 === 0) { // raking concrete frame
    const g = d => [p[0] + o[0] * d, p[1] + o[2] * d], w = .42, h = Y[0] + .7, c0 = 0xb5b0a5, v = (d, y, k) => { const e = g(d); return [e[0] - o[2] * w * k, y, e[1] + o[0] * w * k]; };
    face([v(3.4, D - 1, -1), v(3.4, D - 1, 1), v(1.2, h, 1), v(1.2, h, -1)], o, c0);
    for (const k of BOTH) face([v(3.4, D - 1, k), v(1.9, D - 1, k), v(-.1, h, k), v(1.2, h, k)], [-o[2] * k, 0, o[0] * k], shade(c0, .84));
    face([v(1.9, D - 1, -1), v(1.9, D - 1, 1), v(-.1, h, 1), v(-.1, h, -1)], o.map(e => -e), shade(c0, .7));
    face([v(1.2, h, -1), v(1.2, h, 1), v(-.1, h, 1), v(-.1, h, -1)], [0, 1, 0], c0);
  }
  // Deck and its retaining wall; stairs on the four axes and by each mast.
  const e0 = [p[0] + (p[0] - CX) / 9, p[1] + (p[1] - CZ) / 11.5], e1 = [q[0] + (q[0] - CX) / 9, q[1] + (q[1] - CZ) / 11.5], b0 = at(ang(i), .92), b1 = at(ang(i + 1), .92);
  face([[b0[0], D, b0[1]], [b1[0], D, b1[1]], [e1[0], D, e1[1]], [e0[0], D, e0[1]]], [0, 1, 0], jitter(b, 0x9c978c, .05));
  const S = [o[0] * .3, 0, o[2] * .3], out = (e, d, y) => [e[0] + o[0] * d, y, e[1] + o[2] * d];
  face([out(e0, 0, 0), out(e1, 0, 0), out(e1, 0, D), out(e0, 0, D)], S, i % 2 ? 0x8b867b : 0x928d82);
  for (const y of [D - 2.6]) face([out(e0, .02, y), out(e1, .02, y), out(e1, .02, y + .12), out(e0, .02, y + .12)], S, 0x625e56);
  const top = (d, y, h, hex) => face([out(e0, d, y), out(e1, d, y), out(e1, d, y + h), out(e0, d, y + h)], S, hex);
  if (!gate) { top(.05, D, .35, 0xb3aea3); top(-.3, D, .35, 0x9c978c); face([out(e0, .05, D + .35), out(e1, .05, D + .35), out(e1, -.3, D + .35), out(e0, -.3, D + .35)], [0, 1, 0], 0xb8b3a8); rod(out(e0, -.12, D + 1.1), out(e1, -.12, D + 1.1), .05, 0x8b9294); for (const w of [0]) { const v = e0.map((t, k) => mix(t, e1[k], w)); rod(out(v, -.12, D + .35), out(v, -.12, D + 1.1), .04, 0x8b9294); } }
  else { const n = 14; for (let s = 0; s < n; s++) { const y = D - (s + 1) * .55, d = s * .85;
    face([out(e0, d, y + .55), out(e1, d, y + .55), out(e1, d + .001, y), out(e0, d + .001, y)], S, 0x857f74);
    face([out(e0, d, y), out(e1, d, y), out(e1, d + .85, y), out(e0, d + .85, y)], [0, 1, 0], s % 2 ? 0xa39d92 : 0x9d978c);
    const edge = i % 16 === 15 ? e0 : e1, k = i % 16 === 15 ? -1 : 1; face([out(edge, d, y), out(edge, d + .85, y), out(edge, d + .85, 0), out(edge, d, 0)], [-o[2] * k, 0, o[0] * k], 0x8b867b); }
    face([out(e0, n * .85, 0), out(e1, n * .85, 0), out(e1, n * .85, D - n * .55), out(e0, n * .85, D - n * .55)], S, 0x857f74); }
}

// Pitch: mown bands, lines and goals.
const bands = 18, X0 = CX - IA + .1, X1 = CX + IA - .1;
for (let i = 0; i < bands; i++) { const z = CZ - IB + i * 2 * IB / bands, e = z + 2 * IB / bands; face([[X0, P, z], [X1, P, z], [X1, P, e], [X0, P, e]], [0, 1, 0], i % 2 ? 0x4d7a36 : 0x588741); }
const line = (x0, x1, z0, z1) => face([[CX + x0, P + .04, CZ + z0], [CX + x1, P + .04, CZ + z0], [CX + x1, P + .04, CZ + z1], [CX + x0, P + .04, CZ + z1]], [0, 1, 0], 0xd2d4c8);
const rect = (x0, x1, z0, z1, t = .16) => { line(x0, x1, z0, z0 + t); line(x0, x1, z1 - t, z1); line(x0, x0 + t, z0, z1); line(x1 - t, x1, z0, z1); };
rect(-34, 34, -52.5, 52.5); line(-34, 34, -.08, .08);
for (const s of BOTH) {
  const z = s * 52.5, span = d => [Math.min(z, z - s * d), Math.max(z, z - s * d)], w = CZ + z;
  rect(-20.16, 20.16, ...span(16.5)); rect(-9.16, 9.16, ...span(5.5));
  for (const x of [CX - 3.66, CX + 3.66]) { rod([x, P, w], [x, P + 2.44, w], .08, 0xd9d9d4); rod([x, P + 2.44, w], [x, P, w + s * 1.9], .04, 0xb5b7b5); }
  rod([CX - 3.66, P + 2.44, w], [CX + 3.66, P + 2.44, w], .08, 0xd9d9d4);
}
for (let i = 0; i < 24; i++) { const q = (v, r) => [CX + Math.cos(v) * r, P + .045, CZ + Math.sin(v) * r], a = i / 12 * Math.PI, c = (i + 1) / 12 * Math.PI; face([q(a, 9.07), q(c, 9.07), q(c, 9.23), q(a, 9.23)], [0, 1, 0], 0xd2d4c8); }

// Four fan roofs. Each is given by its inner and outer edge: u along the
// stand from -1 to 1, v from the back edge (0) to the pitch edge (1).
const steel = 0xc2c5c3, white = 0xcfcfc8;
const fans = [ // back corners, bow of the back edge, pitch-edge corners, bow over the stand
  { k: 'w', o0: [-83, -68], o1: [-76, 77], bow: [-9, 0], i0: [-48, -57], i1: [-40, 60], arc: [7, 0], up: 1 },
  { k: 'e', o0: [84, -82], o1: [62, 58], bow: [15, 3], i0: [48, -62], i1: [47, 55], arc: [-8, 0], up: 1 },
  { k: 'n', o0: [48, -113], o1: [-50, -109], bow: [0, -4], i0: [43, -74], i1: [-43, -72], arc: [0, 8], up: .84 },
  { k: 's', o0: [-32, 100], o1: [48, 105], bow: [0, 8], i0: [-34, 71], i1: [48, 68], arc: [0, -8], up: .84 },
];
const masts = [ // foot at each roof gap, leaning outward
  { p: [-60, -84], fans: [['w', -1], ['n', 1]] }, { p: [63, -93], fans: [['e', -1], ['n', -1]] },
  { p: [62, 80], fans: [['e', 1], ['s', 1]] }, { p: [-55, 90], fans: [['w', 1], ['s', -1]] },
];
const roofs = {};
for (const f of fans) {
  const plan = (u, v) => { const t = (u + 1) / 2, c = 1 - u * u, q = [0, 1].map(e => mix(mix(f.o0[e], f.o1[e], t) + f.bow[e] * c, mix(f.i0[e], f.i1[e], t) + f.arc[e] * c, v)); return q; };
  const height = (u, v) => mix(36.4, 39.4, f.up) + (1 - u * u) * mix(2.6, 6.2, v) * f.up + v * 2.6 + 1.6 * Math.sin(v * Math.PI);
  const at = roofs[f.k] = (u, v, up = 0) => { const [x, z] = plan(u, v); return [x, height(u, v) + up, z]; };
  const ribs = 12, V = 4;
  // Pleated leaves of the fan: every rib is a fold, clear panes by the pitch.
  const fold = (i, v) => (i % 2 ? .95 : -.45) * (.35 + .65 * v);
  for (let i = 0; i < ribs * 2; i++) for (let j = 0; j < V; j++) {
    const u0 = -1 + i / ribs, u1 = u0 + 1 / ribs, v0 = j / V, v1 = (j + 1) / V, clear = j === V - 1;
    const q = [at(u0, v0, fold(i, v0)), at(u1, v0, fold(i + 1, v0)), at(u1, v1, fold(i + 1, v1)), at(u0, v1, fold(i, v1))];
    face(q, [0, 1, 0], clear ? shade(0x9fb0b4, i % 2 ? 1 : .92) : shade(white, (i % 2 ? 1 : .93) * (.985 + rng() * .03)));
  }
  // Main trusses under every other rib, deep at mid-span.
  for (let i = 0; i <= ribs; i += 2) {
    const u = -1 + 2 * i / ribs, F = 4, deep = v => .5 + 2.7 * Math.sin(Math.PI * (.1 + .8 * v));
    for (let j = 0; j < F; j++) {
      const v0 = j / F, v1 = (j + 1) / F;
      rod(at(u, v0, -.6 - deep(v0)), at(u, v1, -.6 - deep(v1)), .2, steel); rod(at(u, v0, -.6), at(u, v1, -.6), .16, steel);
      rod(at(u, v0, -.6), at(u, v1, -.6 - deep(v1)), .1, steel);
    }
    // Raking struts from the top of the stand to the back of the roof.
    const p = at(u * .96, .34, -3), a = Math.atan2((p[2] - CZ) / 1.15, p[0] - CX);
    let best = 0, bd = 1e9; for (let k = 0; k < N; k++) { const e = outer(ang(k)), d = Math.hypot(e[0] - p[0], e[1] - p[2]); if (d < bd) { bd = d; best = ang(k); } }
    const e = outer(best); if (bd < 26) for (const w of [.1, .42]) rod([e[0], high(best) + .8, e[1]], at(u * .96, w, -1.6), .24, steel);
  }
  // Ring truss on the pitch edge, border tube round the rest.
  const M = 12; for (let i = 0; i < M; i++) {
    const u0 = -1 + 2 * i / M, u1 = u0 + 2 / M;
    for (const [v, y, r] of [[1, -.2, .3], [1, -2.5, .24], [0, -.4, .34]]) rod(at(u0, v, y), at(u1, v, y), r, steel);
    rod(at(u0, 1, i % 2 ? -.2 : -2.5), at(u1, 1, i % 2 ? -2.5 : -.2), .11, steel);
    if (i % 2) { const p = at((u0 + u1) / 2, .97, -2.9); addBox(b, p[0] - .75, p[0] + .75, p[1] - .35, p[1] + .35, p[2] - .75, p[2] + .75, 0xd6d4c8, GLOW, { bottom: true }); }
  }
  for (const u of BOTH) for (let j = 0; j < V; j++) rod(at(u, j / V, -.4), at(u, (j + 1) / V, -.4), .32, steel);
}

// Four masts with twelve strings each, six to either roof, and back stays.
for (const m of masts) {
  const [x, z] = m.p, r = Math.hypot(x - CX, z - CZ), n = [(x - CX) / r, (z - CZ) / r], TOP = 66;
  const axis = t => [x + n[0] * 5 * t, mix(D, TOP, t), z + n[1] * 5 * t];
  // Tapered steel shaft, thickest at a third of its height.
  const rad = [1.15, 1.75, 1.8, 1.5, 1.05, .5], S = 10, ring = (t, q) => { const c = axis(t); return Array.from({ length: S }, (_, i) => [c[0] + Math.cos(i / S * Math.PI * 2) * q, c[1], c[2] + Math.sin(i / S * Math.PI * 2) * q]); };
  for (let k = 0; k < 5; k++) { const A = ring(k / 5, rad[k]), B = ring((k + 1) / 5, rad[k + 1]); for (let i = 0; i < S; i++) { const j = (i + 1) % S, a = (i + .5) / S * Math.PI * 2; face([A[i], A[j], B[j], B[i]], [Math.cos(a), 0, Math.sin(a)], shade(0xd2d3cd, k % 2 ? 1 : .96)); } }
  for (const t of [.62, .8, .93]) { const c = axis(t), q = mix(1.5, .75, (t - .6) / .35); addPolyFrustum(b, { cx: c[0], cz: c[2], y0: c[1] - .35, y1: c[1] + .35, r0: q + .2, r1: q + .2, sides: 10, hex: 0x9aa0a1, capBot: true }); }
  addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: D + 1.6, r0: 4, r1: 2.6, sides: 8, hex: 0x9b968b });
  { const c = axis(1); addBox(b, c[0] - .3, c[0] + .3, TOP - .2, TOP + .35, c[2] - .3, c[2] + .3, 0xc8553d, GLOW); }
  for (const [k, s] of m.fans) [[.86, 1], [.5, 1], [.12, 1], [.8, .55], [.42, .55], [.9, .12]].forEach(([u, v], i) => rod(axis(.97 - i * .035), roofs[k](s * u, v, .3), .13, 0xb6babb));
  for (const d of BOTH) { const w = Math.min(17, 124 - r), e = [x + n[0] * w - n[1] * 6 * d, 0, z + n[1] * w + n[0] * 6 * d]; addBox(b, e[0] - 1.3, e[0] + 1.3, 0, 10.4, e[2] - 1.3, e[2] + 1.3, 0x928d82); rod(axis(.95), [e[0], 10.4, e[2]], .2, 0xb6babb); }
}
// Two video boards under the end roofs.
for (const s of BOTH) {
  const z = CZ + s * 74, y = 27.6, f = -s;
  addBox(b, CX - 9.5, CX + 9.5, y, y + 7, Math.min(z, z + s * 1.2), Math.max(z, z + s * 1.2), 0x34383c, 0, { bottom: true });
  face([[CX - 8.8, y + .6, z + f * .05], [CX + 8.8, y + .6, z + f * .05], [CX + 8.8, y + 6.4, z + f * .05], [CX - 8.8, y + 6.4, z + f * .05]], [0, 0, f], 0x35505e, GLOW);
}
await finishModel(b, id, { quantum: .004, fine: 2.55 });
