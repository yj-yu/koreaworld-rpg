// The ships of Seoul Battleship Park (서울함공원, Mangwon Hangang Park) and its visitor centre, as one mesh.
// Three ships were retired from the navy: a frigate of the Ulsan class afloat at the bank (102 m by 11.5 m, 1,900 t), a Chamsuri patrol boat on
//   concrete stands (37 m, 150 t) and the front of a small submarine (175 t) let into the wall of the centre. Tonnage and number: hangang.seoul.go.kr
//   (May 2025); length and beam: published figures of the classes. Places: Overture Maps (OpenStreetMap contributors, ODbL) for the centre, the ships
//   from its side by the proportions of an aerial view. ESTIMATES after public photographs: every height, the superstructures, guns, masts and
//   colours, the inside of nothing. No picture is stored. Numbers on the bows are the hull numbers of the ships.
// Axes of a ship: +z the bow, +x port, y metres over its water line. Axes of the centre: +z upstream along the bank, +x away from the river.
import { kit, hull, deckIn, plan, walls, cap, slab, windows, door, rail, block, tube, lathe, poly, stair, raft, bollard, radar, smooth, PAINT, DECK, STEEL, RUBBER, GLASS, CABIN } from '../traffic-ext/boat-geometry.js';
const { sin, cos, PI, hypot, atan2, max, min } = Math;

export const HOME = [-7126.5, 1432], ALONG = [0.747, 0.664], RIVER = [-0.664, 0.747], WATER = 3.55; // centre of the visitor centre, upstream, towards the river
const at = (e, n) => [HOME[0] + ALONG[0] * e + RIVER[0] * n, HOME[1] + ALONG[1] * e + RIVER[1] * n], turned = (e, n) => { const x = ALONG[0] * e + RIVER[0] * n, z = ALONG[1] * e + RIVER[1] * n, l = hypot(x, z); return [x / l, z / l]; };
export const FRIGATE = { at: at(51, 52), way: turned(1, 0) }, BOAT = { at: at(-24.5, 1), way: turned(0.222, -0.975) }, CENTRE = { at: HOME, way: turned(1, 0) };
/** Height of the patrol boat's water line and of the centre's floor over the ground there */
export const BOAT_UP = 3.5, STANDS = [9, 0, -10], QUAY = [-42.5, 17.5]; // concrete stands along the boat, m; the gangway of the frigate: along, shore end across
/** outlines on land, x, z in turn: the centre with its steps, the patrol boat, the foot of the gangway. No tree or bench goes there */
export const OUTLINES = [[CENTRE, -8, 10.8, -15, 16], [BOAT, -4, 4, -19, 19], [FRIGATE, 6, 21, QUAY[0] - 2, QUAY[0] + 2]].map(([{ at: [x, z], way: [fx, fz] }, a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]].flatMap(([u, v]) => [x + u * fz + v * fx, z - u * fx + v * fz]));
const HULL = [.105, .122, .138], HOUSE = [.185, .202, .218], DK = [.07, .08, .09], BLACK = [.018, .019, .022], RED = [.2, .03, .022], WHITE = [.72, .74, .75], DARK = [.05, .055, .06], CONC = [.3, .3, .3], LINE = [.27, .285, .3];

// ---------------------------------------------------------------- hulls
export const LONG = 102, HALF = 5.75, FAN = 3.4, UPPER = 7;
const big = {
  z0: () => -51, z1: y => 44.5 + 6.5 * max(-.2, min(1, y / 7.8)), wl: .45, bot: [RED, PAINT], bands: [[.12, [BLACK, PAINT]], [1, [HULL, PAINT]]],
  half: t => HALF * (t < .6 ? .9 + .1 * smooth(0, .3, t) : max(.004, 1 - ((t - .6) / .4) ** 2)), keel: t => -2.4 + 1.6 * smooth(.25, 0, t) + 1.2 * smooth(.9, 1, t), top: t => FAN + 1.1 * smooth(.2, .45, t) + 3.3 * max(0, (t - .5) / .5) ** 1.7, vee: t => smooth(.5, .95, t),
};
/** Height of the frigate's open deck at z along it */
export const deckAt = z => big.top(max(0, min(1, (z + 51) / 100))) - .14;
export const halfAt = z => big.half(max(0, min(1, (z + 51) / 101.5)));
const small = {
  z0: () => -18.5, z1: y => 15.6 + 2.9 * max(-.3, min(1, y / 3.5)), wl: .1, bot: [RED, PAINT], bands: [[.14, [BLACK, PAINT]], [1, [HULL, PAINT]]],
  half: t => 3.45 * (t < .55 ? .92 + .08 * smooth(0, .3, t) : max(.004, 1 - ((t - .55) / .45) ** 2.1)), keel: t => -1.5 + .5 * smooth(.3, 0, t) + .8 * smooth(.8, 1, t), top: t => 2.1 + 1.5 * max(0, (t - .4) / .6) ** 1.6, vee: t => smooth(.35, .9, t),
};
const lowDeck = z => small.top(max(0, min(1, (z + 18.5) / 36))) - .12;

