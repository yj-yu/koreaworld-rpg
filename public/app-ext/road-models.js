// Road and pavement props made in code, each in a detailed, a standard and a far version (app-ext/prop-shape.js).
// Typical Korean street furniture: sizes and shapes are estimates, not surveys, and carry no maker's mark. Every prop keeps the
// ground position, outline, light heights and lettered faces of the shape it replaces, so placement, collision, wires, lamps,
// signal lenses and drawn text fit without a change. Arrays are linear colours that a shader or a texture relies on.
import { geometry } from './prop-shape.js';
import { attachLevels } from './prop-levels.js';
import { wearProp } from './prop-wear.js';

const T = Math.PI * 2, GALV = '#a9aeb2', ZINC = '#8f969b', DARK = '#34393e', IRON = '#25292c', CONC = '#a5a199', BLACK = '#17191b', WHITE = [1, 1, 1];
const ring = (n, f, phase = 0) => { for (let k = 0; k < n; k++) f((k + phase) / n * T, k); };
const bolt = (s, x, y, z, r = .012, h = .016, col = ZINC) => s.turn(x, z, [[r, y], [r, y + h]], 6, col, { sharp: true });
// A flat face with its own part of a texture: uv runs from the lower left to the upper right corner as seen from the front.
const decal = (s, x, y, z, w, h, col, [u0, v0, u1, v1] = [0, 0, 1, 1], yaw = 0, more) =>
  s.at(x, y, z, yaw, () => s.tag({ uv: p => [u0 + (p[0] / w + .5) * (u1 - u0), v0 + (p[1] / h + .5) * (v1 - v0)], ...more }, () => s.plate(0, 0, 0, w, h, col)));

// Street light: tapered octagonal steel pole, a swept arm and a flat LED head. The lens stays at 9.915 m, 2.2 m out.
function lamp(s, pick, tee) {
  const POLE = [.33, .35, .37], CAST = [.18, .19, .2], SEAM = [.095, .106, .115], LED = [.84, .9, .97], n = pick(12, 8, 5);
  s.turn(0, 0, pick(
    [[.24, -.3, CAST, 1], [.24, .02, CAST, 1], [.225, .05, CAST, 1], [.2, .07, CAST], [.182, .5, CAST], [.176, .585, SEAM, 1], [.186, .59, SEAM, 1], [.186, .655, SEAM, 1], [.165, .66, POLE, 1], [.074, 9.62, SEAM, 1], [.092, 9.625, SEAM, 1], [.092, 9.86, SEAM, 1], [.07, 9.9, SEAM], [.03, 9.95]],
    [[.24, -.3, CAST, 1], [.24, .03, CAST, 1], [.2, .07, CAST], [.176, .585, SEAM, 1], [.186, .655, SEAM, 1], [.165, .66, POLE, 1], [.074, 9.62, SEAM, 1], [.09, 9.63, SEAM, 1], [.09, 9.86, SEAM, 1], [.03, 9.95]],
    [[.22, -.1, CAST, 1], [.18, .655, POLE, 1], [.07, 9.9]]), n, POLE, { capTop: s.level < 2 });
  if (s.level < 2) {
    ring(pick(8, 4), a => bolt(s, Math.sin(a) * .212, .04, Math.cos(a) * .212, .017, .035, POLE), .5);
    // Service hatch towards the pavement, with its frame and lock.
    s.at(-.163, 0, 0, -Math.PI / 2, () => {
      s.box(0, .92, -.02, .13, .44, .032, SEAM, { skip: 'k', bevel: pick(.01, 0) });
      s.box(0, .94, .012, .1, .4, .008, CAST, { skip: 'k' });
      if (!s.level) { s.turn(0, .02, [[.012, 1.3], [.012, 1.32]], 6, POLE); for (const y of [.97, 1.24]) s.box(.054, y, .012, .012, .05, .014, POLE, { skip: 'k' }); }
    });
    for (const y of pick([1.73, 1.89, 4.2], [1.73, 1.89])) { const r = .165 - (y - .66) * .0102; s.turn(0, 0, [[r + .004, y], [r + .004, y + .036]], n, SEAM, { sharp: true, capTop: false }); }
  }
  for (const k of tee ? [1, -1] : [1]) s.at(0, 0, 0, k < 0 ? Math.PI : 0, () => {
    const X = tee ? 1.1 : 2.2, a = X - .33;
    s.tube(pick([[.05, 9.7, 0], [X * .16, 9.83, 0], [X * .36, 9.93, 0], [X * .58, 9.985, 0], [a + .05, 10, 0]], [[.05, 9.7, 0], [X * .22, 9.87, 0], [X * .52, 9.975, 0], [a + .05, 10, 0]], [[.02, 9.72, 0], [X * .35, 9.93, 0], [a, 10, 0]]),
      pick([.058, .054, .049, .044, .038], [.058, .052, .045, .038], [.055, .047, .04]), pick(8, 6, 4), POLE, { caps: false });
    if (s.level < 2) s.box(.1, 9.62, 0, .1, .14, .12, SEAM, { skip: s.level ? 'b' : '' });
    // Head: a wedge seen from the side, thicker at the neck.
    s.prism([[a - .04, 9.955], [a + .6, 9.93], [a + .66, 9.942], [a + .66, 9.962], [a + .52, 9.985], [a + .3, 10.05], [a + .02, 10.055], [a - .04, 10.035]].filter((_, i) => s.level < 2 || i !== 2 && i !== 5), pick(-.15, -.15, -.15), .15, CAST);
    if (s.level < 2) {
      for (let i = 0; i < pick(7, 3); i++) s.box(a + .1 + i * pick(.032, .075), 10.04, 0, .01, .034, .24, SEAM, { skip: 'b' });
      s.box(a - .03, 9.94, 0, .1, .13, .13, SEAM, { bevel: pick(.016, 0) });
      if (!s.level) { s.turn(a + .44, 0, [[.03, 9.99], [.03, 10.03], [.022, 10.045]], 8, SEAM); s.box(X, 9.925, .128, .62, .02, .02, SEAM); s.box(X, 9.925, -.128, .62, .02, .02, SEAM); }
    }
    s.at(X, 9.915, 0, 0, () => s.box(0, 0, 0, .58, pick(.03, .03, .04), .24, LED, { skip: 't' }));
  });
}

// Concrete utility pole. The two crossarms carry the wires at 9.3 m, 0.8 m out; the transformer (fold) shows on a quarter of them.
function pole(s, pick) {
  const C = [.6, .6, .57], STEEL = [.3, .31, .32], CAN = [.42, .47, .45], POR = [.42, .4, .36], n = pick(12, 8, 5), r = y => .19 - (y + .5) / 10.5 * .06;
  s.turn(0, 0, s.level < 2 ? [[r(-.5), -.5], [r(9.94), 9.94, C], [r(10) - .03, 10]] : [[r(-.2), -.2], [r(10), 10]], n, C);
  // Striped guard sleeve.
  const Y = [.85, .51, .04], K = [.046, .052, .06];
  s.turn(0, 0, [[r(.4) + .006, .4, K, 1], [r(.53) + .008, .53, Y, 1], [r(.66) + .008, .66, K, 1], [r(.79) + .008, .79, Y, 1], [r(.92) + .008, .92, K, 1], [r(1.05) + .008, 1.05, K, 1]], n, K, { capTop: false });
  if (s.level < 2) {
    // Meter box with its conduit, the blank number plate and steel bands.
    s.box(0, 2.28, .19, .19, .34, .1, [.25, .27, .26], { skip: 'k', bevel: pick(.012, 0) });
    s.plate(0, 2.5, .2415, .13, .05, [.06, .065, .06]);
    s.tube([[.05, 0, .195], [.05, 2.28, .19]], .017, pick(6, 4), STEEL, { caps: false });
    s.tube([[-.04, 2.62, .185], [-.04, pick(6.4, 6.4), .158]], .014, pick(6, 4), STEEL, { caps: false });
    s.box(0, 1.55, .186, .15, .24, .012, [.78, .79, .76], { skip: 'k' });
    for (const y of pick([1.35, 2.2, 2.7, 5.35, 5.75, 8.3], [2.2, 5.35, 5.75])) s.turn(0, 0, [[r(y) + .007, y], [r(y) + .007, y + .035]], n, STEEL, { sharp: true, capTop: false });
    // Climbing steps, a pair every 0.9 m above reach.
    for (let i = 0; i < pick(12, 6); i++) { const y = 3.1 + i * pick(.45, .9), k = i & 1 ? 1 : -1; s.bar([k * r(y) * .9, y, 0], [k * (r(y) + .13), y, 0], .02, .02, STEEL, { caps: !s.level }); }
    // Telecom closure and its hanger.
    s.at(.2, 5.5, .02, 0, () => { s.box(0, 0, 0, .16, .34, .2, IRON, { bevel: pick(.02, 0) }); s.box(-.1, .1, 0, .08, .05, .1, STEEL); });
  }
  const arm = (y, half, pins) => {
    s.box(0, y - .045, .14, half * 2, .09, .07, STEEL, { skip: s.level === 2 ? 'lr' : '' });
    if (s.level < 2) {
      for (const k of [-1, 1]) s.bar([k * half * .62, y - .03, .13], [k * .1, y - .5, .12], .035, .012, STEEL, { caps: false, up: [0, 0, 1] });
      s.box(0, y - .06, .06, .2, .12, .13, STEEL);
      for (const x of pins) s.turn(x, .14, pick([[.014, y + .045, STEEL, 1], [.014, y + .062, POR, 1], [.046, y + .066, POR, 1], [.05, y + .084, POR, 1], [.03, y + .09, POR, 1], [.038, y + .112, POR, 1], [.02, y + .128]], [[.045, y + .045, POR, 1], [.05, y + .08, POR, 1], [.026, y + .125]]), pick(8, 6), POR);
    }
  };
  arm(9.19, .9, [-.8, -.35, .35, .8]); arm(8.5, .6, [-.5, .5]);
  // Transformer can: lid, cooling fins, bushings and the bracket.
  s.tag({ aFold: 1 }, () => {
    const z = -.48, m = pick(14, 10, 6);
    s.turn(0, z, s.level < 2 ? [[.25, 6.5, CAN, 1], [.265, 6.52, CAN, 1], [.265, 7.38, CAN, 1], [.285, 7.385, CAN, 1], [.285, 7.42, CAN, 1], [.24, 7.47, CAN, 1], [.05, 7.5]] : [[.27, 6.5, CAN, 1], [.27, 7.42, CAN, 1], [.2, 7.48]], m, CAN, { capBottom: true });
    if (s.level < 2) {
      ring(pick(10, 5), a => { const b = a / T * Math.PI * 1.25 + Math.PI * .375; s.at(0, 0, z, b, () => s.box(0, 6.62, .285, .014, .62, .05, CAN, { skip: 'k' })); });
      for (const k of [-1, 1]) s.turn(k * .11, z, pick([[.026, 7.47, POR, 1], [.05, 7.5, POR, 1], [.03, 7.53, POR, 1], [.045, 7.56, POR, 1], [.025, 7.59, POR, 1], [.036, 7.62, POR, 1], [.012, 7.66, STEEL, 1], [.012, 7.71]], [[.045, 7.46, POR, 1], [.035, 7.64, STEEL, 1], [.012, 7.7]]), pick(8, 5), POR);
      for (const y of [6.72, 7.2]) { s.box(0, y, -.22, .1, .07, .26, STEEL, { skip: 'fk' }); if (!s.level) s.box(0, y - .03, -.17, .34, .1, .03, STEEL); }
    }
  });
}

