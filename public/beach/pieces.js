// What stands on a hired beach, as small models in three grades: 0 from a few steps away, 1 across the beach, 2 far off.
//   Made with the shapes of props-ext/site-kit.js. +z looks out to sea, the origin is the sand. Sizes are those of ordinary hire goods
//   (estimates): a parasol of 2.3 m on a 2.1 m pole, a lounger of 1.9 m, a mat of 1.6 by 2 m. No maker's marks.
import { shapes } from '../props-ext/site-kit.js';

const { sin, cos, PI } = Math, TURN = 2 * PI;
const WHITE = 0xf1eee6, POLE = 0xdad8d2, FRAME = 0xe9e8e3, WOOD = 0xb79a72;

function parasol(K, grade, colour, seed = 0) {
  const n = grade ? 6 : 8, R = 1.16, y0 = 1.78, y1 = 2.02, y2 = 2.16, at = (i, r, y) => { const a = (i + .5) / n * TURN; return [sin(a) * r, y, cos(a) * r]; };
  if (grade < 2) K.lathe(0, 0, [[.021, -.1], [.019, 2.2]], POLE, { n: grade ? 3 : 6 }); else K.quad([-.03, 0, 0], [.03, 0, 0], [.03, 2.1, 0], [-.03, 2.1, 0], POLE);
  for (let i = 0; i < n; i++) {
    const c = grade < 2 && i % 2 && seed % 3 ? WHITE : colour, a = at(i, R, y0), b = at(i + 1, R, y0), d = at(i + 1, R * .5, y1), e = at(i, R * .5, y1);
    if (grade === 2) { K.tri(a, b, [0, y2, 0], c); continue; }
    if (grade) K.tri(a, b, [0, y2 - .03, 0], c); else { K.quad(a, b, d, e, c); K.tri(e, d, [0, y2, 0], c); }
    // the hem hangs down and waves a little
    const h = grade ? .15 : .13 + .05 * (i & 1), a2 = at(i, R * 1.01, y0 - h), b2 = at(i + 1, R * 1.01, y0 - h); K.quad(a2, b2, b, a, c);
    if (!grade) K.quad([a[0] * .98, y0 - .015, a[2] * .98], [0, 1.62, 0], [0, 1.64, 0], [a[0] * .98, y0 + .002, a[2] * .98], POLE);
  }
  if (!grade) { K.ball(0, y2 + .02, 0, .035, WHITE, { n: 5, m: 2 }); K.lathe(0, 0, [[.045, .55], [.045, .66]], WHITE, { n: 6 }); K.lathe(0, 0, [[.22, -.02], [.12, .06], [.03, .09]], 0xcdb691, { n: 7 }); }
}
// a lounger: the head end stands up, away from the sea, so whoever lies on it looks at the water
export const BED = { seat: .33, back: .62, lean: .62, length: 1.88 };
function bed(K, grade, colour, seed = 0) {
  const w = .31, y = BED.seat, z0 = -.32, z1 = 1.02, up = BED.back * sin(BED.lean), b = BED.back * cos(BED.lean), cloth = grade || seed % 4 ? WHITE : colour;
  K.quad([-w, y, z1], [w, y, z1], [w, y, z0], [-w, y, z0], cloth); K.quad([-w, y, z0], [w, y, z0], [w, y + up, z0 - b], [-w, y + up, z0 - b], cloth);
  if (grade === 2) return;
  for (const s of [-1, 1]) {
    if (grade) { K.quad([s * w, y - .07, z0], [s * w, y - .07, z1], [s * w, y, z1], [s * w, y, z0], FRAME); continue; }
    K.box(s * (w + .02), y - .045, (z0 + z1) / 2, .045, .05, z1 - z0, FRAME, { skip: '' }); K.tube([[s * (w + .02), y - .02, z0], [s * (w + .02), y + up + .01, z0 - b]], .022, FRAME, { n: 4 });
    for (const z of [z0 - .1, z1 - .12]) K.box(s * (w - .01), -.06, z, .05, y + .02, .05, FRAME, { skip: 'bt' });
    K.box(s * (w + .05), y + .17, z0 + .22, .055, .03, .42, FRAME, { skip: '' }); K.box(s * (w + .05), y, z0 + .4, .04, .18, .04, FRAME, { skip: 'bt' });
  }
  if (!grade) { // seams of the cloth, a bar at each end, a hired cushion or a towel on some
    for (const z of [z0 + .34, z0 + .72, z0 + 1.08]) K.box(0, y + .001, z, w * 2, .006, .02, 0xcfcdc6, { skip: 'bnsew' }); K.box(0, y - .04, z1, w * 2, .05, .04, FRAME, { skip: '' }); K.box(0, y + up - .02, z0 - b, w * 2 + .06, .045, .04, FRAME, { skip: '' });
    if (seed % 3 === 1) { const c = [0x9fc4d8, 0xe6b7a9, 0xf2e2a6][seed % 9 / 3 | 0]; K.quad([-w * .8, y + .012, z1 - .1], [w * .8, y + .012, z1 - .1], [w * .8, y + .012, z0 + .1], [-w * .8, y + .012, z0 + .1], c); }
  }
}
function mat(K, grade, colour, w = .82, d = 1.02, z = .15) {
  if (grade) { K.quad([-w, .025, z + d], [w, .025, z + d], [w, .025, z - d], [-w, .025, z - d], colour); return; }
  const n = 8; for (let i = 0; i < n; i++) { const a = -w + 2 * w * i / n, b = a + 2 * w / n; K.quad([a, .03, z + d], [b, .03, z + d], [b, .03, z - d], [a, .03, z - d], i % 2 ? colour : 0xd8d2c0); }
  for (const s of [-1, 1]) K.box(0, .026, z + s * d, 2 * w, .014, .05, 0x7e7a6c); for (const s of [-1, 1]) K.box(s * w, .026, z, .04, .014, 2 * d, 0x7e7a6c);
}
// a pop-up shelter: open to the sea, a floor inside
function tent(K, grade, colour) {
  const n = grade === 2 ? 3 : grade ? 4 : 8, w = 1.05, h = 1.18, arc = (i, z, k) => { const a = PI * i / n; return [-cos(a) * w * k, sin(a) * h * k, z]; };
  const rows = grade === 2 ? [[.85, 1], [-.75, .45]] : [[.95, 1], [.1, .98], [-.55, .74], [-.95, .3]];
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) { const [z0, k0] = rows[r], [z1, k1] = rows[r + 1]; K.quad(arc(i, z0, k0), arc(i + 1, z0, k0), arc(i + 1, z1, k1), arc(i, z1, k1), r === 1 && grade < 2 ? WHITE : colour); }
  K.quad([-w, .02, .95], [w, .02, .95], [w * .5, .02, -.9], [-w * .5, .02, -.9], 0xb9bcc0);
  if (!grade) { K.tube(Array.from({ length: 9 }, (_, i) => arc(i, .95, 1)), .012, 0x4a4d52, { n: 4 }); for (const s of [-1, 1]) K.box(s * w, 0, .95, .16, .09, .16, 0xcdb691); }
}
export function ring(K, x, y, z, colour, r = .36, n = 14, tilt = 0) {
  const p = []; for (let i = 0; i <= n; i++) { const a = i / n * TURN, u = sin(a) * r, v = cos(a) * r; p.push([x + u, y + v * sin(tilt), z + v * cos(tilt)]); }
  for (let i = 0; i < n; i += 2) K.tube(p.slice(i, i + 3), r * .3, i % 4 ? WHITE : colour, { n: 5 });
}
// what people leave beside a mat: a cool box, a bag, sandals, a ring
function litter(K, colour, seed) {
  if (seed % 2) { K.box(-.62, .03, -.55, .42, .27, .28, 0x3f7fb0); K.box(-.62, .30, -.55, .44, .05, .30, WHITE); }
  if (seed % 3) K.box(.58, .03, -.62, .34, .26, .18, [0x7c5b3e, 0x33414f, 0xb9665a][seed % 3], { top: .75 });
  for (const s of [-1, 1]) K.box(-.2 + s * .06, .0, 1.35, .09, .035, .25, seed % 2 ? 0x2b2d31 : 0xd98a62);
  if (seed % 4 === 2) ring(K, 1.1, .13, .55, colour);
}
// The lookout of the lifeguards: four legs, a deck with a rail, a ladder, a roof of canvas, a buoy and a flag
export const DECK = 2.0;
function tower(K, grade) {
  const legs = [[-.85, -.75], [.85, -.75], [-.85, .75], [.85, .75]], red = 0xc93a2c, yellow = 0xf0bf2e;
  if (grade === 2) { for (const [x, z] of legs) K.box(x, 0, z, .12, 3.9, .12, WHITE, { skip: 'bt' }); K.box(0, DECK - .12, 0, 2, .9, 1.8, red, { skip: 'bt' }); K.box(0, 3.85, 0, 2.5, .5, 2.3, yellow, { top: .2 }); return; }
  for (const [x, z] of legs) { K.tube([[x * 1.18, -.4, z * 1.18], [x, DECK, z]], .06, WHITE, { n: grade ? 4 : 6 }); K.tube([[x, DECK, z], [x, 3.9, z]], .035, WHITE, { n: 4 }); }
  K.box(0, DECK - .1, 0, 2.05, .1, 1.85, WOOD, { skip: '' });
  for (const s of [-1, 1]) K.box(s * .98, DECK + .1, 0, .04, .62, 1.75, red, { skip: '' }); K.box(0, DECK + .1, .88, 1.95, .5, .04, red, { skip: '' });
  if (grade) { K.box(0, 3.85, 0, 2.5, .5, 2.3, yellow, { top: .2 }); K.box(0, 0, -1.25, .6, DECK, .06, WHITE); return; }
  for (const [a, b] of [[0, 2], [1, 3], [0, 1]]) { const p = legs[a], q = legs[b]; K.tube([[p[0] * 1.15, .1, p[1] * 1.15], [q[0] * 1.02, DECK - .2, q[1] * 1.02]], .025, WHITE, { n: 4 }); }
  for (let i = 0; i < 9; i++) K.box((i - 4) * .22, DECK, 0, .2, .02, 1.85, i % 2 ? WOOD : 0xa88b64, { skip: 'b' });
  const roof = [[-1.25, 3.85, -1.15], [1.25, 3.85, -1.15], [1.25, 3.85, 1.15], [-1.25, 3.85, 1.15]], top = [0, 4.45, 0];
  for (let i = 0; i < 4; i++) { const a = roof[i], b = roof[(i + 1) % 4], m = [(a[0] + b[0]) / 2, 3.85, (a[2] + b[2]) / 2]; K.tri(b, m, top, i % 2 ? red : yellow); K.tri(m, a, top, yellow); K.quad([b[0], 3.66, b[2]], [a[0], 3.66, a[2]], a, b, i % 2 ? yellow : red); }
  for (const s of [-1, 1]) K.tube([[s * .27, -.1, -1.75], [s * .27, DECK + .85, -.82]], .025, WHITE, { n: 5 }); for (let i = 1; i < 8; i++) K.box(0, i * .265 - .03, -1.72 + i * .112, .54, .03, .07, WOOD, { skip: '' });
  // the seat, the life buoy on the rail, the rescue board against a leg, the flag
  K.box(0, DECK + .02, -.12, .5, .42, .45, WHITE); K.box(0, DECK + .44, -.34, .5, .5, .05, WHITE, { skip: '' });
  K.at(0, DECK + .36, .93, 0, () => ring(K, 0, 0, 0, 0xe2572b, .29, 12, PI / 2)); K.at(1.22, .1, .2, 0, () => board(K, 0xf0bf2e, 2.6, true));
  K.tube([[.95, 3.6, .82], [.95, 5.5, .82]], .022, POLE, { n: 5 }); K.quad([.95, 4.85, .82], [1.35, 4.8, .86], [1.75, 4.84, .8], [1.75, 5.4, .8], yellow); K.tri([.95, 4.85, .82], [1.75, 5.4, .8], [.95, 5.42, .82], red);
}
// a surfboard or a rescue board. up: leaning on its tail, else flat on y 0 with its nose at +z
export function board(K, colour, length = 2.4, up = false, seg = 6) {
  const w = t => .29 * Math.pow(Math.max(0, sin(PI * Math.min(1, .06 + t * .93))), .55), rock = t => .10 * Math.pow(Math.abs(t - .45) * 1.8, 2.4), P = (t, s, h) => up ? [h + t * -.28, t * length, s * w(t)] : [s * w(t), rock(t) + h, (t - .5) * length];
  for (let i = 0; i < seg; i++) { const a = i / seg, b = (i + 1) / seg; for (const s of [-1, 1]) { const c = i === 0 || i === seg - 1 ? colour : WHITE; K.quad(P(a, 0, .035), P(a, s, .0), P(b, s, .0), P(b, 0, .035), c); K.quad(P(a, 0, -.035), P(a, s, .0), P(b, s, .0), P(b, 0, -.035), WHITE); } }
}
// a float of the rope round the bathing water, and what is stacked when the hire is closed
function buoy(K, grade, colour) { if (grade === 2) { K.box(0, -.05, 0, .3, .22, .3, colour, { top: .6 }); return; } K.ball(0, .05, 0, .17, colour, { n: grade ? 5 : 8, m: grade ? 2 : 4, sy: .8 }); }
function stack(K, grade, colour) { for (let i = 0; i < (grade ? 1 : 7); i++) K.box(0, i * .12, 0, .68, grade ? .84 : .1, 1.85, i % 2 ? WHITE : FRAME, { skip: '' }); K.at(1.0, 0, 0, 0, () => { for (let i = 0; i < (grade ? 1 : 5); i++) K.box(i * .16, .02, 0, grade ? .8 : .13, .14, 2.1, i % 2 ? WHITE : colour, { skip: '' }); K.box(.3, .15, 0, 1.0, .08, 1.6, 0x3b6a8c, { skip: '', top: .9 }); }); }

