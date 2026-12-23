// Jeonju World Cup Stadium (2001). Published: four separate roofs shaped like
// the hapjukseon folding fan, hung by cables from four corner masts that stand
// for the sotdae, twelve strings after the gayageum, composite roof panels with
// clear polycarbonate parts, precast stands, 42,477 seats. The four roofs follow
// the satellite picture and the map outline. The front follows an aerial
// photograph on visitkorea.or.kr: stands that lean out over a dark concourse on
// raking concrete frames, a green glass band under low arched roofs, white
// leaning masts, brick-red decks, a green name board. Heights, the tier sections
// and lamps are estimated. x is east, z is south; the name board faces east.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, finishModel, jitter, mulberry32, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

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
const brick = 0x8c5a4a, concrete = 0xa39d91, steel = 0xc6c8c6, green = 0x24493f;

// Plan of the bowl by angle: 0 east, 90 degrees south.
const N = 60, ang = i => i / N * Math.PI * 2, power = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
const inner = a => [CX + IA * power(Math.cos(a), 6), CZ + IB * power(Math.sin(a), 6)];
const outer = a => { const c = Math.cos(a), s = Math.sin(a);
  return [CX + (c > 0 ? 88 : 80) * power(c, 3), CZ + (s > 0 ? 98 : 101) * power(s, 3)]; };
const at = (a, t) => { const p = inner(a), q = outer(a); return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; };
// The rim rises in an arc on the four sides and drops to the corners.
const side = a => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return Math.max(ease(.68, 1, c), .86 * ease(.76, 1, s)); };
const LOW = P + 1.3, MID = 15.4, SUITE = 19.2, high = a => mix(24.6, 33.6, side(a));
const T1 = .43, T2 = .5, T3 = .93;
const seat = [0x4f7a5a, 0x5f8a62, 0xb7a558, 0xa8a49a];

// Four fan roofs, each a piece of a ring: corner, middle and corner of the back
// edge (o) and of the pitch edge (i). u runs along the stand, v from back to pitch.
const fans = [
  { k: 'w', o: [[-86, -69], [-95, -2], [-74, 80]], i: [[-48, -61], [-55, -2], [-38, 62]], up: 1 },
  { k: 'e', o: [[85, -83], [103, -7], [96, 66]], i: [[46, -63], [57, -3], [54, 53]], up: 1 },
  { k: 'n', o: [[-56, -100], [0, -117], [56, -110]], i: [[-41, -66], [-4, -78], [38, -67]], up: .8 },
  { k: 's', o: [[-42, 104], [18, 114], [70, 98]], i: [[-31, 68], [10, 78], [52, 60]], up: .8 },
];
const arc = (q, u) => [0, 1].map(e => q[0][e] * u * (u - 1) / 2 + q[1][e] * (1 - u * u) + q[2][e] * u * (u + 1) / 2);
const roofs = {};
for (const f of fans) roofs[f.k] = (u, v, up = 0) => { const p = arc(f.o, u), q = arc(f.i, u), c = 1 - u * u; return [mix(p[0], q[0], v), mix(31.6 + 7 * c * f.up, 36 + 9.6 * c * f.up, v) + 1.6 * Math.sin(v * Math.PI) + up, mix(p[1], q[1], v)]; };
const under = p => { // roof height just inside the back edge above a point of the rim, 0 in the gaps
  let best = 0, bd = 13; for (const f of fans) for (let k = 0; k <= 24; k++) { const u = -.96 + k * .08, q = roofs[f.k](u, .1), d = Math.hypot(q[0] - p[0], q[2] - p[1]); if (d < bd) { bd = d; best = q[1] - 1.1; } } return best; };