// strokes of the hull numbers and of the name over the door, on a grid 2 wide and 4 high
const DIGIT = { 9: [[2, 2, 0, 2, 0, 4, 2, 4, 2, 0, 0, 0]], 5: [[2, 4, 0, 4, 0, 2.2, 2, 2.2, 2, 0, 0, 0]], 2: [[0, 4, 2, 4, 2, 2.1, 0, 2.1, 0, 0, 2, 0]], 8: [[0, 0, 2, 0, 2, 4, 0, 4, 0, 0], [0, 2.1, 2, 2.1]] };
const HANGUL = [ // 서 울 함 공 원
  [[.9, 3.6, .9, 2.6, 0, 1], [.9, 2.6, 1.7, 1], [1.6, 2.4, 2.4, 2.4], [2.4, 4, 2.4, 0]],
  [[.8, 4, 1.9, 4, 1.9, 2.9, .8, 2.9, .8, 4], [0, 2.4, 2.7, 2.4], [1.35, 2.4, 1.35, 1.8], [.4, 1.5, 2.3, 1.5, 2.3, .8, .4, .8, .4, 0, 2.3, 0]],
  [[.5, 4.1, 1.2, 4.1], [0, 3.6, 1.7, 3.6], [.3, 3.1, 1.4, 3.1, 1.4, 2.1, .3, 2.1, .3, 3.1], [2.2, 4, 2.2, 1.8], [2.2, 2.9, 2.8, 2.9], [.5, 1.4, 2.2, 1.4, 2.2, 0, .5, 0, .5, 1.4]],
  [[.4, 4, 2.2, 4, 2.1, 2.9], [1.3, 2.9, 1.3, 2.1], [0, 2.1, 2.7, 2.1], [.6, 1.4, 2.1, 1.4, 2.1, 0, .6, 0, .6, 1.4]],
  [[.4, 4, 1.5, 4, 1.5, 3, .4, 3, .4, 4], [0, 2.4, 1.9, 2.4], [.95, 2.4, .95, 1.6], [1.6, 1.9, 2.3, 1.9], [2.3, 4, 2.3, 1.2], [.4, 1.2, .4, 0, 2.4, 0]],
];
/** strokes as flat ribbons; put(u, v, d) = place of the point u along, v up, d in front of the wall; out: the way it faces */
function write(G, glyphs, step, k, w, col, put, out) {
  glyphs.forEach((strokes, i) => { for (const s of strokes) for (let j = 0; j + 3 < s.length; j += 2) {
    let [a, b, c, d] = [s[j] * k + i * step, s[j + 1] * k, s[j + 2] * k + i * step, s[j + 3] * k]; const l = hypot(c - a, d - b) || 1, x = (c - a) / l * w / 2, y = (d - b) / l * w / 2; a -= x; b -= y; c += x; d += y;
    poly(G, [put(a - y, b + x), put(a + y, b - x), put(c + y, d - x), put(c - y, d + x)], col, PAINT, out);
  } });
}
function number(G, H, o, text, z0, y0, k) {
  for (const s of [1, -1]) for (const [d, dx, dy, c] of [[.05, .1, -.1, BLACK], [.09, 0, 0, WHITE]]) write(G, [...text].map(n => DIGIT[n]), 2.9 * k, k, .55 * k, c, (u, v) => {
    // read from the side, a number runs from left to right: to the stern on port, to the bow on starboard
    const W = 7.8 * k, z = z0 + s * (W / 2 - u - dx), y = y0 + v + dy; let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; H.at(m, y)[2] < z ? lo = m : hi = m; } const p = H.at(lo, y); return [s * (p[0] + d), y, p[2]];
  }, [s, -.2, .25]);
}
const box = (G, hw, z0, z1, y0, y1, col = HOUSE, r = .25, top = col) => { const P = plan(G, hw, z0, z1, r), W = walls(G, P, y0, P, y1, col); cap(G, P, y1, top, top === col ? PAINT : DECK); return W; };