// Traffic light: tapered pole, mast arm to 5.2 m, one four-lamp head facing -Z and the pedestrian head. The lamps are a mesh of
// their own (seoul-signal.glb, Lenses): hoods and housings are built around those.
function signal(s, pick) {
  const P = [.319, .342, .366], D = [.133, .147, .171], B = [.01, .012, .014], VISOR = [.005, .006, .007], EDGE = [.871, .888, .913], Y = [.708, .418, .018], n = pick(12, 8, 5);
  s.turn(0, 0, pick([[.303, -.5, undefined, 1], [.303, .04, undefined, 1], [.285, .06]], [[.303, -.5, undefined, 1], [.303, .06]]), 8, [.195, .195, .178], { phase: T / 16, sharp: true });
  if (s.level < 2) { s.box(0, .06, 0, .46, .035, .46, D, { skip: 'b', bevel: pick(.012, 0) }); for (const x of [-1, 1]) for (const z of [-1, 1]) bolt(s, x * .185, .09, z * .185, .02, .05, P); }
  s.turn(0, 0, pick(
    [[.18, .09, D, 1], [.18, .16, D], [.156, .54, D, 1], [.142, .56, P, 1], [.108, 5.5, D, 1], [.128, 5.51, D, 1], [.128, 5.86, D, 1], [.104, 5.87, P, 1], [.1, 6.18, D, 1], [.115, 6.19, D, 1], [.105, 6.24, D], [.03, 6.28]],
    [[.18, .09, D, 1], [.156, .54, D, 1], [.142, .56, P, 1], [.108, 5.5, D, 1], [.128, 5.51, D, 1], [.128, 5.86, D, 1], [.104, 5.87, P, 1], [.1, 6.18, D, 1], [.115, 6.19, D, 1], [.03, 6.28]],
    [[.17, .06, D, 1], [.142, .56, P, 1], [.1, 6.26]]), n, P);
  // Mast arm: tapered tube rising a little, gusset below, cap at the end.
  s.tube([[.08, 5.66, 0], [5.18, 5.84, 0]], pick([.09, .055], [.09, .055], [.085, .06]), pick(10, 7, 4), P, { caps: s.level < 2 });
  if (s.level < 2) {
    s.prism([[.1, 5.34], [.62, 5.62], [.1, 5.64]], -.012, .012, D);
    s.at(.145, 5.67, 0, 0, () => s.box(0, -.13, 0, .035, .26, .24, D));
    for (const x of [1.06, 2.18]) { const y = 5.695 + (x - 1.06) * .036; s.box(x, y - .1, 0, .07, .2, .19, D, { bevel: pick(.012, 0) }); s.box(x, 5.52, 0, .05, y - 5.6, .03, D); } // name plate hangers
    for (const x of [3.34, 4.5]) s.box(x, 5.7, -.03, .07, .17, .22, D);
    // Service hatch, push button for people who cannot see, and its lamp.
    s.box(-.13, .74, 0, .05, .42, .1, D, { skip: 'r', bevel: pick(.01, 0) }); s.box(-.157, .78, 0, .008, .34, .07, P, { skip: 'r' });
    s.box(0, 1.03, -.165, .12, .24, .1, Y, { bevel: pick(.012, 0) }); s.at(0, 1.13, -.216, Math.PI, () => { s.disc(0, 0, 0, .028, pick(10, 6), P); if (!s.level) { s.plate(0, .07, .001, .07, .035, B); s.disc(0, -.055, .001, .01, 6, EDGE); } });
  }
  // Four-lamp head: bright-edged backboard, bevelled case, one hood per lamp.
  s.at(3.92, 5.79, 0, Math.PI, () => { // facing us now: x is mirrored
    s.box(0, -.3, .115, 1.9, .6, .03, B);
    s.at(0, 0, .1465, 0, () => { for (const [x, y, w, h] of [[0, .27, 1.84, .036], [0, -.27, 1.84, .036], [.902, 0, .036, .504], [-.902, 0, .036, .504]]) if (s.level < 2) s.plate(x, y, 0, w, h, EDGE); });
    s.box(0, -.21, .17, 1.7, .42, pick(.24, .24, .24), B, { bevel: pick(.035, .03, 0), skip: 'k' });
    for (let i = 0; i < 4; i++) hood(-(3.33 + i * .393 - 3.92), 0, .286, .145, .26);
  });
  function hood(x, y, z, r, len) { // open below, longer above
    const m = pick(10, 6, 3), e = (k, q, zz) => { const a = -.35 + k / m * (Math.PI + .7); return [x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, zz]; }, reach = k => z + len * (.42 + .58 * Math.sin(Math.max(0, Math.min(Math.PI, -.35 + k / m * (Math.PI + .7)))));
    for (let k = 0; k < m; k++) {
      s.quad(e(k, 1, z), e(k, 1, reach(k)), e(k + 1, 1, reach(k + 1)), e(k + 1, 1, z), VISOR);
      s.quad(e(k + 1, .96, z), e(k + 1, .96, reach(k + 1)), e(k, .96, reach(k)), e(k, .96, z), VISOR);
      if (!s.level) s.quad(e(k, 1, reach(k)), e(k, .96, reach(k)), e(k + 1, .96, reach(k + 1)), e(k + 1, 1, reach(k + 1)), VISOR);
    }
  }
  // Pedestrian head on the pole.
  s.at(0, 3.05, 0, Math.PI, () => {
    s.box(0, -.37, .27, .38, .74, .018, B);
    if (s.level < 2) { s.box(0, -.02, .06, .08, .1, .22, D); s.box(0, .2, .06, .08, .05, .22, D); s.at(0, 0, .2805, 0, () => { for (const [x, y, w, h] of [[0, .359, .38, .02], [0, -.359, .38, .02], [.18, 0, .02, .7], [-.18, 0, .02, .7]]) s.plate(x, y, 0, w, h, EDGE); }); }
    s.box(0, -.33, .28, .32, .66, .1, B, { bevel: pick(.025, .02, 0), skip: 'k' });
    for (const y of [.16, -.16]) {
      if (s.level === 2) { s.box(0, y + .085, .38, .25, .012, .15, VISOR, { skip: 'k' }); continue; }
      const f = pick(.17, .17), a = .125, b = .1; // square hood, cut back towards the bottom
      const U = [[-a, b, f], [a, b, f], [a, -b, .05], [-a, -b, .05]];
      for (let k = 0; k < 3; k++) { const [q, w] = [[3, 0], [0, 1], [1, 2]][k], A = U[q], C = U[w]; const p = (v, d, g = 1) => [v[0] * g, y + v[1] * g, .38 + d]; s.quad(p(A, 0), p(A, A[2]), p(C, C[2]), p(C, 0), VISOR); s.quad(p(C, 0, .95), p(C, C[2], .95), p(A, A[2], .95), p(A, 0, .95), VISOR); }
    }
  });
}