const wall = (i, t0, t1, y0, y1, dir, hex, bucket = 0) => {
  const a = ang(i), c = ang(i + 1), h = (v, e) => typeof v === 'function' ? v(e) : v, p = at(a, t0), q = at(c, t0), r = at(a, t1), s = at(c, t1);
  const o = [p[0] - CX, 0, p[1] - CZ].map(v => v * dir);
  face([[p[0], h(y0, a), p[1]], [q[0], h(y0, c), q[1]], [s[0], h(y1, c), s[1]], [r[0], h(y1, a), r[1]]], dir ? o : [0, 1, 0], hex, bucket);
};
// A stand block: a sloping aisle at each end and seat rows between them.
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
const F = D + 1.8;   // concourse floor, a flight of steps above the deck
for (let i = 0; i < N; i++) {
  const block = Math.floor(i / 2);
  const pick = k => j => shade(seat[(block + k + (rng() < .16 ? 1 : 0)) % 7 === 0 ? 2 : (block + k + j) % 9 === 0 ? 3 : rng() < .5 ? 0 : 1], .86 + rng() * .26);
  wall(i, 0, 0, P - .1, LOW, -1, 0x6b6f70);
  tier(i, 4, 0, T1, LOW, MID, pick(0));
  wall(i, T1, T2, MID, MID, 0, 0x8a8881);
  wall(i, T2, T2, MID, SUITE, -1, i % 4 ? 0x3b525d : 0x918d84, i % 4 === 2 ? GLOW : 0);
  tier(i, 4, T2, T3, SUITE, high, pick(3));
  wall(i, T3, 1, high, high, 0, 0x9b9890);

  const a = ang(i), c = ang(i + 1), p = at(a, 1), q = at(c, 1), l = Math.hypot(q[0] - p[0], q[1] - p[1]), o = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l];
  const strip = (d0, d1, u0, u1, y0, y1, hex, bucket = 0, to = o) => {
    const g = (u, d, v) => [mix(p[0], q[0], u) + o[0] * d, typeof v === 'number' ? v : mix(v[0], v[1], u), mix(p[1], q[1], u) + o[2] * d];
    face([g(u0, d0, y0), g(u1, d0, y0), g(u1, d1, y1), g(u0, d1, y1)], to, hex, bucket);
  };
  const Y = [high(a), high(c)], lip = Y.map(v => v - 1.7), back = D + 8.2, rake = t => lip.map(v => mix(back, v, t));
  // Concourse: dark glazed shops far behind the frames, a floor on a low plinth.
  strip(-8.5, -8.5, 0, 1, F, back, 0x35383a); strip(-8.4, -8.4, .1, .9, F, F + 2.9, i % 3 ? 0x4b5a60 : 0xb9ad8c, i % 3 ? 0 : GLOW);
  strip(-8.4, -8.4, 0, 1, F + 3.3, F + 4.1, 0x8a867d);
  strip(-8.5, .8, 0, 1, F, F, 0x99938a, 0, [0, 1, 0]); strip(.8, .8, 0, 1, D, F, 0x8d877c);
  // Underside of the upper stand in stepped precast units.
  for (let r = 0; r < 3; r++) strip(-8.5 + r * 2.86, -8.5 + (r + 1) * 2.86, 0, 1, rake(r / 3), rake((r + .92) / 3), jitter(b, r % 2 ? 0x7d7369 : 0x857b70, .05), 0, [o[0], -.6, o[2]]);
  strip(.12, .12, 0, 1, lip, Y.map(v => v + 1), jitter(b, 0xaca596, .04)); strip(-.4, .12, 0, 1, Y.map(v => v + 1), Y.map(v => v + 1), 0xb5afa2, 0, [0, 1, 0]);
  // Green glass between the rim and the roof.
  const U = [under(p), under(q)]; if (U[0] > Y[0] + 1.4 && U[1] > Y[1] + 1.4) { strip(-1, -1, 0, 1, Y.map(v => v + .9), U, jitter(b, 0x2c5247, .12)); strip(-.9, -.9, 0, 1, Y.map((v, k) => mix(v + 1, U[k], .5) - .12), Y.map((v, k) => mix(v + 1, U[k], .5) + .12), 0x8f9c96); strip(-.9, -.9, .48, .52, Y.map(v => v + 1), U, 0x8f9c96); }
  { // concrete frame: an upright and a fin that follows the slope out to the rim
    const m = [p[0] - CX, p[1] - CZ], e = Math.hypot(...m), n = [o[0], 0, o[2]], w = .5, v = (d, y, k) => [p[0] + n[0] * d - n[2] * w * k, y, p[1] + n[2] * d + n[0] * w * k], hex = 0xb3aa9b, top = mix(back, lip[0], .42) - .4;
    if (e) { face([v(-3.4, F, -1), v(-3.4, F, 1), v(-3.4, top, 1), v(-3.4, top, -1)], n, hex);
      for (const k of BOTH) { face([v(-3.4, F, k), v(-4.8, F, k), v(-4.8, top, k), v(-3.4, top, k)], [-n[2] * k, 0, n[0] * k], shade(hex, .82)); face([v(-4.9, top - .9, k), v(.45, lip[0] - .5, k), v(.45, Y[0] + 1, k), v(-4.9, top + 1.4, k)], [-n[2] * k, 0, n[0] * k], shade(hex, .86)); }
      face([v(-4.9, top - .9, -1), v(-4.9, top - .9, 1), v(.45, lip[0] - .5, 1), v(.45, lip[0] - .5, -1)], [n[0], -1, n[2]], shade(hex, .9)); face([v(.45, lip[0] - .5, -1), v(.45, lip[0] - .5, 1), v(.45, Y[0] + 1, 1), v(.45, Y[0] + 1, -1)], n, hex); }
  }
  // Steps from the concourse down to the deck, in pairs along the sides.
  if (i % 3 === 1 && side(ang(i + .5)) > .2) for (let s = 0; s < 4; s++) { strip(.8 + s * 1.2, .8 + s * 1.2, .22, .78, F - (s + 1) * .45, F - s * .45, 0x928c80); if (s < 3) strip(.8 + s * 1.2, 2 + s * 1.2, .22, .78, F - (s + 1) * .45, F - (s + 1) * .45, 0xaaa498, 0, [0, 1, 0]); }
  // Brick deck with concrete lines, and its concrete retaining wall.
  const gate = i % 15 === 0 || i % 15 === 14;
  const e0 = [p[0] + (p[0] - CX) / 9, p[1] + (p[1] - CZ) / 11.5], e1 = [q[0] + (q[0] - CX) / 9, q[1] + (q[1] - CZ) / 11.5];
  const deck = (t0, t1, u0, u1, y, hex) => { const g = (u, t) => [mix(mix(p[0], q[0], u), mix(e0[0], e1[0], u), t), y, mix(mix(p[1], q[1], u), mix(e0[1], e1[1], u), t)]; face([g(u0, t0), g(u1, t0), g(u1, t1), g(u0, t1)], [0, 1, 0], hex); };
  deck(-.1, 1, 0, 1, D, jitter(b, brick, .1)); deck(-.1, 1, 0, .07, D + .012, 0xb0a99c); deck(.44, .5, .07, 1, D + .012, 0xb0a99c);
  const S = [o[0] * .3, 0, o[2] * .3], out = (e, d, y) => [e[0] + o[0] * d, y, e[1] + o[2] * d];
  face([out(e0, 0, 0), out(e1, 0, 0), out(e1, 0, D), out(e0, 0, D)], S, i % 2 ? 0x958f84 : 0x9c968a);
  const top = (d, y, h, hex) => face([out(e0, d, y), out(e1, d, y), out(e1, d, y + h), out(e0, d, y + h)], S, hex);
  if (!gate) { top(.05, D - .3, 1.3, 0xada79b); face([out(e0, .05, D + 1), out(e1, .05, D + 1), out(e1, -.25, D + 1), out(e0, -.25, D + 1)], [0, 1, 0], 0xb5afa3); face([out(e0, -.25, D), out(e1, -.25, D), out(e1, -.25, D + 1), out(e0, -.25, D + 1)], S.map(v => -v), 0x9c968a); }
  else { const n = 14; for (let s = 0; s < n; s++) { const y = D - (s + 1) * .55, d = s * .85;
    face([out(e0, d, y + .55), out(e1, d, y + .55), out(e1, d + .001, y), out(e0, d + .001, y)], S, 0x6f4438);
    face([out(e0, d, y), out(e1, d, y), out(e1, d + .85, y), out(e0, d + .85, y)], [0, 1, 0], 0x8f5d4c);
    const edge = i % 15 === 14 ? e0 : e1, k = i % 15 === 14 ? -1 : 1; if (s % 2 === 0) face([out(edge, d, y), out(edge, d + 1.7, y), out(edge, d + 1.7, 0), out(edge, d, 0)], [-o[2] * k, 0, o[0] * k], concrete); }
    face([out(e0, n * .85, 0), out(e1, n * .85, 0), out(e1, n * .85, D - n * .55), out(e0, n * .85, D - n * .55)], S, 0x857f74); }
}