// ---------------------------------------------------------------- weapons: made safe for the exhibition, all trained fore or aft
function gun76(G, y, z, d) { // rounded shield with one barrel, d: +1 trained ahead
  lathe(G, [0, y, z], [[1.75, 0], [1.75, .35]], HULL, PAINT, { n: 14 });
  lathe(G, [0, y + .35, z], [[1.6, 0], [1.62, 1], [1.45, 1.7], [.95, 2.2], [.001, 2.36]], LINE, PAINT, { n: 14, sharp: false });
  tube(G, [[0, y + 1.55, z + d * 1.3], [0, y + 1.75, z + d * 3]], .16, LINE); tube(G, [[0, y + 1.75, z + d * 3], [0, y + 2.05, z + d * 5.4]], .075, DARK);
}
function gun30(G, y, z, d, k = 1) { // twin barrels
  lathe(G, [0, y, z], [[1.05 * k, 0], [1.05 * k, .5 * k]], HULL, PAINT, { n: 12 }); lathe(G, [0, y + .5 * k, z], [[1.15 * k, 0], [1.2 * k, .7 * k], [.95 * k, 1.35 * k], [.001, 1.6 * k]], LINE, PAINT, { n: 12, sharp: false });
  for (const s of [-1, 1]) tube(G, [[s * .32 * k, y + 1.05 * k, z + d * .9 * k], [s * .32 * k, y + 1.35 * k, z + d * 3.1 * k]], .06 * k, DARK, STEEL, 4);
}

