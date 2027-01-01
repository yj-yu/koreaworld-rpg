// Yeongdo Bridge. The game already draws the road deck with a grey box girder and three pairs of columns, so this
// adds what it lacks: red side girders, footways, concrete piers round those columns, two lattice gantries, the edge
// beams and root plates of the lifting leaf, its painted gulls and the control house.
import { ribbon, lathe } from '../leveled-kit.mjs';
import { oneDraw, bar3, fan, box } from './parts.mjs';

const RED = 0xaa352c, RED2 = 0x8f2c26, EDGE = 0xd4532f, CONC = 0x9d9b92, CONC2 = 0x87857c, WALK = 0xaaa79e, IRON = 0x34383b;
const L0 = Math.hypot(51, 180), ux = 51 / L0, uz = 180 / L0;
export const A0 = 80; // station of the model origin
/** Station a along the game's road line, height y above the sea, o metres to the east of the line. */
export const T = (a, y, o) => { const s = a - A0, q = o + .25; return [s * ux + q * uz, y, s * uz - q * ux]; };
// Height of the road surface drawn by the game, station and metres.
const DECK = [[0, 2.71], [12.6, 3.31], [24, 3.9], [35.4, 3.96], [48, 4.52], [59, 5.15], [71, 5.77], [82.5, 6.29], [94, 6.59], [105, 6.6], [116.5, 6.31], [128, 5.78], [139.5, 5.12], [151, 4.42], [162.5, 3.76], [174, 3.16], [187, 2.71]];
export const deck = a => {
  if (a <= 0 || a >= 187) return 2.71;
  const i = DECK.findIndex(d => d[0] > a), [a0, y0] = DECK[i - 1], [a1, y1] = DECK[i];
  return y0 + (y1 - y0) * (a - a0) / (a1 - a0);
};
export const PIERS = [33, 49, 65.5, 82, 98, 114, 130.5, 146, 162];
const END = 186, OUT = 12.4, SIDES = [-1, 1];

function lattice(b, d, foot, top, w0, w1, y0, y1, n, hex) {
  // Four legs from a wide foot to a narrow top, with one diagonal and one ring on every face.
  const at = (t, i, j) => { const w = w0.map((v, k) => v + (w1[k] - v) * t); return T(foot[0] + (top[0] - foot[0]) * t + i * w[0] / 2, y0 + (y1 - y0) * t, foot[1] + (top[1] - foot[1]) * t + j * w[1] / 2); };
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const q of c) bar3(b, at(0, ...q), at(1, ...q), .1, hex);
  for (let k = 0; k < n; k++) for (let f = 0; f < 4; f++) {
    const p = c[f], q = c[(f + 1) % 4], t0 = k / n, t1 = (k + 1) / n;
    ribbon(b, [at(t0, ...(k % 2 ? p : q)), at(t1, ...(k % 2 ? q : p))], .13, hex);
    ribbon(k % 2 ? b : d, [at(t1, ...p), at(t1, ...q)], .12, hex);
    ribbon(d, [at(t0, ...(k % 2 ? q : p)), at(t1, ...(k % 2 ? p : q))], .1, hex);
  }
}