// Bus stop shelter, 7.9 m: steel frame, glass back and side, bench, arrival display, light box, name fascia and the stop sign post.
// aKind picks the surface in the shelter shader (0 metal, 1 glass, 2 light strip, 3 display, 4 name, 5 picture, 6 roundel, 7 wood, 8 route panel).
function shelter(s, pick) {
  const G = [.032, .041, .052], M = [.52, .56, .59], GLASS = [.16, .27, .3], IR = [.08, .094, .11], NAVY = [.016, .047, .103], WARM = [1, .87, .7], SCREEN = [.008, .012, .018], WOOD = [.59, .61, .58], BLUE = [.025, .24, .49];
  const far = s.level === 2, kind = (k, fn) => s.tag({ aKind: k }, fn), face = (k, x, y, z, w, h, c, yaw = 0) => decal(s, x, y, z, w, h, c, undefined, yaw, { aKind: k });
  const posts = [-3.55, -1.2, 1.2, 3.55];
  // Roof: a thin blade falling to the front, seams on top, one rafter per post tapering towards the kerb.
  s.beam([[-1.045, 2.575], [.87, 2.655], [.9, 2.7], [.88, 2.765], [-1.045, 2.7]], -3.94, 3.94, IR);
  if (!far) {
    for (let i = 0; i < pick(15, 7); i++) { const x = -3.85 + i * 7.7 / pick(14, 6); s.bar([x, 2.705, -1.03], [x, 2.766, .84], .022, .028, G, { caps: false }); }
    for (const x of [-3.945, 3.945]) s.beam([[-1.045, 2.57], [.88, 2.65], [.88, 2.775], [-1.045, 2.71]], x - .02, x + .02, M);
    for (const x of posts) s.at(x, 0, 0, 0, () => s.beam([[-.98, 2.535], [.62, 2.4], [.74, 2.4], [.74, 2.65], [-.98, 2.58]], -.045, .045, G));
    s.box(0, 2.6, .9, 7.9, .1, .06, G); // gutter and its pipe
    s.tube([[3.7, 2.62, .87], [3.7, 2.4, .8], [3.7, .06, .8]], .03, pick(8, 5), G, { caps: false });
  } else for (const x of posts) s.box(x, 2.45, -.1, .09, .16, 1.5, G, { skip: 'tfk' });
  // Posts with a foot plate and bolts.
  for (const x of posts) {
    s.box(x, -.45, .68, .11, 3.07, .11, G, { skip: 'tb', bevel: 0 });
    if (!far) { s.box(x, 0, .68, .24, .022, .22, G, { skip: 'b' }); for (const a of [-1, 1]) for (const b of pick([-1, 1], [])) bolt(s, x + a * .09, .022, .68 + b * .08, .012, .016, M); if (Math.abs(x) > 3) s.box(x, .05, .619, .05, 2.5, .012, M, { skip: 'k' }); }
  }
  // Rails that hold the glass, front leg of the side screen.
  for (const y of [.18, 2.325]) { s.box(0, y, .68, 7.1, .05, .06, G, { skip: far ? 'lrb' : 'lr' }); s.box(3.55, y, .12, .06, .05, 1.08, G, { skip: 'fk' }); }
  s.box(3.55, -.4, -.42, .07, 2.95, .07, G, { skip: 'tb' });
  if (!far) { for (const x of [-2.4, 0, 2.4]) for (const y of [.225, 2.29]) s.box(x, y, .68, .07, .05, .05, M); if (!s.level) for (const x of posts.slice(0, 3)) for (const y of [.7, 1.3, 1.9]) for (const k of [-1, 1]) s.box(x + k * .075 , y, .68, .05, .05, .045, M); }
  // Lit strips under the roof.
  for (const [z, y] of [[-.49, 2.545], [.23, 2.583]]) { if (!far) s.box(0, y, z, 7.09, .035, .142, G, { skip: 't' }); kind(2, () => s.box(0, y - .012, z, 6.99, .014, .088, WARM, { skip: 't' })); }
  // Fascia with the stop name on its lit plate.
  s.box(0, 2.52, -1.084, 7.9, .24, .086, NAVY, { skip: far ? 'f' : '' });
  if (!far) { s.box(0, 2.748, -1.084, 7.92, .022, .096, M); s.box(0, 2.512, -1.084, 7.92, .014, .096, M); s.at(0, 2.734, -1.1285, Math.PI, () => s.plate(0, 0, 0, 7.9, .023, BLUE)); }
  face(4, 0, 2.64, -1.149, 3.2, .175, [.9, .91, .9], Math.PI);
  if (!far) s.box(0, 2.545, -1.137, 3.24, .19, .022, G, { skip: 'k' });
  // Light box at the left end: base, frame with bevelled corners, pictures on both sides.
  s.box(-3.68, -.4, .06, .18, .58, 1.16, G, { skip: 'b' });
  s.box(-3.68, .16, .06, .2, 2.08, 1.32, G, { bevel: pick(.025, 0, 0) });
  if (!far) for (const z of [-.59, .71]) s.box(-3.68, .18, z, .21, 2.04, .03, M);
  for (const k of [-1, 1]) { if (!far) s.box(-3.68 + k * .1, .307, .06, .0132, 1.827, 1.147, IR); face(5, -3.68 + k * .1121, 1.22, .06, 1.1, 1.78, [.9, .91, .9], k * Math.PI / 2); }
  // Bench: cast legs, timber slats, end arms and a middle rest.
  for (const x of [-1.17, 1.77]) {
    if (far) s.box(x, 0, .37, .16, .44, .22, G, { skip: 'tb' });
    else { s.at(x, 0, .37, 0, () => s.beam([[-.17, 0], [.17, 0], [.13, .06], [.07, .1], [.1, .4], [-.12, .4], [-.06, .1], [-.13, .06]], -.05, .05, G)); if (!s.level) for (const k of [-1, 1]) bolt(s, x + k * .07, 0, .37, .014, .018, M); }
  }
  s.box(.3, .4, .37, 3.4, .045, .33, G, { skip: far ? 'b' : '' });
  if (far) kind(7, () => s.box(.3, .445, .37, 3.2, .047, .385, WOOD, { skip: 'b' }));
  else for (let i = 0; i < pick(4, 3); i++) { const k = pick(4, 3), d = .385 / k; kind(7, () => s.box(.3, .447, .37 - .1925 + d * (i + .5), 3.2, .045, d - .014, WOOD, { skip: 'b', bevel: pick(.006, 0) })); }
  if (!far) for (const x of [-1.33, .3, 1.93]) { s.bar([x, .47, .2], [x, .66, .2], .035, .035, IR); s.bar([x, .47, .52], [x, .66, .52], .035, .035, IR); s.box(x, .645, .36, .05, .028, .4, IR, { bevel: pick(.008, 0) }); }
  // Arrival display hung from the roof, a screen on each side.
  s.box(.6, 1.9, -.42, 1.84, .52, .14, G, { bevel: pick(.02, 0, 0), skip: 'b' });
  if (!far) { s.box(.6, 2.41, -.42, 1.86, .02, .15, IR); for (const x of [-.05, 1.25]) s.tube([[x, 2.41, -.42], [x, 2.6, -.42]], .02, pick(8, 4), M, { caps: false }); }
  for (const k of [1, -1]) face(3, .6, 2.15, -.42 + k * .08, 1.72, .42, SCREEN, k > 0 ? 0 : Math.PI);
  // Stop sign: post, roundel, route panel.
  s.turn(4.65, -.45, far ? [[.055, -.3], [.045, 2.95]] : [[.055, -.4, G, 1], [.055, 0, G, 1], [.11, 0, G, 1], [.11, .016, G, 1], [.062, .03, G, 1], [.06, .16, M, 1], [.052, .165, M], [.045, 2.95]], pick(12, 8, 5), M, { capTop: false });
  const N = pick(28, 20, 12), R = .286;
  s.at(4.65, 2.971, -.45, 0, () => s.at(0, 0, 0, 0, () => s.turn(0, 0, far ? [[R, -.062], [R, .062]] : [[R - .012, -.062, G, 1], [R + .008, -.05, G, 1], [R + .008, .05, G, 1], [R - .012, .062]], N, NAVY, { capTop: false }), Math.PI / 2));
  for (const k of [1, -1]) s.at(4.65, 2.971, -.45 + k * .0625, k > 0 ? 0 : Math.PI, () => s.tag({ aKind: 6, uv: p => [.5 - p[1] / (2 * R), .5 + p[0] / (2 * R)] }, () => s.disc(0, 0, 0, R - (far ? 0 : .012), N, NAVY)));
  s.box(4.65, 1.4, -.45, .604, 1.18, .116, G, { bevel: pick(.02, 0, 0) });
  if (!far) for (const y of [1.35, 2.6]) s.box(4.65, y, -.45, .14, .05, .1, M);
  for (const k of [1, -1]) face(8, 4.65, 1.99, -.45 + k * .062, .543, 1.064, NAVY, k > 0 ? 0 : Math.PI);
  // Glass last: these faces cast no shadow.
  s.solid();
  const pane = (x, z, w, yaw) => kind(1, () => s.at(x, 1.28, z, yaw, () => { for (const k of [0, 1]) s.at(0, 0, 0, k * Math.PI, () => s.tag({ uv: [.2, .5] }, () => s.plate(0, 0, .012, w, 2.1, GLASS))); }));
  for (const x of [-2.375, 0, 2.375]) pane(x, .68, x ? 2.24 : 2.29, 0);
  pane(3.55, .12, 1.04, Math.PI / 2);
}

