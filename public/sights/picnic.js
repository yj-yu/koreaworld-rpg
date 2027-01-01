// A picnic at the Han River, in all river parks of data/han-parks.json: rent a mat with a low table (and a pop-up tent in its season, a blanket in
// winter) beside the park shop, choose a place on the lawn, sit or lie down, order food to the delivery zone (배달존), fetch it from the rider,
// eat it bite by bite, watch the sunset, fly a shield kite, take everything back and drop the rubbish.
// Rules, prices and what is an estimate: picnic-core.js. Places: data/sights/picnic.json. The rental cart, tent, table, dishes, scooter and kite are free
// shapes without a brand; their sizes are estimates (tent 2 x 2 m as the city asks, its two sides open).
// Drawn: one mesh for everything of the picnic (rig, below 7,000 triangles, rebuilt when something changes), one for a kite in the air. Nothing is
// drawn and nothing runs per frame while there is no picnic, no order and no kite; a look once a second finds the nearest shop.
import { hash, tint, mix } from '../nature/kit.js';
import { visitor } from '../lib/visitor.js';
import * as R from './picnic-core.js';
const { sin, cos, PI, max, min, abs, hypot, round, ceil, atan2, floor, sqrt } = Math;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'], W = 2.2, D = 2, ROWS = 20, COLS = 22, LIFT = .045;
const TABLE = [0, .54], SEAT = [0, -.3], TOP = .27;

