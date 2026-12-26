// Road and pavement props made in code, each in a detailed, a standard and a far version (app-ext/prop-shape.js).
// Typical Korean street furniture: sizes and shapes are estimates, not surveys, and carry no maker's mark. Every prop keeps the
// ground position, outline, light heights and lettered faces of the shape it replaces, so placement, collision, wires, lamps,
// signal lenses and drawn text fit without a change. Arrays are linear colours that a shader or a texture relies on.
import { geometry } from './prop-shape.js';
import { attachLevels } from './prop-levels.js';
import { streetLit, wearProp } from './prop-wear.js';

const T = Math.PI * 2, GALV = '#a9aeb2', ZINC = '#8f969b', DARK = '#34393e', IRON = '#25292c', CONC = '#a5a199', BLACK = '#17191b', WHITE = [1, 1, 1];
const ring = (n, f, phase = 0) => { for (let k = 0; k < n; k++) f((k + phase) / n * T, k); };
const bolt = (s, x, y, z, r = .012, h = .016, col = ZINC) => s.turn(x, z, [[r, y], [r, y + h]], 6, col, { sharp: true });
// A flat face with its own part of a texture: uv runs from the lower left to the upper right corner as seen from the front.
const decal = (s, x, y, z, w, h, col, [u0, v0, u1, v1] = [0, 0, 1, 1], yaw = 0, more) =>
  s.at(x, y, z, yaw, () => s.tag({ uv: p => [u0 + (p[0] / w + .5) * (u1 - u0), v0 + (p[1] / h + .5) * (v1 - v0)], ...more }, () => s.plate(0, 0, 0, w, h, col)));