// One mesh for the alley corner props: aPart picks which one an instance shows (alley-life.js).
function alley(s, pick) {
  const OR = [.95, .38, .05], grey = [.62, .63, .62], part = (k, fn) => s.tag({ aPart: k }, fn), glow = (g, fn) => s.tag({ aGlow: g }, fn), far = s.level === 2;
  part(0, () => { // convex mirror, facing +Z
    s.turn(0, 0, far ? [[.042, 0, grey, 1], [.044, .25, OR, 1], [.044, .45, WHITE, 1], [.044, .65, OR, 1], [.044, .85, WHITE, 1], [.044, 1.05, OR, 1], [.044, 1.25, grey, 1], [.038, 2.62]] : pick([[.1, 0, grey, 1], [.1, .014, grey, 1], [.05, .02, grey, 1], [.042, .06, grey, 1], [.041, .25, OR, 1], [.046, .25, OR, 1], [.046, .45, WHITE, 1], [.045, .65, OR, 1], [.045, .85, WHITE, 1], [.044, 1.05, OR, 1], [.044, 1.25, grey, 1], [.039, 1.25, grey, 1], [.038, 2.6, grey], [.02, 2.62]],
      [[.09, 0, grey, 1], [.09, .014, grey, 1], [.042, .02, grey, 1], [.045, .25, OR, 1], [.045, .45, WHITE, 1], [.045, .65, OR, 1], [.045, .85, WHITE, 1], [.044, 1.05, OR, 1], [.044, 1.25, grey, 1], [.038, 2.62]]), pick(10, 7, 4), grey, { capTop: !far });
    const n = pick(24, 16, 8), R = [.95, .4, .06];
    s.at(0, 2.3, .145, 0, () => s.at(0, 0, 0, 0, () => {
      s.turn(0, 0, far ? [[.12, 0, R], [.4, .06, R, 1], [.4, .1, R, 1], [.345, .1, R, 1]] : [[.1, -.01, R], [.36, .03, R, 1], [.4, .05, R, 1], [.4, .1, R, 1], [.37, .1, R, 1], [.365, .085, R, 1]], n, R, { capTop: false, capBottom: true });
      s.turn(0, 0, far ? [[.35, .1], [0, .19]] : pick([[.367, .085], [.28, .135], [.16, .172], [0, .19]], [[.367, .085], [.2, .162], [0, .19]]), n, [.78, .84, .9]);
    }, Math.PI / 2));
    if (!far) for (let k = 0; k < pick(10, 6); k++) { // hood over the top half
      const m = pick(10, 6), q = (i, r, z) => { const a = .12 * Math.PI + i / m * .76 * Math.PI; return [Math.cos(a) * r, 2.3 + Math.sin(a) * r, z]; }, d = i => .25 + .13 * Math.sin(i / m * Math.PI);
      s.quad(q(k, .405, .2), q(k, .425, d(k)), q(k + 1, .425, d(k + 1)), q(k + 1, .405, .2), R); s.quad(q(k + 1, .4, .2), q(k + 1, .42, d(k + 1)), q(k, .42, d(k)), q(k, .4, .2), R);
    } else s.quad([.3, 2.58, .2], [-.3, 2.58, .2], [-.26, 2.62, .36], [.26, 2.62, .36], R);
    s.box(0, 2.26, .07, .06, .08, .14, [.5, .5, .5], { skip: 'k' });
    if (!far) for (const y of [2.18, 2.4]) s.box(0, y, .02, .1, .035, .1, [.5, .5, .5]);
  });
  part(1, () => { // crime prevention camera pole, facing the junction (+Z)
    const S = [.66, .68, .7], Y = [.97, .78, .06], K = [.08, .08, .08], W = [.9, .91, .92];
    s.turn(0, 0, far ? [[.08, 0, S, 1], [.082, .2, K, 1], [.082, .3, Y, 1], [.082, .5, K, 1], [.082, .6, Y, 1], [.082, .8, K, 1], [.082, .9, Y, 1], [.082, 1, S, 1], [.06, 5.3]] : [[.14, 0, S, 1], [.14, .018, S, 1], [.082, .03, S, 1], [.075, .2, K, 1], [.083, .2, K, 1], [.083, .3, Y, 1], [.083, .5, K, 1], [.083, .6, Y, 1], [.083, .8, K, 1], [.083, .9, Y, 1], [.083, 1, S, 1], [.073, 1, S, 1], [.06, 5.26, S, 1], [.03, 5.3]], pick(12, 8, 5), S);
    if (!s.level) ring(4, a => bolt(s, Math.sin(a) * .115, .018, Math.cos(a) * .115, .011, .016, S), .5);
    s.box(0, 1.24, .125, .24, .42, .11, [.98, .76, .05], { bevel: pick(.02, 0, 0), skip: far ? 'kb' : 'k' }); // emergency bell
    if (!far) {
      glow(.5, () => s.at(0, 1.4, .18, 0, () => s.at(0, 0, 0, 0, () => s.turn(0, 0, [[.045, 0, undefined, 1], [.045, .014], [.03, .024]], pick(12, 8), [.85, .08, .06]), Math.PI / 2)));
      for (let i = 0; i < pick(4, 2); i++) s.plate(0, 1.54 + i * pick(.018, .03), .1812, .12, .008, K);
    }
    glow(1, () => s.turn(0, .125, far ? [[.045, 1.66], [.035, 1.74]] : [[.045, 1.66], [.042, 1.7], [.02, 1.745]], pick(10, 6, 4), [.9, .2, .15]));
    s.box(0, 2.32, .085, .58, .66, .02, [.5, .52, .54], { skip: far ? 'tb' : '' });
    if (!far) for (const y of [2.4, 2.86]) s.box(0, y, .03, .19, .04, .1, S);
    decal(s, 0, 2.65, .1, .56, .64, WHITE, [0, .1, 1 / 3, 1]);
    s.box(0, 3.25, -.145, .28, .4, .16, [.72, .74, .74], { bevel: pick(.012, 0, 0) });
    if (!far) { s.at(0, 3.45, -.2255, Math.PI, () => { s.plate(0, 0, 0, .23, .34, S); s.plate(.09, 0, .002, .02, .06, K); }); s.tube([[.05, 3.25, -.14], [.05, 3.1, -.07]], .014, 5, K, { caps: false }); }
    s.box(0, 5.12, .34, .06, .06, .75, [.6, .62, .64], { skip: far ? 'kb' : '' });
    if (!far) s.bar([0, 4.86, .05], [0, 5.12, .36], .025, .025, S, { caps: false });
    for (const k of [-1, 1]) {
      if (!far) s.box(k * .12, 5, .62, .035, .13, .035, [.5, .5, .5]);
      s.at(k * .2, 4.96, .62, k * Math.PI / 2, () => { // bullet camera looking along +Z, tilted down
        s.box(0, -.06, 0, .13, .12, .32, W, { bevel: pick(.018, 0, 0) });
        if (!far) { s.box(0, .064, .02, .16, .012, .36, W); glow(.8, () => s.disc(0, 0, .1602, .05, pick(12, 8), [.12, .1, .1])); if (!s.level) s.disc(0, 0, .1615, .026, 10, [.02, .02, .03]); }
      }, .28);
    }
    s.turn(0, .74, far ? [[.03, 4.97, K], [.1, 5.12]] : [[.03, 4.965, K], [.075, 4.985, K], [.1, 5.05, W, 1], [.11, 5.05, W, 1], [.11, 5.11, W, 1], [.05, 5.14]], pick(14, 10, 5), W, { capBottom: true });
  });
  part(2, () => { // clothing donation bin: the body takes the instance colour
    glow(2, () => {
      s.box(0, .1, 0, .96, 1.5, .82, WHITE, { skip: far ? 'tb' : 't', bevel: 0 });
      s.at(0, 1.615, 0, 0, () => s.box(0, -.02, 0, 1.02, .06, .92, WHITE, { bevel: pick(.02, 0, 0) }), .16);
      for (const k of [-1, 1]) s.at(k * .4805, 0, 0, k * Math.PI / 2, () => s.face([[-.41, 1.55, 0], [.41, 1.55, 0], [k * .41, 1.7, 0]], WHITE));
      if (!far) for (const x of [-1, 1]) s.box(x * .455, .14, .42, .03, 1.4, .02, WHITE, { skip: 'k' });
    });
    for (const x of [-1, 1]) for (const z of [-1, 1]) if (!far || z > 0) s.box(x * .42, 0, z * .34, .06, .1, .06, [.2, .2, .2], { skip: 'tb' });
    s.box(0, 1.2, .42, .62, .32, .035, [.18, .19, .2], { skip: 'k', bevel: pick(.01, 0, 0) });
    if (!far) { s.box(0, 1.22, .45, .22, .022, .045, [.7, .7, .7]); s.box(0, 1.53, .43, .66, .025, .05, [.3, .31, .32]); if (!s.level) for (const x of [-.25, .25]) s.box(x, 1.51, .445, .05, .06, .02, [.5, .5, .5]); }
    decal(s, 0, .72, .4115, .56, .62, WHITE, [1 / 3, .1, 2 / 3, 1]);
  });
  part(3, () => { // traffic cone, 72 cm: one straight slender taper, open at the top, on a low rubber base
    const O = [.9, .15, .02], L = [.92, .92, .9], n = pick(20, 14, 8), r = y => .138 - (y - .05) * .168, on = (y, c, d = 0) => [r(y) + d, y, c, 1];
    // The base is 6 cm deep because markers are placed 2 cm down and pavements rise above the terrain; about 3 cm shows.
    s.box(0, 0, 0, .4, .062, .4, BLACK, { skip: 'b', bevel: pick(.012, 0, 0), taper: pick(0, .008, .008) });
    // Two reflective sleeves of 10 cm; close up they stand a hair off the cone and the foot has a flange.
    s.turn(0, 0, pick(
      [[.166, .06, BLACK, 1], [.16, .074, O, 1], [.146, .078, O], on(.1, O), on(.3, L), on(.3, L, .0025), on(.4, O, .0025), on(.4, O), on(.48, L), on(.48, L, .0025), on(.58, O, .0025), on(.58, O), on(.708, O), [.033, .708, O, 1], [.032, .72, O, 1], [.02, .72, BLACK, 1], [.018, .68, BLACK]],
      [[.166, .06, BLACK, 1], [.158, .076, O, 1], on(.082, O), on(.3, L), on(.4, O), on(.48, L), on(.58, O), on(.72, O), [.02, .72, BLACK, 1]],
      [[.158, .06, O, 1], on(.082, O), on(.3, L), on(.4, O), on(.48, L), on(.58, O), on(.72, O)]), n, O, { capTop: true });
  });
  part(4, () => { // no-parking plate on a weighted stand
    s.box(0, 0, 0, .42, .09, .34, [.15, .15, .16], { skip: 'b', taper: .03 });
    s.turn(0, 0, [[.02, .08], [.02, .72]], pick(8, 6, 4), [.75, .75, .76], { capTop: false });
    s.box(0, .705, .006, .37, .43, .02, [.8, .8, .8]);
    if (!far) { s.box(0, .74, -.012, .06, .03, .03, [.5, .5, .5]); s.box(0, 1.06, -.008, .06, .03, .02, [.5, .5, .5]); }
    decal(s, 0, .92, .022, .36, .42, WHITE, [2 / 3, .1, 1, 1]);
  });
  part(5, () => { // old tyre on its side
    const R = [.07, .07, .075], n = pick(20, 14, 8);
    s.turn(0, 0, far ? [[.34, 0, R], [.37, .1, R], [.34, .2, R], [.215, .16]] : pick([[.2, .012, R], [.31, 0, R], [.355, .03, R, 1], [.37, .06, R, 1], [.37, .14, R, 1], [.355, .17, R, 1], [.31, .2, R], [.24, .195, R], [.195, .175, R, 1], [.2, .16]], [[.33, 0, R], [.37, .05, R, 1], [.37, .15, R, 1], [.32, .2, R], [.2, .18, R, 1], [.21, .15]]), n, R, { capTop: false });
    s.turn(0, 0, [[.215, .16], [.215, .04]], n, [.03, .03, .032], { capTop: false });
    s.at(0, .03, 0, 0, () => s.disc(0, 0, 0, .215, n, [.05, .05, .05]), -Math.PI / 2);
  });
}