// ---- shapes ------------------------------------------------------------------------------------------------------------------------------------------
const CREAM = [.9, .87, .79], WHITE = [.9, .9, .88], SAGE = [.44, .55, .43], CORAL = [.82, .42, .35], SILVER = [.66, .68, .7], DARK = [.13, .13, .14], WOOD = [.7, .52, .34], KRAFT = [.69, .54, .37], STEEL = [.6, .61, .62], TEAL = [.13, .5, .48], GOLD = [.72, .47, .2], SAUCE = [.52, .2, .1];
const two = (S, a, b, c, d, out, inn = out) => { S.quad(a, b, c, d, out); S.quad(d, c, b, a, inn); };
/** the mat: a gingham with a hem, each cell a flat patch; small ridges where it was folded. y(x, z) is the ground */
function matShape(S, y) {
  const X = i => -W / 2 + W * i / COLS, Z = j => -D / 2 + D * j / ROWS, fold = (x, z) => .009 * max(0, 1 - abs(x) / .06) + .009 * max(0, 1 - abs(abs(x) - W / 4) / .06) + .007 * max(0, 1 - abs(abs(z) - D / 4) / .06) + .007 * max(0, 1 - abs(z) / .06) + .004 * hash(round(x * 50), round(z * 50), 3);
  const P = []; for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) { const x = X(i), z = Z(j), e = i % COLS && j % ROWS; P.push([x + (e ? 0 : .012 * (hash(i, j, 8) - .5)), y(x, z) + LIFT + fold(x, z) + (e ? 0 : .008 * hash(i, j, 9)), z]); }
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const hem = !i || !j || i === COLS - 1 || j === ROWS - 1, a = (i >> 1) & 1, b = (j >> 1) & 1, c = hem ? [.33, .42, .33] : a && b ? [.36, .5, .38] : a || b ? [.62, .7, .57] : CREAM, k = j * (COLS + 1) + i;
    S.quad(P[k], P[k + COLS + 1], P[k + COLS + 2], P[k + 1], tint(c, .95 + .1 * hash(i, j, 1))); S.quad(P[k + 1], P[k + COLS + 2], P[k + COLS + 1], P[k], tint(SILVER, .92 + .12 * hash(i, j, 2)));
  }
}
function table(S, x, z, y, open = true) {
  S.at(x, y, z); if (open) for (const s of [-1, 1]) { S.bar([s * .24, .0, -.17], [s * .24, TOP - .02, .17], .009, .009, 6, STEEL).bar([s * .24, 0, .17], [s * .24, TOP - .02, -.17], .009, .009, 6, STEEL); for (const e of [-.17, .17]) S.bar([-.24, .012, e], [.24, .012, e], .008, .008, 5, STEEL); }
  const t = open ? TOP : .03; S.box(0, t - .022, 0, .64, .016, .44, STEEL, { bottom: true }); for (let i = 0; i < 5; i++) S.box(0, t - .006, (i - 2) * .084, .615, .008, .08, tint(WOOD, .92 + .16 * hash(i, 4))); S.at(0, 0, 0);
}
/** pop-up tent: two walls at the sides, both ends open, fabric that sags between the bent corner poles, a flap rolled up over each door */
function tent(S, y) {
  const H = 1.36, half = t => 1.0 * (1 - t ** 2.5) ** .62, N = 9, M = 8, rim = (s, e, t) => { const w = half(t); return [s * w, H * t + y(s, e) * (1 - t), e * w]; };
  for (let q = 0; q < 4; q++) {
    const side = q < 2, s = q % 2 ? 1 : -1, at = (i, j) => { const t = i / N, u = j / M * 2 - 1, w = half(t), sag = .07 * (1 - u * u) * sin(PI * t), a = w - sag; const p = side ? [s * a, H * t, s * -u * w] : [s * u * w, H * t, s * a]; p[1] += y(p[0], p[2]) * (1 - t); return p; };
    for (let i = side ? 0 : 5; i < N; i++) for (let j = 0; j < M; j++) {
      const c = side && (i === 4 || i === 5) && j % 4 !== 0 && j % 4 !== 3 ? [.17, .21, .19] : side && i < 1 ? tint(SAGE, .8) : i >= N - 2 ? tint(CREAM, .97) : tint(side ? SAGE : mix(SAGE, CREAM, .25), .96 + .06 * hash(i, j, q)), g = mix(SILVER, SAGE, .35);
      two(S, at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), c, g);
    }
    if (!side) { const w = half(5 / N) - .02, h = H * 5 / N - .035, z = s * (half(5 / N) - .07); S.bar([-w, h, z], [0, h - .03, z - s * .02], .04, .045, 7, tint(SAGE, .88)).bar([0, h - .03, z - s * .02], [w, h, z], .045, .04, 7, tint(SAGE, .88)); for (const k of [-.45, .45]) S.box(k, h - .07, z, .03, .1, .1, DARK); }
  }
  for (const s of [-1, 1]) for (const e of [-1, 1]) { for (let i = 0; i < N; i++) S.bar(rim(s, e, i / N), rim(s, e, (i + 1) / N), .011, .011, 5, tint(SAGE, .6)); const p = rim(s, e, 0); S.bar([p[0] * 1.09, p[1], p[2] * 1.09], [p[0] * 1.03, p[1] + .1, p[2] * 1.03], .007, .007, 5, CORAL, 1); }
}
const cup = (S, x, z, y, c) => { S.bar([x, y, z], [x, y + .105, z], .029, .039, 12, c).bar([x, y + .1, z], [x, y + .1, z], .039, .001, 12, [.8, .62, .22]); };
const can = (S, x, z, y, c) => { S.bar([x, y, z], [x, y + .008, z], .026, .033, 14, STEEL).bar([x, y + .008, z], [x, y + .112, z], .033, .033, 14, c).bar([x, y + .045, z], [x, y + .075, z], .0335, .0335, 14, WHITE).bar([x, y + .112, z], [x, y + .122, z], .033, .027, 14, STEEL, 1); };
const bottle = (S, x, z, y, c) => { S.bar([x, y, z], [x, y + .17, z], .044, .044, 14, c).bar([x, y + .06, z], [x, y + .13, z], .0448, .0448, 14, CREAM).bar([x, y + .17, z], [x, y + .235, z], .044, .015, 14, c).bar([x, y + .235, z], [x, y + .262, z], .016, .016, 10, WHITE, 1); };
const tray = (S, x, z, y, w, d, h, c) => { const a = w / 2, b = d / 2; for (const [p, q] of [[[-a, -b], [a, -b]], [[a, -b], [a, b]], [[a, b], [-a, b]], [[-a, b], [-a, -b]]]) two(S, [x + q[0] * .88, y, z + q[1] * .88], [x + p[0] * .88, y, z + p[1] * .88], [x + p[0], y + h, z + p[1]], [x + q[0], y + h, z + q[1]], c, tint(c, .9)); S.box(x, y, z, w * .88, .004, d * .88, tint(c, .85)); };
const noodles = (S, x, z, y, r, c, top, n) => { S.bar([x, y - .002, z], [x, y, z], r, r, 14, c, 1); for (let i = 0; i < n; i++) { const a = hash(i, 5) * 6.28, q = r * .82 * sqrt(hash(i, 6)), b = a + 1 + hash(i, 7) * 2, o = r * .8 * sqrt(hash(i, 8)); S.bar([x + cos(a) * q, y + .002, z + sin(a) * q], [x + cos(b) * o, y + .007 + .006 * hash(i, 9), z + sin(b) * o], .0036, .0036, 4, tint(top, .85 + .3 * hash(i, 3))); } };
const sticks = (S, x, z, y) => { for (const d of [0, .012]) S.bar([x + d, y + .004, z - .1], [x + d * 1.6, y + .004, z + .1], .0032, .0024, 5, tint(WOOD, 1.2)); };
/** the food on the table. share 1 .. 0 of it is left */
function meal(S, kind, share, drink, y) {
  S.at(TABLE[0], y + TOP + .003, TABLE[1]); const n = m => ceil(m * share);
  if (kind === 'chicken') {
    tray(S, -.13, .0, 0, .3, .22, .07, KRAFT); two(S, [-.28, .07, .11], [.02, .07, .11], [.02, .2, .2], [-.28, .2, .2], tint(KRAFT, .95), WHITE); S.box(-.13, .004, 0, .008, .06, .2, KRAFT);
    for (let i = 0; i < n(16); i++) { const l = i % 2, x = -.13 + (l ? .075 : -.075) + (hash(i, 1) - .5) * .07, z = (hash(i, 2) - .5) * .13, h = .012 + (i > 9 ? .028 : 0), c = l ? SAUCE : GOLD; S.rock(x, h, z, .03 + .012 * hash(i, 3), .02, .024 + .012 * hash(i, 4), tint(c, .85 + .3 * hash(i, 5)), { seed: i + 3, rough: .3, sunk: .1, sides: 7, rows: 3, top: tint(c, 1.25) }); if (i % 4 === 0) S.bar([x + .02, h + .015, z], [x + .055, h + .022, z + .02], .006, .009, 6, [.86, .78, .62], 1); }
    tray(S, .14, .11, 0, .09, .09, .045, WHITE); for (let i = 0; i < n(9); i++) S.box(.115 + (i % 3) * .024, .02 + .012 * (i % 2), .087 + floor(i / 3) * .022, .017, .016, .016, [.93, .94, .86]);
    for (let i = 0; i < 6 - n(6); i++) S.bar([.1 + .03 * i, .008, -.05 - .02 * (i % 2)], [.13 + .03 * i, .008, -.09 + .02 * (i % 3)], .006, .008, 6, [.86, .8, .68], 1); // bones on a napkin
    S.box(.17, 0, -.08, .17, .003, .12, WHITE); if (drink === 'beer') { can(S, .22, .06, 0, [.72, .56, .2]); can(S, .27, .14, 0, [.72, .56, .2]); } else { bottle(S, .25, .09, 0, [.22, .1, .07]); cup(S, .24, -.0, 0, WHITE); }
  } else if (kind === 'jjajang') {
    for (const x of [-.17, .1]) { S.bar([x, 0, 0], [x, .065, 0], .07, .098, 18, [.16, .15, .15]).bar([x, .065, 0], [x, .028, 0], .094, .066, 18, [.22, .2, .2]); if (share) noodles(S, x, 0, .026 + .03 * share, .078, [.13, .065, .04], [.24, .12, .06], 34); if (share > .4) for (let i = 0; i < 7; i++) S.box(x + (i - 3) * .008, .066 * share + .004, -.015 + .008 * (i % 3), .004, .004, .05, [.62, .74, .4], { yaw: .5 + i * .2 }); sticks(S, x + .13, .02, 0); }
    tray(S, -.03, .15, 0, .16, .08, .025, WHITE); for (let i = 0; i < n(6); i++) S.bar([-.085 + i * .022, .008, .15], [-.08 + i * .022, .03, .15], .026, .026, 10, [.9, .77, .2], 2); tray(S, .2, .15, 0, .16, .1, .025, WHITE); for (let i = 0; i < n(6); i++) S.rock(.15 + (i % 3) * .05, .01, .13 + floor(i / 3) * .042, .026, .016, .017, tint(GOLD, 1 + .15 * hash(i, 2)), { seed: i, rough: .15, sides: 8, smooth: true }); if (drink === 'beer') can(S, -.27, .15, 0, [.72, .56, .2]); else bottle(S, -.27, .15, 0, [.22, .1, .07]);
  } else if (kind === 'pizza') {
    const cx = -.08; tray(S, cx, 0, 0, .36, .36, .035, KRAFT); two(S, [cx - .18, .035, .18], [cx + .18, .035, .18], [cx + .18, .3, .3], [cx - .18, .3, .3], tint(KRAFT, .95), tint(KRAFT, 1.15));
    for (let k = 0; k < n(8); k++) { const p = (r, a) => [cx + cos(a) * r, sin(a) * r], a0 = k / 8 * 2 * PI + .02, a1 = (k + 1) / 8 * 2 * PI - .02; for (let i = 0; i < 3; i++) { const u = a0 + (a1 - a0) * i / 3, v = a0 + (a1 - a0) * (i + 1) / 3, A = p(.145, u), B = p(.145, v), C = p(.165, u), E = p(.165, v); S.tri([cx, .018, 0], [B[0], .02, B[1]], [A[0], .02, A[1]], tint([.86, .62, .25], .94 + .12 * hash(k, i))); S.quad([A[0], .02, A[1]], [B[0], .02, B[1]], [E[0], .03, E[1]], [C[0], .03, C[1]], [.72, .46, .2]); S.quad([C[0], .03, C[1]], [E[0], .03, E[1]], [E[0], .008, E[1]], [C[0], .008, C[1]], [.62, .38, .16]); }
      for (let i = 0; i < 3; i++) { const q = p(.05 + .04 * i, (a0 + a1) / 2 + (i % 2 ? .18 : -.14) * (i ? 1 : 0)); S.bar([q[0], .02, q[1]], [q[0], .024, q[1]], .017, .016, 9, i === 1 ? [.2, .3, .12] : [.62, .14, .08], 1); } }
    if (drink === 'beer') { can(S, .2, .08, 0, [.72, .56, .2]); can(S, .26, -.02, 0, [.72, .56, .2]); } else { bottle(S, .22, .1, 0, [.22, .1, .07]); cup(S, .24, -.04, 0, WHITE); }
  } else if (kind === 'ramen') { // the foil bowl of the riverside machine
    tray(S, 0, 0, 0, .21, .21, .06, SILVER); if (share) { S.box(0, .01, 0, .186, .012 + .032 * share, .186, [.74, .3, .1]); noodles(S, 0, 0, .024 + .034 * share, .085, [.72, .3, .1], [.92, .74, .36], 44); if (share > .5) { S.rock(.03, .05, .02, .032, .012, .03, [.94, .92, .86], { rough: .1, sides: 9, smooth: true }).rock(.03, .058, .02, .015, .009, .015, [.95, .65, .15], { rough: 0, sides: 8, smooth: true }); for (let i = 0; i < 8; i++) S.box(-.05 + hash(i, 1) * .09, .062, -.06 + hash(i, 2) * .07, .009, .004, .009, [.35, .55, .22], { yaw: i }); } } sticks(S, .15, 0, 0); can(S, -.18, .1, 0, [.3, .5, .3]);
  }
  S.at(0, 0, 0);
}
/** a fleece blanket: over the legs of somebody who sits (over 1) or folded beside them */
function quilt(S, y, over) {
  if (!over) { for (let i = 0; i < 3; i++) S.at(.74, y + LIFT + .012, .56).box(0, i * .045, 0, .44 - .01 * i, .042, .34 - .012 * i, tint(CORAL, .92 + .08 * i), { taper: .97 }); S.at(0, 0, 0); return; }
  const n = 16, m = 12, step = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // over the thighs, highest at the knees, then straight down before the table
  const at = (i, j) => { const u = i / n * 2 - 1, v = j / m, k = (1 - step(.5, 1, abs(u))) * (1 - step(.84, 1, v)) * (.55 + .45 * step(0, .5, v)), fold = .012 * sin(i * 1.9 + j) * k; return [u * (.6 + .06 * v) + SEAT[0], y + LIFT + .014 + .335 * k + fold, -.3 + .61 * v]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) S.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), (i >> 1) + (j >> 1) & 1 ? CORAL : (i >> 1) & 1 ? tint(CORAL, .72) : mix(CORAL, CREAM, .55));
}
/** what is carried on both arms, from the hands (y 0) upwards: the folded table, on it the tent bag or blanket and the rolled mat, held by two straps; the rubbish hangs from the side */
function bundle(S, kind, waste) {
  S.box(0, 0, 0, .6, .03, .4, WOOD, { bottom: true, top: tint(WOOD, 1.1) }).box(0, .008, 0, .612, .014, .412, STEEL, { bottom: true }); let y = .03;
  if (kind === 'tent') { S.bar([0, y, 0], [0, y + .05, 0], .28, .28, 22, tint(SAGE, .85), 2).bar([0, y + .05, 0], [0, y + .054, 0], .24, .24, 22, SAGE, 1); y += .05; } else if (kind === 'warm') { for (let i = 0; i < 3; i++) S.box(0, y + i * .034, 0, .46 - .008 * i, .032, .33 - .01 * i, tint(CORAL, .92 + .08 * i), { taper: .97 }); y += .1; }
  const r = .085, A = 10, c = y + r - .006; for (let i = 0; i < 9; i++) S.bar([-.4 + i * .0889, c, 0], [-.4 + (i + 1) * .0889, c, 0], r, r, A, i % 2 ? [.36, .5, .38] : i % 4 ? [.62, .7, .57] : CREAM);
  for (const s of [-1, 1]) {
    S.bar([s * .4, c, 0], [s * .403, c, 0], r, .05, A, SILVER, 1); for (let k = 0; k < 7; k++) { const a = k * .9, b = a + .9, q = v => [s * .405, c + sin(v) * (.015 + v * .0105), cos(v) * (.015 + v * .0105)]; S.bar(q(a), q(b), .003, .003, 3, [.36, .5, .38]); }
    const P = [[-.204, -.003]]; for (let k = 0; k <= 8; k++) { const a = PI - k / 8 * PI; P.push([cos(a) * (r + .004), c + sin(a) * (r + .004)]); } P.push([.204, -.003]); for (let k = 0; k + 1 < P.length; k++) { const [z0, y0] = P[k], [z1, y1] = P[k + 1], x = s * .19; two(S, [x - .014, y0, z0], [x + .014, y0, z0], [x + .014, y1, z1], [x - .014, y1, z1], DARK); }
  }
  if (waste) S.rock(.36, -.27, .02, .13, .17, .12, [.8, .82, .8], { seed: 5, rough: .22, sunk: .2, sides: 9, rows: 4 }).bar([.36, -.13, .02], [.31, .02, .02], .02, .035, 7, [.8, .82, .8]);
}
const bag = S => { S.box(0, -.13, 0, .3, .26, .2, KRAFT, { taper: 1.04, bottom: true, top: tint(KRAFT, .62) }); two(S, [-.1, .13, .1], [.1, .13, .1], [.06, .2, .07], [-.06, .2, .07], tint(KRAFT, .8)); S.box(0, -.05, .101, .16, .1, .004, [.75, .28, .18]); };
const pot = S => { tray(S, 0, 0, -.06, .21, .21, .06, SILVER); noodles(S, 0, 0, -.004, .085, [.72, .3, .1], [.92, .74, .36], 30); };
// ---- letters of the boards, drawn as strokes: jamo in a unit box
const J = { ㄷ: [[1, 1, 0, 1, 0, 0, 1, 0]], ㄹ: [[0, 1, 1, 1, 1, .5, 0, .5, 0, 0, 1, 0]], ㅂ: [[0, 1, 0, 0, 1, 0, 1, 1], [0, .5, 1, .5]], ㅈ: [[0, 1, 1, 1], [.5, 1, 0, 0], [.42, .6, 1, 0]], ㄴ: [[0, 1, 0, 0, 1, 0]], ㅇ: [[.5, 1, .15, .85, 0, .5, .15, .15, .5, 0, .85, .15, 1, .5, .85, .85, .5, 1]], ㅐ: [[0, 0, 0, 1], [1, 0, 1, 1], [0, .5, 1, .5]], ㅏ: [[0, 0, 0, 1], [0, .5, 1, .5]], ㅗ: [[0, 0, 1, 0], [.5, 0, .5, 1]], ㅕ: [[1, 0, 1, 1], [0, .68, 1, .68], [0, .36, 1, .36]] };
const SYL = { 배: ['ㅂ', 0, .12, .44, .8, 'ㅐ', .6, 0, .26, 1], 달: ['ㄷ', .05, .58, .45, .4, 'ㅏ', .68, .5, .24, .5, 'ㄹ', .12, 0, .62, .38], 존: ['ㅈ', .16, .64, .68, .36, 'ㅗ', 0, .42, 1, .14, 'ㄴ', .2, 0, .62, .26], 대: ['ㄷ', 0, .12, .44, .8, 'ㅐ', .6, 0, .26, 1], 여: ['ㅇ', 0, .22, .5, .56, 'ㅕ', .56, 0, .28, 1] };
function write(S, text, x, y, h, z, col) { const w = h * .9, gap = h * 1.12; [...text].forEach((ch, n) => { const g = SYL[ch], X = x + (n - (text.length - 1) / 2) * gap - w / 2; for (let i = 0; i < g.length; i += 5) for (const L of J[g[i]]) for (let k = 0; k + 3 < L.length; k += 2) { const p = q => [X + (g[i + 1] + L[q] * g[i + 3]) * w, y + (g[i + 2] + L[q + 1] * g[i + 4]) * h], [a, b] = p(k), [c, d] = p(k + 2), l = hypot(c - a, d - b) || 1, t = h * .055, u = -(d - b) / l * t, v = (c - a) / l * t, e = (c - a) / l * t * .7, f = (d - b) / l * t * .7; S.quad([a - e - u, b - f - v, z], [c + e - u, d + f - v, z], [c + e + u, d + f + v, z], [a - e + u, b - f + v, z], col); } }); }
/** the cart of the rental shop with its bins; front is +z */
function rack(S, y, warm) {
  const g = y(0, 0); S.at(0, g, 0); for (const x of [-.8, .8]) for (const z of [-.24, .24]) S.bar([x, .06, z], [x, 1.62, z], .018, .018, 6, tint(DARK, 2.2)).bar([x - .02, .05, z], [x + .02, .05, z], .05, .05, 9, DARK, 2); for (const h of [.16, .66, 1.12]) S.box(0, h, 0, 1.64, .03, .52, tint(WOOD, .95), { bottom: true });
  const C = [[.36, .5, .38], [.7, .42, .36], [.3, .42, .58], [.8, .68, .36]]; for (let i = 0; i < 9; i++) { const c = C[i % 4], x = -.68 + (i % 5) * .19 + (i > 4 ? .09 : 0), h = 1.235 + (i > 4 ? .15 : 0); S.bar([x, h, -.24], [x, h, .25], .085, .085, 9, tint(c, .9 + .2 * hash(i, 1)), 1).bar([x, h, .25], [x, h, .253], .05, .05, 9, SILVER, 1); }
  for (let i = 0; i < 5; i++) S.box(-.42, .69 + i * .055, 0, .62, .045, .42, i % 2 ? tint(WOOD, 1.1) : WOOD, { bottom: true }); if (warm) for (let i = 0; i < 6; i++) S.box(.15 + (i % 2) * .4, .69 + floor(i / 2) * .13, 0, .36, .12, .4, [CORAL, CREAM, [.4, .45, .56]][i % 3], { taper: .95 }); else for (let i = 0; i < 5; i++) S.bar([.1 + i * .13, .93, .0], [.15 + i * .13, .93, .0], .23, .23, 16, tint([SAGE, [.72, .58, .38], [.34, .44, .56]][i % 3], .95), 2);
  for (let i = 0; i < 4; i++) S.box(-.55 + i * .37, .19, 0, .3, .26, .4, tint(KRAFT, .9 + .1 * hash(i, 2)));
  S.box(0, 1.62, .0, 1.7, .32, .06, tint(TEAL, .75), { bottom: true }); write(S, '대여', 0, 1.67, .22, .032, WHITE);
  [[.86, [.3, .46, .66]], [1.32, [.78, .66, .24]], [1.78, [.46, .47, .47]]].forEach(([x, c]) => { const X = x + .42, h = y(X, 0) - g; S.box(X, h, 0, .42, .82, .46, tint(STEEL, .72), { taper: 1.04 }).box(X, h + .82, 0, .45, .07, .49, c).box(X, h + .68, .236, .24, .1, .012, DARK).box(X, h + .38, .232, .2, .2, .006, c); }); S.at(0, 0, 0);
}
/** a small delivery scooter looking along +z, box on the back; sits: with its rider */
function scooter(S, sits) {
  const T = tint(TEAL, .95), wheel = z => { S.bar([-.05, .25, z], [.05, .25, z], .25, .25, 18, DARK, 0); for (const s of [-1, 1]) S.bar([s * .05, .25, z], [s * .055, .25, z], .25, .19, 18, tint(DARK, 1.2)).bar([s * .052, .25, z], [s * .06, .25, z], .17, .05, 12, STEEL, 1); };
  wheel(.62); wheel(-.62); S.bar([0, .25, .62], [0, .95, .42], .05, .05, 8, tint(STEEL, .8)); S.box(0, .3, .5, .16, .12, .4, T, { taper: .7 }); // fork, mudguard
  S.slab([[-.17, .42], [.17, .42], [.2, .3], [.2, .2], [-.2, .2], [-.2, .3]], .34, .94, T, { top: tint(T, 1.1) }).box(0, .3, 0, .36, .07, .56, tint(DARK, 1.6), { bottom: true }).box(0, .3, -.5, .3, .42, .66, T, { taper: .86 }).box(0, .72, -.42, .28, .09, .62, tint(DARK, 1.3), { taper: .9 });
  S.box(0, .9, .4, .3, .16, .16, tint(T, 1.05), { taper: .8 }).rock(0, .9, .49, .07, .06, .03, [.95, .95, .86], { rough: 0, sides: 10, smooth: true }).bar([-.33, 1.06, .3], [.33, 1.06, .3], .016, .016, 6, DARK, 2); for (const s of [-1, 1]) S.bar([s * .22, 1.07, .32], [s * .28, 1.26, .34], .008, .008, 4, DARK).box(s * .29, 1.23, .34, .12, .08, .02, DARK).bar([s * .34, 1.06, .3], [s * .22, 1.06, .3], .022, .022, 7, tint(DARK, 1.5), 2);
  S.box(0, .82, -.78, .48, .46, .46, [.88, .88, .85], { bottom: true, top: [.8, .8, .78] }).box(0, 1.1, -.78, .485, .05, .465, T).box(0, .56, -.87, .18, .08, .03, [.7, .1, .08]);
  if (!sits) { S.bar([.12, .32, -.1], [.26, .0, -.16], .012, .012, 5, DARK); return; }
  const J1 = [.17, .2, .24], P = [.2, .21, .25]; S.bar([0, .8, -.3], [0, 1.02, -.24], .17, .16, 10, P).bar([0, .98, -.25], [0, 1.4, -.1], .17, .2, 10, J1).bar([0, 1.4, -.1], [0, 1.5, -.06], .2, .08, 10, J1).rock(0, 1.52, -.02, .125, .15, .145, [.86, .86, .84], { rough: 0, sunk: .15, sides: 14, rows: 7, smooth: true }).rock(0, 1.53, .035, .105, .075, .105, DARK, { rough: 0, sunk: .15, sides: 12, rows: 5, smooth: true });
  for (const s of [-1, 1]) S.bar([s * .2, 1.38, -.09], [s * .3, 1.16, .06], .06, .05, 8, J1).bar([s * .3, 1.16, .06], [s * .28, 1.08, .28], .05, .035, 8, J1).rock(s * .28, 1.07, .3, .04, .04, .05, DARK, { rough: .1 }).bar([s * .1, .86, -.26], [s * .17, .78, .14], .09, .07, 8, P).bar([s * .17, .78, .14], [s * .14, .4, .1], .07, .05, 8, P).box(s * .14, .37, .15, .1, .08, .27, DARK);
}
function board(S) { S.bar([-.42, 0, -.045], [-.42, 1.95, -.045], .03, .03, 8, STEEL, 1).bar([.42, 0, -.045], [.42, 1.95, -.045], .03, .03, 8, STEEL, 1).box(0, 1.05, 0, 1.0, .82, .035, tint(TEAL, .72), { bottom: true }).box(0, 1.08, .0, .94, .22, .04, WHITE); write(S, '배달존', 0, 1.46, .24, .0185, WHITE); for (let i = 0; i < 3; i++) S.box(-.05, 1.12 + i * .055, .021, i ? .62 : .5, .02, .002, tint(DARK, 2.4)); }
/** shield kite with its round hole, five bamboo ribs and two ribbons; front +z, centre at the origin */
function kiteShape(S) {
  const w = .46, h = .58, r0 = .15, q = atan2(h, w), at = (x, y, d = 0) => [x, y, -.42 * x * x + d], turns = [-q, q, PI - q, PI + q, 2 * PI - q], A = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 7; i++) A.push(turns[k] + (turns[k + 1] - turns[k]) * i / 7);
  const pt = (a, k) => { const c = cos(a), s = sin(a), e = min(w / max(1e-6, abs(c)), h / max(1e-6, abs(s))), r = r0 + (e - r0) * k; return at(c * r, s * r); }, PAPER = [.93, .91, .84];
  for (let k = 0; k < 2; k++) A.forEach((a, i) => { const b = A[(i + 1) % A.length]; two(S, pt(a, k / 2), pt(a, (k + 1) / 2), pt(b, (k + 1) / 2), pt(b, k / 2), PAPER, tint(PAPER, .85)); });
  const patch = (x0, x1, lo, hi, c) => { for (let i = 0; i < 6; i++) { const u = x0 + (x1 - x0) * i / 6, v = x0 + (x1 - x0) * (i + 1) / 6; for (const d of [.004, -.004]) { const P = [at(u, lo(u), d), at(v, lo(v), d), at(v, hi(v), d), at(u, hi(u), d)]; d > 0 ? S.quad(...P, c) : S.quad(...P.reverse(), tint(c, .85)); } } }, flat = v => () => v;
  patch(-w, w, flat(.42), flat(h), [.13, .2, .42]); patch(-.2, .2, x => .24 + 1.6 * x * x, flat(.4), [.66, .16, .13]); patch(-w, -.012, x => -h, x => -.34 - .1 * (1 + x / w), [.15, .27, .5]); patch(.012, w, x => -h, x => -.34 - .1 * (1 - x / w), [.68, .17, .14]);
  const rib = (x0, y0, x1, y1) => { for (let i = 0; i < 6; i++) { const p = t => { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; return [x, y, -.42 * x * x - .008]; }; S.bar(p(i / 6), p((i + 1) / 6), .006, .006, 4, tint(WOOD, 1.1)); } }; rib(-w, h, w, -h); rib(w, h, -w, -h); rib(0, h, 0, -h); rib(-w, h, w, h); rib(-w, 0, w, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const y = -h - i * .17, c = i % 2 ? [.93, .91, .84] : s > 0 ? [.8, .13, .11] : [.95, .72, .16], x = s * .34; two(S, [x - .03, y - .17, -.05], [x + .03, y - .17, -.05], [x + .03, y, -.05], [x - .03, y, -.05], c); }
}
export const shapes = { matShape, table, tent, meal, quilt, bundle, bag, pot, rack, scooter, board, kiteShape };