// Pitch: mown bands, lines and goals.
const bands = 14, X0 = CX - IA + .1, X1 = CX + IA - .1;
for (let i = 0; i < bands; i++) { const z = CZ - IB + i * 2 * IB / bands, e = z + 2 * IB / bands; face([[X0, P, z], [X1, P, z], [X1, P, e], [X0, P, e]], [0, 1, 0], i % 2 ? 0x4d7a36 : 0x588741); }
const line = (x0, x1, z0, z1) => face([[CX + x0, P + .04, CZ + z0], [CX + x1, P + .04, CZ + z0], [CX + x1, P + .04, CZ + z1], [CX + x0, P + .04, CZ + z1]], [0, 1, 0], 0xd2d4c8);
const rect = (x0, x1, z0, z1, t = .16) => { line(x0, x1, z0, z0 + t); line(x0, x1, z1 - t, z1); line(x0, x0 + t, z0, z1); line(x1 - t, x1, z0, z1); };
rect(-34, 34, -52.5, 52.5); line(-34, 34, -.08, .08);
for (const s of BOTH) {
  const z = s * 52.5, span = d => [Math.min(z, z - s * d), Math.max(z, z - s * d)], w = CZ + z;
  rect(-20.16, 20.16, ...span(16.5)); rect(-9.16, 9.16, ...span(5.5));
  for (const x of [CX - 3.66, CX + 3.66]) rod([x, P, w], [x, P + 2.44, w], .08, 0xd9d9d4);
  rod([CX - 3.66, P + 2.44, w], [CX + 3.66, P + 2.44, w], .08, 0xd9d9d4);
}
for (let i = 0; i < 16; i++) { const q = (v, r) => [CX + Math.cos(v) * r, P + .045, CZ + Math.sin(v) * r], a = i / 8 * Math.PI, c = (i + 1) / 8 * Math.PI; face([q(a, 9.07), q(c, 9.07), q(c, 9.23), q(a, 9.23)], [0, 1, 0], 0xd2d4c8); }

