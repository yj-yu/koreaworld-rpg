// Former wire works turned into a public culture space: long saw line of sheds, open court with a blue mesh gable,
// translucent hall with a row of masts, white footbridge over the roofs. u east, v south, turned 4.3 degrees.
import { courtyard } from './wire-court.mjs';
import { ribbon } from '../leveled-kit.mjs';
import { toner, face, panels, joints, recess, bars, prism } from './util.mjs';

const BLUE = 0x7f9db5, SKY = 0x3f8ab8, TILE = 0xbdb8ae, ROOF = 0x5a5a56, ROOF2 = 0x64635e, BLUEROOF = 0x6f85a3, PV = 0x2f3c4d, DARK = 0x3b3d3f, GLASS = 0x56717c, WHITE = 0xcfcfca, RUST = 0x6b5148, FOOT = -5.25;

export function wireFactory(L) {
  const { b, d } = L, tone = toner(b.rng), K = Math.hypot(1, .075), P = (u, v) => [(u + v * .075) / K, (v - u * .075) / K], at = (u, v, y) => { const p = P(u, v); return [p[0], y, p[1]]; };
  const N0 = P(0, 0), dir = (u, v) => { const p = P(u, v); return [p[0] - N0[0], 0, p[1] - N0[1]]; }, E = dir(1, 0), S = dir(0, 1), neg = a => a.map(x => -x);
  const f = (a, c, m) => face(P(...a), P(...c), P(...m));
  const quad = (k, p, q, r, s, hex, n) => k.pushQuad(0, at(...p), at(...q), at(...r), at(...s), hex, n);
  // Roof slope from (u0, y0) to (u1, y1) along v, with sheet joints up close.
  const slope = (u0, y0, u1, y1, v0, v1, hex, lines = 2.4) => {
    const n = Math.max(1, Math.round((v1 - v0) / 18)); for (let i = 0; i < n; i++) { const a = v0 + (v1 - v0) * i / n, c = v0 + (v1 - v0) * (i + 1) / n; quad(b, [u0, a, y0], [u1, a, y1], [u1, c, y1], [u0, c, y0], tone(hex, .03), [0, 1, 0]); }
    const m = Math.floor((v1 - v0) / lines); for (let i = 1; i < m; i++) { const v = v0 + (v1 - v0) * i / m; quad(d, [u0, v, y0 + .04], [u1, v, y1 + .04], [u1, v + .09, y1 + .04], [u0, v + .09, y0 + .04], 0x44443f, [0, 1, 0]); } };
  // Solar array lying on a slope.
  const solar = (u0, y0, u1, y1, v0, v1) => { const n = Math.max(1, Math.round((v1 - v0) / 7)); for (let i = 0; i < n; i++) { const a = v0 + (v1 - v0) * i / n, c = a + (v1 - v0) / n - .5; quad(b, [u0, a, y0 + .15], [u1, a, y1 + .15], [u1, c, y1 + .15], [u0, c, y0 + .15], tone(PV, .06), [0, 1, 0]);
    for (const k of [.25, .5, .75]) quad(d, [u0, a + (c - a) * k, y0 + .18], [u1, a + (c - a) * k, y1 + .18], [u1, a + (c - a) * k + .05, y1 + .18], [u0, a + (c - a) * k + .05, y0 + .18], 0x93a0aa, [0, 1, 0]); const U = (u0 + u1) / 2, Y = (y0 + y1) / 2 + .18; quad(d, [U, a, Y], [U + .05, a, Y], [U + .05, c, Y], [U, c, Y], 0x93a0aa, [0, 1, 0]); } };
  /** Shed end wall at v: s = 1 faces south, -1 north. */
  const gable = (u0, u1, ur, eave, ridge, v, s, hex, { trim = SKY, low = FOOT } = {}) => { const o = s > 0 ? S : neg(S), y = v + s * .02;
    quad(b, [u0, y, low], [u0, y, eave], [u1, y, eave], [u1, y, low], tone(hex, .02), o); b.pushTri(0, at(u0, y, eave), at(ur, y, ridge), at(u1, y, eave), tone(hex, .02));
    if (trim != null) for (const [a, ya, c, yc] of [[u0 - .3, eave, ur, ridge + .1], [ur, ridge + .1, u1 + .3, eave]]) { quad(b, [a, v + s * .25, ya - .35], [a, v + s * .25, ya + .1], [c, v + s * .25, yc + .1], [c, v + s * .25, yc - .35], trim, o); quad(b, [a, v, ya + .1], [a, v + s * .25, ya + .1], [c, v + s * .25, yc + .1], [c, v, yc + .1], trim, [0, 1, 0]); }
    for (let k = 1; low + 4 + k * .9 < ridge - .3; k++) { const h = low + 4 + k * .9, t = h > eave ? (h - eave) / (ridge - eave) : 0, a = u0 + (ur - u0) * t, c = u1 + (ur - u1) * t; quad(d, [a, y + s * .02, h], [a, y + s * .02, h + .04], [c, y + s * .02, h + .04], [c, y + s * .02, h], hex === BLUE ? 0x5b7a93 : 0x9c978d, o); } };
  const door = (u0, u1, v, s, h, hex = RUST, n = 4) => { const o = s > 0 ? S : neg(S), z = v + s * .08; quad(b, [u0, z, FOOT], [u0, z, h], [u1, z, h], [u1, z, FOOT], hex, o); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; quad(d, [u - .05, z + s * .04, 0], [u - .05, z + s * .04, h], [u + .05, z + s * .04, h], [u + .05, z + s * .04, 0], 0x4a4a49, o); } quad(b, [u0 - .3, v, h + .25], [u0 - .3, v + s * 1.1, h + .15], [u1 + .3, v + s * 1.1, h + .15], [u1 + .3, v, h + .25], SKY, [0, 1, 0]); quad(b, [u0 - .3, v + s * 1.1, h - .1], [u0 - .3, v + s * 1.1, h + .15], [u1 + .3, v + s * 1.1, h + .15], [u1 + .3, v + s * 1.1, h - .1], SKY, o); };

  // West shed: blue mesh over the southern half, tile and grey sheet to the north.
  slope(-43.5, 6.6, -35, 9.4, -20, 34, BLUEROOF); slope(-35, 9.4, -26.5, 6.9, -20, 34, 0x667b98); solar(-34.6, 9.25, -30.6, 8.05, -18, 33);
  slope(-39, 6.4, -33.4, 8.4, -50, -20, ROOF2); slope(-33.4, 8.4, -26.5, 6.9, -50, -20, ROOF); solar(-31.6, 8, -28, 7.25, -48, -22);
  { const e = f([-43.5, -20], [-43.5, 34], [0, 0]); const holes = [[9, 13, 0, 3], [25, 31.5, 0, 3.2], [40, 43, 0, 2.8]]; panels(b, e, { y0: FOOT, y1: 6.6, w: 9, h: 8, hex: BLUE, tone, a: .025, holes: holes.map(h => [h[0], h[1], h[2], h[3]]) }); joints(d, e, { y0: FOOT + 4, y1: 6.6, w: 1.8, h: 1.1, hex: 0x5b7a93, holes });
    for (const h of holes) { recess(b, e, h[0], h[1], h[2], h[3], .7, { side: 0x59666f, pane: GLASS, floor: false }); bars(d, e, h[0], h[1], 0, h[3], -.62, 4, 1, 0x41484c); } e.quad(b, 0, e.len, 6.35, 6.75, .1, 0x56758f);
    const g = f([-39, -50], [-39, -20], [0, 0]); panels(b, g, { y0: FOOT, y1: 6.4, w: 10, h: 8, hex: TILE, tone, a: .02, holes: [[4, 8, 1.4, 3.6], [12, 16, 1.4, 3.6], [21, 23.4, 0, 2.6]] }); joints(d, g, { y0: 0, y1: 6.4, w: 0, h: .8, hex: 0x9c978d, holes: [[4, 8, 1.4, 3.6], [12, 16, 1.4, 3.6], [21, 23.4, 0, 2.6]] });
    for (const s of [4, 12]) { recess(b, g, s, s + 4, 1.4, 3.6, .2, { side: TILE, pane: GLASS }); bars(d, g, s, s + 4, 1.4, 3.6, -.14, 4, 1, SKY); } g.quad(b, 21, 23.4, 0, 2.6, -.05, RUST); }
  gable(-43.5, -26.5, -35, 6.7, 9.4, 34, 1, BLUE, { trim: 0x56758f }); door(-38.5, -32.5, 34, 1, 3.1, GLASS, 5); gable(-43.5, -39, -39, 6.5, 8.05, -20, -1, BLUE, { trim: null, low: FOOT });
  // Low link roof beside it.
  slope(-26.5, 6.9, -18.5, 6.2, -50, 31, 0x62645e, 3.2); solar(-25.6, 6.85, -20, 6.35, -8, 12);
  // Middle shed with a white roof light on its ridge.
  slope(-18.5, 6.2, -11, 8.8, -50, 28, ROOF); slope(-11, 8.8, -4, 6.4, -50, 28, ROOF2); solar(-17.6, 6.5, -12.2, 8.4, -28, -8);
  for (const v of [-46, -31, -18]) quad(b, [-18, v, 6.5], [-11, v, 8.9], [-11, v + 4, 8.9], [-18, v + 4, 6.5], 0xb3a598, [0, 1, 0]);
  const light = (u, y, v0, v1) => { prism(b, [P(u - 1.1, v0), P(u + 1.1, v0), P(u + 1.1, v1), P(u - 1.1, v1)], y - .5, y + .9, WHITE); for (let v = v0 + 2; v < v1; v += 2) quad(d, [u - 1.1, v, y + .93], [u + 1.1, v, y + .93], [u + 1.1, v + .1, y + .93], [u - 1.1, v + .1, y + .93], 0x9a9c9a, [0, 1, 0]); };
  light(-11, 8.8, 4, 30); light(4.6, 8.8, 4, 16);
  // Court: north part open, glass canopies on both sides, blue mesh gable at its south end.
  slope(-4, 6.4, 4.6, 9, -22, 28, ROOF); slope(4.6, 9, 13, 6.4, -22, 28, ROOF2); solar(5.4, 8.7, 11, 7, -21, -6);
  // The original opening, canopies and seats are built together by courtyard().
  // East sheds.
  slope(13, 6.4, 20.5, 8.6, -50, 28, 0x565652); slope(20.5, 8.6, 30.5, 6.6, -50, 28, 0x605f5a); solar(14, 6.8, 19.5, 8.3, -44, 14); quad(b, [21, -49.5, 8.55], [30, -49.5, 6.75], [30, -41, 6.75], [21, -41, 8.55], 0xa89a8d, [0, 1, 0]);
  // End walls toward the lane under the footbridge, white tile with doors.
  { const h = [[-39, -26.5, -33.4, 6.5, 8.4], [-18.5, -4, -11, 6.3, 8.8], [13, 30.5, 20.5, 6.5, 8.6]]; for (const q of h) gable(...q, -50, -1, TILE); quad(b, [-26.5, -50, FOOT], [-26.5, -50, 6.9], [-18.5, -50, 6.2], [-18.5, -50, FOOT], tone(TILE), neg(S)); door(-34.5, -31, -50, -1, 2.9); door(-13.5, -9.5, -50, -1, 3); door(17, 24, -50, -1, 3.2, GLASS, 6); quad(d, [-24, -50.05, 1.2], [-24, -50.05, 3], [-21, -50.05, 3], [-21, -50.05, 1.2], GLASS, neg(S)); }
  // South ends and the cross block with solar panels.
  gable(-18.5, -4, -11, 6.3, 8.8, 28, 1, TILE); door(-13.6, -9, 28, 1, 3); quad(b, [-26.5, 31, FOOT], [-26.5, 31, 6.9], [-18.5, 31, 6.2], [-18.5, 31, FOOT], tone(BLUE), S); quad(d, [-25, 31.05, .2], [-25, 31.05, 2.8], [-21, 31.05, 2.8], [-21, 31.05, .2], GLASS, S);
  { const u0 = -1, u1 = 32, q = [P(u0, 28), P(u1, 28), P(u1, 40), P(u0, 40)], c = [15, 34], e = f([u0, 40], [u1, 40], c), w = f([u0, 28], [u0, 40], c), r = f([u1, 28], [u1, 40], c), holes = [[2, 6, .9, 3], [9, 15, 0, 3.2], [18, 22, .9, 3], [25, 29, .9, 3]];
    quad(b, [u0, 28, 8.4], [u1, 28, 8.4], [u1, 40, 6], [u0, 40, 6], 0x8d877d, [0, 1, 0]); for (let i = 0; i < 4; i++) quad(b, [2 + i * 7.4, 29.2, 8.35], [8.6 + i * 7.4, 29.2, 8.35], [8.6 + i * 7.4, 38.6, 6.45], [2 + i * 7.4, 38.6, 6.45], tone(PV, .06), [0, 1, 0]);
    panels(b, e, { y0: FOOT, y1: 6, w: 11, h: 10, hex: 0xb9a888, tone, a: .02, holes }); joints(d, e, { y0: 0, y1: 6, w: 3.3, h: 0, hex: 0x9c8c6e, holes, t: .12, o: .05 }); for (const h of holes) { recess(b, e, ...h, .25, { side: 0xa39373, pane: GLASS }); bars(d, e, ...h, -.18, 4, 1, SKY); } e.quad(b, 0, e.len, 5.7, 6.05, .3, 0x5d5a56); for (const s of [.3, 16.5, 32.6]) e.quad(d, s, s + .12, FOOT, 5.8, .1, 0x8e9294);
    for (const k of [w, r]) { b.pushQuad(0, k.p(0, FOOT), k.p(0, 8.4), k.p(k.len, 6), k.p(k.len, FOOT), tone(0xb9a888), k === r ? E : neg(E)); k.quad(d, 3, 4.2, 0, 2.2, .04, 0x5d6468); k.quad(d, 7, 9, 1.2, 2.8, .04, GLASS); } quad(b, [u0, 28, 6], [u0, 28, 8.4], [u1, 28, 8.4], [u1, 28, 6], 0x5d5a56, neg(S)); }

  // Allow a walking margin on the east lane. The previous 50.5 m
  // estimate projected 55 cm into the inside edge of that road.
  // Long hall: translucent glass above the sheds, dark set back storey under a line of masts, sloping louvres to the east.
  { const v0 = -46, v1 = 11, n = 10, w = (v1 - v0) / n, W = f([31.5, v0], [31.5, v1], [40, -20]), Q = f([49.25, v0], [49.25, v1], [40, -20]), D = f([36, v0], [36, v1], [40, -20]);
    for (let i = 0; i < 19; i++) W.quad(b, i * W.len / 19, (i + 1) * W.len / 19, 6.4, 11.6, 0, tone(0xa3acad, .05)); joints(d, W, { y0: 6.4, y1: 11.6, w: 1, h: 0, hex: 0xc3cacb, t: .06 }); W.quad(b, 0, W.len, 11.6, 12, .1, 0x8a8f90); W.quad(b, 0, W.len, 6.2, 6.5, .1, 0x6d7274); W.quad(b, 0, W.len, 12.1, 12.8, .02, 0x6f8c96); W.quad(b, 0, W.len, FOOT, 6.2, 0, TILE);
    quad(b, [31.5, v0, 12], [36, v0, 12], [36, v1, 12], [31.5, v1, 12], 0x8b8b87, [0, 1, 0]); D.quad(b, 0, D.len, 12, 15.4, 0, 0x4a4d50); joints(d, D, { y0: 12, y1: 15.4, w: 1.5, h: 0, hex: 0x707579, t: .12, o: .1 }); D.quad(b, 0, D.len, 15.2, 15.6, .25, DARK);
    quad(b, [35.8, v0, 15.6], [43.5, v0, 15.6], [43.5, v1, 15.6], [35.8, v1, 15.6], 0x8f918f, [0, 1, 0]); quad(b, [43.5, v0, 15.6], [49.25, v0, 12], [49.25, v1, 12], [43.5, v1, 15.6], 0x77798c, [0, 1, 0]);
    for (let i = 0; i <= n; i++) { const v = v0 + i * w; if (i < n) { quad(b, [44.2, v + .4, 15.4], [48.88, v + .4, 12.4], [48.88, v + w - .4, 12.4], [44.2, v + w - .4, 15.4], tone(PV, .05), [0, 1, 0]); quad(d, [37, v + 2, 15.65], [42, v + 2, 15.65], [42, v + 2.4, 15.65], [37, v + 2.4, 15.65], 0x6d7070, [0, 1, 0]); }
      const a = at(38, v + .1, 15.4), t = at(36.8, v + .1, 20), h = at(43, v + .1, 15.8), g = at(35.9, v + .1, 15.4); quad(b, [35.8, v - .18, 15.62], [43.5, v - .18, 15.62], [43.5, v + .18, 16], [35.8, v + .18, 16], 0x55585b, [0, 1, 0]);
      for (let k = 0; k < 3; k++) { const x = k * 2.0944, y = x + 2.0944, c = (p, z, r) => [p[0] + Math.cos(z) * r, p[1], p[2] + Math.sin(z) * r]; b.pushQuad(0, c(a, x, .26), c(t, x, .14), c(t, y, .14), c(a, y, .26), 0xa5a9ab, [Math.cos(x + 1.05), 0, Math.sin(x + 1.05)]); }
      ribbon(b, [t, h], .09, 0x6b6f72); ribbon(b, [t, g], .09, 0x6b6f72); if (i < n) ribbon(d, [t, at(38, v + w, 15.6)], .06, 0x6b6f72); }
    const holes = [...Array(9)].map((_, i) => [2 + i * 6.2, 6 + i * 6.2, 6.6, 10.6]).concat([[4, 8, 0, 3], [30, 33, 0, 3]]); panels(b, Q, { y0: FOOT, y1: 12, w: 12, h: 9, hex: 0xa9a9a4, tone, a: .02, holes }); for (const h of holes) { Q.quad(b, ...h, -.1, h[2] ? GLASS : 0x5d6468); bars(d, Q, ...h, -.05, 3, h[2] ? 2 : 6, 0x8d9294); } joints(d, Q, { y0: 0, y1: 12, w: 6.2, h: 6, hex: 0x8b8b86, holes }); for (const s of [1, 28.4, 56]) Q.quad(d, s, s + .14, FOOT, 11.8, .1, 0x7d8183);
    for (const v of [v0, v1]) { const o = v === v0 ? neg(S) : S, y = v === v0 ? 0 : FOOT; quad(b, [31.5, v, FOOT], [31.5, v, 12], [49.25, v, 12], [49.25, v, FOOT], 0xa3a39e, o); quad(b, [36, v, 12], [36, v, 15.6], [43.5, v, 15.6], [49.25, v, 12], 0x55585b, o); const z = v + (v === v0 ? -.05 : .05); quad(b, [34, z, 6.6], [34, z, 11], [48, z, 11], [48, z, 6.6], GLASS, o); for (let i = 0; i <= 7; i++) quad(d, [34 + i * 2 - .04, z * 1.001, 6.6], [34 + i * 2 - .04, z * 1.001, 11], [34 + i * 2 + .04, z * 1.001, 11], [34 + i * 2 + .04, z * 1.001, 6.6], 0x8d9294, o); }
    // Lower wing to the south.
    const R = [P(34, 11), P(43, 11), P(43, 42), P(34, 42)]; prism(b, R, FOOT, 7, 0xa9a9a4, { skip: [0], top: 0x9a9d9b }); const k = f([43, 11], [43, 42], [38, 20]), m = f([34, 11], [34, 42], [38, 20]); for (const e of [k, m]) for (const s of [3, 10, 17, 24]) { e.quad(b, s, s + 4, 3.4, 5.4, .03, GLASS); bars(d, e, s, s + 4, 3.4, 5.4, .06, 3, 0, 0x8d9294); } prism(b, [P(36, 32), P(42, 32), P(42, 38), P(36, 38)], 7, 8.6, 0x7e8385); }

  // Northern sheds with blue edged gables, seen across the pool garden.
  slope(-39.6, 6.2, -33.1, 8.4, -101, -70, BLUEROOF); slope(-33.1, 8.4, -26.6, 6.2, -101, -70, ROOF2); solar(-32.6, 8.2, -27.6, 6.5, -98, -73); slope(-26.6, 6.2, -17.6, 9, -101, -70, ROOF); slope(-17.6, 9, -8.6, 6.2, -101, -70, ROOF2);
  for (const [v, s] of [[-70, 1], [-101, -1]]) { gable(-39.6, -26.6, -33.1, 6.2, 8.4, v, s, TILE); gable(-26.6, -8.6, -17.6, 6.2, 9, v, s, TILE); door(-31.1, -28.1, v, s, 3.4); door(-20.6, -15.1, v, s, 3.6, RUST, 2); }
  { const w = f([-39.6, -101], [-39.6, -70], [-26.6, -80]), e = f([-8.6, -101], [-8.6, -70], [-26.6, -80]); for (const k of [w, e]) { k.quad(b, 0, k.len, FOOT, 6.3, 0, tone(TILE)); joints(d, k, { y0: 0, y1: 6.2, w: 0, h: .9, hex: 0x9c978d }); for (const s of [3, 11, 19]) { k.quad(b, s, s + 4.4, 1.6, 3.8, .03, GLASS); bars(d, k, s, s + 4.4, 1.6, 3.8, .06, 4, 1, SKY); } k.quad(b, 26, 28.4, FOOT, 2.6, .04, RUST); k.quad(b, 0, k.len, 6, 6.35, .2, 0x56758f); } }
  // Low roofs between the pool garden and the lane.
  for (const [r, h, hex] of [[[[-6, -82], [5, -83], [11, -79], [25, -80], [24, -76], [12, -72], [6, -76], [-5, -76]], 4.4, 0x8d8279], [[[-8, -68], [0, -69], [9, -68], [4, -63], [-7, -64]], 3.6, 0x66665f]]) { prism(b, r, FOOT, h, TILE, { top: hex }); r.forEach((p, i) => { const q = r[(i + 1) % r.length], e = face(p, q, [2, r[0][1] + 3]); if (e.len > 7) { e.quad(b, 1.5, 4.2, FOOT, 2.6, .05, RUST); e.quad(b, 5, Math.min(e.len - .8, 9), 1.2, 2.8, .05, GLASS); } e.quad(b, 0, e.len, h - .3, h + .05, .12, 0x7b7871); }); }
  // White footbridge over the roofs, with its lift frame and the stair tower at the east end.
  { const X = [[-58, -57], [-48, -55.4], [-36, -54], [-12, -55], [10, -56], [42, -58]].map(([x, z]) => [x - .075 * z, z + .075 * x]), y = 9.9; for (let i = 0; i + 1 < X.length; i++) { const [p, q] = [X[i], X[i + 1]];
      quad(b, [p[0], p[1] - 1.2, y], [q[0], q[1] - 1.2, y], [q[0], q[1] + 1.2, y], [p[0], p[1] + 1.2, y], 0xb9b9b4, [0, 1, 0]); quad(b, [p[0], p[1] - 1.2, y - .55], [q[0], q[1] - 1.2, y - .55], [q[0], q[1] + 1.2, y - .55], [p[0], p[1] + 1.2, y - .55], 0x8f908c, [0, -1, 0]);
      for (const s of [-1.2, 1.2]) { quad(b, [p[0], p[1] + s, y - .55], [p[0], p[1] + s, y + .1], [q[0], q[1] + s, y + .1], [q[0], q[1] + s, y - .55], WHITE, s > 0 ? S : neg(S)); ribbon(b, [at(p[0], p[1] + s, y + 1.1), at(q[0], q[1] + s, y + 1.1)], .1, WHITE); for (const h of [.4, .75]) ribbon(d, [at(p[0], p[1] + s, y + h), at(q[0], q[1] + s, y + h)], .035, WHITE); const n = Math.round((q[0] - p[0]) / 2); for (let k = 0; k < n; k++) { const t = k / n, u = p[0] + (q[0] - p[0]) * t, v = p[1] + (q[1] - p[1]) * t + s; ribbon(d, [at(u, v, y), at(u, v, y + 1.1)], .07, WHITE, { across: E }); } } }
    courtyard(L, X);
    for (const [u0, u1, v0, v1, h] of [[-7.8, -3.8, -61, -51, 13.4], [34, 39, -59, -50.6, 13.4]]) { const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; for (const [u, v] of c) prism(b, [P(u - .2, v - .2), P(u + .2, v - .2), P(u + .2, v + .2), P(u - .2, v + .2)], FOOT, h, WHITE); c.forEach((p, i) => { const q = c[(i + 1) % 4], e = f(p, q, [(u0 + u1) / 2, (v0 + v1) / 2]); e.bar(b, 0, e.len, h - .5, h, -.2, .2, WHITE); e.bar(d, 0, e.len, 6.4, 6.7, -.15, .15, WHITE); }); }
    const r = [P(39, -58), P(46, -58), P(46, -51), P(39, -51)]; prism(b, r, FOOT, 11.4, 0xb0b0ab); const e = f([39, -58], [46, -58], [42, -54]), k = f([46, -58], [46, -51], [42, -54]); for (const q of [e, k]) { q.quad(b, 1.4, 5.6, 3.6, 10.4, .03, GLASS); bars(d, q, 1.4, 5.6, 3.6, 10.4, .06, 3, 4, 0x8d9294); } e.quad(b, 2.4, 4.6, FOOT, 2.6, .05, 0x5d6468); }
}