// Street light: tapered steel pole, a swept arm and a flat LED head. The lens stays at 9.915 m, 2.2 m out.
// The shaft tapers from 19 cm to 8 cm: catalogue 10 m poles are 175 to 189 mm at the foot and 75 mm at the top
// (www2.panasonic.biz taperd-pole/lineup, Japanese standard poles, taken as an estimate for Seoul). Foot cover and number plate are estimates.
export const lampRadius = y => .095 - (y - .66) * .0061; // of the shaft at height y; the bills of props-ext/pole-stickers.js lie on it
function lamp(s, pick, tee) {
  const POLE = [.33, .35, .37], CAST = [.18, .19, .2], SEAM = [.095, .106, .115], LED = [.84, .9, .97], n = pick(12, 8, 5);
  const R = lampRadius;
  s.turn(0, 0, pick(
    [[.24, -.3, CAST, 1], [.24, .02, CAST, 1], [.225, .05, CAST, 1], [.17, .07, CAST], [.145, .16, CAST], [.122, .5, CAST], [.114, .585, SEAM, 1], [.118, .59, SEAM, 1], [.118, .655, SEAM, 1], [R(.66), .66, POLE, 1], [R(9.62), 9.62, SEAM, 1], [.06, 9.625, SEAM, 1], [.06, 9.86, SEAM, 1], [.048, 9.9, SEAM], [.02, 9.95]],
    [[.24, -.3, CAST, 1], [.24, .03, CAST, 1], [.17, .07, CAST], [.114, .585, SEAM, 1], [.118, .655, SEAM, 1], [R(.66), .66, POLE, 1], [R(9.62), 9.62, SEAM, 1], [.06, 9.63, SEAM, 1], [.06, 9.86, SEAM, 1], [.02, 9.95]],
    [[.2, -.1, CAST, 1], [.118, .655, POLE, 1], [.045, 9.9]]), n, POLE, { capTop: s.level < 2 });
  if (s.level < 2) {
    ring(pick(8, 4), a => bolt(s, Math.sin(a) * .205, .04, Math.cos(a) * .212, .017, .035, POLE), .5);
    // Service hatch towards the pavement, with its frame and lock.
    s.at(-.088, 0, 0, -Math.PI / 2, () => {
      s.box(0, .92, -.03, .1, .44, .036, SEAM, { skip: 'k', bevel: pick(.01, 0) });
      s.box(0, .94, .006, .078, .4, .008, CAST, { skip: 'k' });
      if (!s.level) { for (const y of [.97, 1.24]) s.box(.042, y, .006, .01, .05, .014, POLE, { skip: 'k' }); s.disc(0, 1.3, .0145, .009, 6, POLE); }
      // Management number plate (every Seoul lamp has a number to quote when it fails), strapped by the two bands. Not legible.
      s.box(0, 1.755, .003, .09, .145, .006, [.72, .74, .72], { skip: 'k' });
      if (!s.level) for (const [y, w] of [[1.86, .06], [1.828, .066], [1.796, .042]]) s.plate(0, y, .0095, w, .014, SEAM);
    });
    for (const y of pick([1.73, 1.89, 4.2], [1.73, 1.89])) s.turn(0, 0, [[R(y) + .004, y], [R(y) + .004, y + .03]], n, SEAM, { sharp: true, capTop: false });
  }
  for (const k of tee ? [1, -1] : [1]) s.at(0, 0, 0, k < 0 ? Math.PI : 0, () => {
    const X = tee ? 1.1 : 2.2, a = X - .33;
    s.tube(pick([[.05, 9.7, 0], [X * .16, 9.83, 0], [X * .36, 9.93, 0], [X * .58, 9.985, 0], [a + .05, 10, 0]], [[.05, 9.7, 0], [X * .22, 9.87, 0], [X * .52, 9.975, 0], [a + .05, 10, 0]], [[.02, 9.72, 0], [X * .35, 9.93, 0], [a, 10, 0]]),
      pick([.042, .04, .037, .034, .031], [.042, .038, .034, .031], [.042, .037, .033]), pick(8, 6, 4), POLE, { caps: false });
    if (s.level < 2) s.box(.065, 9.64, 0, .08, .13, .1, SEAM, { skip: s.level ? 'b' : '' });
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

// Concrete utility pole of a Seoul alley: the 14 m KEPCO distribution pole. 2.4 m of it are in the ground and 11.6 m above, as in the
// table of its training centre (koreascience.kr/article/CFKO200703977435914.pdf: 10 m pole 1.7 m deep, 12 m 2.0, 14 m 2.4, 16 m 2.5).
// It is 190 mm across at the top and widens by 1/75 to 377 mm at the butt (koreascience.kr/article/JAKO201405458147584.pdf, table 1).
// Lines of 22.9 kV usually stand on 14 m or more (namu.wiki, utility pole); that an alley pole is the 14 m one is an estimate.
// Top to bottom as distribution poles are dressed here: earth wire on the top iron, three 22.9 kV line posts on the crossarm (10.9 m),
// cut-outs, transformers, low voltage rack, telephone and cable bundles with closures and coiled slack, the alley light, and at hand
// height a studded sheet that keeps bills off above the striped guard. The wires (app-ext/service-drops.js POWER, BUNDLES) pass the
// same points. +X points away from the road, -X over it. A quarter of the poles carry a transformer (fold 1), some of them a bank of
// three single phase ones round the pole (fold 2 adds the outer two). Climbing steps start above 1.8 m. Other sizes and heights are
// estimates; the plate carries lines, not a real number.
export const POLE_LAMP = [-1.6, 5.2]; // over the light pool of streetlights.js (ALLEY_LAMP)
function pole(s, pick) {
  const C = [.6, .6, .57], STEEL = [.3, .31, .32], CAN = [.42, .47, .45], POR = [.42, .4, .36], RUB = [.028, .03, .033], n = pick(12, 8, 4), r = y => .095 + (11.6 - y) / 150, far = s.level === 2, up = { caps: false, up: [0, 0, 1] };
  const wire = (path, q = .011) => s.tube(path, q, 3, RUB, { caps: false });
  s.turn(0, 0, !far ? [[r(-.5), -.5], [r(11.56), 11.56, C], [r(11.6) - .03, 11.6]] : [[r(-.2), -.2], [r(11.6), 11.6]], n, C);
  // Striped guard sleeve, and above it the studded sheet against bills.
  const Y = [.85, .51, .04], K = [.046, .052, .06], STUD = [.3, .33, .32];
  s.turn(0, 0, far ? [[r(.4) + .008, .4, [.4, .28, .05], 1], [r(1.05) + .008, 1.05, STUD, 1], [r(1.95) + .007, 1.95, STUD, 1]] : [[r(.4) + .006, .4, K, 1], [r(.53) + .008, .53, Y, 1], [r(.66) + .008, .66, K, 1], [r(.79) + .008, .79, Y, 1], [r(.92) + .008, .92, K, 1], [r(1.05) + .008, 1.05, STUD, 1], [r(1.95) + .007, 1.95, STUD, 1]], n, K, { capTop: false });
  if (!s.level) for (let j = 0; j < 8; j++) ring(10, a => { // studs, in offset rows
    const y = 1.11 + j * .11, q = r(y) * .966 + .006, c = [Math.sin(a) * (q + .014), y, Math.cos(a) * (q + .014)], e = (da, dy) => [Math.sin(a + da) * q, y + dy, Math.cos(a + da) * q], k = [e(-.11, -.014), e(.11, -.014), e(0, .024)];
    k.forEach((p, i) => s.tri(p, k[(i + 1) % 3], c, STUD));
  }, j % 2 ? 0 : .5);
  if (!far) {
    // Switch box of the light with its conduit, number plate towards the road, steel bands.
    s.box(0, 2.28, .19, .19, .34, .1, [.25, .27, .26], { skip: 'k', bevel: pick(.012, 0) });
    s.plate(0, 2.5, .2415, .13, .05, [.06, .065, .06]);
    s.tube([[.05, 0, .186], [.05, 2.28, .175]], .017, pick(6, 3), STEEL, { caps: false });
    s.tube([[-.04, 2.62, .165], [-.04, 5.1, .148]], .014, pick(6, 3), STEEL, { caps: false });
    s.at(-r(2.27) - .004, 2.27, 0, -Math.PI / 2, () => {
      s.box(0, -.16, 0, .15, .32, .012, [.78, .79, .76], { skip: 'k' });
      for (const [y, w, h] of pick([[.11, .11, .03], [.055, .09, .024], [-.01, .11, .04], [-.07, .11, .022], [-.115, .08, .022]], [[.09, .1, .05], [-.03, .1, .06]])) s.plate(0, y, .0135, w, h, [.03, .035, .04]);
    });
    for (const y of pick([2.13, 2.38, 5.35, 6.1, 6.38, 7.82, 8.5], [6.2, 8.5])) s.turn(0, 0, [[r(y) + .007, y], [r(y) + .007, y + .035]], n, STEEL, { sharp: true, capTop: false });
    // Climbing steps on alternate sides.
    for (let i = 0; i < pick(18, 6); i++) { const y = 2.1 + (s.level ? i * 1.35 : i * .45), k = i & 1 ? -1 : 1; s.bar([k * r(y) * .9, y, 0], [k * (r(y) + .13), y, 0], .02, .02, STEEL, { caps: !s.level }); }
    // Earth wire iron on the top, low voltage rack with three spools towards the houses.
    s.bar([0, 11.15, r(11.2) + .012], [0, 11.77, r(11.2) + .012], .045, .02, STEEL, { up: [0, 0, 1] }); s.box(0, 11.765, .06, .05, .06, .18, STEEL);
    s.box(r(8) + .012, 7.82, 0, .03, .74, .05, STEEL, { skip: 'l' });
    for (const y of [7.94, 8.18, 8.42]) { if (!s.level) s.box(.2, y - .05, 0, .11, .012, .04, STEEL, { skip: 'l' }); s.turn(.24, 0, pick([[.026, y - .036, POR, 1], [.042, y - .03, POR, 1], [.03, y, POR, 1], [.042, y + .03, POR, 1], [.026, y + .036]], [[.042, y - .036, POR, 1], [.036, y + .036]]), pick(8, 4), POR); }
    // Communication lines: brackets that hold the bundles off the pole, closures lashed under them, coils of slack, loose tails.
    s.box(.21, 6.33, 0, .24, .035, .05, STEEL, { skip: 'l' }); s.box(-.19, 6.03, 0, .2, .035, .05, STEEL, { skip: 'r' });
    s.tube([[.31, 6.05, -.62], [.31, 6.04, .06]], .085, pick(8, 5), IRON); s.tube([[-.28, 5.8, .1], [-.28, 5.81, .58]], .065, pick(8, 5), IRON);
    if (!s.level) for (const z of [-.5, -.06]) s.tube([[.31, 6.048, z - .018], [.31, 6.046, z + .018]], .095, 8, IRON);
    if (!s.level) for (const z of [-.5, -.06]) s.bar([.31, 6.12, z], [.3, 6.33, z], .014, .006, STEEL, up);
    if (!s.level) for (const z of [.2, .5]) s.bar([-.28, 5.86, z], [-.27, 6.03, z], .014, .006, STEEL, up);
    for (const [x, y, z, R, yaw] of [[.05, 5.98, .2, .26, .12], [-.07, 6.08, -.21, .3, -.2]]) s.at(x, y, z, yaw, () => {
      const m = pick(10, 9);
      for (let q = 0; q < pick(2, 1); q++) s.tube(Array.from({ length: m }, (_, k) => { const a = k / m * T; return [Math.cos(a) * R * (.8 + q * .06), Math.sin(a) * R * (1.12 - q * .05) - q * .015, (q - .5) * .026]; }), pick(.015, .022), pick(4, 3), RUB, { caps: false, closed: true });
    });
    // The bundles run past the pole in one piece, thicker where the cables are gathered on the bracket.
    s.tube([[.3, 6.32, -.55], [.3, 6.36, 0], [.3, 6.32, .55]], pick([.03, .062, .03], [.03, .062, .03]), pick(7, 4), RUB, { caps: false }); s.tube([[-.27, 6.02, -.45], [-.27, 6.06, 0], [-.27, 6.02, .45]], [.024, .048, .024], pick(6, 3), RUB, { caps: false });
    wire([[.3, 6.33, -.2], [.42, 6.2, -.74], [.31, 6.05, -.62]], pick(.018, .02)); if (!s.level) wire([[.31, 6.04, .06], [.31, 5.86, .3], [.14, 5.8, .27], [.05, 6.2, .2]], .016);
    if (!s.level) { wire([[-.27, 6.04, -.2], [-.3, 5.8, -.3], [-.12, 5.72, -.24]]); wire([[-.28, 5.81, .58], [-.22, 5.62, .5], [0, 5.72, .23]]); wire([[.2, 7.94, .05], [.18, 7.4, .1], [.12, 6.9, .11], [.16, 6.4, .1]]); wire([[-.04, 5.1, .148], [-.1, 5.6, .15], [-.11, 7.2, .1], [.06, 7.9, .14], [.2, 8.18, .06]], .009); }
  } else s.box(.3, 5.96, -.28, .16, .18, .7, IRON, { skip: 'b' });
  // Crossarm. Line posts hold the wires at 10.9 m.
  const arm = (y, half, z) => {
    s.box(0, y - .045, z, half * 2, .09, .07, STEEL, { skip: far ? 'lr' : '' });
    if (far) return;
    if (!s.level || z > 0) for (const k of [-1, 1]) s.bar([k * half * .62, y - .03, z * .93], [k * .1, y - .5, z * .86], .035, .012, STEEL, up);
    s.box(0, y - .06, z * .43, .2, .12, .13, STEEL);
  };
  const post = (x, y, z, h, w = .05) => { // a porcelain post with sheds
    const m = far ? 0 : pick(3, 1), P = [[w * .7, y, POR, 1]];
    for (let i = 0; i < m; i++) { const b = y + h * i / m, d = h / m; P.push([w * 1.3, b + d * .22, POR, 1], [w * .72, b + d * .8, POR, 1]); }
    P.push([w * .5, y + h]); s.turn(x, z, P, pick(6, 5, 3), POR, { capTop: !s.level });
  };
  arm(10.6, .9, .12); if (!far) for (const x of [-.8, .4, .8]) post(x, 10.645, .12, .26);
  // Alley light over the road: bent arm, flat head, lens facing down.
  const [LX, LY] = POLE_LAMP, G = [.33, .35, .37], hood = [.18, .19, .2];
  s.tube(pick([[-.1, 4.72, 0], [-.45, 5, 0], [-.9, 5.17, 0], [LX + .24, 5.23, 0]], [[-.1, 4.72, 0], [-.6, 5.09, 0], [LX + .24, 5.23, 0]], [[-.1, 4.74, 0], [LX + .24, 5.23, 0]]), .024, pick(8, 5, 3), G, { caps: false });
  if (!far) { s.box(-.17, 4.6, 0, .05, .26, .1, G, { skip: 'r' }); s.prism([[LX - .29, LY], [LX + .27, LY], [LX + .27, LY + .075], [LX + .1, LY + .1], [LX - .29, LY + .04]], -.11, .11, hood, { edges: i => i }); }
  else s.box(LX, LY, 0, .56, .07, .22, hood, { skip: 'bk' });
  if (!s.level) { s.turn(LX + .16, 0, [[.026, 5.29], [.026, 5.33], [.018, 5.345]], 8, RUB); for (let i = 0; i < 4; i++) s.box(LX - .16 + i * .06, LY + .06, 0, .01, .035, .17, G, { skip: 'b' }); }
  s.at(LX, LY - .001, 0, 0, () => s.quad([-.27, 0, -.1], [.25, 0, -.1], [.25, 0, .1], [-.27, 0, .1], [.62, .64, .62]));
  // Transformers hang from a band round the pole: one behind it, and in a bank one more on each side. Each has its cut-out switch and
  // arrester on an arm of their own under the line, and leads down to the rack.
  const can = (X, z, cx) => {
    const m = pick(10, X ? 6 : 8, 4), Y = 8.55, out = Math.atan2(X, z), d = Math.hypot(X, z), nx = X / d, nz = z / d;
    s.at(X, Y - 6.5, z, out, () => { // drawn round its own axis, front away from the pole
      s.turn(0, 0, !far ? [[.225, 6.5, CAN, 1], [.24, 6.52, CAN, 1], [.24, 7.38, CAN, 1], [.262, 7.385, CAN, 1], [.262, 7.42, CAN, 1], [.21, 7.47, CAN, 1], [.05, 7.5]].filter((_, i) => !s.level || i > 1 && i !== 3 && i !== 5 || !i) : [[.25, 6.5, CAN, 1], [.23, 7.46, CAN, 1]], m, CAN, { capBottom: !far });
      if (far) return;
      for (let i = 0; i < pick(2, 0); i++) s.at(0, 0, 0, [.85, -.85][i], () => s.box(0, 6.62, .26, .014, .62, .05, CAN, { skip: 'k' })); // cooling fins
      if (!s.level) { s.plate(0, 6.92, .2415, .12, .09, [.72, .73, .7]); for (const x of [-.09, 0, .09]) s.at(x, 7.24, .235, 0, () => s.turn(0, 0, [[.028, 0, RUB, 1], [.024, .07]], 4, RUB), Math.PI / 2); }
      if (!s.level || !X) post(0, 7.46, 0, .3, .036); if (!s.level) s.turn(0, 0, [[.014, 7.76], [.01, 7.8]], 4, STEEL);
      for (const y of pick([6.72, 7.2], [6.96])) s.box(0, y, -.27, .1, .09, .1, STEEL, { skip: 'k' }); // hanger between can and band
    });
    if (far) return;
    s.at(cx, 9.76, -.24, 0, () => { post(0, 0, 0, .34, .04); s.bar([0, .02, -.1], [0, .34, -.08], .022, .022, [.35, .1, .05], { caps: false }); if (!s.level) for (const y of [.01, .32]) s.box(0, y, -.045, .04, .025, .13, STEEL); }, -.28);
    if (!s.level) s.box(cx, 9.88, -.19, .04, .05, .12, STEEL); if (!s.level) post(cx + .13, 10.065, -.14, .2, .034);
    const hx = cx < 0 ? -.8 : cx < .3 ? .4 : .8;
    if (!s.level || !X) wire([[hx, 10.9, .1], ...pick([[(hx + cx) / 2, 10.5, -.16]], []), [cx, 10.12, -.34]], .008);
    wire([[cx, 9.76, -.24], ...pick([[(cx + X) / 2, 9.6, z * .6 - .2]], []), [X, 9.86, z]], .008);
    wire([[X + nx * .27, 9.29, z + nz * .27], [X + nx * .32, 9.05, z + nz * .32], [X * .6 + .08, 8.42, z * .7], [.24, 8.42, 0]], .014);
  };
  s.tag({ aFold: 1 }, () => {
    can(0, -.44, 0); arm(10.02, .75, -.12);
    for (const y of [8.77, 9.25]) if (!far) s.turn(0, 0, [[r(y) + .012, y], [r(y) + .012, y + .09]], n, STEEL, { sharp: true, capTop: false });
  });
  s.tag({ aFold: 2 }, () => { can(-.46, .02, -.45); can(.46, .02, .45); });
}

// Seven bars of a digit: [x, y, width, height]. Top, middle, bottom, upper left, upper right, lower left, lower right.
const SEGMENTS = [[0, .075, .05, .013], [0, 0, .05, .013], [0, -.075, .05, .013], [-.032, .038, .013, .058], [.032, .038, .013, .058], [-.032, -.038, .013, .058], [.032, -.038, .013, .058]];
// Figures of the pedestrian lamps: [height of the lamp, lens slot, green, head, limbs [from, to, width]]. Proportions by eye (estimate).
const FIGURES = [
  [3.21, 4, 0, [0, .082], [[0, .052, 0, -.02, .05], [-.034, .05, -.036, -.022, .014], [.034, .05, .036, -.022, .014], [-.0135, -.02, -.0135, -.104, .021], [.0135, -.02, .0135, -.104, .021]]],
  [2.89, 5, 1, [-.012, .082], [[-.004, .054, .004, -.018, .042], [-.01, .046, -.046, .012, .015], [-.046, .014, -.062, -.004, .013], [.008, .046, .038, .01, .015], [.038, .012, .034, -.012, .013],
    [-.004, -.012, -.03, -.058, .021], [-.03, -.054, -.052, -.102, .018], [.008, -.012, .024, -.058, .021], [.024, -.054, .054, -.098, .018]]],
];
// Which bars each digit lights, bit 0 = top.
export const DIGITS = [125, 80, 55, 87, 90, 79, 111, 81, 127, 95];

// Four lamps in a row: the case is 1420 x 355 mm with 300 mm lamps, one unit every 355 mm (Road Traffic Act rules, table 3,
// www.law.go.kr flSeq=144234863). [x of the middle, y, spacing, lamp radius]. The back plate round it is an estimate.
const HEAD = [3.92, 5.79, .355, .15];
// How a head is seen. A 300 mm lamp 60 m away is 4 pixels on a 720p screen, while an eye at the wheel reads it with ease. So the
// heads are drawn SIZE times the real size and grow a little with distance, never past MOST. The arm reaches over the lanes it
// serves: its instance matrix is longer along x by S, and the shader turns that back into (S - 1) * PER more metres of arm, so that
// post, plate and heads keep their shape. Arms on wide Seoul roads run to about 12 m. All these numbers are estimates.
const SIZE = 1.4, MOST = 3, PER = 5, LONGEST = 10.5;
// S for a post at x, z facing yaw at the junction L: the head hangs over the middle of the lanes between the kerb and the centre line.
export const armScale = (L, x, z, yaw) => {
  const off = Math.abs((z - L[1]) * Math.sin(yaw) - (x - L[0]) * Math.cos(yaw));
  return 1 + (Math.min(LONGEST, Math.max(HEAD[0], off * .55)) - HEAD[0]) / PER;
};
const MATRIX = `
#if defined(USE_BATCHING)
mat4 armM = batchingMatrix;
#elif defined(USE_INSTANCING)
mat4 armM = instanceMatrix;
#else
mat4 armM = mat4(1.);
#endif
float armS = length(armM[0].xyz);`;
// near: the eye is known (not in a shadow pass, whose camera is the sun)
const armShape = near => `{${MATRIX}
  float armD = (armS - 1.) * ${PER.toFixed(1)};
  vec3 armC = position.y > 2.5 && position.y < 3.6 ? vec3(0., 3.05, 0.) : vec3(${HEAD[0]}, ${HEAD[1]}, 0.);
  bool walk = armC.x < 1., lampHead = position.x > 2.95 && position.x < 5.;
  float armK = ${SIZE.toFixed(2)};
  ${near ? `float armE = distance((modelMatrix * armM * vec4(walk ? 0. : (armC.x + armD) / armS, armC.y, 0., 1.)).xyz, cameraPosition);
  armK *= clamp(pow(armE / (walk ? 14. : 22.), .65), 1., ${(MOST / SIZE).toFixed(2)});` : ''}
  if (walk || lampHead) transformed = armC + (transformed - armC) * armK;
  if (position.x > 2.95) transformed.x += armD + (lampHead ? 0. : .3);
  transformed.x /= armS;
}`;
const armed = (m, near, key) => {
  const first = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) {
    first?.call(this, s, r);
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n{${MATRIX}\n  objectNormal.x *= armS;\n}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + armShape(near));
  };
  if (key) m.customProgramCacheKey = () => key;
  return m;
};
// Traffic light: tapered pole, mast arm to 5.2 m, one four-lamp head facing -Z and two pedestrian heads. The lamps are a mesh of
// their own (countdown below): hoods and housings are built around those.
function signal(s, pick) {
  const P = [.319, .342, .366], D = [.133, .147, .171], B = [.01, .012, .014], VISOR = [.005, .006, .007], BACK = [.03, .033, .036], EDGE = [.871, .888, .913], Y = [.708, .418, .018], n = pick(12, 8, 5);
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
    const [, , D4, LR] = HEAD, W = D4 * 2;
    s.box(0, -.28, .115, 1.66, .56, .03, B);
    s.at(0, 0, .1465, 0, () => { for (const [x, y, w, h] of [[0, .252, 1.604, .03], [0, -.252, 1.604, .03], [.787, 0, .03, .474], [-.787, 0, .03, .474]]) if (s.level < 2) s.plate(x, y, 0, w, h, EDGE); });
    s.box(0, -.1775, .17, W * 2, .355, .24, B, { bevel: pick(.02, .02, 0), skip: 'k' });
    for (let i = 0; i < 4; i++) hood((1.5 - i) * D4, 0, .286, LR + .014, .27);
    // Seen from behind: the backs of the four lamp units stand out of the board, on the two rails that hold them (estimate).
    if (s.level < 2) s.at(0, 0, .116, Math.PI, () => {
      for (let i = 0; i < 4; i++) s.box((i - 1.5) * D4, -.165, .016, .335, .33, .034, BACK, { skip: 'k', bevel: pick(.02, 0) });
      for (const y of [-.22, .195]) s.box(0, y, .012, 1.56, .025, .024, D, { skip: 'k' });
    });
  });
  function hood(x, y, z, r, len) { // open below, longer above
    const m = pick(11, 9, 3), e = (k, q, zz) => { const a = -.35 + k / m * (Math.PI + .7); return [x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, zz]; }, reach = k => z + len * (.42 + .58 * Math.sin(Math.max(0, Math.min(Math.PI, -.35 + k / m * (Math.PI + .7)))));
    for (let k = 0; k < m; k++) {
      s.quad(e(k, 1, z), e(k, 1, reach(k)), e(k + 1, 1, reach(k + 1)), e(k + 1, 1, z), VISOR);
      s.quad(e(k + 1, .96, z), e(k + 1, .96, reach(k + 1)), e(k, .96, reach(k)), e(k, .96, z), VISOR);
      if (!s.level) s.quad(e(k, 1, reach(k)), e(k, .96, reach(k)), e(k + 1, .96, reach(k + 1)), e(k + 1, 1, reach(k + 1)), VISOR);
    }
  }
  // Pedestrian head on the pole, and beside its green lamp the box that counts down the seconds left to cross (size estimated).
  // The digits are dark here; the lit ones and the figures belong to the lens mesh (countdown below), which knows the phase.
  // One faces the walkers coming along the road, the other those who cross the road itself: a post in Korea carries both.
  for (const yaw of [Math.PI, Math.PI / 2]) s.at(0, 3.05, 0, yaw, () => {
    s.box(0, -.37, .27, .38, .74, .018, B);
    if (s.level < 2) { s.box(0, -.02, .06, .08, .1, .22, D); s.box(0, .2, .06, .08, .05, .22, D); s.at(0, 0, .2805, 0, () => { for (const [x, y, w, h] of [[0, .359, .38, .02], [0, -.359, .38, .02], [.18, 0, .02, .7], [-.18, 0, .02, .7]]) s.plate(x, y, 0, w, h, EDGE); }); }
    s.box(0, -.33, .28, .32, .66, .1, B, { bevel: pick(.025, .02, 0), skip: 'k' });
    s.box(.35, -.33, .27, .27, .3, .11, B, { bevel: pick(.02, 0, 0) });
    if (s.level < 2) {
      s.box(.205, -.2, .285, .06, .05, .04, D); s.box(.175, -.29, .24, .3, .035, .03, D);
      s.plate(.35, -.18, .3815, .22, .21, [.018, .02, .022]);
      s.box(.35, -.045, .38, .25, .01, .11, VISOR, { skip: 'k' }); for (const x of [.23, .47]) s.box(x, -.16, .38, .01, .12, .07, VISOR, { skip: 'k' });
      for (const x of [.3, .4]) for (const [a, b, w, h] of pick(SEGMENTS, [])) s.plate(x + a, -.18 + b, .383, w, h, [.055, .06, .06]);
    }
    for (const y of [.16, -.16]) {
      if (s.level === 2) { s.box(0, y + .085, .38, .25, .012, .15, VISOR, { skip: 'k' }); continue; }
      const f = pick(.17, .17), a = .125, b = .1; // square hood, cut back towards the bottom
      const U = [[-a, b, f], [a, b, f], [a, -b, .05], [-a, -b, .05]];
      for (let k = 0; k < 3; k++) { const [q, w] = [[3, 0], [0, 1], [1, 2]][k], A = U[q], C = U[w]; const p = (v, d, g = 1) => [v[0] * g, y + v[1] * g, .38 + d]; s.quad(p(A, 0), p(A, A[2]), p(C, C[2]), p(C, 0), VISOR); s.quad(p(C, 0, .95), p(C, C[2], .95), p(A, A[2], .95), p(A, 0, .95), VISOR); }
    }
  });
}