function frigate(G) {
  const H = hull(G, big), HD = [.15, .165, .18]; deckIn(G, H, big, t => big.top(t) - .14, { th: .1, deck: [DK, DECK], inner: [HULL, PAINT], cap: [HULL, PAINT], capW: .14, capH: .05 });
  number(G, H, big, '952', 35.5, 2.5, .72);
  // deck rails, open at the gangway
  for (const s of [1, -1]) { const L = []; for (let z = -50.6; z <= 49; z += z > 30 ? 3 : 5) L.push([s * max(.15, halfAt(z) - .2), deckAt(z), z]); if (s > 0) { rail(G, [L[0], [L[1][0], L[1][1], QUAY[0] - 1.2]], 1.05, LINE, { step: 2.4, bars: 3 }); rail(G, [[L[2][0], L[2][1], QUAY[0] + 1.2], ...L.slice(2)], 1.05, LINE, { step: 2.4, bars: 3 }); } else rail(G, L, 1.05, LINE, { step: 2.4, bars: 3 }); }
  rail(G, [[-4.8, FAN - .14, -50.7], [4.8, FAN - .14, -50.7]], 1.05, LINE, { step: 2.4 });
  // the upper deck house, over most of the beam, and the quarterdeck behind it
  const A = box(G, 5.1, -27, 14, 3, UPPER, HOUSE, .3, DK), B = box(G, 4.1, 14, 25, 4, UPPER, HOUSE, .5, DK); for (const s of ['N', 'P']) { for (const z of [6, 17, 29, 37]) door(G, A, s, z, 4.35, { w: .9, h: 1.9, col: HD }); windows(G, A, s, 9, 5.9, 6.3, { pad: 2.2, gap: 3.4, r: .18, m: GLASS, frame: DARK }); }
  door(G, A, 'B', 4.6, FAN, { w: 1, h: 2, col: HD });
  for (const s of [1, -1]) rail(G, [[s * 4.95, UPPER, -26.8], [s * 4.95, UPPER, 13.8], [s * 3.95, UPPER, 14.2], [s * 3.95, UPPER, 24.6]], 1.05, LINE, { step: 2.6 }); rail(G, [[-3.4, UPPER, -26.8], [4.95, UPPER, -26.8]], 1.05, LINE, { step: 2.4 });
  stair(G, -4.2, FAN - .14, -31.9, UPPER, -27.1, 1);
  gun76(G, deckAt(30.5), 30.5, 1); gun30(G, UPPER, 20.6, 1); gun76(G, UPPER, -22.4, -1); gun30(G, UPPER, -16.4, -1, .9);
  // bridge
  const C = box(G, 3.9, 1.5, 15.6, UPPER, 9.9, HOUSE, .6), D = box(G, 3.6, 5, 15, 9.9, 12.5, HOUSE, 1.1); windows(G, D, 'F', 5, 11.2, 12, { pad: .15, gap: .2, m: GLASS, frame: DARK }); for (const s of ['N', 'P']) windows(G, D, s, 4, 11.2, 12, { pad: .4, gap: .3, m: GLASS, frame: DARK, skip: k => k === (s === 'N' ? 3 : 0) }); windows(G, C, 'F', 3, 8.4, 8.9, { pad: .5, gap: 1, m: GLASS, frame: DARK });
  for (const s of [1, -1]) { block(G, s * 4.5, 9.7, 11, 2, .2, 4.6, HOUSE); block(G, s * 5.45, 9.9, 11, .1, 1.1, 4.6, HOUSE); for (const z of [8.75, 13.25]) block(G, s * 4.5, 9.9, z, 2, 1.1, .1, HOUSE); } slab(G, plan(G, 3.8, 4.8, 15.3, 1.1), 12.5, .18, HOUSE);
  rail(G, [[-3.4, 12.68, 14.6], [3.4, 12.68, 14.6], [3.4, 12.68, 5.4], [-3.4, 12.68, 5.4], [-3.4, 12.68, 14.6]], 1, LINE, { step: 2.4, bars: 2 });
  lathe(G, [0, 12.68, 11.6], [[.75, 0], [.75, 1.6], [.5, 2.1], [.001, 2.3]], LINE, PAINT, { sharp: false }); for (const s of [1, -1]) lathe(G, [s * 2.4, 12.68, 9.5], [[.4, 0], [.4, .9], [.55, 1], [.5, 1.7], [.001, 2]], LINE, PAINT, { sharp: false });
  // tower mast, yard and the ball of the search radar
  const M = plan(G, 1.35, 5, 8.2, .3), N = plan(G, .8, 5.6, 7.3, .2); walls(G, M, 12.6, N, 20, [.1, .11, .12]); block(G, 0, 20, 6.4, 8.6, .22, 1.5, HOUSE, STEEL); block(G, 0, 19.6, 6.4, 3.4, .4, 2.6, HOUSE, STEEL);
  rail(G, [[-4.2, 20.2, 7.1], [4.2, 20.2, 7.1], [4.2, 20.2, 5.7], [-4.2, 20.2, 5.7], [-4.2, 20.2, 7.1]], .9, LINE, { step: 1.6, bars: 2 });
  lathe(G, [0, 20.2, 6.4], [[.6, 0], [.6, .5], [1.1, .75], [1.55, 1.5], [1.62, 2.1], [1.5, 2.8], [1, 3.5], [.001, 3.75]], [.33, .345, .355], PAINT, { n: 14, sharp: false }); lathe(G, [0, 23.9, 6.4], [[.2, 0], [.2, .5], [.5, .55], [.5, 1.1], [.2, 1.2]], DARK, PAINT); tube(G, [[0, 25.1, 6.4], [0, 26.3, 6.4]], .06, DARK);
  for (const s of [1, -1]) { for (const u of [2.2, 3.1, 4]) tube(G, [[s * u, 20, 6.4], [s * (1.4 + u * .45), 12.7, 7 - u * .4]], .02, DARK, STEEL, 3); tube(G, [[s * 4, 7, 2.6], [s * 4.1, 15, 2.2]], .035, WHITE, STEEL, 4); }
  // second mast with a gun director, then the funnel
  box(G, 2.6, -7.5, 1.4, UPPER, 9.2, HOUSE, .4); lathe(G, [0, 9.2, -3.6], [[1.05, 0], [.7, 4.4]], WHITE, PAINT, { n: 12 }); lathe(G, [0, 13.6, -3.6], [[.95, 0], [.95, .3], [.5, .35], [.5, 1.7]], DARK, PAINT); block(G, 0, 14.7, -3.6, 2.8, .3, .4, DARK); lathe(G, [0, 14.5, -3], [[.9, 0], [.6, .35]], DARK, PAINT, { axis: 'z' }); tube(G, [[0, 15.3, -3.6], [0, 17.2, -3.6]], .05, DARK);
  { const n = 18, ring = (r, y, q) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return [cos(a) * r, y, -11.2 + q + sin(a) * r * 1.25]; }), wall = (a, b, c) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; poly(G, [a[i], a[j], b[j], b[i]], c, PAINT, [a[i][0] + a[j][0], .3, a[i][2] + a[j][2] + 22.4]); } }, r0 = ring(2.5, UPPER, 0), r1 = ring(2.15, 12.6, -.5), r2 = ring(2.1, 13.5, -.6); wall(r0, r1, WHITE); wall(r1, r2, BLACK); poly(G, ring(2.1, 13.45, -.6), BLACK, DECK, [0, 1, 0]); }
  // two pairs of launch tubes, one to each side
  for (const s of [1, -1]) { const z = -13.4 - (s > 0 ? 1.9 : 0) - 1.4, d = [s * cos(.55), sin(.55)]; for (const k of [0, 1]) for (const v of [0, 1]) { const x = -s * 1.7, y = UPPER + .5 + v * .75; tube(G, [[x, y, z + k * .75], [x + d[0] * 4.4, y + d[1] * 4.4, z + k * .75]], .33, LINE, PAINT, 8); } block(G, 0, UPPER, z + .38, 2.4, .5, 1.3, HULL); }
  for (const s of [1, -1]) { for (const z of [-1.5, .2]) raft(G, s * 4.2, UPPER, z, 'z', 1.4, .36); for (const z of [-48, -34, 27.5, 40]) bollard(G, s * (halfAt(z) - .75), deckAt(z), z, 1.5, DARK); }
  // quarterdeck: winch and flagstaff; foredeck: windlass, anchor and jackstaff
  block(G, -2.6, FAN - .14, -48.6, 1.6, .9, 1.2, WHITE); block(G, 2.3, FAN - .14, -49, 1.2, 1.1, 1, WHITE); tube(G, [[0, FAN, -50.6], [0, FAN + 4, -51.2]], .045, WHITE); lathe(G, [0, deckAt(39), 39], [[.6, 0], [.6, .3], [.35, .35], [.35, .8], [.5, .9]], DARK); const jy = deckAt(49.2); tube(G, [[0, jy, 49.4], [0, jy + 4.4, 49.6]], .045, WHITE);
  poly(G, [[.04, jy + 2.9, 49.4], [.04, jy + 4.2, 49.4], [.3, jy + 4, 48.2], [.3, jy + 2.7, 48.2]], [.06, .05, .2], DECK, [1, 0, 0]); poly(G, [[0, jy + 2.9, 49.4], [0, jy + 4.2, 49.4], [.26, jy + 4, 48.2], [.26, jy + 2.7, 48.2]], [.06, .05, .2], DECK, [-1, 0, 0]);
  tube(G, [[.5, 5.6, 46.6], [.9, 2.4, 49.2], [1.1, -.6, 52]], .09, DARK, STEEL, 5); { const x = halfAt(43) + .15; for (const s of [1, -1]) { block(G, s * x, 4.6, 43, .3, 1.5, .35, DARK, STEEL); block(G, s * x, 4.4, 43, .3, .4, 1.5, DARK, STEEL); } }
}
/** From the bank up to the quarterdeck. shore: height of the bank over the water */
function gangway(G, shore) {
  const [z, x1] = QUAY, x0 = HALF - .75, y0 = FAN - .06, p = (x, w, h = 0) => [x, y0 + (shore + .06 - y0) * (x - x0) / (x1 - x0) + h, z + w];
  poly(G, [p(x0, -.9), p(x1, -.9), p(x1, .9), p(x0, .9)], CONC, DECK, [0, 1, 0]); poly(G, [p(x0, -.9, -.2), p(x1, -.9, -.2), p(x1, .9, -.2), p(x0, .9, -.2)], DARK, DECK, [0, -1, 0]);
  for (const s of [-1, 1]) { tube(G, [p(x0, s * .9, -.12), p(x1, s * .9, -.12)], .14, LINE); rail(G, [p(x0, s * .86), p(x1, s * .86)], 1.1, LINE, { step: 1.5 }); } for (const s of [-1, 1]) tube(G, [p(x1 - 2, s * .7, -.1), p(x1 - 2, s * .7, -4)], .13, CONC);
}

