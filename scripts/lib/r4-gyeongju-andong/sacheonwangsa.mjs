// Sacheonwangsa temple site at the foot of Nangsan, as it lies today. Published (encykorea
// E0026028): two square wooden pagoda bases, three by three bays, a square hole in the middle
// stone and steps on four sides; main hall five by three bays with two front stairs and one on
// each side; small three by three bay altar sites behind it; west corridor of 28 bays, about
// 80 m, south corridor 11 bays on each side of the gate, bays about 2.6 m; two turtle bases
// without heads; one pair of flagpole stones. koreascience JAKO201527359533233: pagoda base of
// stone frame and brick about 1.4 m high, small posts every 0.7 m, 1.1 m walkway round it; hall
// base 1.3 m high. Estimated: side lengths, distances between the parts, the rebuilt height shown
// (lower than the old one), which base stones survive, turtle and flagpole sizes. The places of the two
// pagodas, the hall and the two altar sites were read off an aerial view (viewed only, not stored).
import { ball, block, both, groundOf, kit, place, shades } from './stone.mjs';
import { addBox, addPolyFrustum, addTaperedBox, surface } from '../leveled-kit.mjs';

export const ground = groundOf({ x0: -48, z0: -64, step: 16, lift: 1, rows: [ // terrain model above 54 m
  [3, 3.8, 4.2, 4.2, 4.1, 4.1, 5], [2, 2.8, 3.1, 3, 3.9, 3.9, 4.1], [.9, 1.8, 2, 2, 2.9, 3, 3], [1, 1, 1, 1.8, 2, 1.9, 1.9],
  [1.1, .2, .8, 1, .9, .9, .8], [1, .1, -.2, -.1, -.1, -.1, -.2], [.2, -.9, -1.1, -1, -1.1, -1, -1.2], [-.8, -1.1, -1.1, -1, -1, -1.1, -2.3]] });
export const PX = 21, HALL = -24.6, ALTAR = -45, AX = 21, GATE = 17, CW = 36, NORTH = -58, PH = .95, HH = .9;
export const TURTLE = [[14, 22.2], [-9.5, 21.8]], POLE = [-25.5, 25];
const GRASS = 0x88875f, BRICK = [0x8f7d6a, 0x86745f, 0x978471];