// Bus stop shelter, 7.9 m: steel frame, glass back and side, bench, arrival display, light box, name fascia and the stop sign post.
// aKind picks the surface in the shelter shader (0 metal, 1 glass, 2 light strip, 3 display, 4 name, 5 picture, 6 roundel, 7 heated seat, 8 stop sign panel, 9 route map).
// Nearly every Seoul stop has a heated bench (98%, mediahub.seoul.go.kr/archives/2020181) and a route map that is lit at night
// (mediahub.seoul.go.kr/archives/172454). Their size, place and colour here are estimates (추정).
function shelter(s, pick) {
  const G = [.032, .041, .052], M = [.52, .56, .59], GLASS = [.16, .27, .3], IR = [.08, .094, .11], NAVY = [.016, .047, .103], WARM = [1, .87, .7], SCREEN = [.008, .012, .018], SEAT = [.036, .039, .043], PAPER = [.9, .91, .9], BLUE = [.025, .24, .49];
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
  // Heated bench: cast legs, one tempered glass seat in a steel tray, end arms and a middle rest, controller below.
  for (const x of [-1.17, 1.77]) {
    if (far) s.box(x, 0, .37, .16, .44, .22, G, { skip: 'tb' });
    else { s.at(x, 0, .37, 0, () => s.beam([[-.17, 0], [.17, 0], [.13, .06], [.07, .1], [.1, .4], [-.12, .4], [-.06, .1], [-.13, .06]], -.05, .05, G)); if (!s.level) for (const k of [-1, 1]) bolt(s, x + k * .07, 0, .37, .014, .018, M); }
  }
  s.box(.3, .4, .37, 3.4, .045, .33, G, { skip: far ? 'b' : '' });
  s.box(.3, .445, .37, 3.26, .034, .4, M, { skip: far ? 'b' : '', bevel: pick(.012, 0, 0) });
  s.tag({ aKind: 7, uv: p => [(p[0] + 1.3) / 3.2, (.5625 - p[2]) / .385] }, () => s.box(.3, .479, .37, 3.2, .014, .385, SEAT, { skip: 'b' }));
  if (!far) {
    s.box(1.2, .27, .4, .26, .13, .14, G, { skip: 't', bevel: pick(.012, 0) });
    if (!s.level) s.tube([[1.2, .32, .46], [1.2, .32, .64]], .012, 6, IR, { caps: false });
  }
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
  // Route map in the bay without a bench, lit from its frame. bus-boards.js adds the stop name and the real route numbers.
  s.box(-2.375, .995, .625, 1.56, 1.01, .03, G, { bevel: pick(.01, 0, 0) });
  if (!far) for (const x of [-3.09, -1.66]) for (const y of [1.12, 1.84]) s.box(x, y, .652, .05, .05, .024, M, { skip: 'fk' });
  face(9, -2.375, 1.5, .595, 1.5, .95, PAPER, Math.PI);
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
      glow(-1, () => s.turn(0, 0, far ? [[.35, .1], [0, .19]] : pick([[.367, .085], [.28, .135], [.16, .172], [0, .19]], [[.367, .085], [.2, .162], [0, .19]]), n, [.78, .84, .9])); // -1: reflects (MIRROR in alley-life.js)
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
    decal(s, 0, 2.65, .1, .56, .64, WHITE, [0, .1, 1 / 4, 1]);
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
    decal(s, 0, .72, .4115, .56, .62, WHITE, [1 / 4, .1, 2 / 4, 1]);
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
    decal(s, 0, .92, .022, .36, .42, WHITE, [2 / 4, .1, 3 / 4, 1]);
  });
  part(5, () => { // old tyre on its side
    const R = [.07, .07, .075], n = pick(20, 14, 8);
    s.turn(0, 0, far ? [[.34, 0, R], [.37, .1, R], [.34, .2, R], [.215, .16]] : pick([[.2, .012, R], [.31, 0, R], [.355, .03, R, 1], [.37, .06, R, 1], [.37, .14, R, 1], [.355, .17, R, 1], [.31, .2, R], [.24, .195, R], [.195, .175, R, 1], [.2, .16]], [[.33, 0, R], [.37, .05, R, 1], [.37, .15, R, 1], [.32, .2, R], [.2, .18, R, 1], [.21, .15]]), n, R, { capTop: false });
    s.turn(0, 0, [[.215, .16], [.215, .04]], n, [.03, .03, .032], { capTop: false });
    s.at(0, .03, 0, 0, () => s.disc(0, 0, 0, .215, n, [.05, .05, .05]), -Math.PI / 2);
  });
  part(6, () => { // de-icing box, back to the wall (-Z): a tub on two runners, a lid that falls to the front. The body takes the instance colour
    // Level on a street that climbs, so the runners go 15 cm into the ground.
    for (const x of [-.3, .3]) s.box(x, -.15, 0, .14, .23, .5, [.13, .13, .14], { skip: 'tb' });
    glow(3, () => {
      s.beam([[-.27, .07], [.27, .07], [.31, .6], [-.31, .74]], -.46, .46, WHITE);
      s.beam(far ? [[.345, .585], [.345, .625], [-.33, .8], [-.33, .73]] : [[.345, .575], [.345, .62], [.31, .645], [-.29, .8], [-.33, .8], [-.33, .73]], -.5, .5, WHITE);
      if (!far) for (const x of [-.36, 0, .36]) s.at(x, .722, -.005, 0, () => s.box(0, 0, 0, .05, .016, .5, WHITE, { skip: 'b' }), .238); // ribs of the lid
    });
    if (!far) {
      s.box(0, .5, .315, .1, .1, .02, [.45, .46, .47], { skip: 'k' }); // hasp
      for (const x of [-.32, .32]) s.box(x, .7, -.335, .09, .07, .02, [.4, .41, .42]);
    }
    s.at(0, .33, .292, 0, () => decal(s, 0, 0, 0, .52, .32, WHITE, [3 / 4, .1, 1, 1]), .0753);
  });
}