// Pad-mounted transformer cabinet: 1.7 x 0.95 x 1.3 m. White parts take the instance colour; long side with the plates faces +Z.
function cabinet(s, pick) {
  const l = 1.7, d = .95, h = 1.3, SEAM = [.3, .32, .3], VENT = [.42, .44, .42], K = [.12, .12, .12], far = s.level === 2;
  s.box(0, 0, 0, l + .16, .12, d + .16, [.72, .72, .7], { skip: 'b', bevel: pick(.02, 0, 0) });
  s.box(0, .12, 0, l - .06, .05, d - .06, SEAM, { skip: 'tb' });
  s.box(0, .17, 0, l, h - .24, far ? d + .022 : d, WHITE, { skip: 'tb' });
  // Low roof falling to both sides, with a drip edge.
  s.beam([[-d / 2 - .035, h - .085], [d / 2 + .035, h - .085], [d / 2 + .035, h - .045], [0, h + .04], [-d / 2 - .035, h - .045]], -l / 2 - .035, l / 2 + .035, WHITE);
  if (!far) for (const x of [-.62, .62]) s.box(x, h + .005, 0, .03, .06, .12, SEAM, { skip: 'b' }); // lifting lugs
  for (const k of [1, -1]) s.at(0, 0, 0, k > 0 ? 0 : Math.PI, () => {
    const z = d / 2 + (far ? .011 : 0);
    if (far) { s.plate(0, .7, z + .003, .016, .96, SEAM); return; }
    for (const x of [-1, 1]) {
      s.box(x * (l / 4 - .012), .21, z, l / 2 - .075, h - .36, .022, WHITE, { skip: 'k', bevel: pick(.01, 0) }); // door leaf
      for (const y of [.32, .68, 1.02]) s.box(x * (l / 2 - .022), y, z + .008, .024, .08, .03, SEAM, { skip: 'k' });
      if (!s.level) for (const y of [.3, 1.02]) s.box(x * (l / 4 - .012), y, z + .021, l / 2 - .2, .012, .008, WHITE, { skip: 'k' });
      if (x > 0) for (let i = 0; i < pick(5, 3); i++) s.plate(x * (l / 4 - .01), .3 + i * pick(.035, .055), z + .0235, .42, pick(.014, .022), VENT);
    }
    s.plate(0, .72, z + .002, .018, .96, K);
    s.box(.055, .62, z + .02, .034, .17, .03, K, { skip: 'k', bevel: pick(.008, 0) }); if (!s.level) s.box(.055, .56, z + .02, .04, .05, .022, [.55, .5, .3]);
  });
  for (const k of [1, -1]) s.at(0, 0, 0, k * Math.PI / 2, () => { // louvres on the ends
    const z = l / 2; if (far) { s.plate(0, .72, z + .003, .52, .4, VENT); return; }
    s.plate(0, .7, z + .003, .58, .46, VENT);
    for (let i = 0; i < pick(9, 5); i++) { const q = pick(.05, .09), y = .7 - .46 / 2 + q * (i + .5); s.quad([-.29, y - q * .42, z + .028], [.29, y - q * .42, z + .028], [.29, y + q * .3, z + .004], [-.29, y + q * .3, z + .004], WHITE); }
    for (const x of [-1, 1]) s.box(x * .3, .46, z, .02, .48, .03, WHITE, { skip: 'k' });
  });
  // Stickers, labels and dirt are painted on the doors by props-ext/cabinet-wear.js.
}