function patrol(G, ground) {
  const H = hull(G, small); deckIn(G, H, small, t => small.top(t) - .12, { th: .08, deck: [DK, DECK], inner: [HULL, PAINT], cap: [HULL, PAINT], capW: .12, capH: .05 }); number(G, H, small, '285', 11.4, 1.35, .32);
  for (const s of [1, -1]) { const L = []; for (let z = -18.2; z <= 17.6; z += z > 9 ? 1.4 : 3) L.push([s * max(.1, small.half((z + 18.5) / 36.6) - .15), lowDeck(z), z]); rail(G, L, 1.15, LINE, { step: 1.5, bars: 4 }); }
  gun30(G, lowDeck(10.8), 10.8, 1, .85);
  const A = box(G, 2.2, -1.5, 7, 1.9, 4.6, HOUSE, .5), B = box(G, 2.1, 1.6, 6.7, 4.6, 6.5, WHITE, .7); windows(G, B, 'F', 5, 5.5, 6.15, { pad: .1, gap: .1, m: GLASS, frame: DARK }); for (const s of ['N', 'P']) { windows(G, B, s, 4, 5.5, 6.15, { pad: .3, gap: .15, m: GLASS, frame: DARK }); door(G, A, s, 5.4, 2.35, { w: .75, h: 1.8, col: [.3, .32, .34] }); }
  slab(G, plan(G, 2.25, 1.4, 6.95, .7), 6.5, .14, WHITE); block(G, 0, 6.64, 5.6, 1.6, .35, .5, DARK); rail(G, [[-1.9, 6.64, 6.2], [1.9, 6.64, 6.2]], .7, LINE, { step: 1.2, bars: 2 });
  tube(G, [[0, 6.6, 1.9], [0, 9.6, 1.7]], .16, WHITE); for (const s of [1, -1]) tube(G, [[s * .7, 6.6, 2.6], [0, 9, 1.8]], .06, WHITE); block(G, 0, 9.2, 1.8, 2.2, .1, .7, WHITE); radar(G, 0, 9.55, 1.8, 2.3); tube(G, [[.6, 9.3, 1.8], [.6, 12, 1.8]], .03, WHITE); tube(G, [[-.7, 9.3, 1.6], [-.7, 11.2, 1.6]], .03, WHITE);
  gun30(G, 4.6, -.2, -1, .95); { const P = [[-1.2, -8], [1.2, -8], [1.2, -4.4], [-1.2, -4.4]]; for (const [x, z] of P) tube(G, [[x, 1.9, z], [x, 3.8, z]], .05, DARK); slab(G, P, 3.8, .12, DARK); } gun30(G, 1.98, -11.6, -1, .95); for (const s of [1, -1]) for (const z of [-15.6, -13.9]) raft(G, s * 2.3, 1.98, z, 'z', 1.3, .33);
  for (const z of STANDS) { block(G, 0, ground - .8, z, 2.3, -.15 - ground, 2.6, CONC, DECK); }
}