// Pad-mounted transformer cabinet: 1.7 x 0.95 x 1.3 m. White parts take the instance colour; long side with the plates faces +Z.
function cabinet(s, pick) {
  const l = 1.7, d = .95, h = 1.3, SEAM = [.3, .32, .3], VENT = [.42, .44, .42], K = [.12, .12, .12], far = s.level === 2;
  // The plinth goes .3 m into the ground: the box stands level with the highest corner of a sloping pavement (ground-boxes.js).
  s.box(0, -.3, 0, l + .16, .42, d + .16, [.72, .72, .7], { skip: 'b', bevel: pick(.02, 0, 0) });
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
// Stainless steel painted dark tile grey (기와진회색, the city's 2009 standard booth), closed with a roller shutter; the fan, the meter
// and the service door are at the back. Known from press reports: material, colour, low ceiling, exposed fan. The rest is estimated.
// Faces with uv [-1, -2] are the painted body: street-kiosks.js lightens them for the 2025 booths.
export const KIOSK_UV = 11; // width to height of one lettered cell of the band texture
function kiosks(s, pick) {
  const far = s.level === 2, near = !s.level, ST = [.5, .53, .56], AL = [.62, .64, .66], K = [.03, .033, .036], IN = [.34, .33, .3], GL = [.07, .09, .1], B = [.1, .108, .118], SEAM = [.05, .054, .06];
  const paint = fn => s.tag({ uv: [-1, -2] }, fn);
  // Cell of the texture: row 1 is the band, row 0 holds two small signs a booth.
  const band = (part, w, z) => { const f = w / .24 / KIOSK_UV / 4, c = (part + .5) / 2; decal(s, 0, 0, z, w, .24, WHITE, [c - f, .5, c + f, 1]); };
  const small = (part, i, x, y, z, w) => decal(s, x, y, z, w, w / KIOSK_UV * 2, WHITE, [(part * 2 + i) / 4, 0, (part * 2 + i + 1) / 4, .5]);
  // Everything but the front: plinth, three walls, corner posts, lettered band, flat roof. Seen from the serving side (+Z).
  const shell = (l, d, h, part) => {
    const a = l / 2, b = d / 2, top = h - .44;
    s.box(0, 0, 0, l, .1, d, [.2, .2, .2], { skip: 'b' });
    paint(() => {
      for (const [yaw, w, z] of [[Math.PI, l, b], [Math.PI / 2, d, a], [-Math.PI / 2, d, a]]) s.at(0, 0, 0, yaw, () => {
        s.plate(0, .1 + top / 2 - .05, z - .02, w - .04, top - .1, B);
        if (!far) for (let i = 1; i < 3; i++) s.plate((i / 3 - .5) * w, .1 + top / 2 - .05, z - .018, .012, top - .1, SEAM); // sheet joints
      });
      for (const x of [-1, 1]) for (const z of [-1, 1]) s.box(x * (a - .04), .1, z * (b - .04), .08, top - .1, .08, B, { skip: 'tb', bevel: pick(.02, 0, 0) });
      s.box(0, top, 0, l, .26, d, B, { skip: 't' });
      s.box(0, h - .18, 0, l + .16, .05, d + .16, B, { skip: 't' }); // drip edge, then the roof falling to the back
      s.box(0, h - .13, 0, l + .16, .11, d + .16, B, { skip: 'b', taper: .1 });
    });
    for (const [yaw, w, z] of [[0, l - .02, b], [Math.PI, l - .02, b], [Math.PI / 2, d - .02, a], [-Math.PI / 2, d - .02, a]]) s.at(0, h - .31, 0, yaw, () => band(part, w, z + .004));
    if (far) { s.box(0, top - .13, b + .015, l - .1, .13, .07, ST, { skip: 'kblr' }); return; }
    s.at(0, 0, 0, Math.PI, () => { // back, towards the road
      const z = b - .016, x = a - .45;
      s.at(-x, 1.5, z, 0, () => { // fan behind its guard, with a cowl
        s.box(0, -.18, .02, .36, .36, .05, ST, { skip: 'k', bevel: pick(.01, 0) }); s.disc(0, 0, .047, .145, pick(16, 10), K);
        for (let i = 0; i < pick(5, 3); i++) { const t = i / pick(5, 3) * T; s.face([[0, 0], [Math.cos(t) * .13, Math.sin(t) * .13], [Math.cos(t + .75) * .13, Math.sin(t + .75) * .13]].map(([u, v]) => [u, v, .049]), AL); }
        for (const r of pick([.05, .1, .145], [.145])) s.disc(0, 0, .062, r, pick(16, 10), ST, r, r - .008);
        if (near) for (let i = 0; i < 4; i++) s.at(0, 0, 0, 0, () => s.plate(0, 0, .061, .29, .006, ST), 0, i * Math.PI / 4);
        s.quad([-.2, .2, .01], [-.2, .15, .16], [.2, .15, .16], [.2, .2, .01], ST); s.quad([.2, .2, .012], [.2, .15, .162], [-.2, .15, .162], [-.2, .2, .012], ST);
      });
      // Electricity meter in its box, the conduit down to the pavement.
      s.box(x + .1, 1.3, z + .055, .2, .3, .11, [.55, .56, .54], { skip: 'k', bevel: pick(.012, 0) }); s.disc(x + .1, 1.5, z + .112, .06, pick(12, 8), GL); if (near) s.plate(x + .1, 1.37, z + .112, .12, .04, K);
      s.tube([[x + .1, 1.3, z + .04], [x + .1, 0, z + .04]], .016, pick(6, 4), ST, { caps: false }); if (near) for (const y of [.4, .95]) s.box(x + .1, y, z + .03, .06, .02, .05, ST, { skip: 'k' });
      // Service hatch with its hinges, handle and louvres, the permit plate.
      paint(() => s.box(0, .16, z + .004, l * .34, 1.62, .018, B, { skip: 'k' })); s.box(l * .17 - .07, .95, z + .025, .025, .14, .035, ST, { skip: 'k' });
      for (let i = 0; i < pick(7, 4); i++) s.plate(-.02, .34 + i * pick(.035, .06), z + .0145, l * .2, .014, K);
      if (near) for (const y of [.35, 1.55]) s.box(-l * .17, y, z + .014, .03, .09, .02, ST, { skip: 'k' });
      s.plate(0, 1.62, z + .0148, .2, .1, [.75, .76, .74]); if (near) for (const y of [1.645, 1.6]) s.plate(0, y, z + .016, .15, .014, K);
    });
    // Shutter box over the opening, its guide rails.
    s.box(0, top - .13, b + .015, l - .1, .13, .07, ST, { skip: 'k', bevel: pick(.012, 0) });
    for (const x of [-1, 1]) s.box(x * (a - .095), .1, b - .005, .035, top - .22, .045, ST, { skip: 'kb' });
  };
  // Inside faces of the room behind the opening: side, side, back, floor.
  const room = (x0, x1, y0, y1, z0, z1, col, floor = col) => {
    s.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], col); s.quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], floor); s.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], AL);
    s.quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], col); s.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], col);
  };
  // Aluminium sash with glass, held by its lower left corner.
  const sash = (x, y, w, hh, z, t = .035) => { s.plate(x + w / 2, y + hh / 2, z, w - t, hh - t, GL); for (const q of [x + t / 2, x + w - t / 2]) s.box(q, y, z, t, hh, .03, AL, { skip: 'kb' }); for (const q of [y, y + hh - t]) s.box(x + w / 2, q, z, w - t * 2, t, .028, AL, { skip: 'k' }); };
  s.tag({ aPart: 0 }, () => s.at(0, 0, 0, Math.PI, () => {
    const [l, d, h] = [2.6, 1.5, 2.5], z = d / 2, a = l / 2 - .08, top = h - .57, C = .84;
    shell(l, d, h, 0);
    // Tones of packaging, a little dull: it hangs there for weeks.
    const PACK = [[.42, .07, .05], [.55, .33, .06], [.09, .19, .36], [.6, .58, .52], [.1, .26, .13], [.32, .16, .07], [.5, .2, .22]];
    paint(() => { s.box(0, .1, z - .03, a * 2, C - .1, .04, B, { skip: 'kb' }); if (!far) for (const x of [-.65, 0, .65]) s.plate(x, .47, z - .0085, .012, .72, SEAM); });
    room(-a, a, C, top, z - .42, z, IN);
    // Drinks refrigerator behind glass on the left, the shelves of snacks, the seller's window on the right.
    s.box(-.86, C, z - .22, .66, top - C, .3, [.55, .56, .56], { skip: 'tb' }); s.plate(-.86, C + (top - C) / 2, z - .068, .58, top - C - .1, [.16, .2, .22]);
    for (let r = 0; r < 4; r++) { const y = C + .1 + r * .235, m = pick(8, 5, 1);
      s.plate(-.86, y - .012, z - .064, .56, .014, AL);
      for (let i = 0; i < m; i++) { const w = .54 / m, c = PACK[(i * 3 + r * 2) % 7]; s.plate(-1.13 + w * (i + .5), y + .08, z - .064, w * .72, .15, far ? PACK[r] : c); if (near) { s.plate(-1.13 + w * (i + .5), y + .085, z - .062, w * .72, .05, [.62, .62, .58]); s.plate(-1.13 + w * (i + .5), y + .165, z - .064, w * .32, .025, c); } } }
    if (!far) s.box(-.555, 1.2, z - .05, .02, .4, .03, ST, { skip: 'k' });
    for (let r = 0; r < 3; r++) { const y = 1.12 + r * .27, m = pick(9, 6, 1);
      if (!far) s.box(-.02, y - .015, z - .3, .96, .015, .24, AL, { skip: 'k' });
      for (let i = 0; i < m; i++) { const w = .94 / m, hh = far ? .16 : .13 + ((i * 7 + r * 3) % 4) * .022, c = PACK[(i * 5 + r * 3) % 7]; s.box(-.49 + w * (i + .5), y, z - .28, w * .86, hh, .12, far ? PACK[r] : c, { skip: far ? 'tbklr' : 'kb' }); if (near) s.plate(-.49 + w * (i + .5), y + hh * .56, z - .2185, w * .6, hh * .32, PACK[(i + r * 2 + 3) % 7].map(v => v * .5 + .3)); } }
    if (!far) { sash(.5, C + .04, .7, top - C - .06, z - .1); s.plate(.85, 1.02, z - .097, .34, .13, [.02, .024, .026]); // pay hole
      small(0, 0, .85, 1.62, z - .094, .52); small(0, 1, .85, 1.5, z - .094, .52); } else { s.plate(.85, C + (top - C) / 2, z - .1, .7, top - C - .06, GL); s.plate(.85, 1.56, z - .094, .52, .2, [.35, .33, .14]); }
    // Counter with folded newspapers and boxes of gum, the magazine rack below it.
    s.box(0, C - .04, z + .13, a * 2, .035, .34, ST, { skip: far ? 'k' : '', bevel: pick(.01, 0, 0) });
    if (!far) {
      for (const x of [-1.05, 0, 1.05]) s.bar([x, .58, z], [x, C - .04, z + .24], .025, .025, ST, { caps: false });
      for (let i = 0; i < 4; i++) { s.box(-.36 + i * .235, C - .005, z + .16, .21, .03 + (i * 5 % 3) * .014, .17, [.6, .59, .55], { skip: 'b' }); if (near) { const y = C + .026 + (i * 5 % 3) * .014; s.at(-.36 + i * .235, y, z + .16, 0, () => { s.plate(0, .05, 0, .17, .02, [.08, .08, .09]); s.plate(-.045, .005, 0, .07, .05, [.25, .24, .22]); s.plate(.045, .005, 0, .07, .05, [.4, .39, .36]); }, -Math.PI / 2); } }
      for (let i = 0; i < pick(4, 2); i++) s.box(.62 + i * pick(.13, .26), C - .005, z + .12, pick(.11, .22), .07, .15, PACK[(i * 2 + 1) % 7], { skip: 'b' });
      s.at(-.62, .14, z + .02, 0, () => { s.box(0, 0, 0, .98, .03, .1, ST); for (const y of [.2, .42]) s.box(0, y, .045, .98, .012, .012, ST); for (const x of [-.49, .49]) s.box(x, 0, .02, .015, .5, .08, ST);
        for (let i = 0; i < pick(5, 3); i++) { const w = .94 / pick(5, 3), c = PACK[(i * 4 + 1) % 7]; s.plate(-.47 + w * (i + .5), .26, .025, w * .9, .42, c.map(v => v * .7 + .18)); if (near) { s.plate(-.47 + w * (i + .5), .42, .027, w * .8, .05, c); s.plate(-.47 + w * (i + .5), .25, .027, w * .55, .2, PACK[(i * 3 + 5) % 7].map(v => v * .6 + .1)); } } });
    }
    // Front flap, raised on two gas struts for the day.
    const q = [[-a, top + .02, z + .05], [a, top + .02, z + .05], [a, top + .01, z + .66], [-a, top + .01, z + .66]];
    paint(() => { s.quad(...q, B); s.quad(...[q[3], q[2], q[1], q[0]].map(([x, y, w]) => [x, y + .03, w]), B); s.quad(q[3], q[2], [a, top + .04, z + .66], [-a, top + .04, z + .66], B); for (const x of [-a, a]) { const e = [[x, top + .02, z + .05], [x, top + .01, z + .66], [x, top + .04, z + .66], [x, top + .05, z + .05]]; s.face(x < 0 ? e : e.reverse(), B); } });
    if (!far) for (const x of [-a + .03, a - .03]) s.bar([x, 1.5, z + .01], [x, top + .01, z + .5], .016, .016, AL, { caps: false });
  }));
  s.tag({ aPart: 1 }, () => s.at(0, 0, 0, Math.PI, () => {
    const [l, d, h] = [1.9, 1.4, 2.4], z = d / 2, a = l / 2 - .08, top = h - .57, C = .8, BR = [.12, .05, .025], SHOE = [K, BR, [.2, .1, .05], [.045, .02, .018], K, [.3, .26, .2]];
    shell(l, d, h, 1);
    // Workroom: tiled in shoes, the bench with the last and the grinder.
    room(-a, a, .12, top, z - .62, z, [.3, .28, .24], [.12, .1, .085]);
    const shoe = (x, y, zz, c) => { s.box(x, y, zz + .02, .075, .035, .2, c, { skip: 'b' }); s.box(x, y + .035, zz - .035, .07, near ? .04 : .05, .09, c, { skip: 'b' }); };
    for (let r = 0; r < 3; r++) { const y = 1.13 + r * .23; if (far) s.plate(-.42, y + .04, z - .5, .74, .06, r & 1 ? BR : K); else s.box(-.42, y - .015, z - .5, .8, .015, .24, [.36, .26, .16], { skip: 'k' }); for (let i = 0; i < pick(6, 4, 0); i++) shoe(-.74 + i * pick(.125, .2), y, z - .5, SHOE[(i / 2 + r * 2 | 0) % 6]); }
    paint(() => { s.box(-.42, .12, z - .03, .82, C - .12, .04, B, { skip: 'kb' }); if (!far) s.plate(-.42, .46, z - .0085, .012, .66, SEAM); });
    s.box(-.42, C - .035, z - .02, .86, .035, .32, ST, { skip: far ? 'k' : '', bevel: pick(.01, 0, 0) });
    s.box(0, .12, z - .02, .05, top - .12, .06, AL, { skip: 'tb' });
    // One sash of the window pushed aside, the sliding door half open over the customer's bench.
    sash(-.85, C + .02, .42, top - C - .04, z - .03);
    s.plate(.23, .16 + (top - .16) / 2, z - .035, .36, top - .2, GL); for (const x of [.045, .415]) s.box(x, .12, z - .03, .045, top - .12, .035, AL, { skip: 'tb' }); for (const [y, t] of [[.12, .22], [.98, .04], [top - .06, .06]]) s.box(.23, y, z - .031, .34, t, .03, AL, { skip: 'kb' });
    s.box(.63, .12, z - .42, .38, .34, .34, [.1, .07, .05], { skip: 'bk' }); s.box(.63, .46, z - .42, .39, .05, .35, [.22, .05, .035], { skip: 'k', bevel: pick(.015, 0, 0) }); // customer's seat
    if (far) return;
    s.box(.385, .95, z - .008, .02, .22, .03, K, { skip: 'k' });
    small(1, 0, .23, 1.62, z - .033, .32); small(1, 1, .23, 1.53, z - .033, .32);
    // Shoes waiting on the ledge, the iron last, polish tins and a brush, the grinder's wheel.
    for (const [x, c] of [[-.19, BR], [-.1, BR], [-.37, K], [-.46, K]]) shoe(x, C, z - .04, c);
    s.turn(-.7, z - .04, [[.045, C], [.04, C + .02], [.014, C + .035], [.014, C + .16]], pick(8, 5), K); s.box(-.7, C + .16, z - .02, .05, .02, .15, K);
    for (let i = 0; i < pick(3, 2); i++) s.turn(-.6 + (i & 1) * .045, z + .06 + (i >> 1) * .06, [[.022, C], [.022, C + .025]], pick(8, 5), [K, [.3, .05, .03], ST][i], { sharp: true });
    if (near) { s.at(-.25, 1.02, z - .3, Math.PI / 2, () => { s.box(0, -.22, 0, .16, .2, .2, [.12, .2, .16]); s.disc(0, 0, .03, .08, 12, [.35, .3, .25]); s.disc(0, 0, -.09, .08, 12, [.35, .3, .25]); s.box(0, -.03, -.03, .06, .06, .18, ST); }); }
    // Stool and slippers for the next customer.
    s.turn(-.72, z + .32, [[.12, .36, [.05, .12, .26], 1], [.13, .375, [.05, .12, .26]], [.13, .4, [.05, .12, .26]], [.11, .415, [.05, .12, .26]]], pick(14, 8), [.05, .12, .26], { capBottom: true });
    for (let k = 0; k < 4; k++) { const t = (k + .5) / 4 * T, u = Math.sin(t), v = Math.cos(t); s.bar([-.72 + u * .09, .37, z + .32 + v * .09], [-.72 + u * .14, 0, z + .32 + v * .14], .02, .02, ST, { caps: false }); }
    for (const x of [.56, .68]) { s.box(x, 0, z + .13, .085, .02, .24, [.08, .1, .16], { skip: 'b' }); s.box(x, .02, z + .07, .09, .035, .09, [.12, .15, .24], { skip: 'b' }); }
  }));
}