// Pavement booths: 0 news and snack stand (2.6 x 1.5 x 2.5 m), 1 shoe repair booth (1.9 x 1.4 x 2.4 m). They serve towards -Z.
function kiosks(s, pick) {
  const far = s.level === 2, TRIM = [.86, .86, .84], K = [.05, .055, .06], ST = [.6, .61, .62];
  const shell = (l, d, h, body, part) => {
    s.box(0, 0, 0, l, .12, d, [.5, .5, .48], { skip: 'b', bevel: pick(.015, 0, 0) });
    s.box(0, .12, 0, l - .04, h - .8, d - .04, body, { skip: 'tb' });
    for (const x of [-1, 1]) for (const z of [-1, 1]) if (!far) s.box(x * (l / 2 - .04), .12, z * (d / 2 - .04), .08, h - .5, .08, body.map(v => v * .6), { skip: 'tb' });
    // Lettered band on four sides, then the roof slab with a drip edge.
    for (const [yaw, w, z] of [[0, l + .04, d / 2 + .02], [Math.PI, l + .04, d / 2 + .02], [Math.PI / 2, d + .04, l / 2 + .02], [-Math.PI / 2, d + .04, l / 2 + .02]])
      s.at(0, h - .53, 0, yaw, () => decal(s, 0, 0, z, w, .3, WHITE, [part / 2, 0, (part + 1) / 2, 1]));
    if (!far) s.box(0, h - .7, 0, l + .05, .022, d + .05, ST, { skip: 't' });
    s.beam([[-d / 2 - .125 + .05, h - .38], [d / 2 + .075, h - .38], [d / 2 + .075, h - .33], [-.05, h - pick(.27, .27, .28)], [-d / 2 - .175, h - .33], [-d / 2 - .175, h - .36]], -l / 2 - .1, l / 2 + .1, TRIM);
  };
  s.tag({ aPart: 0 }, () => {
    const [l, d, h] = [2.6, 1.5, 2.5], body = [.32, .4, .38];
    shell(l, d, h, body, 0);
    s.at(0, 0, 0, Math.PI, () => {
      const z = d / 2;
      if (far) { s.plate(0, 1.4, z + .003, l - .3, .85, K); for (let i = 0; i < 3; i++) s.plate(0, 1.13 + i * .27, z + .006, l - .5, .13, [[.6, .3, .2], [.55, .5, .3], [.35, .45, .5]][i]); s.box(0, .9, z, l - .3, .05, .34, TRIM, { skip: 'k' }); }
      else {
        // Hatch with a reveal, three shelves of goods, the folded shutter above and drink boxes below.
        s.plate(0, 1.4, z - .012, l - .34, .9, K);
        s.box(-(l / 2 - .15), .95, z, .05, .9, .05, ST, { skip: 'k' }); s.box(l / 2 - .15, .95, z, .05, .9, .05, ST, { skip: 'k' });
        for (let r = 0; r < 3; r++) {
          s.box(0, 1.0 + r * .28, z, l - .4, .015, .09, ST, { skip: 'k' });
          const m = pick(11, 7);
          for (let i = 0; i < m; i++) { const t = (i * 37 + r * 11) % 5, c = [[.72, .16, .12], [.8, .6, .1], [.16, .34, .66], [.85, .85, .8], [.2, .5, .24]][t], w = 2.05 / m, hh = .13 + ((i * 7 + r * 3) % 4) * .022; s.box(-1.025 + w * (i + .5), 1.015 + r * .28, z - .005, w * .84, hh, .07, c, { skip: 'kb' }); if (!s.level) s.plate(-1.025 + w * (i + .5), 1.015 + r * .28 + hh * .55, z + .0315, w * .55, hh * .3, [.9, .9, .86]); }
        }
        s.box(0, .9, z + .16, l - .3, .04, .36, TRIM, { bevel: pick(.012, 0) });
        for (const x of [-.95, .95]) s.bar([x, .62, z], [x, .9, z + .26], .03, .03, ST, { caps: false });
        for (let i = 0; i < pick(6, 3); i++) s.plate(0, .24 + i * pick(.1, .2), z - .018, l - .34, .012, body.map(v => v * .55));
        // News rack leaning beside the hatch.
        s.at(-.7, .2, z + .02, 0, () => { s.box(0, 0, 0, .8, .56, .05, ST, { skip: 'k' }); for (let i = 0; i < pick(4, 2); i++) s.plate(-.4 + .8 / pick(4, 2) * (i + .5), .3, .027, .8 / pick(4, 2) - .03, .46, [.8, .8, .76]); });
      }
      // Raised flap on two struts.
      s.prism([[z - .02, h - .7], [z + .68, h - .6], [z + .68, h - .57], [z - .02, h - .66]].map(([x, y]) => [x, y]), 0, 0, body, { front: false, back: false, edges: () => false });
      const q = [[-1.2, h - .67, z], [1.2, h - .67, z], [1.2, h - .6, z + .68], [-1.2, h - .6, z + .68]];
      s.quad(q[0], q[1], q[2], q[3], body); s.quad(...[q[3], q[2], q[1], q[0]].map(([x, y, w]) => [x, y + .03, w]), body); s.quad(q[3], q[2], [1.2, h - .57, z + .68], [-1.2, h - .57, z + .68], TRIM);
      if (!far) for (const x of [-1.1, 1.1]) s.bar([x, 1.45, z], [x, h - .61, z + .55], .018, .018, ST, { caps: false });
    });
    if (!far) s.at(0, 0, d / 2 - .02, 0, () => { s.plate(-.75, 1.0, .004, .74, 1.7, body.map(v => v * .8)); s.box(-.46, 1, 0, .03, .14, .035, ST, { skip: 'k' }); for (let i = 0; i < pick(5, 3); i++) s.plate(.55, 1.45 + i * .05, .004, .5, .02, K); });
  });
  s.tag({ aPart: 1 }, () => {
    const [l, d, h] = [1.9, 1.4, 2.4], body = [.42, .3, .22], GL = [.1, .13, .15];
    shell(l, d, h, body, 1);
    s.at(0, 0, 0, Math.PI, () => {
      const z = d / 2 - .02;
      // Sliding door, half glass, and the counter window with its ledge.
      s.box(.4, .13, z, .72, 1.68, .035, [.6, .62, .64], { skip: 'kb', bevel: pick(.01, 0, 0) }); s.plate(.4, 1.3, z + .037, .54, .82, GL); if (!far) { s.plate(.4, .5, z + .037, .56, .52, [.5, .52, .54]); s.box(.12, .95, z + .035, .025, .2, .03, K, { skip: 'k' }); s.box(0, 1.82, z, 1.7, .04, .06, ST, { skip: 'k' }); }
      s.box(-.42, 1.0, z, .8, .74, .04, [.6, .62, .64], { skip: 'k' }); s.plate(-.42, 1.37, z + .042, .7, .62, GL);
      if (!far) {
        s.box(-.42, 1.06, z + .04, .02, .62, .012, ST, { skip: 'k' }); s.box(-.42, .95, z + .1, .86, .035, .24, TRIM);
        // Shoes waiting on the ledge, heel to the glass.
        for (const [x, c] of pick([[-.68, K], [-.56, K], [-.32, [.3, .13, .07]], [-.2, [.3, .13, .07]]], [[-.62, K], [-.26, [.3, .13, .07]]])) { s.box(x, .985, z + .1, pick(.075, .15), .035, .22, c, { skip: 'b' }); s.box(x, 1.02, z + .05, pick(.07, .14), .045, .1, c, { skip: 'b' }); }
        for (let i = 0; i < pick(3, 2); i++) s.plate(-.42, .3 + i * pick(.2, .3), z + .003, .84, .012, body.map(v => v * .55));
        s.box(-.75, .12, z + .16, .28, .3, .26, [.16, .1, .07], { skip: 'b' }); // customer's stool
      }
    });
    if (!far) for (let i = 0; i < pick(5, 3); i++) s.plate(.3, 1.4 + i * .05, d / 2 - .016, .5, .02, K);
  });
}

// Speed limit sign: post, dished disc on two channels with clamps. The face takes its number from the texture.
function speed(s, pick) {
  const P = [.68, .7, .72], B = [.5, .5, .52], far = s.level === 2, n = pick(32, 22, 12), y = 2.6;
  s.turn(0, 0, far ? [[.045, 0], [.04, 2.95]] : [[.085, 0, B, 1], [.085, .014, B, 1], [.05, .02, B, 1], [.046, .1, P, 1], [.04, 2.93, B, 1], [.044, 2.93, B, 1], [.03, 2.955]], pick(10, 8, 4), P, { capTop: !far });
  s.at(0, y, .045, 0, () => s.at(0, 0, 0, 0, () => s.turn(0, 0, far ? [[.3, .015]] .concat([[.3, .017]]) : [[.292, 0, [.62, .64, .66], 1], [.303, .003, [.62, .64, .66], 1], [.303, .02, [.62, .64, .66], 1], [.298, .02]], n, [.62, .64, .66], { capBottom: true, capTop: false }), Math.PI / 2));
  s.at(0, y, .062, 0, () => s.tag({ uv: p => [.5 + p[0] / .6, .5 + p[1] / .6] }, () => s.disc(0, 0, 0, .3, n, WHITE)));
  if (!far) for (const q of [-.17, .17]) { s.box(0, y + q - .02, .032, .4, .04, .026, B, { skip: 'f' }); s.box(0, y + q - .025, -.004, .105, .05, .1, B, { skip: 'f' }); if (!s.level) for (const x of [-.042, .042]) s.at(x, y + q, -.055, Math.PI, () => s.disc(0, 0, 0, .009, 6, P)); }
}

// School zone fence, one 2 m panel stretched to its run: posts at +-0.97, rails, bars and a plain white band towards the kerb.
function fence(s, pick) {
  const Y = [.95, .76, .06], D = [.72, .55, .04], far = s.level === 2;
  for (const x of [-.97, .97]) {
    if (far) s.box(x, 0, 0, .06, 1.02, .06, Y, { skip: 'b' });
    else { s.turn(x, 0, [[.03, 0, Y, 1], [.03, .985, D, 1], [.036, .985, D, 1], [.036, 1.005, D, 1], [.012, 1.03]], pick(10, 7), Y); s.box(x, 0, 0, .13, .014, .13, D, { skip: 'b' }); if (!s.level) for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(s, x + a * .048, .014, b * .048, .007, .01, GALV); }
  }
  s.box(0, .92, 0, 1.94, .05, .045, Y, { skip: 'lr' + (far ? 'b' : '') }); s.box(0, .12, 0, 1.94, .05, .045, Y, { skip: 'lr' + (far ? 'b' : '') });
  for (let i = 0; i < 11; i++) s.box(-.8 + i * .16, .17, 0, .022, .75, .022, Y, { skip: far ? 'tbk' : 'tb' });
  if (far) s.plate(0, .73, .03, .6, .14, [.98, .98, .95]);
  else { s.box(0, .655, .024, .62, .15, .014, [.98, .98, .95], { bevel: pick(.004, 0) }); for (const x of [-.24, .24]) s.box(x, .7, .012, .05, .05, .014, D, { skip: 'k' }); }
}
// School zone sign: the disc, the triangle and the name plate as separate plates on one post. uv follows signCanvas (256 x 512).
function school(s, pick) {
  const G = [.62, .63, .62], D = [.42, .43, .43], far = s.level === 2, at = (px, py) => [(px - 128) * .72 / 256, 3.03 - py * 1.42 / 512];
  s.turn(0, -.045, far ? [[.04, 0], [.04, 3.1]] : [[.085, 0, D, 1], [.085, .014, D, 1], [.045, .02, D, 1], [.04, .1, G, 1], [.04, 3.08, D, 1], [.03, 3.1]], pick(10, 7, 4), G, { capTop: !far });
  const plate = pts => {
    const P = pts.map(([x, y]) => at(x, y)).reverse();
    s.tag({ uv: p => [(p[0] + .36) / .72, (p[1] - 1.61) / 1.42] }, () => s.face(P.map(([x, y]) => [x, y, -.005]), WHITE));
    s.prism(P, -.02, -.005, G, { front: false });
  };
  const n = pick(28, 20, 10);
  plate(Array.from({ length: n }, (_, k) => [128 + Math.cos(k / n * T) * 73.5, 82 + Math.sin(k / n * T) * 75]));
  plate(far ? [[128, 168], [232, 342], [24, 342]] : [[122, 172], [134, 172], [230, 334], [226, 342], [30, 342], [26, 334]]);
  plate([[14, 366], [242, 366], [242, 496], [14, 496]]);
  if (!far) for (const y of [2.7, 2.92, 2.12, 2.3, 1.7, 1.95]) { s.box(0, y - .015, -.03, .3, .03, .02, D, { skip: 'f' }); s.box(0, y - .02, -.06, .1, .04, .07, D); }
}