// ---- how a body sits and lies on the ground, and holds the line of a kite -------------------------------------------------------------------------------
async function poses() {
  const { GESTURES: A } = await import('../people/gestures.js'), both = f => { f('L', 1); f('R', -1); };
  const down = (o, up = .115) => o.hips(0, o.floor + up * o.scale - o.joint('Hips')[1], 0, false);
  const legs = o => { const z = o.scale, H = o.joint('Hips'); both((s, q) => o.foot(s, [H[0] - q * .10 * z, o.floor + (q > 0 ? .085 : .06) * z, H[2] + (q > 0 ? .30 : .37) * z], null, o.w, [q * 1, .22, .35])); };
  const rest = (o, t) => { both(s => o.hand(s, { at: 'knee', off: [.0, .045 + (o.arg?.lap || 0), .0], palm: [0, -1, -.1], fingers: [-.25, -.35, .9], pole: [1, -.3, -.5], hand: 'rest' })); o.spine(.10 + .012 * sin(t * 1.5)); o.head(-.06, .1 * sin(t * .31)); };
  const add = (name, run, ease = .5, need = null) => { A[name] = { name, seconds: 0, run, ease, need }; };
  add('mat_sit', (o, t) => { down(o); legs(o); rest(o, t); });
  add('mat_phone', (o, t) => { down(o); legs(o); o.spine(.16); A.text.run(o, t, 0); }, .4, 'phone');
  for (const how of ['snack', 'eat']) add('mat_' + how, (o, t) => { const T = A[how].seconds || 4.5; down(o); legs(o); o.hand(o.other, { at: 'knee', off: [0, .045 + (o.arg?.lap || 0), 0], palm: [0, -1, -.1], fingers: [-.25, -.35, .9], pole: [1, -.3, -.5], hand: 'rest' }); o.spine(.12); A[how].run(o, min(t, T - .01), min(1, t / T)); }, .35, how === 'eat' ? A.eat.need : null);
  add('mat_lie', (o, t) => { const b = sin(t * 1.35); o.spine(-.012 * b); o.head(.16, .12 * sin(t * .23)); o.knee('L', .62, 1.12, .06); o.knee('R', .02, .05, .08); both(s => o.hand(s, { off: [-.02, .30, .04], palm: [-.7, 0, -.4], fingers: [-.5, .5, -.6], pole: [1, .1, .3], hand: 'flat' })); o.mood({ smile: .3 }); }, .6);
  add('kite_line', (o, t) => { const k = o.arg?.pull || 0, a = sin(t * 2.3) * .015; o.spine(-.05 - .1 * k); o.head(-.22); o.hand('R', { off: [-.12, .06 + a + .10 * k, .60 - .22 * k], palm: [-.8, -.4, .1], fingers: [-.3, .55, .8], pole: [.7, -1, -.2], hand: 'fist' }); o.hand('L', { off: [-.12, -.36 - .1 * k, .42 - .06 * k], palm: [-.7, .5, 0], fingers: [-.4, 0, .9], pole: [.7, -.9, -.3], hand: 'fist' }); o.mood({ smile: .35 }); }, .25);
}