// Speed limit sign: post, dished disc on two channels with clamps. The face takes its number from the texture.
function speed(s, pick) {
  const P = [.36, .37, .385], B = [.27, .28, .29], BACK = [.44, .45, .46], far = s.level === 2, n = pick(32, 22, 12), y = 2.6;
  // Galvanised steel tube (76 mm, estimate), 0.3 m of it in the ground so that nothing hangs over a sloping kerb.
  s.turn(0, 0, far ? [[.04, -.3], [.038, 2.86]] : [[.085, -.3, B, 1], [.085, .034, B, 1], [.05, .04, B, 1], [.042, .1, P, 1], [.038, 2.84, B, 1], [.042, 2.84, B, 1], [.03, 2.865]], pick(10, 8, 4), P, { capTop: !far });
  s.at(0, y, .045, 0, () => s.at(0, 0, 0, 0, () => s.turn(0, 0, far ? [[.3, .015]] .concat([[.3, .017]]) : [[.292, 0, BACK, 1], [.303, .003, BACK, 1], [.303, .02, BACK, 1], [.298, .02]], n, BACK, { capBottom: true, capTop: false }), Math.PI / 2));
  s.at(0, y, .062, 0, () => s.tag({ uv: p => [.5 + p[0] / .6, .5 + p[1] / .6] }, () => s.disc(0, 0, 0, .3, n, WHITE)));
  if (!far) for (const q of [-.17, .17]) { s.box(0, y + q - .02, .032, .4, .04, .026, B, { skip: 'f' }); s.box(0, y + q - .025, -.004, .105, .05, .1, B, { skip: 'f' }); if (!s.level) for (const x of [-.042, .042]) s.at(x, y + q, -.055, Math.PI, () => s.disc(0, 0, 0, .009, 6, P)); }
}