// Winter snack stall, 2.3 x 1.5 x 2.3 m, serving towards -Z. aFlag: 1 tent colour, 2 price board, 4 bulb, 8 vinyl lit from inside, 16 lit counter.
function stall(s, pick) {
  const l = 2.3, d = 1.5, far = s.level === 2, ST = [.72, .73, .74], TUBE = [.55, .55, .55], K = [.13, .13, .14], f = (n, fn) => s.tag({ aFlag: n }, fn), V = WHITE;
  s.at(0, 0, 0, Math.PI, () => { // front is +Z from here
    // Cart: steel sheet body on castors, counter with a rolled edge, a splash guard.
    f(16, () => {
      s.box(0, .14, -.15, l - .3, .76, d - .55, [.55, .56, .57], { skip: far ? 'tb' : 't' });
      s.box(0, .9, -.08, l - .2, .05, d - .4, ST, { bevel: pick(.012, 0, 0), skip: far ? 'b' : '' });
      if (!far) { for (const x of [-.5, 0, .5]) s.plate(x * 1.3, .52, .3265, .58, .62, [.48, .49, .5]); s.box(0, .95, -.52, l - .3, .2, .015, ST); }
    });
    if (!far) for (const x of [-.85, .85]) for (const z of [-.5, .2]) s.at(x, .07, z, Math.PI / 2, () => { s.disc(0, 0, .02, .07, pick(10, 6), K); s.disc(0, 0, .02, .07, pick(10, 6), K); s.at(0, 0, 0, Math.PI, () => s.disc(0, 0, .02, .07, pick(10, 6), K)); });
    // Iron moulds in rows with their handles, one lid open.
    s.box(.35, .95, 0, .92, .09, .5, K, { skip: 'b' });
    if (!far) for (let i = 0; i < pick(6, 4); i++) { const x = .35 - .46 + .92 / pick(6, 4) * (i + .5), w = .92 / pick(6, 4) - .02; s.box(x, 1.04, 0, w, .03, .4, [.22, .2, .19], { skip: 'b', bevel: pick(.008, 0) }); s.box(x, 1.052, .26, .016, .014, .14, K); }
    // Steaming pot with skewers and a lid leaning on it.
    s.turn(-.5, -.05, far ? [[.2, .95], [.22, 1.17]] : [[.2, .95, ST, 1], [.21, 1.16, ST, 1], [.232, 1.165, ST, 1], [.232, 1.18, ST, 1], [.205, 1.18, ST, 1], [.2, 1.12]], pick(16, 10, 6), ST, { capTop: far });
    if (!far) { s.at(-.5, 1.125, -.05, 0, () => s.disc(0, 0, 0, .2, pick(16, 10), [.45, .27, .1]), -Math.PI / 2); ring(pick(9, 5), (a, k) => s.bar([-.5 + Math.sin(a) * .1, 1.12, -.05 + Math.cos(a) * .1], [-.5 + Math.sin(a) * .17, 1.27 + (k % 3) * .02, -.05 + Math.cos(a) * .17], .008, .008, [.75, .6, .38])); for (const k of [-1, 1]) s.box(-.5 + k * .245, 1.1, -.05, .04, .03, .09, ST); }
    // Tray of finished snacks, paper bags.
    f(16, () => {
      s.box(-.5, .95, .3, .5, .03, .28, ST, { skip: 'b' });
      for (let i = 0; i < pick(8, 4); i++) s.at(-.5 - .19 + (i % 4) * .125, .98, i > 3 ? .24 : .33, .3, () => s.box(0, 0, 0, .1, .04, .07, i % 3 ? [.8, .5, .2] : [.7, .38, .13], { skip: 'b', bevel: pick(.012, 0) }));
      if (!far) s.box(.98, .95, .25, .13, .2, .1, [.78, .66, .45], { taper: .012 });
    });
    if (far) s.box(-.5, .98, .3, .42, .04, .2, [.8, .5, .2], { skip: 'b' });
    // Gas bottle with its collar, behind the cart.
    s.turn(-.75, -.6, far ? [[.16, .02], [.16, .55], [.06, .68]] : [[.14, 0, [.6, .16, .11], 1], [.155, .04, [.85, .25, .18]], [.16, .12, [.85, .25, .18]], [.16, .5, [.85, .25, .18]], [.11, .6, [.85, .25, .18]], [.05, .63, GALV, 1], [.03, .63, GALV, 1], [.03, .7]], pick(14, 9, 6), [.85, .25, .18]);
    if (!far) s.turn(-.75, -.6, [[.085, .6], [.09, .73]], pick(10, 7), [.7, .2, .14], { capTop: false });
    // Tent: tube frame, gabled roof with an overhang, vinyl walls that sag a little, a scalloped valance and the rolled clear flap.
    for (const x of [-1, 1]) for (const z of [-1, 1]) s.tube([[x * (l / 2 - .05), 0, z * (d / 2 - .05)], [x * (l / 2 - .05), 2.2, z * (d / 2 - .05)]], .025, pick(8, 6, 4), TUBE, { caps: false });
    if (!far) for (const z of [-1, 1]) s.bar([-l / 2, 2.17, z * (d / 2 - .05)], [l / 2, 2.17, z * (d / 2 - .05)], .035, .035, TUBE, { caps: false });
    f(9, () => {
      const X = l / 2 + .1, zb = -d / 2 - .125, zf = d / 2 + .225, top = [[zb, 2.13], [-.05, 2.36], [zf, 2.15]];
      for (let i = 0; i < 2; i++) { const [a, ya] = top[i], [b, yb] = top[i + 1]; s.quad([-X, ya, a], [-X, yb, b], [X, yb, b], [X, ya, a], V); s.quad([X, ya - .02, a], [X, yb - .02, b], [-X, yb - .02, b], [-X, ya - .02, a], V); }
      for (const x of [-1, 1]) { const g = [[x * l / 2, 2.14, -d / 2], [x * l / 2, 2.17, d / 2], [x * l / 2, 2.345, -.05]]; s.tri(...g, V); s.tri(...g.slice().reverse(), V); }
      const wall = (x0, z0, x1, z1, y0, y1, m) => { for (let i = 0; i < m; i++) { const q = t => { const b = Math.sin(t * Math.PI * m) * 0 + (i + t) / m, k = Math.sin(b * Math.PI) * .025; return [x0 + (x1 - x0) * b + (z1 - z0) / 2 * k, z0 + (z1 - z0) * b - (x1 - x0) / 2 * k]; }, [a, b] = q(0), [c, e] = q(1); s.quad([a, y0, b], [c, y0, e], [c, y1, e], [a, y1, b], V); s.quad([c, y0, e], [a, y0, b], [a, y1, b], [c, y1, e], V); } };
      const m = pick(6, 3, 1);
      wall(-l / 2, -d / 2, l / 2, -d / 2, .9, 2.14, m); wall(-l / 2, -d / 2, -l / 2, d / 2, .9, 2.15, m); wall(l / 2, -d / 2, l / 2, d / 2, .9, 2.15, m);
      const w = pick(10, 6, 1); // valance
      for (let i = 0; i < w; i++) { const a = -l / 2 - .1 + (l + .2) / w * i, b = a + (l + .2) / w, z = zf, p = far ? [[a, 1.95], [b, 1.95], [b, 2.15], [a, 2.15]] : [[a, 1.98], [a + (b - a) * .25, 1.94], [a + (b - a) * .75, 1.94], [b, 1.98], [b, 2.15], [a, 2.15]]; s.face(p.map(([x, y]) => [x, y, z]), V); s.face(p.map(([x, y]) => [x, y, z - .004]).reverse(), V); }
    });
    if (!far) { s.tube([[-l / 2 + .05, 1.86, d / 2 - .06], [l / 2 - .05, 1.86, d / 2 - .06]], .075, pick(10, 6), [.86, .9, .92]); for (const x of [-.7, .7]) s.box(x, 1.775, d / 2 - .06, .03, .17, .165, [.5, .5, .5]); }
    else s.box(0, 1.78, d / 2 - .06, l - .1, .15, .1, [.86, .9, .92], { skip: 'k' });
    // Price board on the cart front, a bulb on its cord.
    f(18, () => decal(s, .2, .55, d / 2 - .25 + .01, .7, .5, WHITE)); if (!far) s.box(.2, .285, d / 2 - .262, .73, .53, .018, [.35, .24, .12], { skip: 'k' });
    f(4, () => s.turn(0, 0, far ? [[.03, 1.87], [.09, 1.95], [.03, 2.03]] : [[.02, 1.86], [.075, 1.9], [.09, 1.95], [.07, 2], [.03, 2.04]], pick(12, 8, 4), [1, .85, .55], { capBottom: true }));
    if (!far) s.bar([0, 2.04, 0], [0, 2.32, 0], .012, .012, K, { caps: false });
  });
}