// visitor centre: a glass box of three storeys under a white band, a garden on the roof, a white stair tower and a glass lift at the river corner
export const HOUSE_AT = { x: 7.25, z: 10, top: 9.3, tower: [-7.6, -.6, -13.4, -5.6, 14] }, SUB = { x: 3.3, y: 2.05, r: 1.75, out: 5.4 };
function centre(G, base) {
  const { x, z, top, tower: [a, b, c, d, h] } = HOUSE_AT, T = [.62, .64, .65], side = (n, s) => { const [q, r] = s === 'x' ? [z, x] : [x, z]; for (const k of [1, -1]) for (let i = 0; i <= n; i++) { const u = -q + .15 + (2 * q - .3) * i / n; s === 'x' ? block(G, k * (r - .06), base, u, .12, top - 1.3 - base, .09, DARK, STEEL) : block(G, u, base, k * (r - .06), .09, top - 1.3 - base, .12, DARK, STEEL); } };
  block(G, 0, base, 0, 2 * x - .24, top - 1.3 - base, 2 * z - .24, [.035, .05, .065], CABIN); for (const k of [1, -1]) { block(G, k * (x - .1), top - 1.3, 0, .2, 1.3, 2 * z, WHITE); block(G, 0, top - 1.3, k * (z - .1), 2 * x, 1.3, .2, WHITE); }
  side(13, 'x'); side(9, 'z'); for (const y of [2.6, 5.3]) for (const k of [1, -1]) { block(G, k * (x - .05), y, 0, .14, .16, 2 * z - .2, DARK, STEEL); block(G, 0, y, k * (z - .05), 2 * x - .2, .16, .14, DARK, STEEL); }
  poly(G, [[-x, top - .35, -z], [x, top - .35, -z], [x, top - .35, z], [-x, top - .35, z]], [.03, .1, .025], DECK, [0, 1, 0]);
  for (const k of [1, -1]) { block(G, k * (x - .15), top, 0, .3, .06, 2 * z, WHITE); block(G, 0, top, k * (z - .15), 2 * x, .06, .3, WHITE); block(G, k * (x - .3), top - .35, 0, .05, .4, 2 * z - .6, WHITE); block(G, 0, top - .35, k * (z - .3), 2 * x - .6, .4, .05, WHITE); rail(G, [[k * (x - .5), top, -z + .5], [k * (x - .5), top, z - .5]], .95, LINE, { step: 2, bars: 2 }); }
  { const L = plan(G, 1.3, 2.6, 5.6, .05, .05, -2.6), w = walls(G, L, top - .35, L, top + 2.2, DARK); windows(G, w, 'B', 2, top - .1, top + 1.9, { pad: .2, gap: .15, m: GLASS, frame: WHITE, r: .02 }); slab(G, L, top + 2.2, .12, DARK); for (const [u, v] of [[-6, 7], [-6, 1.5], [1.5, 8], [4.6, 5], [5.4, -1], [4.6, -6]]) { tube(G, [[u, top - .3, v], [u + .3, top + 2.3, v]], .05, WHITE); block(G, u + 1, top - .35, v - 1, 1.6, .72, .8, [.2, .1, .05], DECK); } }
  { const m = (b + a) / 2; block(G, m, base, (c + d) / 2, b - a, h - .02 - base, d - c, T); for (const [u, v, l, t] of [[m, c + .1, b - a, .2], [m, d - .1, b - a, .2]]) block(G, u, h, v, l, .08, t, WHITE); for (const u of [a, b]) block(G, u + (u === a ? .1 : -.1), h, (c + d) / 2, .2, .08, d - c, WHITE);
    for (let y = 1.2; y < h; y += 1.2) block(G, m + .02, base > y ? base : y, c - .005, b - a, .03, .02, [.42, .44, .45]); for (const y of [3.4, 7.2, 10.6]) { block(G, b - 2.2, y, c - .03, 1.3, 1.3, .08, DARK, STEEL); block(G, b - 2.2, y + .08, c - .06, 1.14, 1.14, .06, [.05, .075, .1], GLASS); }
    block(G, a + 1.1, base, c - .5, 2.2, h - .6 - base, 1.2, [.05, .16, .13], GLASS); for (let y = 1; y < h - 1; y += 1.6) block(G, a + 1.1, y, c - .5, 2.26, .08, 1.26, WHITE, STEEL); }
  // the name over the plaza, letters without the logo
  write(G, HANGUL, .92, .21, .1, [.03, .05, .12], (u, v) => [x + .03, top - 1.08 + v, 8.8 - u], [1, 0, 0]);
  // the front of the submarine through the upstream wall
  const { x: sx, y: sy, r, out } = SUB; lathe(G, [sx, sy, z - .2], [[r, 0], [r, out - 1.9], [r * .97, out - 1.2], [r * .82, out - .5], [r * .5, out + .05], [.001, out + .25]], [.02, .021, .024], PAINT, { axis: 'z', n: 18, sharp: false }); { const Q = plan(G, .45, z, z + 2.6, .4, .4, sx); walls(G, Q, sy + r - .15, Q, sy + r + .55, [.022, .023, .026]); cap(G, Q, sy + r + .55, [.022, .023, .026]); } for (const v of [1.2, 3.4]) block(G, sx, base, z + v, 2.2, sy - r * .8 - base, .5, DARK);
  // steps of timber round the front
  block(G, x + 1.7, base, -1, 3.4, .06 - base, 2 * z + 4, [.11, .055, .035], DECK);
}
/** a walk from the first floor of the tower to the patrol boat */
function link(put, y, yb, level) {
  const G = kit(level), [x0, z0] = put(CENTRE, -3.4, -13.4), [x1, z1] = put(BOAT, -2.6, -1.2), L = hypot(x1 - x0, z1 - z0), P = (k, w, h) => [x0 + (x1 - x0) * k + (z1 - z0) / L * w, y + (yb - y) * k + h, z0 + (z1 - z0) * k - (x1 - x0) / L * w];
  poly(G, [P(0, -.7, 0), P(1, -.7, 0), P(1, .7, 0), P(0, .7, 0)], CONC, DECK, [0, 1, 0]); poly(G, [P(0, -.7, -.2), P(1, -.7, -.2), P(1, .7, -.2), P(0, .7, -.2)], DARK, DECK, [0, -1, 0]); for (const w of [-.7, .7]) { tube(G, [P(0, w, -.1), P(1, w, -.1)], .12, LINE); rail(G, [P(0, w, 0), P(1, w, 0)], 1.1, LINE, { step: 1.4 }); } return G;
}