// School zone fence, one 2 m panel stretched to its run: posts at +-0.97, rails and bars, and the 어린이 보호구역 plate that a few
// panels carry (school-zone.js folds it away on the others). The plate faces both ways and shows the name plate of the zone sign's texture.
// uv: 0 to 1 lettered face, -2 back and clamps of the plate, -1 the fence itself. That a plate hangs on both sides is an estimate.
export const PLATE_UV = [14 / 256, 1 - 496 / 512, 242 / 256, 1 - 366 / 512];
function fence(s, pick) {
  const Y = [.95, .76, .06], D = [.72, .55, .04], far = s.level === 2;
  for (const x of [-.97, .97]) {
    if (far) s.box(x, 0, 0, .06, 1.02, .06, Y, { skip: 'b' });
    else { s.turn(x, 0, [[.03, 0, Y, 1], [.03, .985, D, 1], [.036, .985, D, 1], [.036, 1.005, D, 1], [.012, 1.03]], pick(10, 7), Y); s.box(x, 0, 0, .13, .014, .13, D, { skip: 'b' }); if (!s.level) for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(s, x + a * .048, .014, b * .048, .007, .01, GALV); }
  }
  s.box(0, .92, 0, 1.94, .05, .045, Y, { skip: 'lr' + (far ? 'b' : '') }); s.box(0, .12, 0, 1.94, .05, .045, Y, { skip: 'lr' + (far ? 'b' : '') });
  for (let i = 0; i < 11; i++) s.box(-.8 + i * .16, .17, 0, .022, .75, .022, Y, { skip: far ? 'tbk' : 'tb' });
  for (const yaw of [0, Math.PI]) {
    if (!far) s.tag({ uv: [-2, -1] }, () => s.at(0, 0, 0, yaw, () => s.box(0, .455, .027, .5, .286, .008, GALV)));
    decal(s, 0, .598, yaw ? -.032 : .032, .5, .286, WHITE, PLATE_UV, yaw);
  }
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

// Pojangmacha (포장마차), 4.0 x 2.6 x 2.4 m, opening towards -Z like the stall. Every vertex carries aFlag bit 32 so one mesh can hold
//   the stall and this tent (props-ext/winter-stalls.js hides the shape an instance is not); the low bits mean what they mean for the
//   stall: 1 tarp colour, 2 menu board, 4 bulb, 8 lit from inside. Sizes are typical of Seoul tents (estimates).
function pocha(s, pick) {
  const l = 4.0, d = 2.6, far = s.level === 2, TUBE = [.55, .55, .55], V = WHITE, CLEAR = [.4, .43, .41], F = (n, fn) => s.tag({ aFlag: 32 + n }, fn);
  F(0, () => s.at(0, 0, 0, Math.PI, () => { // front (the pavement) is +Z from here
    // tube frame: corner and middle posts, two eave bars
    for (const x of [-1, 0, 1]) for (const z of [-1, 1]) s.tube([[x * (l / 2 - .05), 0, z * (d / 2 - .05)], [x * (l / 2 - .05), 2.05, z * (d / 2 - .05)]], .025, pick(8, 6, 4), TUBE, { caps: false });
    // tarp: gabled roof along the length with a short overhang, back and side walls, the lower skirt of the front
    F(9, () => {
      const X = l / 2 + .08, zb = -d / 2 - .1, zf = d / 2 + .15, top = [[zb, 2.02], [0, 2.42], [zf, 2.04]];
      for (let i = 0; i < 2; i++) { const [a, ya] = top[i], [b, yb] = top[i + 1]; s.quad([-X, ya, a], [-X, yb, b], [X, yb, b], [X, ya, a], V); s.quad([X, ya - .02, a], [X, yb - .02, b], [-X, yb - .02, b], [-X, ya - .02, a], V); }
      for (const x of [-1, 1]) { const g = [[x * l / 2, 2.03, -d / 2], [x * l / 2, 2.05, d / 2], [x * l / 2, 2.4, 0]]; s.tri(...g, V); s.tri(...g.slice().reverse(), V); }
      const wall = (x0, z0, x1, z1, y0, y1) => { s.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], V); s.quad([x1, y0, z1], [x0, y0, z0], [x0, y1, z0], [x1, y1, z1], V); };
      wall(-l / 2, -d / 2, l / 2, -d / 2, 0, 2.03); wall(-l / 2, -d / 2, -l / 2, d / 2, 0, 2.05); wall(l / 2, -d / 2, l / 2, d / 2, 0, 2.05);
      // front: a tarp skirt to 0.8 m and a band over the windows, leaving the door gap at one end
      wall(-l / 2, d / 2, l / 2 - .95, d / 2, 0, .8); wall(-l / 2, d / 2, l / 2, d / 2, 1.85, 2.05);
    });
    // clear vinyl windows over the skirt (the dim inside shows through by day), lit from inside at night, with the welted seams of the panels
    F(8, () => { const y0 = .8, y1 = 1.85, x0 = -l / 2, x1 = l / 2 - .95; s.quad([x0, y0, d / 2 + .005], [x1, y0, d / 2 + .005], [x1, y1, d / 2 + .005], [x0, y1, d / 2 + .005], CLEAR); s.quad([x1, y0, d / 2 - .005], [x0, y0, d / 2 - .005], [x0, y1, d / 2 - .005], [x1, y1, d / 2 - .005], CLEAR); });
    if (!far) for (const x of [-1.1, 0]) s.box(x, .8, d / 2 + .01, .02, 1.05, .01, [.3, .3, .3]); // box() takes the bottom, not the centre
    // the door flap rolled up at the gap
    if (!far) s.tube([[l / 2 - .95, 1.88, d / 2 + .06], [l / 2 - .05, 1.88, d / 2 + .06]], .07, pick(10, 6), [.84, .87, .86]);
    // menu board on the skirt (cell of the instance kind) and the bulb under the ridge
    F(2, () => decal(s, -.6, .42, d / 2 + .012, 1.5, .55, WHITE));
    F(4, () => s.turn(0, 0, far ? [[.03, 2.0], [.09, 2.08], [.03, 2.16]] : [[.02, 1.99], [.075, 2.03], [.09, 2.08], [.07, 2.13], [.03, 2.17]], pick(12, 8, 4), [1, .85, .55], { capBottom: true }));
  }));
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
  fence: [fence, { uv: NO_UV }], school: [school, { uv: NO_UV }], stall: [stall, { uv: NO_UV, aFlag: 0 }], tower: [tower],
  // the stall and the pojangmacha in one geometry (aFlag bit 32 marks the tent): one mesh and one draw for both
  stallPocha: [(s, p) => { stall(s, p); pocha(s, p); }, { uv: NO_UV, aFlag: 0 }],
};