// Roof skins: pale blue-grey pleats at the back, tinted panes towards the pitch.
for (const f of fans) {
  const at = roofs[f.k], ribs = 9, V = [0, .3, .6, .82, 1], fold = (i, v) => (i % 2 ? .8 : -.5) * (v < .61 ? 1 : .12);
  for (let i = 0; i < ribs * 2; i++) for (let j = 0; j < 4; j++) {
    const u0 = -1 + i / ribs, u1 = u0 + 1 / ribs, v0 = V[j], v1 = V[j + 1], h = (k, v) => at(-1 + k / ribs, v, fold(k, v));
    face([h(i, v0), h(i + 1, v0), h(i + 1, v1), h(i, v1)], [0, 1, 0], j < 2 ? shade(0xb3bbc0, (i % 2 ? 1.04 : .92) * (.985 + rng() * .03)) : shade(0x7d796f, i % 2 ? 1 : .95));
  }
  // Trusses, and struts from the top of the stand.
  for (let i = 0; i <= 4; i++) {
    const u = -1 + 2 * i / 4, deep = v => .5 + 2.7 * Math.sin(Math.PI * (.1 + .8 * v));
    for (let j = 0; j < 3; j++) { const v0 = j / 3, v1 = (j + 1) / 3; rod(at(u, v0, -.6 - deep(v0)), at(u, v1, -.6 - deep(v1)), .2, steel); rod(at(u, v0, -.6), at(u, v1, -.6 - deep(v1)), .12, steel); }
  }
  // White tubes round the roof; the back one is thick, as the eaves in the photograph.
  const M = 8; for (let i = 0; i < M; i++) { const u0 = -1 + 2 * i / M, u1 = u0 + 2 / M; for (const [v, y, r] of [[1, -.3, .3], [1, -2.4, .22], [0, -.5, .55]]) rod(at(u0, v, y), at(u1, v, y), r, 0xd0d1ca); rod(at(u0, 1, i % 2 ? -.2 : -2.5), at(u1, 1, i % 2 ? -2.5 : -.2), .12, steel);
    if (i % 2) { const p = at(u0, .97, -2.8); addBox(b, p[0] - .75, p[0] + .75, p[1] - .35, p[1] + .35, p[2] - .75, p[2] + .75, 0xd6d4c8, GLOW, { bottom: true }); } }
  for (const u of BOTH) rod(at(u, 0, -.4), at(u, 1, -.4), .4, 0xd0d1ca);
}

