// Raised riverside pavilion with a leaning bracket balustrade, matched to front photographs.
// Colours and parts are options, since each real one is painted in its own way.
// Local frame: x along the front, z toward the front, y up.
import { addBox, addPolyFrustum, addStrut, tube, mulberry32 } from '../leveled-kit.mjs';
import { C, giwaRoof, strip, outEdges, tone, bay } from './timber.mjs';

/** Bracket balustrade: red sill, panels with cut openings, leaning brackets, round handrail outside. */
export function rail(L, p, q, y, out, { sill, panel, bracket, hand, hole = 0x2a2724, gap = .72, h = .84, lean = .16, fascia = .3 }) {
  const { b, d } = L, len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / gap)), ux = (q[0] - p[0]) / len, uz = (q[1] - p[1]) / len;
  const at = (s, v, o = 0) => [p[0] + ux * s + out[0] * o, y + v, p[1] + uz * s + out[1] * o], nr = [out[0], 0, out[1]], P = h * .56;
  const face = (k, s0, s1, v0, v1, o, hex, m = nr) => k.pushQuad(0, at(s0, v0, o), at(s0, v1, o), at(s1, v1, o), at(s1, v0, o), hex, m);
  // Floor edge beam, sill, panel and top strip, seen from both sides.
  face(b, 0, len, -fascia, .1, .05, sill); b.pushQuad(0, at(0, -fascia, .05), at(len, -fascia, .05), at(len, -fascia, -.1), at(0, -fascia, -.1), tone(sill, .7), [0, -1, 0]);
  face(b, 0, len, .1, P, .02, panel); face(b, 0, len, 0, P, -.03, tone(panel, .8), nr.map(v => -v));
  face(b, 0, len, P, P + .07, .05, sill); b.pushQuad(0, at(0, P + .07, .05), at(len, P + .07, .05), at(len, P + .07, -.05), at(0, P + .07, -.05), sill, [0, 1, 0]);
  tube(b, [at(-.12, h, lean), at(len + .12, h, lean)], .045, hand, { sides: 5 });
  for (let k = 0; k <= n; k++) {
    const s = Math.min(len - .05, Math.max(.05, len * k / n)), w = .055;
    // Bracket: a flat board on edge that swells out at the foot and leans to the handrail.
    const g = k % 2 && gap < .6 ? d : b, prof = [[-fascia * .8, .07], [.12, .13], [P * .8, .07], [h - .03, lean + .05]];
    for (let i = 0; i < 3; i++) { const [v0, o0] = prof[i], [v1, o1] = prof[i + 1];
      g.pushQuad(0, at(s - w, v0, o0), at(s + w, v0, o0), at(s + w, v1, o1), at(s - w, v1, o1), bracket, nr);
      for (const m of [-1, 1]) (i ? g : d).pushQuad(0, at(s + m * w, v0, 0), at(s + m * w, v0, o0), at(s + m * w, v1, o1), at(s + m * w, v1, i === 2 ? lean - .05 : 0), tone(bracket, .85), [ux * m, 0, uz * m]); }
    if (k < n && hole !== null) { const c = len * (k + .5) / n, a = Math.min(.17, len / n * .27), m = (.1 + P) / 2; // eight-sided opening
      const o = (u, v) => at(c + u * a, m + v * .085, .028); d.pushQuad(0, o(-1, 0), o(-.5, 1), o(.5, 1), o(1, 0), hole, nr); d.pushQuad(0, o(-1, 0), o(1, 0), o(.5, -1), o(-.5, -1), hole, nr); }
  }
}

/**
 * pal: post, low (posts under the floor), beam, fill, block, plate, spot (three small paint marks),
 * soffit, rafter, tip, gable, tile, rib, ridge, rail: options of rail().
 * boards: dark upright plaques on the front columns. props: null or { stone } corner props.
 */