// Double-circuit lattice tower, 50 m. Wires hang 3 m below the arm tips (33, 39 and 45 m) and from the two peaks; the line runs along Z.
export const TOWER = { H: 50, ARMS: [[.66, 7.5], [.78, 9], [.9, 7.5]], INS: 3, half: y => 4.2 + (1.1 - 4.2) * Math.min(1, y / 45) };
function tower(s, pick) {
  const S = '#a4a9ad', S2 = '#92979b', GLASSY = '#6d7f80', far = s.level === 2, hw = TOWER.half, C = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const rod = (a, b, w, col = S2) => s.bar(a, b, w, w, col, { caps: false, up: [0, 0, 1] });
  const lv = pick([0, 7, 13.5, 19.5, 24.5, 29, 33, 36, 39, 42, 45], [0, 7, 13.5, 19.5, 24.5, 29, 33, 39, 45], [0, 11, 21, 29, 37, 45]);
  for (const [x, z] of C) {
    s.box(x * hw(0), -1, z * hw(0), far ? .9 : 1.1, 1.35, far ? .9 : 1.1, CONC, { skip: 'b', taper: .12 });
    s.tube([[x * hw(0), .3, z * hw(0)], [x * hw(45), 45, z * hw(45)]], pick([.2, .13], [.2, .13], [.24, .17]), 4, S, { caps: false });
  }
  for (let i = 0; i < lv.length - 1; i++) {
    const y0 = lv[i], y1 = lv[i + 1], w0 = hw(y0), w1 = hw(y1), ym = (y0 * w1 + y1 * w0) / (w0 + w1), wm = hw(ym); // where the diagonals cross
    for (let k = 0; k < 4; k++) {
      const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4];
      rod([ax * w1, y1, az * w1], [bx * w1, y1, bz * w1], far ? .16 : .13);
      rod([ax * w0, y0 + (i ? 0 : .3), az * w0], [bx * w1, y1, bz * w1], far ? .15 : .1); rod([bx * w0, y0 + (i ? 0 : .3), bz * w0], [ax * w1, y1, az * w1], far ? .15 : .1);
      if (far) continue;
      const m = [(ax + bx) / 2 * wm, ym, (az + bz) / 2 * wm]; // redundant members in the tall lower panels
      if (i < pick(5, 3)) { const h = (y0 + ym) / 2, wh = hw(h), g = t => [ax * wh * (1 - t) + bx * wh * t, h, az * wh * (1 - t) + bz * wh * t]; rod(g(0), g(.25), .07); rod(g(.75), g(1), .07); if (!s.level) { const q = (ym + y1) / 2, wq = hw(q), e = t => [ax * wq * (1 - t) + bx * wq * t, q, az * wq * (1 - t) + bz * wq * t]; rod(e(0), e(.25), .07); rod(e(.75), e(1), .07); } }
      if (!s.level && i < 6) s.at(m[0], m[1], m[2], Math.atan2(ax + bx, az + bz), () => { s.plate(0, 0, .06, .5, .4, S); }); // gusset
    }
    if (!s.level && i % 2) { rod([w1, y1, w1], [-w1, y1, -w1], .07); rod([-w1, y1, w1], [w1, y1, -w1], .07); }
  }
  for (const [f, L] of TOWER.ARMS) {
    const y = TOWER.H * f, w = hw(Math.min(y, 45)), wl = hw(y - 2.2);
    for (const k of [1, -1]) {
      const tip = [k * (w + L), y, 0], n = pick(4, 3, 0);
      for (const z of [1, -1]) {
        rod([k * w, y, z * w], tip, far ? .17 : .13, S); if (!far || z > 0) rod([k * wl, y - 2.2, far ? 0 : z * wl], tip, far ? .15 : .11, S);
        let last = null;
        for (let i = 0; i <= n && n; i++) { const t = i / (n + .6), up = [k * (w + L * t), y, z * w * (1 - t)], dn = [k * (wl + (w + L - wl) * t), y - 2.2 * (1 - t), z * wl * (1 - t)]; if (i) { rod(up, dn, .07); rod(last, up, .07); } last = dn; }
      }
      for (let i = 1; i < n; i++) { const t = i / (n + .6), q = w * (1 - t), x = k * (w + L * t); rod([x, y, q], [x, y, -q], .07); if (!s.level) rod([x, y, q], [k * (w + L * (i + 1) / (n + .6)), y, -w * (1 - (i + 1) / (n + .6))], .06); }
      // Insulator string.
      if (far) s.bar(tip, [tip[0], y - 3, 0], .22, .22, GLASSY, { caps: false, up: [0, 0, 1] });
      else { const m = pick(8, 4), P = [[.03, y - 3]]; for (let i = 0; i < m; i++) { const b = y - 2.75 + i * 2.4 / m, h = 2.4 / m; P.push([.05, b], [.19, b + h * .25, , 1], [.05, b + h * .6]); } P.push([.03, y]); s.turn(tip[0], 0, P.map(p => [p[0], p[1], p[2], p[3]]), pick(8, 5), GLASSY, { capTop: false }); s.box(tip[0], y - 3.08, 0, .1, .1, .6, S2); }
    }
  }
  for (const k of [1, -1]) { // earth wire peaks
    const w = hw(45), tip = [k * 3.2, 50, 0]; for (const z of [1, -1]) { rod([k * w, 45, z * w], tip, far ? .16 : .12, S); if (!far) rod([-k * w * .2, 45, z * w], tip, .08); }
    if (!far) for (const t of [.35, .68]) rod([k * (w + (3.2 - w) * t), 45 + 5 * t, w * (1 - t)], [k * (w + (3.2 - w) * t), 45 + 5 * t, -w * (1 - t)], .07);
  }
  if (!far) { // number and warning plates, climbing guard
    const z = hw(4) + .1; s.box(0, 3.5, z - .05, .9, .6, .04, '#e8e6da'); s.box(1, 3.5, z - .05, .6, .6, .04, '#d9a50f');
    if (!s.level) for (let i = 0; i < 26; i++) { const y = 3 + i * 1.6, w = hw(y); s.bar([w, y, w], [w + .2, y, w + (i & 1 ? .2 : 0)], .03, .03, S2, { caps: false }); }
  }
}

const NO_UV = [-1, -1];
// name: [model, attributes besides position, normal and colour with their usual value]
export const MODELS = {
  lamp: [(s, p) => lamp(s, p, false)], lampTee: [(s, p) => lamp(s, p, true)],
  pole: [pole, { aFold: 0 }], signal: [signal],
  shelter: [shelter, { aKind: 0, uv: [.5, .5] }],
  alley: [alley, { uv: [.17, .03], aPart: 0, aGlow: 0 }],
  cabinet: [cabinet], kiosks: [kiosks, { uv: NO_UV, aPart: 0 }], speed: [speed, { uv: NO_UV }],
  fence: [fence], school: [school, { uv: NO_UV }], stall: [stall, { uv: NO_UV, aFlag: 0 }], tower: [tower],
};

// level 0 detailed, 1 standard, 2 far
export function roadModel(THREE, name, level = 1) {
  const [model, extra] = MODELS[name];
  let solid = 0;
  const g = geometry(THREE, (s, pick) => { s.solid = () => { solid = s.I.length; }; model(s, pick); }, level, extra);
  if (solid) g.userData.solid = solid;
  if (name === 'pole') { // the transformer is folded into a point inside the pole; morph 0 opens it
    const P = g.attributes.position, F = g.attributes.aFold, d = [];
    for (let i = 0; i < P.count; i++) {
      const f = F.getX(i), x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      d.push(f * x, f * (y - 7), f * z); if (f) P.setXYZ(i, 0, 7, 0);
    }
    g.deleteAttribute('aFold');
    g.morphAttributes.position = [new THREE.Float32BufferAttribute(d, 3)]; g.morphTargetsRelative = true;
  }
  return g;
}
// The detailed and far shapes are made once and shared by every mesh that uses them.
const made = new Map();
const shared = (THREE, name, level) => made.get(name + level) || made.set(name + level, roadModel(THREE, name, level)).get(name + level);
// Versions for an instanced mesh whose geometry is roadModel(THREE, name). split: its shader reads the instance attributes.
// Use and weather (prop-wear.js). The cabinet has its own (props-ext/cabinet-wear.js). Glass and screens of the shelter stay clean.
const WEAR = { lamp: {}, lampTee: {}, pole: { amount: 1.1 }, signal: {}, shelter: { where: 'step(vKind, .5) + step(6.5, vKind) * step(vKind, 7.5)', amount: .8 },
  alley: {}, kiosks: { amount: .7 }, speed: { amount: .6 }, fence: {}, school: { amount: .6 }, stall: { amount: .6 }, tower: {} };
export const roadLevels = (THREE, scene, mesh, name, split) => {
  if (WEAR[name]) wearProp(mesh.material, WEAR[name]);
  return attachLevels({ scene, mesh, split, hi: () => shared(THREE, name, 0), far: () => shared(THREE, name, 2) });
};
// The same for a mesh of the bundle that was built with a stand-in shape (src/props/streetlights.js dressRoad).
export function dress(THREE, scene, mesh, name, split) {
  mesh.geometry = roadModel(THREE, name);
  if (mesh.count) mesh.computeBoundingSphere();
  const levels = roadLevels(THREE, scene, mesh, name, split);
  mesh.addEventListener('dispose', () => { levels.dispose(); mesh.geometry.dispose(); });
}