// a low wooden platform to sit on, under its parasol
function platform(K, grade, seed) {
  if (grade === 2) { K.box(0, 0, .2, 2, .36, 1.9, WOOD, { skip: 'b' }); return; }
  if (grade) { K.box(0, .28, .2, 2, .08, 1.9, WOOD, { skip: '' }); for (const s of [-1, 1]) K.box(s * .9, 0, .2, .08, .28, 1.8, 0x8d7450); return; }
  for (let i = 0; i < 10; i++) K.box(-.9 + i * .2, .3, .2, .185, .035, 1.9, [WOOD, 0xad9069, 0xc0a47c][(i * 5 + seed) % 3], { skip: '' });
  for (const s of [-1, 1]) K.box(0, .2, .2 + s * .85, 2, .1, .06, 0x8d7450, { skip: '' }); for (const x of [-.92, .92]) for (const z of [-.7, 1.1]) K.box(x, -.08, z, .09, .38, .09, 0x8d7450, { skip: 'bt' });
  for (const s of [-1, 1]) K.box(s * .15 - .3, 0, 1.5, .09, .035, .25, seed % 2 ? 0x2b2d31 : 0xd98a62);
}
const MATS = [0x8fa9b8, 0xc9a26b, 0xa9b7a0, 0xb98a86];
const UNIT = {
  // a parasol between two loungers, a parasol over a mat, a shelter of one's own
  bed(K, g, c, s) { parasol(K, g, c, s); for (const x of [-.72, .72]) K.at(x, 0, .1, 0, () => bed(K, g, c, s + (x > 0 ? 1 : 0))); if (!g) { K.box(0, .3, .28, .36, .03, .36, FRAME, { skip: '' }); K.box(0, 0, .28, .05, .3, .05, FRAME); } },
  mat(K, g, c, s) { parasol(K, g, c, s); mat(K, g, MATS[s % 4]); if (!g) litter(K, c, s); },
  platform(K, g, c, s) { platform(K, g, s); K.at(-.8, 0, -.95, 0, () => parasol(K, g, c, s)); },
  tent(K, g, c, s) { tent(K, g, c); if (!g) K.at(0, 0, .3, 0, () => litter(K, c, s)); },
  tower: (K, g) => tower(K, g), buoy, stack,
};
const made = new Map();
/** A model as flat lists, made once: { P, N, C, I }. seed 0 to 11 varies what lies about */
export function piece(kind, grade, colour = 0xffffff, seed = 0) {
  const key = `${kind} ${grade} ${colour} ${grade < 2 ? seed : 0}`; let m = made.get(key);
  if (!m) { const K = shapes(0, 0); UNIT[kind](K, grade, colour, seed); const L = K.lists.far; made.set(key, m = { P: Float32Array.from(L.P), N: Float32Array.from(L.N), C: Float32Array.from(L.C), I: Uint32Array.from(L.I), tris: L.I.length / 3 }); }
  return m;
}
export const KINDS = Object.keys(UNIT);
export const forget = () => made.clear();