export function build() {
  const L = kit({ matte: { rough: .95, metal: 0 }, seed: 21 }), S = shades(88), { b, d } = L;
  /** Old base stone: rough foot with a dressed round seat, the seat only up close. */
  const seat = (x, y, z, w = .8) => { const c = S.stone(), k = w / 2, j = () => k * (.85 + S.r() * .25); addTaperedBox(b, x - j(), x + j(), z - j(), z + j(), x - k * .8, x + k * .8, z - k * .8, z + k * .8, y - .35, y + .16, c); addPolyFrustum(d, { cx: x, cz: z, y0: y + .15, y1: y + .21, r0: k * .66, r1: k * .62, sides: 9, hex: S.vary(0xb4ad9e, .03) }); };
  /** Platform with stone frame, brick courses, cap stones and turf on top. stairs: [side, offset]. */
  const platform = (cx, cz, X, Z, h, stairs, brick) => {
    const y = ground(cx, cz), P = both(L, { x: cx, y, z: cz }), low = -1.4;
    P.b.pushQuad(0, [-X + .4, h - .01, -Z + .4], [X - .4, h - .01, -Z + .4], [X - .4, h - .01, Z - .4], [-X + .4, h - .01, Z - .4], GRASS, [0, 1, 0]);
    [[X, Z, 0], [Z, X, Math.PI / 2], [X, Z, Math.PI], [Z, X, -Math.PI / 2]].forEach(([u, o, ry]) => {
      const W = place(P.b, { ry }), D = place(P.d, { ry }), n = Math.round(2 * u / 1.45);
      for (let i = 0; i < n; i++) { const a = -u + 2 * u * i / n, e = -u + 2 * u * (i + 1) / n; addBox(W, a + .01, e - .01, h - .16, h, o - .42, o + .08, S.stone()); W.pushQuad(0, [a, low, o + .12], [e, low, o + .12], [e, .14, o + .12], [a, .14, o + .12], S.stone(), [0, 0, 1]); W.pushQuad(0, [a, .14, o - .05], [e, .14, o - .05], [e, .14, o + .12], [a, .14, o + .12], 0xaaa395, [0, 1, 0]); }
      W.pushQuad(0, [-u, .14, o], [u, .14, o], [u, h - .16, o], [-u, h - .16, o], brick ? 0x8d7b67 : 0xa29b8c, [0, 0, 1]);
      if (brick) for (let y = .2, r = 0; y < h - .2; y += .105, r++) { D.pushQuad(0, [-u, y, o + .008], [u, y, o + .008], [u, y + .012, o + .008], [-u, y + .012, o + .008], 0x5f5345, [0, 0, 1]); for (let i = 0; i < 4; i++) { const a = -u + S.r() * (2 * u - 1); D.pushQuad(0, [a, y + .014, o + .006], [a + .66, y + .014, o + .006], [a + .66, y + .1, o + .006], [a, y + .1, o + .006], S.pick(BRICK), [0, 0, 1]); } }
      const m = Math.round(2 * u / (brick ? .7 : 1.45)); for (let i = 0; i <= m; i++) { const a = -u + 2 * u * i / m, w = i % m ? .05 : .11; (i % m ? D : W).pushQuad(0, [a - w, .14, o + .03], [a + w, .14, o + .03], [a + w, h - .16, o + .03], [a - w, h - .16, o + .03], S.stone(), [0, 0, 1]); }
      for (const [side, off] of stairs) if (Math.abs(side - ry) < .01) for (let i = 0; i < 4; i++) { const t = h * (1 - (i + 1) / 4.6); addBox(W, off - 1, off + 1, low, t, o, o + .12 + (i + 1) * .3, S.stone()); if (!i) for (const s of [-1, 1]) addTaperedBox(W, off + s * 1.12 - .12, off + s * 1.12 + .12, o, o + 1.5, off + s * 1.12 - .12, off + s * 1.12 + .12, o, o + .35, low, h - .06, 0xaaa395); }
    });
    return y + h;
  };
  const Q = Math.PI / 2;
  // East and west pagodas: sixteen base stones and the middle stone with its square relic hole.
  for (const s of [-1, 1]) {
    const y = platform(s * PX, 0, 4.9, 4.9, PH, [[0, 0], [Q, 0], [Math.PI, 0], [-Q, 0]], true), at = [-3.3, -1.15, 1.15, 3.3];
    for (const x of at) for (const z of at) if (S.r() < .93) seat(s * PX + x, y, z, .85);
    const g = ground(s * PX, 0); // paved walkway round the base
    for (let k = 0; k < 4; k++) { const W = place(b, { x: s * PX, y: g, z: 0, ry: k * Q }); for (let i = 0; i < 7; i++) W.pushQuad(0, [-6.1 + i * 1.743, .05, 5], [-4.37 + i * 1.743, .05, 5], [-4.37 + i * 1.743, .05, 6.1], [-6.1 + i * 1.743, .05, 6.1], S.vary(0x9c9484, .04), [0, 1, 0]); W.pushQuad(0, [-6.1, -.9, 6.1], [6.1, -.9, 6.1], [6.1, .05, 6.1], [-6.1, .05, 6.1], 0x8f887a, [0, 0, 1]); }
    addBox(b, s * PX - .62, s * PX + .62, y - .3, y + .24, -.6, .6, 0xb2ab9c);
    for (const [r, q, c] of [[.2, .245, 0x4a453d]]) d.pushQuad(0, [s * PX - r, y + q, -r], [s * PX + r, y + q, -r], [s * PX + r, y + q, r], [s * PX - r, y + q, r], c, [0, 1, 0]);
  }
  // Main hall: outer row of 6 by 4 stones, inner ring, long stones of the altar.
  { const y = platform(0, HALL, 10.2, 7, HH, [[0, -4.2], [0, 4.2], [Q, 0], [-Q, 0], [Math.PI, 0]], false);
    for (const x of [-8.2, -4.9, -1.65, 1.65, 4.9, 8.2]) for (const z of [-5, -1.75, 1.75, 5]) if (Math.abs(x) > 2 || Math.abs(z) > 2) seat(x, y, HALL + z, 1);
    for (let i = 0; i < 5; i++) block(b, -2.6 + i * 1.3, y - .3, HALL - 1, 1.2, .5, .8, S.stone()); }
  // Two altar sites behind: nine holed stones each on a low turf step.
  for (const s of [-1, 1]) { const x = s * AX, g = ground(x, ALTAR), P = both(L, { x, y: g, z: ALTAR }); addTaperedBox(P.b, -4.1, 4.1, -4.1, 4.1, -3.6, 3.6, -3.6, 3.6, -1.2, .3, GRASS);
    for (const u of [-2.7, -.9, .9, 2.7]) for (const v of [-2.7, -.9, .9, 2.7]) if (S.r() < .85) { const c = S.stone(); addBox(P.b, u - .38, u + .38, .1, .44, v - .38, v + .38, c); addPolyFrustum(P.d, { cx: u, cz: v, y0: .43, y1: .445, r0: .13, r1: .11, sides: 7, hex: 0x4c473f }); }
  }
  // Corridor rows: base stones, thinner where the rail line and fields took them.
  const row = (x, z, keep) => { if (S.r() < keep) { const y = ground(x, z), w = .5 + S.r() * .18; addTaperedBox(b, x - w / 2, x + w / 2, z - w / 2, z + w / 2, x - w * .42, x + w * .42, z - w * .42, z + w * .42, y - .5, y + .17, S.stone()); } };
  for (let i = 0; i <= 27; i++) { const z = GATE - i * 2.6; row(-CW, z, .9); row(-CW + 3.4, z, .8); if (i > 3 && i < 16) row(CW, z, .5); }
  for (let i = 1; i <= 11; i++) for (const s of [-1, 1]) for (const o of [0, -3.4]) row(s * (4.4 + i * 2.6), GATE + o, s < 0 ? .85 : .7);
  // Middle gate.
  { const g = ground(0, GATE - 1.7), P = both(L, { x: 0, y: g, z: GATE - 1.7 }); addTaperedBox(P.b, -5.6, 5.6, -3.4, 3.4, -5.2, 5.2, -3, 3, -1.3, .38, GRASS); for (const x of [-4.2, -1.6, 1.6, 4.2]) for (const z of [-2.1, 2.1]) seat(x, g + .38, GATE - 1.7 + z, .8); }
  // Lantern base between the pagodas.
  { const y = ground(0, 0); addPolyFrustum(b, { cx: 0, cz: 0, y0: y - .5, y1: y + .22, r0: .85, r1: .8, sides: 8, hex: 0xa69f90 }); addPolyFrustum(b, { cx: 0, cz: 0, y0: y + .22, y1: y + .48, r0: .52, r1: .42, sides: 8, hex: 0xb0a99a }); }
  // Turtles whose heads are lost: one block with its ground slab, shell, legs and stele socket.
  TURTLE.forEach(([x, z], k) => { const P = both(L, { x, y: ground(x, z), z, ry: k ? .06 : -.08 }), c = k ? 0xa19a8b : 0xa8a192;
    addBox(P.b, -1.45, 1.45, -.8, .28, -1.75, 1.75, 0x9a9384);
    surface(P.b, (u, v) => { const a = -u * Math.PI * 2, r = 1 - v, q = Math.pow(1 - r * r, .55); return [Math.cos(a) * r * 1.22, .3 + q * .78, Math.sin(a) * r * 1.5]; }, 18, 4, c);
    addTaperedBox(P.b, -.36, .36, 1.2, 1.78, -.3, .3, 1.2, 1.66, .28, .86, c); // stump of the neck
    for (const s of [-1, 1]) for (const f of [-1, 1]) { ball(P.b, s * 1.05, .4, f * 1.12, .34, .2, .42, c, 0); for (let i = -1; i < 2; i++) ball(P.d, s * 1.12 + i * .13, .34, f * 1.12 + .38, .06, .06, .12, c, 0); }
    addBox(P.b, -.62, .62, .9, 1.2, -.36, .36, 0xb0a998); P.d.pushQuad(0, [-.46, 1.205, -.18], [.46, 1.205, -.18], [.46, 1.205, .18], [-.46, 1.205, .18], 0x4b463e, [0, 1, 0]);
    // Shell plates as shallow lines.
    const H = (px, pz) => { const r = Math.hypot(px / 1.22, pz / 1.5); return .312 + Math.pow(Math.max(0, 1 - r * r), .55) * .78; };
    for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) { const px = i * .42 + (j % 2 ? .21 : 0), pz = j * .38; if (Math.hypot(px / 1.22, pz / 1.5) > .86) continue; for (let e = 0; e < 3; e++) { const p = [e, e + 1].map(t => { const a = t * Math.PI / 3 + Math.PI / 6; return [px + Math.cos(a) * .24, pz + Math.sin(a) * .24]; }), n = [p[1][1] - p[0][1], p[0][0] - p[1][0]].map(v => v * .07); const q = ([m, o], s) => [m + n[0] * s, H(m, o) + .012, o + n[1] * s]; P.d.pushQuad(0, q(p[0], -1), q(p[1], -1), q(p[1], 1), q(p[0], 1), 0x746d60, [0, 1, 0]); } }
  });
  // Pair of flagpole stones, holed for the bars that held the pole.
  { const P = both(L, { x: POLE[0], y: ground(...POLE), z: POLE[1] }); for (const s of [-1, 1]) { addTaperedBox(P.b, s * .56 - .2, s * .56 + .2, -.31, .31, s * .54 - .17, s * .54 + .17, -.27, .27, -.8, 2.25, 0xa69f8f); addTaperedBox(P.b, s * .54 - .17, s * .54 + .17, -.27, .27, s * .5 - .1, s * .5 + .1, -.2, .2, 2.25, 2.42, 0xaaa393); for (const y of [.5, 1.3, 2]) for (const f of [-1, 1]) P.d.pushQuad(0, [s * .55 + f * .195, y - .08, -.08], [s * .55 + f * .195, y - .08, .08], [s * .55 + f * .195, y + .08, .08], [s * .55 + f * .195, y + .08, -.08], 0x4b463e, [f, 0, 0]); } addBox(P.b, -.3, .3, -.6, .14, -.3, .3, 0x989182); }
  // Loose dressed stones gathered beside the hall, and the information board.
  for (let i = 0; i < 12; i++) { const x = 17 + (i % 4) * 1.5 + S.r() * .4, z = -33 + Math.floor(i / 4) * 1.4 + S.r() * .3; block(place(b, { x, y: ground(x, z), z, ry: S.r() }), 0, -.3, 0, .7 + S.r() * .5, .55 + S.r() * .25, .5 + S.r() * .3, S.stone()); }
  { const x = 6.5, z = 21.5, P = both(L, { x, y: ground(x, z), z }); for (const s of [-1, 1]) addBox(P.b, s * 1.05 - .06, s * 1.05 + .06, -.6, 1.9, -.06, .06, 0x55504a); addBox(P.b, -1, 1, .75, 1.85, -.04, .04, 0x5f5a52); P.d.pushQuad(0, [-.92, .82, .05], [.92, .82, .05], [.92, 1.78, .05], [-.92, 1.78, .05], 0xcac6b9, [0, 0, 1]); for (let i = 0; i < 6; i++) P.d.pushQuad(0, [-.82, 1.6 - i * .1, .056], [-.1 + (i % 2) * .1, 1.6 - i * .1, .056], [-.1 + (i % 2) * .1, 1.63 - i * .1, .056], [-.82, 1.63 - i * .1, .056], 0x6e6a60, [0, 0, 1]); P.d.pushQuad(0, [.2, .95, .056], [.82, .95, .056], [.82, 1.65, .056], [.2, 1.65, .056], 0x9aa08a, [0, 0, 1]); }
  return L;
}