/** Everything in world metres from `from`. h: { water, boat, centre, shore, low } heights of the water, the ground under the boat and the centre, the bank
 *  at the gangway, and the lowest ground round the centre. level 1: from afar, without rails and thin bars. Answers { p, n, c, s, i, tris } */
export function build(from, h, level = 0) {
  const out = kit(), put = ({ at: [x, z], way: [fx, fz] }, a, b) => [x + a * fz + b * fx, z - a * fx + b * fz];
  const add = (G, w, y) => {
    const o = out.p.length / 3, [fx, fz] = w ? w.way : [0, 1], [x0, z0] = w ? w.at : [0, 0]; for (let k = 0; k < G.p.length; k += 3) { const a = G.p[k], b = G.p[k + 2], u = G.n[k], v = G.n[k + 2]; out.p.push(x0 + a * fz + b * fx - from[0], G.p[k + 1] + y, z0 - a * fx + b * fz - from[1]); out.n.push(u * fz + v * fx, G.n[k + 1], -u * fx + v * fz); }
    for (const v of G.c) out.c.push(v); for (const v of G.s) out.s.push(v); for (const v of G.i) out.i.push(v + o);
  };
  const F = kit(level); frigate(F); gangway(F, h.shore - h.water); add(F, FRIGATE, h.water);
  const B = kit(level), yb = h.boat + BOAT_UP; patrol(B, -BOAT_UP - (h.boat - h.boatLow)); add(B, BOAT, yb);
  const C = kit(level); centre(C, h.low - h.centre - .3); add(C, CENTRE, h.centre); add(link(put, h.centre + 5.4, yb + 2.1, level), null, 0);
  return { ...out, tris: out.i.length / 3 };
}