function gantry({ b, d }, a, y, foot, reach, base) {
  const beam = y + 5, top = y + 9.1;
  for (const s of SIDES) {
    lattice(b, d, [a + .7, s * (reach + .25)], [a, s * reach], [2.7, 1.5], [1, .9], base, top, 6, RED);
    // Horn: an arm that rises inwards over the road and a slender leg down to the beam.
    const tip = [a, y + 11.6, s * (reach - 5)], land = [a, beam + 1.05, s * (reach - 4.3)];
    for (const k of [-.42, .42]) {
      bar3(b, T(a + k, top, s * (reach - .4)), T(a + k * .5, tip[1] - .75, s * (reach - 4.6)), .07, RED);
      bar3(b, T(a + k, top + .75, s * (reach + .3)), T(a + k * .4, tip[1], tip[2]), .08, RED);
      bar3(b, T(a + k, top, s * (reach + .4)), T(a + k, top + .75, s * (reach + .3)), .08, RED);
      bar3(b, T(a + k * .4, tip[1], tip[2]), T(a + k * .7, land[1], land[2]), .07, RED);
      bar3(b, T(a + k * .5, tip[1] - .75, s * (reach - 4.6)), T(a + k * .7, land[1], land[2] + s * .35), .05, RED);
      for (let i = 0; i < 4; i++) {
        const lo = i / 4, hi = (i + .5) / 4, mix = (p, q, t) => p + (q - p) * t;
        const under = t => T(a + k * mix(1, .5, t), mix(top, tip[1] - .75, t), s * mix(reach - .4, reach - 4.6, t));
        const over = t => T(a + k * mix(1, .4, t), mix(top + .75, tip[1], t), s * mix(reach + .3, reach - 5, t));
        ribbon(d, [under(lo), over(hi)], .09, RED); ribbon(d, [over(hi), under(lo + .25)], .09, RED);
      }
    }
    if (foot) { // bracket off the pier that carries the tower
      box(b, T, a - 1.1, a + 2.3, base - .3, base, Math.min(s * 12.2, s * 15.4), Math.max(s * 12.2, s * 15.4), RED2, 'tblrio');
      for (const k of [-.9, 2]) bar3(b, T(a + k, base - .3, s * 15.2), T(a + k, base - 1.9, s * 12), .16, RED2);
    }
    ribbon(d, [T(a + 1.9, base, s * (reach + 1)), T(a + .8, top - 1, s * (reach + .6))], .4, RED2, { across: [ux, 0, uz] });
  }
  const n = 14, o = i => -reach + .4 + (2 * reach - .8) * i / n, q = (h, k, i) => T(a + k, beam + h, o(i));
  for (const h of [0, 1]) for (const k of [-.45, .45]) bar3(b, q(h, k, 0), q(h, k, n), .08, RED);
  for (let i = 0; i < n; i++) {
    for (const k of [-.45, .45]) {
      ribbon(b, [q(i % 2, k, i), q(1 - i % 2, k, i + 1)], .12, RED);
      ribbon(d, [q(1 - i % 2, k, i), q(i % 2, k, i + 1)], .1, RED); ribbon(d, [q(0, k, i), q(1, k, i)], .12, RED, { across: [uz, 0, -ux] });
    }
    for (const h of [0, 1]) ribbon(h ? d : b, [q(h, i % 2 ? -.45 : .45, i), q(h, i % 2 ? .45 : -.45, i + 1)], .12, RED, { across: [ux, 0, uz] });
  }
  for (const [r, hex, e] of [[.62, 0xb4262a, .56], [.44, 0xe2e0da, .59]]) for (const s of SIDES) // blank clearance disc
    fan(d, [...Array(12)].map((_, i) => T(a + s * e, beam + .5 + r * Math.sin(i * Math.PI / 6), 5 + r * Math.cos(i * Math.PI / 6))), hex, [ux * s, 0, uz * s]);
}

function pier({ b, d }, a, main) {
  const y = deck(a), w = main ? 2.6 : 1.35, top = y - 1.62, low = Math.min(top - 1.15, main ? y - 3.6 : y - 3.05), cols = [-10.9, -4.1, 4.1, 10.9], r = main ? 1.6 : 1.3;
  // Beam with rounded ends and an arched underside between the columns.
  const line = [[-10.9, low]];
  for (let i = 0; i < 3; i++) for (const [f, h] of [[.24, 0], [.5, .75], [.76, 0], [1, 0]]) line.push([cols[i] + (cols[i + 1] - cols[i]) * f, low + h]);
  for (const s of SIDES) {
    const n = [ux * s, 0, uz * s];
    for (let i = 0; i + 1 < line.length; i++) b.pushQuad(0, T(a + s * w, line[i][1], line[i][0]), T(a + s * w, top, line[i][0]), T(a + s * w, top, line[i + 1][0]), T(a + s * w, line[i + 1][1], line[i + 1][0]), CONC, n);
  }
  for (let i = 0; i + 1 < line.length; i++) d.pushQuad(0, T(a - w, line[i][1], line[i][0]), T(a + w, line[i][1], line[i][0]), T(a + w, line[i + 1][1], line[i + 1][0]), T(a - w, line[i + 1][1], line[i + 1][0]), CONC2, [0, -1, 0]);
  for (const s of SIDES) {
    const rim = [...Array(5)].map((_, i) => { const t = -Math.PI / 2 + Math.PI * i / 4; return [a + w * Math.sin(t), s * (10.9 + (main ? 1.9 : 1.4) * Math.cos(t))]; });
    for (let i = 0; i < 4; i++) { const [p, q] = [rim[i], rim[i + 1]], m = [(p[0] + q[0]) / 2 - a, (p[1] + q[1]) / 2 - s * 10.9], l = Math.hypot(...m); b.pushQuad(0, T(p[0], low, p[1]), T(p[0], top, p[1]), T(q[0], top, q[1]), T(q[0], low, q[1]), CONC, [(m[0] * ux + m[1] * uz) / l, 0, (m[0] * uz - m[1] * ux) / l]); }
    fan(b, rim.map(([i, j]) => T(i, top, j)), CONC, [0, 1, 0]);
    for (const m of SIDES) b.pushQuad(0, T(a + m * w, top, s * 10.9), T(a + m * w * .1, top, s * 10.9), T(a + m * w * .1, top, s * 8), T(a + m * w, top, s * 8), CONC, [0, 1, 0]);
    if (low > .9) box(d, T, a - .9, a + .9, .35, 1.1, Math.min(s * 12.15, s * 12.45), Math.max(s * 12.15, s * 12.45), 0x26282a); // rubber fender
  }
  for (const o of cols) { const [x, , z] = T(a, 0, o); lathe(b, x, z, [[r, -2.4], [r, low + .02]], CONC, { sides: 6 }); if (Math.abs(o) > 9) lathe(d, x, z, [[r + .35, -2.4], [r + .35, .3], [r, .5]], CONC2, { sides: 6 }); }
}