export function pavilion(L, { xs, zs, F, T, foot, pal, floor = 0x8d8272, over = .75, eave = 1.7, rise = 2.5, lowR = .2, postR = .17, stone = .22, deep = .5, gates = [], room = null, boards = false, props = null, board = 1, roof = {}, inner = true }) {
  const { b, d } = L, X = xs.at(-1), Z = zs.at(-1), dark = tone(pal.beam, .6);
  for (const x of xs) for (const z of zs) {
    const g = foot(x, z), k = g + stone;
    if (stone) addPolyFrustum(b, { cx: x, cz: z, y0: g - deep, y1: k, r0: lowR * 1.9, r1: lowR * 1.5, sides: 7, hex: tone(C.granite, .92 + ((x * 7 + z * 13) % 3) * .04) });
    addPolyFrustum(b, { cx: x, cz: z, y0: k - (stone ? 0 : .5), y1: F - .2, r0: lowR * 1.05, r1: lowR * .94, sides: 9, hex: pal.low ?? pal.post, capTop: false });
    if (Math.abs(z) === Z || Math.abs(x) === X || inner) addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: T + .3, r0: postR, r1: postR * .93, sides: 9, hex: pal.post, capTop: false });
  }
  const x1 = X + over, z1 = Z + over;
  for (const z of zs) addBox(b, -x1 + .05, x1 - .05, F - .46, F - .14, z - .12, z + .12, pal.frame ?? pal.post, 0, { bottom: true });
  for (const x of xs) addBox(b, x - .11, x + .11, F - .42, F - .14, -z1 + .05, z1 - .05, pal.frame ?? pal.post, 0, { bottom: true });
  addBox(b, -x1, x1, F - .14, F, -z1, z1, floor, 0, { bottom: true });
  for (let i = 1, n = Math.round(2 * x1 / .42); i < n; i++) { const x = -x1 + 2 * x1 * i / n; d.pushQuad(0, [x - .012, F + .004, -z1], [x - .012, F + .004, z1], [x + .012, F + .004, z1], [x + .012, F + .004, -z1], tone(floor, .62)); }
  // Balustrade with openings. gates: [side, from, to] with side 0 front, 1 right, 2 rear, 3 left.
  [[[-x1, z1], [x1, z1], [0, 1]], [[x1, z1], [x1, -z1], [1, 0]], [[x1, -z1], [-x1, -z1], [0, -1]], [[-x1, -z1], [-x1, z1], [-1, 0]]].forEach(([p, q, o], s) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), P = t => [p[0] + (q[0] - p[0]) * t / len, p[1] + (q[1] - p[1]) * t / len], cut = gates.filter(g => g[0] === s).sort((a, c) => a[1] - c[1]);
    let t = 0; for (const [, a, c] of cut) { if (a - t > .2) rail(L, P(t), P(a), F, o, pal.rail); t = c; } if (len - t > .2) rail(L, P(t), P(len), F, o, pal.rail);
  });
  // Lintel, painted ends, flower blocks and wing brackets.
  outEdges(-X, X, -Z, Z).forEach((e, i) => {
    const cut = i % 2 ? zs.map(z => z + Z) : xs.map(x => x + X);
    e.bar(b, -.3, e.len + .3, T - .08, T + .26, -.11, .11, pal.beam); e.quad(b, 0, e.len, T - .08, T + .26, -.11, dark);
    e.quad(b, 0, e.len, T + .26, T + .66, 0, pal.fill); e.quad(b, 0, e.len, T + .26, T + .66, -.02, tone(pal.fill, .8));
    e.bar(b, -.4, e.len + .4, T + .66, T + .86, -.12, .13, pal.plate);
    for (let k = 0; k + 1 < cut.length; k++) {
      const a = cut[k], w = cut[k + 1] - a, m = Math.max(2, Math.round(w / .95));
      for (let t = 1; t < m; t++) { const c = a + w * t / m; e.bar(b, c - .17, c + .17, T + .26, T + .66, 0, .1, pal.block); if (pal.spot) { e.quad(d, c - .09, c + .09, T + .37, T + .55, .11, pal.spot[0]); e.quad(d, c - .045, c + .045, T + .41, T + .51, .12, pal.spot[2]); } }
      if (pal.spot) { for (const [s, q] of [[a + .16, 1], [a + w - .16, -1]]) [.16, .1, .07, .1].reduce((o, v, j) => { e.quad(d, Math.min(s + q * o, s + q * (o + v)), Math.max(s + q * o, s + q * (o + v)), T - .05, T + .23, .125, pal.spot[j % 3]); return o + v + .015; }, 0);
        const c = a + w / 2; e.quad(d, c - w * .2, c + w * .2, T + .02, T + .16, .122, pal.spot[1]); }
    }
    // Two stacked arms on each column, the upper one longer, with a pale painted nose.
    cut.forEach(s => { e.bar(b, s - .08, s + .08, T - .02, T + .28, .11, .5, pal.block); e.bar(b, s - .085, s + .085, T + .28, T + .62, 0, .72, pal.beam); if (pal.spot) { e.quad(d, s - .06, s + .06, T + .02, T + .24, .505, pal.spot[0]); e.quad(d, s - .06, s + .06, T + .32, T + .58, .725, pal.spot[2]); }
      e.bar(d, s - .32, s + .32, T + .3, T + .44, .02, .2, pal.block); });
  });
  for (const x of xs.slice(1, -1)) addBox(b, x - .14, x + .14, T + .28, T + .62, -Z, Z, pal.beam, 0, { bottom: true });
  addBox(b, -X, X, T + .28, T + .56, -.12, .12, pal.beam, 0, { bottom: true });
  b.pushQuad(0, [-X, T + .85, -Z], [X, T + .85, -Z], [X, T + .85, Z], [-X, T + .85, Z], tone(pal.soffit, .8), [0, -1, 0]);
  if (room) outEdges(...room.box).forEach((e, k) => { const type = room.sides[k]; bay(L, e, .12, e.len - .12, F, T + .28, type, { wood: room.wood, paper: room.paper ?? 0xb9ad92, leaves: 2, bars: 6 }); if (type !== 'open') e.quad(b, .12, e.len - .12, F, T + .28, -.09, tone(room.wood, .75)); });
  const r = giwaRoof(L, { X: X + eave, Z: Z + eave, y: T + .68, h: rise, g: .55, lift: .7, ridgeLift: .25, wx: X, wz: Z, nu: 10, gap: .42, ribW: .085, vo: .32, rafters: .42, rafterR: .065, fly: .36, ridgeH: .4, ridgeW: .3, ornament: .3, flat: true,
    soffit: pal.soffit, rafter: pal.rafter, tip: pal.tip, eave: pal.eave, gable: pal.gable, tile: pal.tile ?? 0x4d5155, rib: pal.rib ?? 0x63676b, ridge: pal.ridge ?? 0x3b3f43, tileEnd: pal.tileEnd, ...roof });
  if (props) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (X + eave - .45), z = sz * (Z + eave - .45), g = foot(x, z), h = props.stone;
    addPolyFrustum(b, { cx: x, cz: z, y0: g - .6, y1: g + h * .3, r0: .27, r1: .27, sides: 8, hex: 0xb3b0aa }); addPolyFrustum(b, { cx: x, cz: z, y0: g + h * .3, y1: g + h, r0: .2, r1: .17, sides: 8, hex: 0xaba8a2 });
    addPolyFrustum(b, { cx: x, cz: z, y0: g + h, y1: T + .8, r0: .085, r1: .075, sides: 7, hex: props.hex, capTop: false });
  }
  // Upright dark plaques on the front columns, no lettering.
  if (boards) for (const x of xs) { addBox(b, x - .12, x + .12, F + .5, T - .12, Z + postR + .01, Z + postR + .05, 0x1f2021, 0, { bottom: true }); for (let k = 0; k < 7; k++) d.pushQuad(0, ...[[-.045, 0], [.045, 0], [.045, .13], [-.045, .13]].map(([u, v]) => [x + u, F + .68 + k * .22 + v, Z + postR + .055]), 0x65645f, [0, 0, 1]); }
  for (const s of board === 2 ? [1, -1] : [1]) { addBox(b, -.95, .95, T + .02, T + .64, s * (Z + .78) - .04, s * (Z + .78) + .04, pal.boardRim ?? 0x6b3a30, 0, { bottom: true }); addBox(b, -.85, .85, T + .1, T + .56, s * (Z + .8) - .04, s * (Z + .8) + .04, 0x1f2122); }
  return r;
}

/** Broad stone steps, going down from F to y along -z. */
export function stoneSteps(L, x0, x1, z, F, y, hex, run = .3, dir = -1) {
  const n = Math.max(2, Math.round((F - y) / .24)), rng = mulberry32(3);
  for (let i = 0; i < n; i++) { const t = y + (F - y) * (i + 1) / (n + 1), a = z + dir * run * (n - i), c = z + dir * run * (n - i - 1); addBox(L.b, x0 - rng() * .1, x1 + rng() * .1, y - .6, t, Math.min(a, c), Math.max(a, c), tone(hex, .92 + rng() * .14)); }
}