// level 0 detailed, 1 standard, 2 far
export function roadModel(THREE, name, level = 1) {
  const [model, extra] = MODELS[name];
  let solid = 0;
  const g = geometry(THREE, (s, pick) => { s.solid = () => { solid = s.I.length; }; model(s, pick); }, level, extra);
  if (solid) g.userData.solid = solid;
  if (name === 'pole') { // transformers are folded into a point inside the pole; morph 0 opens the one behind it, morph 1 the two beside it
    const P = g.attributes.position, F = g.attributes.aFold, d = [[], []];
    for (let i = 0; i < P.count; i++) {
      const f = F.getX(i), x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      d.forEach((a, k) => a.push(...f === k + 1 ? [x, y - 7, z] : [0, 0, 0])); if (f) P.setXYZ(i, 0, 7, 0);
    }
    g.deleteAttribute('aFold');
    g.morphAttributes.position = d.map(a => new THREE.Float32BufferAttribute(a, 3)); g.morphTargetsRelative = true;
  }
  return g;
}
// The detailed and far shapes are made once and shared by every mesh that uses them.
const made = new Map();
const shared = (THREE, name, level) => made.get(name + level) || made.set(name + level, roadModel(THREE, name, level)).get(name + level);
// Versions for an instanced mesh whose geometry is roadModel(THREE, name). split: its shader reads the instance attributes.
// Use and weather (prop-wear.js). The cabinet has its own (props-ext/cabinet-wear.js). Glass and screens of the shelter stay clean.
// Its frame is coated and looked after by the city: dust and rain marks, no rust (rust spots sat on the roof edge and on the bench glass).
const WEAR = { lamp: {}, lampTee: {}, pole: { amount: 1.1 }, signal: {}, shelter: { where: 'step(vKind, .5) + step(6.5, vKind) * step(vKind, 7.5)', amount: .7, rust: false },
  alley: { where: 'step(-.5, vGlow) + .3 * step(vGlow, -1.5)' }, kiosks: { amount: .7, rust: false }, speed: { amount: .6 }, fence: {}, school: { amount: .6 }, stall: { amount: .6 }, stallPocha: { amount: .6, rust: false }, tower: {} };