export function build() {
  const L = oneDraw(1934), { b, d } = L;
  const steps = []; for (let a = 17; a < END; a += 169 / 28) steps.push(a); steps.push(END);
  // Depth of the red side girder: a curved haunch at every pier.
  const depth = a => { const g = Math.min(...[17, ...PIERS, 186].map(p => Math.abs(p - a))); return .95 + 1.05 * Math.max(0, 1 - g / 8) ** 2; };
  for (const s of SIDES) {
    const n = [uz * s, 0, -ux * s], q = (a, y, o) => T(a, y, s * o);
    for (let i = 0; i + 1 < steps.length; i++) {
      const [p, r] = [steps[i], steps[i + 1]], y0 = deck(p) + .14, y1 = deck(r) + .14, l0 = y0 - .3 - depth(p), l1 = y1 - .3 - depth(r);
      b.pushQuad(0, q(p, y0, 8.85), q(p, y0, OUT), q(r, y1, OUT), q(r, y1, 8.85), WALK, [0, 1, 0]);
      b.pushQuad(0, q(p, y0 - .4, 8.85), q(p, y0, 8.85), q(r, y1, 8.85), q(r, y1 - .4, 8.85), 0x8d8b84, [-n[0], 0, -n[2]]);
      b.pushQuad(0, q(p, y0 - .3, OUT), q(p, y0, OUT), q(r, y1, OUT), q(r, y1 - .3, OUT), 0x8d8b84, n);
      b.pushQuad(0, q(p, y0 - .3, 10.6), q(p, y0 - .3, OUT), q(r, y1 - .3, OUT), q(r, y1 - .3, 10.6), RED2, [0, -1, 0]);
      b.pushQuad(0, q(p, l0, 10.7), q(p, y0 - .3, 10.7), q(r, y1 - .3, 10.7), q(r, l1, 10.7), RED, n);
      b.pushQuad(0, q(p, l0, 9.6), q(p, l0, 11), q(r, l1, 11), q(r, l1, 9.6), RED2, [0, -1, 0]);
      d.pushQuad(0, q(p, l0, 11), q(p, l0 + .1, 11), q(r, l1 + .1, 11), q(r, l1, 11), RED, n);
      // Bracket under the footway and stiffener on the web.
      fan(d, [q(p, y0 - .3, OUT - .1), q(p, y0 - .3, 10.7), q(p, y0 - 1.05, 10.7)], RED, [ux, 0, uz]);
      d.pushQuad(0, q(p, l0, 10.72), q(p, y0 - .3, 10.72), q(p, y0 - .3, 10.95), q(p, l0, 10.95), RED2, [ux, 0, uz]);
    }
    // Lifting leaf: orange edge beam beside the traffic lanes and a braced red girder below.
    const leaf = [-10.5, -5, 0, 6, 12, 17];
    for (let i = 0; i + 1 < leaf.length; i++) {
      const [p, r] = [leaf[i], leaf[i + 1]], y0 = deck(p), y1 = deck(r);
      for (const [o0, o1, h0, h1, m] of [[9.15, 9.15, 0, .6, [-n[0], 0, -n[2]]], [9.75, 9.75, 0, .6, n], [9.15, 9.75, .6, .6, [0, 1, 0]]])
        b.pushQuad(0, q(p, y0 + h0, o0), q(p, y0 + h1, o1), q(r, y1 + h1, o1), q(r, y1 + h0, o0), EDGE, m);
      if (p < 0) continue;
      b.pushQuad(0, q(p, y0 + .14, 9.7), q(p, y0 + .14, OUT), q(r, y1 + .14, OUT), q(r, y1 + .14, 9.7), WALK, [0, 1, 0]);
      b.pushQuad(0, q(p, y0 - .45, OUT), q(p, y0 + .14, OUT), q(r, y1 + .14, OUT), q(r, y1 - .45, OUT), RED, n);
      b.pushQuad(0, q(p, y0 - .45, 9.6), q(p, y0 - .45, OUT), q(r, y1 - .45, OUT), q(r, y1 - .45, 9.6), RED2, [0, -1, 0]);
      b.pushQuad(0, q(p, y0 - 2.1, 10.3), q(p, y0 - .45, 10.3), q(r, y1 - .45, 10.3), q(r, y1 - 2.1, 10.3), 0x5a2723, n);
      b.pushQuad(0, q(p, y0 - 2.25, 10.8), q(p, y0 - 1.95, 10.8), q(r, y1 - 1.95, 10.8), q(r, y1 - 2.25, 10.8), RED, n);
      ribbon(b, [q(p, y0 - 2, 10.8), q((p + r) / 2, (y0 + y1) / 2 - .5, 10.8), q(r, y1 - 2, 10.8)], .24, RED);
      ribbon(b, [q(r, y1 - 2.1, 10.8), q(r, y1 - .45, 10.8)], .26, RED, { across: [ux, 0, uz] });
    }
    // Root plate, high beside the hinge and curved towards the bank.
    const plate = [[-10.5, 0], [-10.5, .6], [-14.6, 2.55], [-15.8, 2.5], [-17.2, 1.9], [-18.3, .9], [-18.8, 0]];
    for (const [o, m] of [[9.1, -1], [9.7, 1]]) fan(b, plate.map(([a, y]) => q(a, 2.71 + y, o)), 0xc4452c, [n[0] * m, 0, n[2] * m]);
    for (let i = 1; i + 1 < plate.length; i++) { const [p, r] = [plate[i], plate[i + 1]], up = [-(r[1] - p[1]) * ux * -1, Math.abs(r[0] - p[0]), (r[1] - p[1]) * uz], l = Math.hypot(...up); b.pushQuad(0, q(p[0], 2.71 + p[1], 8.98), q(p[0], 2.71 + p[1], 9.82), q(r[0], 2.71 + r[1], 9.82), q(r[0], 2.71 + r[1], 8.98), EDGE, up.map(v => v / l)); }
    for (let k = 0; k < 3; k++) ribbon(d, [q(-12.6 - k * 1.7, 2.75, 9.07), q(-12.6 - k * 1.7, 4.2 + (k > 0 ? .7 : 0), 9.07)], .16, EDGE, { across: [ux, 0, uz] });
    // Railing, lamps.
    const posts = []; for (let a = -14; a < END; a += 2.5) posts.push(a); posts.push(END);
    const g = a => deck(a) + .14, O = OUT - .12;
    for (const [h, t, to] of [[1.22, .09, b], [1.0, .05, d], [.12, .07, d]]) for (let i = 0; i + 1 < posts.length; i += 4) { const e = Math.min(i + 4, posts.length - 1); ribbon(to, [q(posts[i], g(posts[i]) + h, O), q(posts[e], g(posts[e]) + h, O)], t, IRON); }
    posts.forEach((a, i) => {
      if (i % 2 === 0) ribbon(i % 4 ? d : b, [q(a, g(a), O), q(a, g(a) + 1.25, O)], .11, IRON, { across: [ux, 0, uz] });
      if (i + 1 < posts.length) for (let k = 0; k < 3; k++) { const v = a + (posts[i + 1] - a) * (k + .5) / 3; ribbon(d, [q(v, g(v) + .12, O), q(v, g(v) + 1, O)], .05, IRON, { across: [ux, 0, uz] }); }
    });
    for (let a = -8 + (s > 0 ? 9 : 0); a < END; a += 19.5) {
      const y = g(a); bar3(b, q(a, y, O - .15), q(a, y + 5.2, O - .15), .075, IRON);
      box(b, (i, j, k) => q(a + i, y + j, O - .15 + k), -.17, .17, 5.15, 5.75, -.17, .17, 0xd9d4c4, 'io'); box(d, (i, j, k) => q(a + i, y + j, O - .15 + k), -.24, .24, 5.75, 5.86, -.24, .24, IRON, 'tlrio'); box(d, (i, j, k) => q(a + i, y + j, O - .15 + k), -.17, .17, 5.15, 5.75, -.17, .17, 0xd9d4c4, 'lr');
    }
    // Service cabin on the landing pier.
    const y = deck(19) - 2.5; box(b, T, 18, 20.4, y, y + 1, Math.min(s * 12.6, s * 14.4), Math.max(s * 12.6, s * 14.4), 0x7f99a8, 'tblrio');
    bar3(b, q(19.2, y, 14.1), q(19.2, y - 1.3, 12.4), .13, 0x59656c);
    box(d, T, 18, 20.4, y + 1.95, y + 2.02, Math.min(s * 14.3, s * 14.4), Math.max(s * 14.3, s * 14.4), 0xb9bcbc); for (const k of [18.1, 20.3]) ribbon(d, [q(k, y + 1, 14.35), q(k, y + 2, 14.35)], .06, 0xb9bcbc, { across: [ux, 0, uz] });
  }
  for (const a of PIERS) pier(L, a, false);
  pier(L, 18.4, true);
  gantry(L, 37.5, deck(37.5), true, 13.9, deck(37.5) - 2.9);
  gantry(L, -25.6, 2.75, false, 13.2, 2.6);
  // Gulls painted on the leaf, places read from the aerial view: station, offset, span, turn.
  for (const [a, o, w, r] of [[-7, 3.4, 7, .1], [-3, 2.2, 5.4, -.1], [.6, -3.6, 3.6, .3], [1.6, 2.6, 4.4, -.1], [4.6, -3.4, 3.2, .4], [6.4, .9, 4, -.1], [10.2, -.4, 3, 0], [12.6, -3, 3.4, .4]]) {
    const p = (u, v) => { const i = a + (v * Math.cos(r) + u * Math.sin(r)) * w, j = o + (u * Math.cos(r) - v * Math.sin(r)) * w; return T(i, deck(i) + .035, j); };
    for (const s of SIDES) { fan(d, [p(0, .02), p(s * .2, -.16), p(s * .26, -.02), p(0, .2)], 0xc9c8c2, [0, 1, 0]); fan(d, [p(s * .2, -.16), p(s * .55, .1), p(s * .26, -.02)], 0xc9c8c2, [0, 1, 0]); }
  }
  // Control house on the city bank.
  const H = (a, y, o) => T(a - 18, y, o + 15.5);
  box(b, H, -3.4, 3.4, -2, 3, -2.4, 2.4, 0xc9c7bf, 'lrio'); box(b, H, -3.5, 3.5, 3, 6.3, -2.5, 2.5, 0x8a5646, 'lrio');
  box(b, H, -3.8, 3.8, 6.3, 6.75, -2.8, 2.8, 0xd6d4cd, 'tblrio'); box(b, H, -.8, .8, 6.75, 7.3, -.6, .6, 0xa9adac, 'tlrio');
  for (const [f, w, n] of [[3.52, 2.5, [ux, 0, uz]], [-3.52, 2.5, [-ux, 0, -uz]]]) for (const o of [-1.2, 1.2]) for (const [t, m, h, e] of [[b, .75, 0xd8d6cf, 0], [b, .62, 0x39505c, .02]]) t.pushQuad(0, H(f + Math.sign(f) * e, 5.05 - m, o - m), H(f + Math.sign(f) * e, 5.05 + m, o - m), H(f + Math.sign(f) * e, 5.05 + m, o + m), H(f + Math.sign(f) * e, 5.05 - m, o + m), h, n);
  for (const f of SIDES) for (const a of [-2, 0, 2]) for (const [m, h, e] of [[.72, 0xd8d6cf, 0], [.6, 0x39505c, .02]]) b.pushQuad(0, H(a - m, 5.05 - m, f * (2.52 + e)), H(a - m, 5.05 + m, f * (2.52 + e)), H(a + m, 5.05 + m, f * (2.52 + e)), H(a + m, 5.05 - m, f * (2.52 + e)), h, [uz * f, 0, -ux * f]);
  return L;
}