// ---------------------------------------------------------------- what stops a walker and carries them: see ../traffic-ext/moving-solids.js
const rect = (x0, x1, z0, z1, low, top, o) => ({ low, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ...o }), thin = { in: true, see: true, guard: .6 };
/** gate: a rope across the gangway while the ship is closed */
export function frigateSolids(shore, gate) {
  const P = [], top = z => deckAt(z), Z = [-51, -27, -12, 0, 10, 18, 25, 31, 36, 41, 45, 48.5];
  for (let i = 0; i + 1 < Z.length; i++) { const a = Z[i], b = Z[i + 1], u = halfAt(a) - .05, v = max(.25, halfAt(b) - .05); P.push({ low: -4, top: max(top(a), top(b)), pts: [[-u, a], [u, a], [v, b], [-v, b]], rise: [a, top(a), b, top(b)] });
    for (const s of [1, -1]) { const q = (s > 0 && i === 0 ? [[a, QUAY[0] - .9], [QUAY[0] + .9, b]] : [[a, b]]); for (const [c, d] of q) { const x = halfAt(c) - .2, y = max(.2, halfAt(d) - .2), w = [[s * x, c], [s * (x + .1), c], [s * (y + .1), d], [s * y, d]]; P.push({ low: 0, top: max(top(c), top(d)) + 1.05, pts: s > 0 ? w : w.reverse(), ...thin }); } } }
  P.push(rect(-4.8, 4.8, -50.85, -50.75, 0, FAN + .9, thin), rect(-5.1, 5.1, -27, 14, 2, UPPER), rect(-4.1, 4.1, 14, 25, 2, UPPER), rect(-4.75, -3.65, -31.9, -26.9, FAN - .5, UPPER, { rise: [-31.9, FAN - .14, -27.4, UPPER] }));
  for (const s of [1, -1]) P.push(rect(s > 0 ? 4.9 : -5, s > 0 ? 5 : -4.9, -26.9, 14, UPPER, UPPER + 1.05, thin), rect(s > 0 ? 3.9 : -4, s > 0 ? 4 : -3.9, 14, 24.7, UPPER, UPPER + 1.05, thin)); P.push(rect(-3.5, 5, -26.9, -26.8, UPPER, UPPER + 1.05, thin), rect(-4, 4, 24.6, 24.7, UPPER, UPPER + 1.05, thin));
  P.push(rect(-3.9, 3.9, 1.5, 15.6, UPPER, 9.9), rect(-3.6, 3.6, 5, 15, 9.9, 12.68), rect(-2.6, 2.6, -7.5, 1.4, UPPER, 9.2), rect(-2.4, 2.4, -14.2, -8.1, UPPER, 13.5), rect(-1.4, 1.4, 4.9, 8.2, 12.6, 20)); for (const [y, z, r] of [[deckAt(30.5), 30.5, 1.7], [UPPER, 20.6, 1.1], [UPPER, -22.4, 1.7], [UPPER, -16.4, 1.1]]) P.push(rect(-r, r, z - r, z + r, y - .5, y + 2.3));
  P.push(rect(-3.4, -1.8, -49.2, -48, FAN - .2, FAN + .76, { see: true }), rect(1.7, 2.9, -49.5, -48.5, FAN - .2, FAN + .96, { see: true }));
  // a solid slopes along its own z, so the gangway is one of its own
  const x0 = HALF - .8, x1 = QUAY[1] + .3, G = [rect(-.9, .9, x0, x1, min(shore, FAN) - .6, max(shore, FAN), { rise: [x0, FAN - .06, x1, shore] }), ...[-.88, .86].map(w => rect(w, w + .04, x0 + .6, x1, min(shore, FAN), max(shore, FAN) + 1.1, { ...thin, rise: [x0, FAN + 1.05, x1, shore + 1.1] }))]; if (gate) G.push(rect(-.9, .9, x1 - 1.4, x1 - 1.3, shore - .5, shore + 1.2, { see: true, guard: 1 }));
  return { ship: P, way: G };
}
export const boatSolids = drop => { const P = [], Z = [-18.5, 2, 9, 14, 18]; for (let i = 0; i + 1 < Z.length; i++) { const u = small.half((Z[i] + 18.5) / 37), v = max(.2, small.half((Z[i + 1] + 18.5) / 37)); P.push({ low: -.6, top: lowDeck(Z[i + 1]), pts: [[-u, Z[i]], [u, Z[i]], [v, Z[i + 1]], [-v, Z[i + 1]]] }); } P.push(rect(-2.2, 2.2, -1.5, 7, 1.9, 6.6)); for (const z of STANDS) P.push(rect(-1.15, 1.15, z - 1.3, z + 1.3, -drop - 1, -.9)); return P; };
export const centreSolids = base => { const { x, z, top, tower: [a, b, c, d, h] } = HOUSE_AT, { x: sx, y: sy, r, out } = SUB; return [rect(-x, x, -z, z, base, top), rect(a, b, c - 1.1, d, base, h), rect(sx - r, sx + r, z, z + out, base, sy + r)]; };