// ---- the game ---------------------------------------------------------------------------------------------------------------------------------------------
export async function create(ctx) {
  const G = ctx.G, tr = ctx.tr, json = f => fetch(new URL('data/' + f, document.baseURI), { signal: ctx.signal }).then(r => r.json()), [P0, H0] = await Promise.all([json('sights/picnic.json'), json('han-parks.json'), poses().catch(e => console.warn('[picnic]', e))]);
  ctx.signal?.throwIfAborted();
  const place = o => { if (o.x == null) [o.x, o.z] = ctx.xz(o.lat, o.lon); return o; }, SHOPS = P0.shops.map(place), ZONES = P0.zones.map(place), LAWN = R.lawns(H0.parks, ctx.xz);
  const H = (x, z) => G().heightAt(x, z), hands = () => G().hands, npc = () => { const n = G().npc; return typeof n === 'function' ? n() : n; }, cue = ctx.cue, year = () => new Date(Date.now() + 324e5).getUTCFullYear();
  const clear = (x, z, r) => { const c = G().streamer.collider; if (G().coverAt(x, z) === 3 || c.kindAt(x, z) || c.hits({ x, z }, r)) return false; for (const w of G().streamer.roadWaysAround(x, z, r + 6)) for (let i = 0; i + 1 < w.pts.length; i++) { const [ax, az] = w.pts[i], dx = w.pts[i + 1][0] - ax, dz = w.pts[i + 1][1] - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (hypot(ax + dx * t - x, az + dz * t - z) < w.w / 2 + r) return false; } return true; };
  const freeNear = (x, z, r, far) => { for (let d = 0; d <= far; d += 1.2) for (let i = 0, n = d ? ceil(d * 4) : 1; i < n; i++) { const a = i / n * 2 * PI, X = x + sin(a) * d, Z = z + cos(a) * d; if (clear(X, Z, r)) return { x: X, z: Z }; } return null; };
  const store = () => ctx.save('picnic'), act = (fx, o) => dispatchEvent(new CustomEvent('koop:act', { detail: { fx, ...o } }));

  // ---- one mesh for all of the picnic: parts with a place of their own, put together again when one comes or goes; a moving part is written over
  const rig = { parts: new Map(), mesh: null, o: null, dirty: false,
    set(name, build, at) { const S = ctx.sculpt(); build(S); this.parts.set(name, { d: S.done(), x: at.x, y: at.y, z: at.z, yaw: at.yaw || 0, tip: 0, i: 0 }); this.dirty = true; },
    drop(...names) { for (const n of names) if (this.parts.delete(n)) this.dirty = true; },
    write(p, P, N) { const { d, i } = p, s = sin(p.yaw), c = cos(p.yaw), X = p.x - this.o.x, Y = p.y - this.o.y, Z = p.z - this.o.z, a = d.p, n = d.v; for (let k = 0; k < d.n; k++) { const q = (i + k) * 3, r = (i + k) * 4, x = a[k * 3], y = a[k * 3 + 1], z = a[k * 3 + 2]; P[q] = X + c * x + s * z; P[q + 1] = Y + y; P[q + 2] = Z - s * x + c * z; N[r] = c * n[k * 4] + s * n[k * 4 + 2]; N[r + 1] = n[k * 4 + 1]; N[r + 2] = -s * n[k * 4] + c * n[k * 4 + 2]; } },
    commit() {
      if (!this.dirty) return; this.dirty = false; this.off(); let n = 0; for (const p of this.parts.values()) n += p.d.n; if (!n) return; const f = this.parts.values().next().value; this.o = { x: f.x, y: f.y, z: f.z };
      const out = { n, p: new Float32Array(n * 3), v: new Int8Array(n * 4), c: new Uint8Array(n * 4) }; let i = 0; for (const p of this.parts.values()) { p.i = i; this.write(p, out.p, out.v); out.c.set(p.d.c, i * 4); i += p.d.n; }
      const m = this.mesh = ctx.mesh({ done: () => out }, 'picnic'); m.position.set(f.x, f.y, f.z); m.frustumCulled = false; ctx.scene.add(m);
    },
    move(name, x, y, z, yaw) { const p = this.parts.get(name); if (!p) return; p.x = x; p.y = y; p.z = z; p.yaw = yaw; if (this.dirty || !this.mesh) return; const g = this.mesh.geometry.attributes; this.write(p, g.position.array, g.normal.array); this.sent(p); },
    sent(p) { const g = this.mesh.geometry.attributes; for (const k of ['position', 'normal']) { g[k].addUpdateRange(p.i * g[k].itemSize, p.d.n * g[k].itemSize); g[k].needsUpdate = true; } },
    off() { if (!this.mesh) return; this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh = null; },
  };
  // the mat runs out from the back edge: what is not laid yet stays wound up (k 0..1)
  function unroll(k) { const p = rig.parts.get('mat'); if (!p || !rig.mesh || rig.dirty) return; const a = p.d.p, f = -D / 2 + D * k, o = p.flat ||= Float32Array.from(a); for (let i = 0; i < p.d.n; i++) { const z = o[i * 3 + 2], s = z - f; if (s <= 0 || k >= 1) { a[i * 3 + 1] = o[i * 3 + 1]; a[i * 3 + 2] = z; continue; } const r = .035 + .05 * (1 - k) + .006 * s, t = s / r; a[i * 3 + 2] = f + r * sin(t); a[i * 3 + 1] = LIFT + r * (1 - cos(t)); } const g = rig.mesh.geometry.attributes; rig.write(p, g.position.array, g.normal.array); rig.sent(p); }

  // ---- state
  let set = null;      // { kind, at: { x, y, z, yaw } or null while carried, food: { meal, drink } or null, waste }
  let hold = '', order = null, seat = null, pose = null, asked = false, roll = 0, eatT = 0, shop = null, busy = 0, watch = 0, bagHeld = null, dead = false, warned = false;
  const flight = { f: null, mesh: null, base: null, t: 0, pull: 0, prev: null }, mood = { doing: null };
  const at = (u, v, m = set.at) => ({ x: m.x + cos(m.yaw) * u + sin(m.yaw) * v, z: m.z - sin(m.yaw) * u + cos(m.yaw) * v }), yOn = (u, v) => { const q = at(u, v); return H(q.x, q.z) - set.at.y; };
  const free = () => ctx.foot && !hands()?.busy && !hold;
  function keep() { try { if (set?.at) sessionStorage.setItem('koop.picnic', JSON.stringify({ ...set, food: set.food && { kind: set.food.meal.kind, left: set.food.meal.left, drink: set.food.drink } })); else sessionStorage.removeItem('koop.picnic'); } catch { /* private window */ } }

  function lay() { // everything that stands on the mat
    const A = set.at, flatY = (x, z) => yOn(x, z);
    rig.drop('load'); if (!rig.parts.has('mat')) { rig.set('mat', S => matShape(S, flatY), A); addEventListener('koop:act', onAct); }
    const top = max(yOn(-.3, TABLE[1]), yOn(.3, TABLE[1]), yOn(0, .34), yOn(0, .74)) + LIFT; set.top = top;
    if (roll < 1) return rig.commit();
    rig.set('gear', S => { table(S, TABLE[0], TABLE[1], top); if (set.kind === 'tent' && !set.shut) tent(S, (x, z) => yOn(x, z)); if (set.kind === 'warm') quilt(S, yOn(...SEAT), !!seat && pose !== 'lie'); }, A);
    if (set.food) rig.set('food', S => meal(S, set.food.meal.kind, set.food.meal.share, set.food.drink, top), A); else rig.drop('food'); rig.commit();
  }
  const LOAD = { set: { wide: .28, deep: .4, up: 0 }, bag: { wide: .15, deep: .2, up: .13 }, pot: { wide: .105, deep: .21, up: .06 } }; // half width, depth, from the palms up to the middle of the shape
  function carry(what) { // on both arms before the belly
    hold = what; hands()?.carry(what ? 'carry_box' : null, { arg: LOAD[what] }); if (!what) { rig.drop('load'); return; }
    rig.set('load', S => (what === 'set' ? bundle(S, set.kind, set.waste) : what === 'pot' ? pot(S) : bag(S)), spotOfLoad());
  }
  const L = { x: 0, y: 0, z: 0, yaw: 0 }; function spotOfLoad() { const st = ctx.st, w = G().getPerson?.()?.position || st.pos, a = LOAD[hold], d = .15 + a.deep / 2; L.x = w.x + sin(st.yaw) * d; L.y = w.y + 1.0 + a.up + .012 * sin(st.walkPhase * 2 || 0); L.z = w.z + cos(st.yaw) * d; L.yaw = st.yaw; return L; }

  // ---- questions: the small card of the game, up to three answers (keys 1 to 3, or a tap)
  let pending = null, reaching = null;
  // hands.do owns st.seat until the touch completes. Do not cancel our own reach as an unrelated seat.
  async function reach(...args) {
    const h = hands(); if (!h?.do) return; if (h.busy) return false;
    const job = h.do(...args); if (!h.busy || !ctx.st.seat) return job;
    const r = reaching = { h, ctl: ctx.st.seat };
    try { return await job; } finally { r.done = true; if (reaching === r) reaching = null; }
  }
  function cancel() {
    pending?.abort(); pending = null;
    // 좌석이 먼저 바뀌어도 손은 아직 바쁠 수 있다. 직전에 끝난 동작의 다음 작업은 건드리지 않는다.
    const r = reaching; reaching = null;
    if (r?.h.busy) queueMicrotask(() => { if (!r.done && r.h.busy) r.h.stop?.(); });
  }
  async function ask(icon, title, text, choices) {
    const op = pending, { sideCard } = await import('../god/visit.js');
    if (!op.valid()) return -1;
    const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
    busy = performance.now() + 1500;
    return new Promise(resolve => {
      const done = i => { clearTimeout(timer); resolve(i); }, skip = () => done(-1), timer = setTimeout(skip, 20500);
      op.signal.addEventListener('abort', skip, { once: true });
      sideCard(`<div class="k" translate="no">${icon} ${esc(title)}</div><p class="t" translate="no">${esc(text)}</p>`, choices, done, '그만두기', '', op.signal).then(el => {
        if (op.signal.aborted) return el?.remove();
        op.signal.addEventListener('abort', () => el?.remove(), { once: true });
        el?.querySelector('[data-i="-1"]')?.addEventListener('click', skip, { once: true });
      }).catch(skip);
    });
  }
  const won = n => n.toLocaleString('en-US');

  // ---- the shop
  const counterLabel = () => hold === 'set' ? tr('반납하고 보증금 받기') : R.rentOpen(ctx.hour) ? tr('돗자리, 테이블 빌리기')
    : tr('대여소는 {a}시부터 {b}시까지 빌려줘요.', { a: R.RENT_H[0], b: R.RENT_H[1] - 1 });
  // Each app rental owns one small marker, independent of the rack's
  // drawing distance. An older rental cannot cancel a later trip.
  let firstSpread = false, counter = null;
  function endRental() {
    if (counter && ctx.st.activityTrip?.picnicCounter === counter) ctx.st.activityTrip = null;
    counter = null; set = null;
  }
  async function rent(valid, trip) {
    if (trip) return rentSet('table', valid, trip);
    const h = ctx.hour, m = ctx.month; cue('kiosk_tap', .4);
    if (!R.rentOpen(h)) return ctx.say('대여소는 {a}시부터 {b}시까지 빌려줘요.', { a: R.RENT_H[0], b: R.RENT_H[1] - 1 });
    const other = R.second(m), no = other === 'tent' && R.tentNow(m, year(), h), th = R.tentHours(m, year()), choices = [], what = [];
    const offer = (k, t, off) => { choices.push({ t, off }); what.push(k); };
    offer('table', tr('돗자리와 작은 테이블 {n}원', { n: won(R.SETS.table.won) }), !!set);
    if (other === 'tent') offer('tent', no ? tr('텐트 세트 (텐트는 {a}시~{b}시)', { a: th[0], b: th[1] }) : tr('텐트까지 한 세트 {n}원', { n: won(R.SETS.tent.won) }), !!set || !!no); else offer('warm', tr('담요까지 한 세트 {n}원', { n: won(R.SETS.warm.won) }), !!set);
    offer('kite', store().kite ? tr('방패연은 이미 있어요') : tr('방패연 {n}원', { n: won(R.KITE_WON) }), !!store().kite);
    const i = await ask('🧺', tr('한강공원 피크닉 대여'), other === 'tent' ? tr('보증금 {n}원은 반납할 때 돌려줘요.', { n: won(R.DEPOSIT) }) : tr('겨울에는 텐트를 못 쳐요. 돗자리는 언제나 돼요. 보증금 {n}원은 반납할 때 돌려줘요.', { n: won(R.DEPOSIT) }), choices), k = what[i]; if (!k || !valid()) return;
    if (k === 'kite') { if (!store().kite && await ctx.pay(R.KITE_WON, null, null, valid) && valid()) { store().kite = 1; ctx.keep(); ctx.say('🪁 방패연을 샀어요. 넓은 잔디밭에서 바람을 등지고 띄워 보세요.'); } return; }
    return rentSet(k, valid);
  }
  async function rentSet(k, valid, trip) {
    const allowed = () => valid() && !set && free() && R.rentOpen(ctx.hour) && (k !== 'tent' || !R.tentNow(ctx.month, year(), ctx.hour));
    if (!allowed() || !await ctx.pay(R.SETS[k].won + R.DEPOSIT, null, null, allowed) || !allowed()) return;
    firstSpread = !!trip;
    if (trip) trip.picnicCounter = counter = { rx: shop.rx, rz: shop.rz };
    set = { kind: k, at: null, food: null, waste: false }; warned = false; carry('set'); hands()?.react('take', { seconds: 1.2 }); ctx.say('🧺 잔디밭에서 마음에 드는 자리를 골라 펴세요.');
  }
  async function giveBack(valid) {
    const s = set; if (!s || hold !== 'set') return; hands()?.carry(null); const ok = await reach('use_at', { x: shop.rx, y: H(shop.rx, shop.rz) + .9, z: shop.rz }, { away: .7, hand: 'palm', hold: .2 }); if (set !== s) return;
    const q = ok !== false && valid() && await G().ensureQuests().catch(() => null);
    if (!valid() || !q?.addWon || q.addWon(R.DEPOSIT) === false) { if (set === s && hold === 'set') carry('set'); return; }
    endRental(); carry(''); rig.commit(); keep(); cue('pay'); ctx.say(s.waste ? '♻️ 쓰레기를 나눠 버리고 다 반납했어요. 보증금 {n}원을 돌려받았어요.' : '다 반납했어요. 보증금 {n}원을 돌려받았어요.', { n: won(R.DEPOSIT) });
    const d = today(); if (store().back !== d) { store().back = d; ctx.keep(); ctx.xp(20, '한강 피크닉 뒷정리'); }
  }
  const today = () => new Date(Date.now() + 324e5).toISOString().slice(0, 10);

  // ---- on the lawn
  let guess = null; function spotAhead() { // where the mat would go: the lawn right ahead, level enough, nothing in it
    const st = ctx.st, k = `${round(st.pos.x * 4)},${round(st.pos.z * 4)},${round(st.yaw * 6)}`; if (guess?.k === k) return guess.at;
    const yaw = st.yaw, m = { x: st.pos.x + sin(yaw) * 1.7, z: st.pos.z + cos(yaw) * 1.7, yaw }; let lo = 1e9, hi = -1e9, ok = !!R.lawnAt(LAWN, m.x, m.z) && abs(H(m.x, m.z) - st.pos.y) < 1.2 && clear(m.x, m.z, 1.15);
    for (const u of [-1.1, 0, 1.1]) for (const v of [-1, 0, 1]) { const q = at(u, v, m), y = H(q.x, q.z); lo = min(lo, y); hi = max(hi, y); if (ok && u && v && !clear(q.x, q.z, .25)) ok = false; }
    if (hi - lo > .42) ok = false; m.y = H(m.x, m.z); guess = { k, at: ok ? m : null }; return guess.at;
  }
  function spreadPoint() {
    if (!spotAhead()) return null;
    return { x: ctx.P.x + sin(ctx.st.yaw), z: ctx.P.z + cos(ctx.st.yaw), r: 3, label: tr('여기에 돗자리 펴기') };
  }
  async function spread() {
    const m = spotAhead(); if (!m || hold !== 'set') return;
    if (counter) counter.packedAt = null;
    firstSpread = false; set.at = m; set.waste = false; roll = 0; carry(''); lay(); unroll(0); cue('step_land', .25); // the edge is held down, the roll runs away
    const e = at(0, -1); reach('pick_up', { x: e.x, y: H(e.x, e.z) + .03, z: e.z }, { away: .42, arg: { two: true, wide: .18 }, reach: .4, back: .5, hold: 1.5 }); keep();
    ctx.say(set.kind === 'tent' ? '⛺ 두 면을 연 채로 텐트를 세웠어요. 앉아서 배달을 시켜 보세요.' : '🧺 자리를 폈어요. 앉아서 배달을 시켜 보세요.');
  }
  function pack() {
    if (!free()) return; if (order && !order.got) return ctx.say('배달이 오는 중이에요. 받고 나서 정리하세요.'); hands()?.react('pick_up', { arg: { k: .8 }, seconds: .8 });
    if (counter) counter.packedAt = { x: ctx.P.x, z: ctx.P.z };
    set.waste = !!set.waste || !!set.food; set.food = null; set.at = null; removeEventListener('koop:act', onAct); rig.drop('mat', 'gear', 'food'); carry('set'); rig.commit(); keep(); ctx.say(set.waste ? '쓰레기까지 챙겼어요. 매점 옆 대여소에 반납하세요.' : '자리를 걷었어요. 매점 옆 대여소에 반납하세요.');
  }
  function lose(why) { cancel(); removeEventListener('koop:act', onAct); endRental(); roll = 0; if (hold === 'set') carry(''); rig.drop('mat', 'gear', 'food', 'load'); rig.commit(); keep(); if (why) ctx.say(why, { n: won(R.DEPOSIT) }); }
  const guide = (name, q) => { const current = visitor(ctx); try { G().phone?.()?.then?.(p => { if (!dead && current() && (order === q && !q.got || set?.at === q && bagHeld)) p.setNav?.({ name, x: q.x, z: q.z }); }); } catch { /* the phone is not there yet */ } };

  // ---- sitting and lying. walking.js calls st.seat each frame and leaves the walker alone while it answers true
  const DO = { sit: 'mat_sit', phone: 'mat_phone', lie: 'mat_lie', snack: 'mat_snack', eat: 'mat_eat' };
  function show(p) { pose = p; mood.doing = { do: DO[p], side: 'R', arg: { lap: set.kind === 'warm' ? .09 : 0 }, still: true, lie: p === 'lie', upright: p !== 'lie', fresh: true }; }
  let quat = null; function sit(p = 'sit') {
    const g = G(), st = ctx.st, T = ctx.THREE; if (seat) { const was = pose; show(p); if ((was === 'lie') !== (p === 'lie')) { seat.t = 0; seat.from = { x: st.pos.x, z: st.pos.z }; if (set.kind === 'warm') lay(); } return; } if (st.seat || st.mode !== 'walk') return;
    quat ||= { e: new T.Euler(0, 0, 0, 'YXZ') }; show(p); const dist = st.camDist;
    const current = visitor(ctx);
    const ctl = dt => {
      if (seat !== ctl) return false;
      if (!current() || st.seat !== ctl || !set?.at || st.mode !== 'walk' || hypot(st.pos.x - ctl.x, st.pos.z - ctl.z) > 3 || MOVE.some(k => g.keys.has(k)) && ctl.age > .35) { stand(); return false; }
      ctl.age += dt || .016; ctl.t = min(1, ctl.t + (dt || .016) / .55); const lie = pose === 'lie', q = lie ? at(.86, -.42) : at(...SEAT), e = ctl.t * ctl.t * (3 - 2 * ctl.t), yaw = set.at.yaw + (lie ? PI / 2 : 0);
      st.pos.x = ctl.from.x + (q.x - ctl.from.x) * e; st.pos.z = ctl.from.z + (q.z - ctl.from.z) * e; st.pos.y = H(st.pos.x, st.pos.z) + LIFT; st.yaw = yaw; st.vy = 0; st.onGround = true; ctl.x = st.pos.x; ctl.z = st.pos.z; g.velVec?.set(0, 0, 0);
      const who = g.getPerson?.(); if (who) { who.position.copy(st.pos); if (lie) { quat.e.set(-PI / 2 * e, yaw, 0); who.position.y += .13 * e; who.quaternion.setFromEuler(quat.e); } else who.rotation.set(0, yaw, 0); } return true;
    };
    Object.assign(ctl, { current, st, t: 0, age: 0, x: st.pos.x, z: st.pos.z, from: { x: st.pos.x, z: st.pos.z }, focusY: .78, dist }); Object.defineProperty(ctl, 'doing', { get: () => mood.doing }); seat = ctl; st.seat = ctl; watch = 0;
    st.camYaw = set.at.yaw + PI - .55; st.camPitch = .16; st.camDist = ctl.distance = min(dist, set.kind === 'tent' ? 4.6 : 4); if (set.kind === 'warm') lay();
  }
  function stand() { if (!seat) return; cancel(); const { st, dist: d } = seat, was = pose, owned = st.seat === seat, ours = owned && seat.current();
    if (owned) { st.seat = null; if (d && (ours || st.camDist === seat.distance)) st.camDist = d; }
    seat = null; pose = null; eatT = 0; asked = false; const who = G().getPerson?.(); if (ours && who && was === 'lie') who.rotation.set(0, st.yaw, 0); if (set?.kind === 'warm' && set.at) lay(); }

  // ---- food
  const riderFar = () => R.nearest(ZONES, set.at.x, set.at.z);
  async function phone(valid) {
    if (!set?.at || order) return; const z = riderFar(), h = ctx.hour, mode = G().weather?.mode || ''; asked = true; if (!z || z.d > R.ZONE_MAX) return ctx.say('이 근처에는 배달존이 없어요. 매점 라면은 어때요?');
    show('phone'); const kinds = ['chicken', 'jjajang', 'pizza'], why = kinds.map(k => R.orderStop(k, h, mode)), drink = R.drinkFor(+npc()?.life?.n?.age), name = { chicken: drink === 'beer' ? '반반 치킨과 맥주 {n}원' : '반반 치킨과 콜라 {n}원', jjajang: '짜장면 두 그릇과 군만두 {n}원', pizza: '피자 한 판과 음료 {n}원' };
    if (why.every(w => w)) { show('sit'); return ctx.say(why.includes('storm') ? '날씨가 나빠 배달이 멈췄어요.' : '지금은 배달하는 가게가 없어요.'); }
    const i = await ask('📱', tr('배달 시키기'), tr('받는 곳: {s} ({m}m). 오토바이는 배달존까지만 들어와요.', { s: tr(z.q.n), m: round(z.d / 10) * 10 }), kinds.map((k, j) => ({ t: tr(name[k], { n: won(R.FOOD[k].won) }), off: !!why[j] }))), k = kinds[i]; if (valid() && pose === 'phone') show('sit');
    const allowed = () => valid() && !order && set?.at && !R.orderStop(k, ctx.hour, G().weather?.mode || '');
    if (!k || !allowed() || !await ctx.pay(R.FOOD[k].won, null, null, allowed) || !allowed()) return;
    dress(); cue('kiosk_tap', .4); const s = R.eta(z.d, Math.random()); order = { kind: k, drink, zone: z.q, t: s, phase: 'cook', left: 0 }; prepare(); ctx.say('{s}초쯤 뒤 배달존에 도착해요. 그동안 쉬세요.', { s });
  }
  const wall = (x, z, r) => G().coverAt(x, z) === 3 || G().streamer.collider.hits({ x, z }, r);
  function prepare() { // where the scooter stops and which way it comes in: along the way beside the zone, else over open ground
    const z = order.zone, S = []; for (const w of G().streamer.roadWaysAround(z.x, z.z, 26)) if (w.w >= 2.2) for (let i = 0; i + 1 < w.pts.length; i++) S.push([...w.pts[i], ...w.pts[i + 1], w.w]);
    const off = (x, q, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = max(0, min(1, ((x - s[0]) * dx + (q - s[1]) * dz) / (dx * dx + dz * dz || 1))); return { x: s[0] + dx * t, z: s[1] + dz * t, d: hypot(s[0] + dx * t - x, s[1] + dz * t - q), a: atan2(dx, dz), w: s[4] }; };
    let on = null, p, best = 0, bl = -1; for (const s of S) { const c = off(z.x, z.z, s); if (c.d < 26 && (!on || c.d < on.d)) on = c; }
    if (on) { const k = max(0, on.w / 2 - .7) / (on.d || 1); p = { x: on.x + (z.x - on.x) * k, z: on.z + (z.z - on.z) * k }; if (wall(p.x, p.z, .8)) on = null; } if (!on) p = freeNear(z.x + 1.6, z.z + 1.2, .9, 14) || { x: z.x, z: z.z };
    const open = a => { let l = 0; for (let d = 2; d < 46; d += 2) { const X = p.x + sin(a) * d, Z = p.z + cos(a) * d; if (wall(X, Z, .6) || on && !S.some(s => off(X, Z, s).d < s[4] / 2 + .3)) break; l = d; } return l; };
    for (const a of on ? [on.a, on.a + PI] : Array.from({ length: 16 }, (_, i) => i / 8 * PI)) { const l = open(a); if (l > bl) { bl = l; best = a; } }
    const yaw = best + PI, to = s => ({ x: p.x + cos(yaw) * 1.5 * s, z: p.z - sin(yaw) * 1.5 * s }), side = [1, -1].map(to).filter(q => !wall(q.x, q.z, .4)).sort((a, b) => hypot(a.x - z.x, a.z - z.z) - hypot(b.x - z.x, b.z - z.z))[0] || to(1);
    Object.assign(order, { p, a: best, run: max(6, bl), yaw, x: side.x, z: side.z, bx: side.x + sin(yaw) * .55, bz: side.z + cos(yaw) * .55 });
  }
  const who = { uuid: 'picnic-rider', age: 31, sex: '남자' }, guest = { id: 'picnic/rider', npc: who, col: 0x2b333d, mode: 'stand', an: 0, x: 0, y: -1e4, z: 0, yaw: 0 }, crowd = [guest];
  function dress() { if (!who.profile) import('../npc/citizen-avatar.js').then(m => { if (dead) return; const a = m.citizenAvatar(who, 'kr-office-m'); who.profile = { ...a, acc: { hat: ['ride', '#e6e6e1'] } }; who.local = true; }).catch(() => {}); } // a dark jacket and a riding helmet, as on the scooter
  let host = null;
  function person(on) { if (!on) { if (host?.guests === crowd) host.guests = []; host = null; return false; } const N = npc(); if (!N) return false; if (N.guestOnly || N.guests?.length && N.guests !== crowd) return false; host = N; if (N.guests !== crowd) N.guests = crowd; return true; }
  function ride(dt) {
    const o = order; o.t -= dt; const P = ctx.P, near = hypot(P.x - o.p.x, P.z - o.p.z) < 260;
    if (o.phase === 'cook' && o.t < 7) { o.phase = 'ride'; o.u = near ? 0 : 1; if (!o.zone.board) rig.set('board', board, { x: o.zone.x, y: H(o.zone.x, o.zone.z), z: o.zone.z, yaw: o.yaw }); rig.set('moto', S => scooter(S, true), { ...o.p, y: H(o.p.x, o.p.z), yaw: o.yaw }); rig.commit(); if (near) cue('engine_moto', .35, o.p.x, o.p.z); }
    if (o.phase === 'ride' || o.phase === 'off') {
      o.u = min(1, o.u + dt / 6.5); const e = o.phase === 'ride' ? (1 - o.u) ** 2 : o.u ** 2, d = e * o.run, x = o.p.x + sin(o.a) * d, z = o.p.z + cos(o.a) * d; rig.move('moto', x, H(x, z), z, o.phase === 'ride' ? o.yaw : o.yaw + PI * min(1, o.u * 4));
      if (o.u >= 1) { if (o.phase === 'off') { rig.drop('moto', 'board'); rig.commit(); person(false); order = o.got ? null : Object.assign(o, { phase: 'left' }); return; } o.phase = 'wait'; o.t = R.WAIT_S; o.w = 0; person(true); rig.set('box', bag, { x: o.bx, y: H(o.bx, o.bz) + .14, z: o.bz, yaw: o.yaw }); rig.commit(); cue('phone_ring', .3); ctx.say('🛵 배달이 왔어요. {s}에서 받으세요.', { s: tr(o.zone.n) }); guide(tr(o.zone.n), o); }
    } else if (o.phase === 'wait') { // the rider gets off (the seated figure goes once the walking one is drawn) and stands beside the box, turned to whoever comes
      if (npc()?.guests === crowd) { o.w = min(1, o.w + dt / 1.5); if (o.w > .3 && !o.off) { o.off = true; rig.set('moto', S => scooter(S, false), { ...o.p, y: H(o.p.x, o.p.z), yaw: o.yaw }); rig.commit(); } guest.mode = o.w < 1 ? 'walk' : 'stand'; guest.x = o.p.x + (o.x - o.p.x) * o.w; guest.z = o.p.z + (o.z - o.p.z) * o.w; guest.y = G().surfaceAt?.(guest.x, guest.z, P.y + 1) ?? H(guest.x, guest.z); guest.yaw = o.w < 1 ? atan2(o.x - o.p.x, o.z - o.p.z) : atan2(P.x - guest.x, P.z - guest.z); guest.an = o.w < 1 || o.got || hypot(P.x - guest.x, P.z - guest.z) < 7 ? 0 : -1; }
      if (o.t < 0) { person(false); o.phase = 'off'; o.u = 0; rig.set('moto', S => scooter(S, true), { ...o.p, y: H(o.p.x, o.p.z), yaw: o.yaw }); rig.commit(); if (near) cue('engine_moto', .3, o.p.x, o.p.z); if (!o.got) ctx.say('기사님이 음식을 배달존에 두고 갔어요.'); }
    } else if (o.phase === 'left' && o.t < -420) { rig.drop('box'); rig.commit(); order = null; ctx.say('찾아가지 않은 음식은 치웠어요.'); }
  }
  async function fetchFood(valid) { const o = order; if (!o || o.got || hold || !ctx.foot) return; const ok = await reach('pick_up', { x: o.bx, y: H(o.bx, o.bz) + .1, z: o.bz }, { away: .45, arg: { two: true, wide: .15 }, reach: .4, back: .5, hold: .1, touch: d => { d.arg.got = true; } }); if (ok === false || !valid() || order !== o || o.got) return; o.got = 1; rig.drop('box'); bagHeld = { kind: o.kind, drink: o.drink, from: o.p }; carry('bag'); rig.commit(); if (o.phase === 'wait') { o.t = 4; hands()?.look({ x: o.x, z: o.z }); ctx.say('“맛있게 드세요!”'); } else if (o.phase === 'left') order = null; if (set?.at) guide(tr('내 돗자리'), set.at); }
  function serve() { if (!bagHeld || !set?.at) return; set.food = { meal: R.createMeal(bagHeld.kind), drink: bagHeld.drink }; set.waste = true; bagHeld = null; carry(''); hands()?.react('give', { seconds: 1.4 }); lay(); keep(); cue('step_land', .15); ctx.say('차렸어요. 앉아서 드세요.'); }
  function bite() { const m = set?.food?.meal; if (!m?.left || eatT > 0 || !seat) return; show(m.how); eatT = 4.4; }
  function swallowed() {
    const f = set?.food, k = f?.meal.kind, r = f?.meal.bite(); if (seat && pose !== 'lie') show('sit'); if (!r) return; lay(); keep(); if (k === 'ramen') { if (r === 'done') { asked = true; act('leisure', { icon: '🍜' }); ctx.say('강바람 맞으며 먹는 라면, 국물까지 비웠어요.'); } return; }
    if (r === 'half') act('eat', { w: .5, slot: 1 }); if (r === 'done') { asked = true; act('eat', { icon: R.FOOD[k].icon, k: 'rest' }); cue('reward', .4); ctx.say('😋 깨끗이 비웠어요. 잠깐 누워도 좋아요.'); const d = today(); if (store().meal !== d) { store().meal = d; ctx.keep(); ctx.xp(30, '한강에서 배달 음식'); } }
  }
  // the machine of the shop cooks the ramen (interact/city-interact.js, act.ramen): with a mat out, the bowl comes along
  const onAct = e => { const d = e.detail || {}; if (d.fx !== 'eat' || d.icon !== '🍜' || d.slot || seat || !set?.at || !shop || hold || set.food?.meal.left || hypot(shop.x - ctx.P.x, shop.z - ctx.P.z) > 6) return; bagHeld = { kind: 'ramen', drink: '' }; carry('pot'); rig.commit(); ctx.say('🍜 라면이 익었어요. 돗자리로 들고 가서 드세요.'); };

  // ---- the kite
  const wind = () => { const W = G().weather?.liveData || {}, v = +W.windSpeedMs, a = (+W.windDirDeg || 0) * PI / 180; return { v: Number.isFinite(v) ? v : 3.6, x: -sin(a), z: cos(a) }; }, wx = () => { const w = G().weather || {}; return { mode: w.mode, wet: w.mode === 'rain' }; };
  const SEG = 14, line = S => { const o = [0, 0, 0]; for (let i = 0; i < SEG; i++) two(S, o, [.01, 0, 0], [.01, 0, .1], [0, 0, .1], [.82, .82, .8]); };
  function fly() {
    const w = wind(), why = R.kiteStop(ctx.hour, w.v, wx()); if (why) return ctx.say({ night: '연은 해가 있는 낮(7시~18시)에 날려요.', rain: '비나 눈이 오면 연을 못 날려요.', storm: '바람이 너무 세서 위험해요.' }[why]);
    flight.f ||= R.createFlight(store()); if (!flight.f.launch(performance.now())) return; let n = 0; const S = ctx.sculpt(); kiteShape(S); n = S.tris * 3; line(S); flight.n = n; flight.mesh = ctx.mesh(S, 'picnic-kite'); const g = flight.mesh.geometry.attributes; flight.base = g.position.array.slice(); flight.nor = g.normal.array.slice(); flight.mesh.frustumCulled = false; ctx.scene.add(flight.mesh);
    const st = ctx.st; flight.current = visitor(ctx); flight.t = 0; flight.pull = 0; flight.yaw = atan2(w.x, w.z); flight.prev = null; hands()?.carry('kite_line', { arg: { pull: 0 } }); st.camYaw = flight.yaw + PI; st.camPitch = -.1; st.yaw = flight.yaw; cue('suit_air', .15);
    ctx.say(w.v < 1.6 ? '바람이 약해요. 뛰어서 연을 띄우세요! 좌우로 움직이면 연이 따라와요.' : '🪁 연이 떠올라요. 좌우로 움직여 바람길을 따라가고, 줄이 늘어지면 당기세요.');
  }
  function kiteDown(why) { if (!flight.mesh) return; const f = why === 'fall' ? flight.last : flight.f?.land(); flight.mesh.removeFromParent(); flight.mesh.geometry.dispose(); flight.mesh = flight.base = flight.current = null; if (!hold) hands()?.carry(null); if (!f) return; const s = store(), m = round(f.best), t = round(f.t), first = !(s.kiteT > 0), rec = m > (s.kiteM || 0) || t > (s.kiteT || 0); s.kiteM = max(s.kiteM || 0, m); s.kiteT = max(s.kiteT || 0, t); ctx.keep(); if (why) { ctx.say(why === 'fall' ? '연이 내려앉았어요. 줄 {m}m, {t}초 (최고 {a}m, {b}초)' : '🪁 연을 거뒀어요. 줄 {m}m, {t}초 (최고 {a}m, {b}초)', { m, t, a: s.kiteM, b: s.kiteT }); if (t >= 20) act('leisure', { icon: '🪁' }); if (rec && t >= 20) { cue('reward', .5); ctx.xp(first ? 40 : 15, '한강 연날리기'); } } }
  const V = [0, 0, 0]; function kite(dt) {
    const st = ctx.st, k = G().keys, F = flight, w = wind(), now = performance.now(); if (!F.current()) return kiteDown(''); if (!ctx.foot) return kiteDown('land');
    const side = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), v = G().velVec, run = v ? max(0, -(v.x * sin(F.yaw) + v.z * cos(F.yaw))) + .35 * hypot(v.x, v.z) : 0; F.last = F.f.f; F.t += dt; const e = F.f.step(dt, now, w.v, run, side);
    if (e === 'fall') return kiteDown('fall'); if (e === 'dip') { ctx.say('줄이 늘어져요! 지금 당기세요.'); cue('suit_air', .2, undefined, undefined, { rate: .7 }); } if (e === 'held') ctx.say('👏 1분을 버텼어요!');
    const to = atan2(w.x, w.z), f = F.f.f, el = F.f.angle(), az = to - f.az, r = f.line; F.pull = max(0, F.pull - dt * 2.2); const load = st.doing?.do === 'kite_line' ? st.doing : null; if (load) load.arg.pull = F.pull;
    const hx = st.pos.x + sin(st.yaw) * .5 - cos(st.yaw) * .1, hy = st.pos.y + 1.42 + .1 * F.pull, hz = st.pos.z + cos(st.yaw) * .5 + sin(st.yaw) * .1, bob = sin(F.t * 1.7) * .25 + sin(F.t * 4.1) * .08; let kx = sin(az) * cos(el) * r, ky = max(.6, sin(el) * r + bob * f.lift), kz = cos(az) * cos(el) * r; const g = H(hx + kx, hz + kz) + .9 - hy; if (ky < g) ky = g;
    if (F.prev) { const q = min(1, dt * 5); kx = F.prev[0] + (kx - F.prev[0]) * q; ky = F.prev[1] + (ky - F.prev[1]) * q; kz = F.prev[2] + (kz - F.prev[2]) * q; } else F.prev = [0, 0, 0]; F.prev[0] = kx; F.prev[1] = ky; F.prev[2] = kz;
    // the paper leans back against the wind, rolls towards the better wind and shivers in a lull
    const yaw = atan2(-kx, -kz), tip = .45 + .2 * sin(F.t * 2.3) * (1 - f.lift), rl = -(f.off * .9 + f.vaz * .5) + (F.f.dip ? .3 * sin(F.t * 9) : .05 * sin(F.t * 3)), sy = sin(yaw), cy = cos(yaw), sp = sin(tip), cp = cos(tip), sr = sin(rl), cr = cos(rl), A = F.mesh.geometry.attributes, p = A.position.array, nn = A.normal.array, b = F.base, n0 = F.nor, S = 1.25;
    const turn = (x, y, z) => { const x1 = cr * x - sr * y, y1 = sr * x + cr * y, y2 = cp * y1 - sp * z, z2 = sp * y1 + cp * z; V[0] = cy * x1 + sy * z2; V[1] = y2; V[2] = -sy * x1 + cy * z2; };
    for (let i = 0; i < F.n; i++) { let x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2]; if (y < -.581) { const q = -y - .58; x += sin(F.t * 5 + q * 4 + (x > 0 ? 1 : 0)) * .07 * q; z -= q * .55 + sin(F.t * 6.3 + q * 5) * .09 * q; y += q * .25; } turn(x * S, y * S, z * S); p[i * 3] = kx + V[0]; p[i * 3 + 1] = ky + V[1]; p[i * 3 + 2] = kz + V[2]; turn(n0[i * 4], n0[i * 4 + 1], n0[i * 4 + 2]); nn[i * 4] = V[0]; nn[i * 4 + 1] = V[1]; nn[i * 4 + 2] = V[2]; }
    const l = hypot(kx, kz) || 1, ux = kz / l, uz = -kx / l, sag = r * (.05 + .16 * (1 - f.lift) + (F.f.dip ? .08 : 0)); let i = F.n * 3; const at = t => { V[0] = kx * t; V[1] = ky * t - sag * 4 * t * (1 - t) * .5; V[2] = kz * t; const q = max(H(hx + V[0], hz + V[2]) + .05 - hy, V[1]); V[1] = q; };
    for (let s = 0; s < SEG; s++) { at(s / SEG); const ax = V[0], ay = V[1], a2 = V[2], wa = .0035 + .0009 * (6 + r * s / SEG); at((s + 1) / SEG); const bx = V[0], by = V[1], b2 = V[2], wb = .0035 + .0009 * (6 + r * (s + 1) / SEG); // two() writes a b c, a c d and d c b, d b a
      Q.splice(0, 12, ax - ux * wa, ay, a2 - uz * wa, ax + ux * wa, ay, a2 + uz * wa, bx + ux * wb, by, b2 + uz * wb, bx - ux * wb, by, b2 - uz * wb); for (const c of ORDER) { p[i++] = Q[c * 3]; p[i++] = Q[c * 3 + 1]; p[i++] = Q[c * 3 + 2]; } }
    F.mesh.position.set(hx, hy, hz); A.position.needsUpdate = A.normal.needsUpdate = true;
  }
  const ORDER = [0, 1, 2, 0, 2, 3, 3, 2, 1, 3, 1, 0], Q = [];

  // ---- every second: the cart of the nearest shop, how far the player went, the hours of the tent
  function look() {
    if (dead || !G()?.st) return; const P = ctx.P, n = R.nearest(SHOPS, P.x, P.z), on = n && n.d < 95 && !G().interact?.inside && ctx.st.mode !== 'fly';
    if (shop && (!on || shop !== n.q)) { shop = null; rig.drop('rack'); } if (on && !shop) { const q = n.q; if (q.rx == null) { const f = q.osm ? [[0, 5], [5, 0], [-5, 0], [0, 9]] : [[4.2, .2], [-4.6, .2], [4.2, -2], [-4.6, 2.5]], c = f.map(([u, v]) => ({ x: q.x + cos(q.yaw) * u + sin(q.yaw) * v, z: q.z - sin(q.yaw) * u + cos(q.yaw) * v })).find(c => clear(c.x, c.z, 1.15)) || freeNear(q.x, q.z, 1.2, 22); if (c) { q.rx = c.x; q.rz = c.z; } } if (q.rx != null) { shop = q; const y0 = H(q.rx, q.rz), warm = R.second(ctx.month) === 'warm'; rig.set('rack', S => rack(S, (u, v) => H(q.rx + cos(q.yaw) * u + sin(q.yaw) * v, q.rz - sin(q.yaw) * u + cos(q.yaw) * v) - y0, warm), { x: q.rx, y: y0, z: q.rz, yaw: q.yaw }); } }
    rig.commit(); if (!set?.at) { if (hold === 'set' && !shopIn(P)) lose('대여한 물건을 두고 공원을 떠났어요. 보증금 {n}원은 못 돌려받아요.'); return; }
    if (R.leftBehind(P, set.at, order?.p || bagHeld?.from)) { if (order) { person(false); rig.drop('moto', 'board', 'box'); order = null; } if (hold) { bagHeld = null; carry(''); } stand(); return lose('자리를 두고 멀리 떠나서 대여소가 정리했어요. 보증금 {n}원은 못 돌려받아요.'); }
    const far = hypot(P.x - set.at.x, P.z - set.at.z); if (!order && !bagHeld?.from && far > R.WARN && !warned) { warned = true; ctx.say('돗자리에서 너무 멀어지면 자리가 정리돼요.'); } else if (far < 60) warned = false;
    if (set.kind === 'tent' && !set.shut && R.tentNow(ctx.month, year(), ctx.hour)) { set.shut = true; lay(); ctx.say('텐트를 치는 시간이 끝나서 접었어요. 돗자리는 그대로 써도 돼요.'); }
    if (seat) { const sun = G().env?.tod === 'sunset' || R.atSunset(ctx.hour, R.dayOfYear()); if (++watch === 20) { act('leisure', { icon: '🧺' }); ctx.say(sun ? '🌇 강 위로 해가 져요. 오늘 하루가 붉게 물들어요.' : '강바람이 좋아요. 마음이 한결 가벼워졌어요.'); } if (sun && watch >= 20 && store().sun !== today()) { store().sun = today(); ctx.keep(); cue('reward', .5); act('leisure', { icon: '🌇' }); ctx.xp(50, '한강 노을'); } }
  }
  const shopIn = P => { const n = R.nearest(SHOPS, P.x, P.z); return n && n.d < 1200; };
  let odd = false, suspended = false;
  function retain(P, below = false) {
    // Outside the prefetch area the existing rules still own the deposit, pickup route and active kite.
    if (set && (set.at ? !R.leftBehind(P, set.at, order?.p || bagHeld?.from) : shopIn(P))) {
      if (below && !suspended) {
        suspended = true;
        cancel(); stand(); person(false); kiteDown('');
        removeEventListener('koop:act', onAct);
        rig.off(); rig.dirty = true;
      }
      return true;
    }
    if (set) look(); // settle a real loss (once), including its notice and the session record
    return !!flight.mesh && flight.current() && ctx.foot;
  }

  function restore() { // a reload in the same session: the mat is still there
    let s = null; try { s = JSON.parse(sessionStorage.getItem('koop.picnic')); } catch { /* none */ } if (!s?.at || !R.SETS[s.kind] || hypot(s.at.x - ctx.P.x, s.at.z - ctx.P.z) > R.FAR) return; set = { kind: s.kind, at: s.at, waste: !!s.waste, shut: !!s.shut, food: null }; if (s.food && R.FOOD[s.food.kind]) { const m = R.createMeal(s.food.kind); m.left = s.food.left; set.food = { meal: m, drink: s.food.drink }; } roll = 1; set.at.y = H(set.at.x, set.at.z); lay();
  }
  try { restore(); } catch (e) { removeEventListener('koop:act', onAct); rig.off(); throw e; }

  const active = () => (hold || roll > 0 && roll < 1 || set?.at && roll < 1 || order || seat && eatT > 0 || flight.mesh) && !dead;
  function tick(dt) {
    if (dead) return;
    if (hold) { spotOfLoad(); if (rig.dirty) rig.commit(); rig.move('load', L.x, ctx.foot ? L.y : L.y - 400, L.z, L.yaw); } // out of sight in a car, a train or a room
    if (set?.at && roll < 1) { roll = min(1, roll + dt / 1.7); const e = roll * roll * (3 - 2 * roll); unroll(e); if (roll >= 1) lay(); }
    if (order) ride(dt); if (eatT > 0 && (eatT -= dt) <= 0) { eatT = 0; swallowed(); } if (flight.mesh) kite(dt);
  }
  function cand(out, x, z, r, icon, label, run, low = -1, trip = null) {
    const cart = shop;
    const current = visitor(ctx), chair = seat, mat = set, load = hold, kite = flight.mesh, meal = order;
    const valid = () => !dead && current() && (!trip || shop === cart && ctx.arrival('picnic', cart.x, cart.z) === trip) && seat === chair && set === mat && hold === load && flight.mesh === kite && order === meal &&
      (chair ? chair.current() && ctx.st.seat === chair : ctx.foot || reaching && ctx.st.seat === reaching.ctl) && hypot(x - ctx.P.x, z - ctx.P.z) <= r;
    out.push({ kind: 'sight', x, z, d: hypot(x - ctx.P.x, z - ctx.P.z), r, icon, label, low, quick: !!trip, s: api, run: () => {
      if (pending || !valid()) return;
      if (run !== rent && run !== phone && run !== giveBack && run !== fetchFood) return run();
      const op = pending = new AbortController(); op.valid = () => !op.signal.aborted && valid();
      return run(op.valid, trip).finally(() => { if (pending === op) cancel(); });
    } });
  }
  const api = {
    retain,
    destination() {
      if (dead || suspended || pending || seat || !ctx.foot || flight.mesh || performance.now() < busy) return null;
      if (set?.at) {
        if (roll < 1 || hold && !bagHeld || order && !order.got || R.leftBehind(ctx.P, set.at, order?.p || bagHeld?.from)) return null;
        const { x, z } = set.at;
        return { x, z, r: bagHeld ? 2.6 : 2, label: tr(bagHeld ? '음식 차리기' : '돗자리에 앉기') };
      }
      // Keep manual returns available at the cart, but lead a new
      // rental to the lawn before suggesting the return counter.
      if (firstSpread && hold === 'set') return spreadPoint();
      if (hold && hold !== 'set') return null;
      const rack = shop && hypot(ctx.P.x - shop.x, ctx.P.z - shop.z) < 95 ? shop : hold === 'set' && counter;
      return rack ? { x: rack.rx, z: rack.rz, r: 2.9, label: counterLabel() } : null;
    },
    poll() {
      if (suspended) {
        suspended = false; rig.commit();
        if (set?.at) addEventListener('koop:act', onAct);
        if (order?.phase === 'wait') person(true);
      }
      if (pending && !pending.valid()) { cancel(); if (seat && pose === 'phone') show('sit'); }
      if (seat && (!seat.current() || ctx.st.seat !== seat)) stand();
      if ((odd = !odd)) look();
    },
    get tick() { return active() ? tick : undefined; }, set tick(v) { /* index.js clears it after an error */ kiteDown(''); order = null; if (hold) carry(''); },
    near(x, z, out) {
      if (dead || pending || performance.now() < busy && !seat) return; const P = ctx.P, st = ctx.st;
      if (seat) {
        if (eatT > 0 || pose === 'phone') return; const m = set.food?.meal; if (m?.left && pose !== 'lie') return cand(out, P.x, P.z, 3, R.FOOD[m.kind].icon, tr('한 입 먹기 ({n}번 남음)', { n: m.left }), bite);
        if (pose === 'lie') return cand(out, P.x, P.z, 3, '🧺', tr('일어나 앉기'), () => { asked = false; sit('sit'); }); if (!order && !asked) return cand(out, P.x, P.z, 3, '📱', tr('배달 시키기'), phone);
        return cand(out, P.x, P.z, 3, '☁️', tr('누워서 하늘 보기'), () => sit('lie'));
      }
      if (!ctx.foot) return;
      if (flight.mesh) { const f = flight.f.f; return f && cand(out, P.x, P.z, 3, '🪁', flight.f.dip ? tr('줄 당기기!') : tr('연 거두기 (줄 {m}m, {t}초)', { m: round(f.line), t: floor(f.t) }), () => { if (flight.f.dip) { if (flight.f.pull(performance.now())?.ok) { flight.pull = 1; flight.hush = performance.now() + 1200; cue('suit_air', .25, undefined, undefined, { rate: 1.3 }); } } else if (!(performance.now() < flight.hush)) kiteDown('land'); }); }
      // Returning from a distant lawn can beat the next shop poll.
      // Restore the rack before the first press can spread a mat here.
      if (!shop && hold === 'set' && counter?.packedAt && hypot(counter.rx - x, counter.rz - z) < 2.9) look();
      const trip = shop && !set && !hold && ctx.arrival?.('picnic', shop.x, shop.z);
      if (trip && R.rentOpen(ctx.hour)) {
        const label = tr('돗자리 대여 {n}원 (보증금 {d}원 포함)', { n: won(R.SETS.table.won + R.DEPOSIT), d: won(R.DEPOSIT) });
        cand(out, P.x, P.z, 1, '🧺', label, rent, -4, trip);
      }
      if (shop && hypot(shop.rx - x, shop.rz - z) < 2.9) {
        if (hold === 'set') cand(out, shop.rx, shop.rz, 2.9, '🧺', counterLabel(), giveBack);
        else if (!hold && !(set && store().kite)) cand(out, shop.rx, shop.rz, 2.9, '🧺', counterLabel(), rent);
      }
      if (order && !order.got && (order.phase === 'wait' || order.phase === 'left') && !hold) cand(out, order.bx, order.bz, 2.6, '🛵', tr('배달 음식 받기'), fetchFood);
      if (hold === 'set') { const m = spreadPoint(); if (m) cand(out, m.x, m.z, m.r, '🧺', m.label, spread, 0); return; }
      if (set?.at && roll >= 1) {
        const d = hypot(set.at.x - x, set.at.z - z); if (d < 2.6 && bagHeld) return cand(out, set.at.x, set.at.z, 2.6, '🍽️', tr('음식 차리기'), serve); if (hold) return;
        const b = at(0, -1.25); if (hypot(b.x - x, b.z - z) < .62) cand(out, b.x, b.z, .62, '🧹', tr('자리 정리하기'), pack); else if (d < 2) cand(out, set.at.x, set.at.z, 2, '🧺', tr('돗자리에 앉기'), () => sit());
      }
      if (!hold && store().kite && !out.length && R.lawnAt(LAWN, x, z)) cand(out, P.x, P.z, 3, '🪁', tr('연날리기'), fly, 1);
    },
    leave() { cancel(); kiteDown(''); stand(); person(false); order = null; bagHeld = null; if (set) lose(''); if (hold) carry(''); rig.parts.clear(); rig.dirty = true; rig.commit(); shop = null; },
    dispose() { if (dead) return; dead = true; api.leave(); },
    debug: { get set() { return set; }, get order() { return order; }, get hold() { return hold; }, get pose() { return pose; }, get shop() { return shop; }, flight, rig, look, SHOPS, ZONES },
  };
  return api;
}