// Four white masts that lean outward, thickest in the middle, on blue shoes.
const masts = [{ p: [-68, -80], fans: [['w', -1], ['n', -1]] }, { p: [64, -90], fans: [['e', -1], ['n', 1]] }, { p: [74, 79], fans: [['e', 1], ['s', 1]] }, { p: [-62, 88], fans: [['w', 1], ['s', -1]] }];
for (const m of masts) {
  const [x, z] = m.p, r = Math.hypot(x - CX, z - CZ), n = [(x - CX) / r, (z - CZ) / r], TOP = 72;
  const axis = t => [x + n[0] * 12 * t, mix(D, TOP, t), z + n[1] * 12 * t];
  const S = 8, ring = (t, q) => { const c = axis(t); return Array.from({ length: S }, (_, i) => [c[0] + Math.cos(i / S * Math.PI * 2) * q, c[1], c[2] + Math.sin(i / S * Math.PI * 2) * q]); };
  const lv = [[0, .8, 0x47698a], [.035, 1.1, 0x47698a], [.036, 1.1], [.3, 1.75], [.6, 1.6], [.85, 1.05], [1, .55]];
  for (let k = 1; k < lv.length; k++) { const A = ring(lv[k - 1][0], lv[k - 1][1]), B = ring(lv[k][0], lv[k][1]); for (let i = 0; i < S; i++) { const j = (i + 1) % S, a = (i + .5) / S * Math.PI * 2; face([A[i], A[j], B[j], B[i]], [Math.cos(a), 0, Math.sin(a)], k === 1 ? 0x47698a : 0xd3d4cf); } }
  addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: D + .5, r0: 3.4, r1: 2.4, sides: 8, hex: 0x9b968b });
  { const c = axis(1); addBox(b, c[0] - .3, c[0] + .3, TOP - .2, TOP + .35, c[2] - .3, c[2] + .3, 0xc8553d, GLOW); }
  for (const [k, s] of m.fans) {
    [[.8, .95], [.45, .95], [.1, .9], [.8, .4], [.45, .4], [.95, .05]].forEach(([u, v], i) => rod(axis(.98 - i * .03), roofs[k](s * u, v, .3), .13, 0xaeb2b3));
    const h = axis(.36); for (const v of [.05, .95]) rod(h, roofs[k](s, v, -.4), .5, 0xd0d1ca);   // white struts to the roof corners
  }
  for (const d of BOTH) { const w = Math.min(24, 124 - r), e = [x + n[0] * w - n[1] * 7 * d, 0, z + n[1] * w + n[0] * 7 * d]; addBox(b, e[0] - 1.1, e[0] + 1.1, 0, 7, e[2] - 1.1, e[2] + 1.1, 0x928d82); for (const t of [.97, .9]) rod(axis(t), [e[0], 6.9, e[2]], .16, 0xaeb2b3); }
}
// Two video boards under the end roofs.
for (const s of BOTH) {
  const z = CZ + s * 74, y = 27.6, f = -s;
  addBox(b, CX - 9.5, CX + 9.5, y, y + 7, Math.min(z, z + s * 1.2), Math.max(z, z + s * 1.2), 0x34383c, 0, { bottom: true });
  face([[CX - 8.8, y + .6, z + f * .05], [CX + 8.8, y + .6, z + f * .05], [CX + 8.8, y + 6.4, z + f * .05], [CX - 8.8, y + 6.4, z + f * .05]], [0, 0, f], 0x35505e, GLOW);
}
// Green name board on the east front, and two low buildings beside the main stair.
{
  const X = CX + 89.4, f = wallFrame('right', X, 0, CZ); addBox(b, X - .5, X, D + 2.6, D + 15.4, CZ - 18, CZ + 18, green, 0, { bottom: true });
  signText(b, f, '전주월드컵경기장', 0, D + 10.2, 3.5, { d: .06, hex: 0xe0e2da, bucket: GLOW, gap: .14 });
  { const u = [-14, 14]; for (const y of [D + 9.1, D + 4.2]) face([f(u[0], y, .05), f(u[1], y, .05), f(u[1], y + .16, .05), f(u[0], y + .16, .05)], [1, 0, 0], 0x6f9486); }
  for (const s of BOTH) {
    const z0 = CZ + s * 11.5, z1 = CZ + s * 26, a = Math.min(z0, z1), c = Math.max(z0, z1), x0 = CX + 96, x1 = CX + 109, g = wallFrame('right', x1, 0, (z0 + z1) / 2);
    addBox(b, x0, x1, 0, D - .6, a, c, 0x9a9488); addBox(b, x0 - .4, x1 + .5, D - .6, D + .1, a - .4, c + .4, 0x565a5a);
    for (let k = 0; k < 4; k++) { const u = -6 + k * 3; face([g(u + .2, 3.4, .04), g(u + 2.8, 3.4, .04), g(u + 2.8, D - 1.6, .04), g(u + .2, D - 1.6, .04)], [1, 0, 0], jitter(b, 0x46585f, .12), k % 2 ? GLOW : 0); }
  }
}
await finishModel(b, id, { quantum: .004, fine: 3 });