// The lens of the alley light shines while the street lights do. Its place in the model tells it apart: far out, facing down.
function lightLens(m) {
  const glow = { value: 0 }, first = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) {
    first.call(this, s, r);
    s.uniforms.uLens = glow;
    s.vertexShader = 'varying float vLens;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLens = step(position.x, -1.3) * step(normal.y, -.9) * step(position.y, 5.2);');
    s.fragmentShader = 'uniform float uLens;\nvarying float vLens;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .94, .82) * step(.5, vLens) * uLens * 2.;');
  };
  m.onBeforeRender = () => { glow.value = globalThis.__game?.streetlights?.glow || 0; };
}
export const roadLevels = (THREE, scene, mesh, name, split) => {
  if (name === 'pole') lightLens(mesh.material);
  if (name === 'signal') {
    armed(mesh.material, true, 'signal-pole-arm');
    mesh.customDepthMaterial = armed(new THREE.MeshDepthMaterial(), false, 'signal-pole-shadow');
  }
  if (WEAR[name]) wearProp(mesh.material, WEAR[name]); else streetLit(mesh.material);
  return attachLevels({ scene, mesh, split, hi: () => shared(THREE, name, 0), far: () => shared(THREE, name, 2) });
};
// Seconds left to cross. Seoul's signals show them for the whole walk light (mediahub.seoul.go.kr/archives/2013423). The lit bars join
// the lens mesh (no draw call of their own); src/traffic/index.js adds 2 x seconds to the pedestrian value in instanceColor.g,
// and 128 x (2 x value + 4 x seconds) for the crossing of the other axis.
// The four round lamps of the file were ten-sided, 268 mm across, and brighter at the rim than in the middle. Here each is a plate a
// little larger than its lamp, and the shader draws the 300 mm circle, its dark gasket and the points of the LED module (their 20 mm
// spacing is an estimate). A lamp that is off is dark smoked glass; the left arrow shows as an arrow whether it is lit or not.
const LAMP_FACE = `
if (sl < 3.5) {
  vec2 lampAt = vLampAt; float lampR = length(lampAt), lampPx = fwidth(lampR) + 1e-4;
  float glass = 1. - smoothstep(1. - lampPx, 1. + lampPx, lampR), mark = 1.;
  if (sl > .5 && sl < 1.5) {
    float shaft = max(abs(lampAt.y) - .13, max(-.66 - lampAt.x, lampAt.x - .2)), tip = max(-.04 - lampAt.x, (lampAt.x - .7 + abs(lampAt.y) * 1.25) * .62);
    mark = 1. - smoothstep(-lampPx, lampPx, min(shaft, tip));
  }
  float isOn = (sl < .5 ? gOn : sl < 1.5 ? arOn : sl < 2.5 ? yOn : rOn) * (1. - step(1.5, r));
  vec2 dotAt = fract(lampAt * 7.5) - .5;
  float grain = mix(1.25 - 2.6 * dot(dotAt, dotAt), 1., smoothstep(.12, .45, lampPx * 7.5));
  vec3 off = vec3(.011, .012, .013) + lc * .012 * grain * (.35 + .65 * mark), lit = (lc * (2.2 - .5 * lampR * lampR) + .06 * (1. - lampR * lampR)) * grain * boost;
  diffuseColor.rgb = mix(vec3(.006), mix(off, mix(off, lit, mark), isOn), glass);
} else diffuseColor.rgb *= 1.6; // the figures and seconds, bright enough to read across a wide road in the sun
`;
// The round pedestrian lenses of the file become the figures of the real lamps: a standing person in red, a walking one in green.
// The figure flashes at the end, the number stays on. Colour as the green figure (estimate); red while the light is red, at the crossings that count that too.
function countdown(THREE, mesh) {
  const old = mesh.geometry, A = ['position', 'normal', 'color', 'uv'], V = Object.fromEntries(A.map(n => [n, []])), I = [], U = old.attributes.uv, lamp = i => Math.floor(U.getX(i) * 6);
  for (let i = 0; i < old.index.count; i += 3) if (lamp(old.index.getX(i)) > 5) for (let k = 0; k < 3; k++) I.push(old.index.getX(i + k));
  let red = [1, .05, .02], green = [0, 1, .5];
  for (let i = 0; i < old.attributes.position.count; i++) for (const n of A) { const a = old.attributes[n]; for (let k = 0; k < (n === 'uv' ? 2 : 3); k++) V[n].push(a.getComponent(i, k)); if (n === 'uv' && lamp(i) === 4) red = V.color.slice(-3); if (n === 'uv' && lamp(i) === 5) green = V.color.slice(-3); }
  // a convex shape facing the walker: x to their right, y up from the ground
  const shape = (pts, slot, c) => {
    const n = V.position.length / 3;
    for (const [x, y] of pts) { V.position.push(-x, y, -.3855); V.normal.push(0, 0, -1); V.color.push(...c); V.uv.push((slot + .5) / 6, slot === 4 ? .32 : .5); } // v: how far the lit colour goes to white
    for (let i = 2; i < pts.length; i++) I.push(n, n + i - 1, n + i);
  };
  for (let k = 0; k < 4; k++) { // green, arrow, yellow, red from the pole outwards; 12 sides
    const n = V.position.length / 3;
    shape(Array.from({ length: 12 }, (_, i) => [-(HEAD[0] + (k - 1.5) * HEAD[2]) + Math.cos(i * Math.PI / 6) * .163, HEAD[1] + Math.sin(i * Math.PI / 6) * .163]), k, [1, 1, 1]);
    for (let i = n; i < V.position.length / 3; i++) V.position[i * 3 + 2] = -.2925;
  }
  for (let k = 0; k < 14; k++) {
    const [a, b, w, h] = SEGMENTS[k % 7], x = (k < 7 ? .3 : .4) + a, y = 2.87 + b;
    shape([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], k + 6, green);
  }
  for (const [y, slot, c, head, limbs] of FIGURES) {
    shape(Array.from({ length: 10 }, (_, i) => [head[0] + Math.cos(i * Math.PI / 5) * .021, y + head[1] + Math.sin(i * Math.PI / 5) * .021]), slot, c ? green : red);
    for (const [ax, ay, bx, by, w] of limbs) { const l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l * w / 2, ny = (bx - ax) / l * w / 2; shape([[ax - nx, y + ay - ny], [bx - nx, y + by - ny], [bx + nx, y + by + ny], [ax + nx, y + ay + ny]], slot, c ? green : red); }
  }
  // The same lamps on the head that faces the road (+X), as slots 24 to 39: they show the phase of the other crossing.
  const walkers = V.position.length / 3, tris = I.length;
  for (let i = 0; i < tris; i += 3) if (V.position[I[i] * 3 + 1] < 4) I.push(I[i] + walkers, I[i + 1] + walkers, I[i + 2] + walkers);
  for (let i = 0; i < walkers; i++) {
    const [x, y, z] = V.position.slice(i * 3, i * 3 + 3);
    V.position.push(-z, y, x); V.normal.push(1, 0, 0); V.color.push(...V.color.slice(i * 3, i * 3 + 3)); V.uv.push(V.uv[i * 2] + 20 / 6, V.uv[i * 2 + 1]);
  }
  const g = new THREE.BufferGeometry();
  for (const n of A) g.setAttribute(n, new THREE.Float32BufferAttribute(V[n], n === 'uv' ? 2 : 3));
  g.setIndex(I); mesh.geometry = g; old.dispose();
  const m = mesh.material, first = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) {
    first.call(this, s, r);
    if (s.fragmentShader.includes('float sl=')) { // the lamp colours of traffic-meta.json are in
      s.vertexShader = 'varying vec2 vLampAt;\n' + s.vertexShader.replace('vSU=uv;', `vSU=uv;vLampAt=(position.xy-vec2(${HEAD[0]}+(floor(uv.x*6.)-1.5)*${HEAD[2]},${HEAD[1]}))/${HEAD[3]};`);
      s.fragmentShader = 'varying vec2 vLampAt;\n' + s.fragmentShader.replace('#include <alphamap_fragment>', LAMP_FACE + '\n#include <alphamap_fragment>');
    }
    s.vertexShader = s.vertexShader.replace('vSC=instanceColor;', `vSC=instanceColor;
float slot = floor(uv.x * 6.), other = floor(vSC.g / 128.);
vSC.g -= other * 128.;
if (slot > 19.5) { slot -= 20.; vSU.x -= 20. / 6.; vSC.g = mod(other, 4.) * .5 + 2. * floor(other * .25); }
float left = floor(vSC.g * .5 + .01); vSC.g -= left * 2.;
int bar = int(slot) - 6;
if (bar >= 0) {
  int n = int(left), d = bar < 7 ? n / 10 : n % 10, lit[10] = int[10](${DIGITS});
  if (n == 0 || bar < 7 && d == 0 || (lit[d] >> (bar % 7) & 1) == 0) transformed = vec3(0., 3., 0.);
  if (vSC.g < .1) vSL = vec3(${red.map(v => v.toFixed(3))});
  vSC.rg = vec2(0., 1.);
}`);
  };
  armed(m, true, 'signal-lens-count'); m.needsUpdate = true;
}
// The same for a mesh of the bundle that was built with a stand-in shape (src/props/streetlights.js dressRoad).
export function dress(THREE, scene, mesh, name, split) {
  if (name === 'count') return countdown(THREE, mesh);
  mesh.geometry = roadModel(THREE, name);
  if (name === 'pole') mesh.morphTargetInfluences = [0, 0]; // two weights: the transformer, the bank
  if (mesh.count) mesh.computeBoundingSphere();
  const levels = roadLevels(THREE, scene, mesh, name, split);
  if (name === 'signal') mesh.userData.arm?.(armScale); // the shapes that can take a longer arm are in
  let lanes, gone; // lights for the lanes without such a pole
  if (name === 'pole') import('../props-ext/lane-lamps.js').then(m => { if (!gone) lanes = m.createLaneLamps({ THREE }, scene); }, () => {});
  mesh.addEventListener('dispose', () => { gone = true; mesh.customDepthMaterial?.dispose(); lanes?.dispose(); levels.dispose(); mesh.geometry.dispose(); });
}
