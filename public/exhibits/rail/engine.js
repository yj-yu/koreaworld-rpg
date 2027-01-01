// Steam engine with its tender on a piece of track, rail top at y = 0, chimney towards +z. Length over couplers, width, height, driving wheels and boiler height
// come from places.js. ESTIMATED after the general form of the Korean Mikado and Pacific engines: where along the engine each part sits, tender, rods, fittings.
import { body, disc, wheel } from '../forms.js';

const { PI, cos, sin } = Math;
const BLACK = [.135, .14, .15], IRON = [.20, .205, .215], STEEL = [.62, .63, .63], RED = [.55, .10, .08], BRASS = [.74, .58, .25], COAL = [.05, .05, .055], STONE = [.47, .45, .42], WOOD = [.30, .23, .17], RUST = [.38, .27, .20], GLASS = [.16, .20, .22], WHITE = [.86, .86, .83];
const GAUGE = 1.435;

function track(S, long) {
  S.slab([[-1.9, -long / 2], [1.9, -long / 2], [1.9, long / 2], [-1.9, long / 2]], -1.4, -.30, STONE);
  for (let z = -long / 2 + .35; z < long / 2; z += .62) S.box(0, -.31, z, 2.5, .15, .23, WOOD);
  for (const s of [-1, 1]) { S.box(s * (GAUGE / 2 + .035), -.16, 0, .07, .16, long, RUST, { top: STEEL }); S.box(s * (GAUGE / 2 + .035), -.17, 0, .14, .03, long, RUST); }
}
/** Spoked driving wheel with its counterweight; s: outer side */
function driver(S, s, z, r, at) {
  const x = s * (GAUGE / 2 + .07), n = 20, p = (q, a, d) => [x + s * d, r + sin(a) * q, z + cos(a) * q], face = (a, b, c, d, col) => (s < 0 ? S.quad(a, b, c, d, col) : S.quad(d, c, b, a, col));
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI;
    face(p(r * .87, a, .07), p(r, a, .07), p(r, b, .07), p(r * .87, b, .07), STEEL);
    face(p(r * .74, a, .06), p(r * .87, a, .06), p(r * .87, b, .06), p(r * .74, b, .06), RED);
    face(p(0, a, -.06), p(r * .87, a, -.06), p(r * .87, b, -.06), p(0, b, -.06), BLACK);
    face(p(r, a, -.07), p(r, a, .07), p(r, b, .07), p(r, b, -.07), STEEL);
  }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, w = .035, c = cos(a), e = sin(a), q = (l, k) => [x + s * .055, r + e * l + c * k, z + c * l - e * k]; face(q(.1, -w), q(r * .76, -w), q(r * .76, w), q(.1, w), RED); }
  for (let i = 0; i < 6; i++) { const a = at + PI - .55 + i * .183; face(p(r * .42, a, .065), p(r * .84, a, .065), p(r * .84, a + .183, .065), p(r * .42, a + .183, .065), RED); }
  S.bar([x, r, z], [x + s * .13, r, z], .13, .12, 10, STEEL, 1);
}
/** Bogie or pony wheels on both rails */
const small = (S, z, r) => { for (const s of [-1, 1]) wheel(S, s * (GAUGE / 2 + .03), r, z, r, .13, STEEL, BLACK, 16); S.bar([-GAUGE / 2, r, z], [GAUGE / 2, r, z], .08, .08, 6, IRON); };

/** wheels: [leading, driving, trailing], drive: radius of the driving wheels, boiler: height of its middle, plate: numbers on the cab in white */
export function* engine(S, { length, wide, high, wheels: [lead, drive, trail], drive: r, boiler, tender: T, deflectors = false }) {
  const front = length / 2, L = length - T, back = front - L, half = wide / 2, R = Math.min(.98, high - boiler - .72), foot = boiler - R * .62; // running board
  track(S, length + .7);
  yield;
  const gap = r * 2 + .12, zc = front - 2.05, z0 = zc - (lead > 1 ? 2.45 : 1.7), axle = i => z0 - r * .55 - i * gap, last = axle(drive - 1), crank = -.6;
  for (let i = 0; i < lead; i++) small(S, zc + (lead > 1 ? .95 - i * 1.9 : -.05), .43);
  for (let i = 0; i < trail; i++) small(S, last - r - .85 - i, .5);
  for (let i = 0; i < drive; i++) for (const s of [-1, 1]) driver(S, s, axle(i), r, crank);
  yield;
  // frame, cylinders, rods
  S.box(0, .75, front - L / 2 - .2, .95, .45, L - .9, IRON, { bottom: true });
  S.box(0, .72, front - .35, 2.7, .42, .22, BLACK, { bottom: true }); S.bar([0, .92, front - .3], [0, .92, front], .13, .16, 8, STEEL, 1);
  for (const k of [-.62, -.2, .2, .62]) for (const s of [-1, 1]) if (s * k > 0) S.bar([k, .72, front - .3], [k * 1.35, .22, front - .02], .03, .03, 4, RED);
  for (const s of [-1, 1]) {
    const x = s * (half - .34), pin = i => [s * (GAUGE / 2 + .28), r + sin(crank) * r * .42, axle(i) + cos(crank) * r * .42];
    S.bar([x, .95, zc - .62], [x, .95, zc + .55], .33, .33, 14, BLACK, 2); S.bar([x, 1.5, zc - .7], [x, 1.5, zc + .62], .19, .19, 12, BLACK, 2); S.box(s * (half - .55), .75, zc, .5, .9, .95, BLACK);
    S.bar(pin(0), pin(drive - 1), .055, .055, 6, STEEL, 2);
    const head = [x, .95, zc - 1.75]; S.bar([x, .95, zc - .6], head, .045, .045, 6, STEEL); S.box(x, .8, zc - 1.75, .12, .3, .36, STEEL, { bottom: true });
    S.bar(head, [pin(1)[0] + s * .08, pin(1)[1], pin(1)[2]], .06, .06, 6, STEEL, 2); S.box(x, 1.16, zc - 1.45, .1, .07, 1.7, STEEL, { bottom: true });
    S.bar([pin(1)[0] + s * .1, pin(1)[1], pin(1)[2]], [x - s * .1, 1.55, zc - 1.55], .035, .035, 5, STEEL);
    // running board with its step down in front, ladder
    const a = back + 2.2, b = zc + .75; S.box(s * (half - .38), foot - .05, (a + b) / 2, .74, .06, b - a, IRON, { bottom: true }); S.box(s * (half - .02), foot - .16, (a + b) / 2, .03, .16, b - a, IRON, { bottom: true });
    for (let i = 0; i < 4; i++) S.box(s * (half - .4), .75 + i * (foot - .8) / 4, zc + .95 + (3 - i) * .16, .55, .04, .2, IRON, { bottom: true });
    S.bar([s * (R + .12), boiler + .3, back + 2.3], [s * (R + .1), boiler + .3, front - 1.1], .02, .02, 4, STEEL);
    // air tank under the board, pump on one side
    S.bar([s * (half - .42), foot - .42, axle(1) + .9], [s * (half - .42), foot - .42, last - .7], .24, .24, 10, BLACK, 2);
  }
  S.bar([half - .5, boiler - .5, axle(1)], [half - .5, boiler + .55, axle(1)], .2, .2, 10, BLACK, 2);
  yield;
  // boiler with bands, smoke box, door, chimney, domes, bell
  const bz = back + 2.15, fz = front - .95;
  body(S, [[bz, boiler + .06, R * 1.1, R * 1.1], [bz + 2.3, boiler + .05, R * 1.08, R * 1.08], [bz + 3.1, boiler, R, R], [fz - 1.7, boiler, R * .96, R * .96], [fz - 1.68, boiler, R * .99, R * .99], [fz, boiler, R * .99, R * .99]], BLACK, { n: 24 });
  for (let z = bz + 3.3; z < fz - 1.7; z += 1.15) S.bar([0, boiler, z], [0, boiler, z + .06], R * 1.012, R * 1.012, 24, IRON, 2);
  disc(S, 0, boiler, fz, R * .99, R * .99, 1, BLACK, 24); body(S, [[fz, boiler, R * .72, R * .72], [fz + .16, boiler, R * .6, R * .6], [fz + .24, boiler, .02, .02]], IRON, { n: 20 });
  S.bar([0, boiler, fz + .2], [0, boiler, fz + .34], .05, .05, 6, STEEL, 1); S.bar([-R * .5, boiler + .02, fz + .24], [R * .5, boiler + .02, fz + .24], .025, .025, 4, STEEL);
  const top = high; S.bar([0, boiler + R * .85, fz - .75], [0, top - .1, fz - .75], .27, .25, 14, BLACK); S.bar([0, top - .12, fz - .75], [0, top, fz - .75], .31, .31, 14, BLACK, 1); S.bar([0, top, fz - .75], [0, top + .004, fz - .75], .22, .22, 12, COAL, 1);
  for (const [z, k] of [[fz - 3.0, .42], [fz - 4.9, .46]]) { S.bar([0, boiler + R * .8, z], [0, boiler + R + .34, z], k, k * .95, 14, BLACK); S.rock(0, boiler + R + .34, z, k * .95, .22, k * .95, BLACK, { rough: 0, sunk: .5, smooth: true, sides: 14, rows: 4 }); }
  S.bar([0, boiler + R * .95, fz - 1.9], [0, boiler + R + .3, fz - 1.9], .15, .06, 8, BRASS, 1);
  S.bar([0, boiler + R + .28, fz - .06], [0, boiler + R + .28, fz + .24], .2, .22, 12, BLACK, 1); S.bar([0, boiler + R + .28, fz + .24], [0, boiler + R + .28, fz + .25], .18, .18, 12, WHITE, 1); S.box(0, boiler + R * .9, fz + .05, .3, .2, .3, BLACK);
  if (deflectors) for (const s of [-1, 1]) { const x = s * (R + .42), q = [[x, foot, fz - 1.9], [x, foot, fz + .35], [x, boiler + R + .15, fz + .2], [x, boiler + R + .15, fz - 1.9]]; S.quad(...(s < 0 ? q : [...q].reverse()), BLACK); S.quad(...(s > 0 ? q : [...q].reverse()), BLACK); }
  yield;
  // cab: side sheets with a window, front, arched roof, floor
  const c0 = back + .35, c1 = back + 2.25, ch = high - .32, sill = foot + 1.0, lintel = sill + .75;
  for (const s of [-1, 1]) {
    const x = s * (half - .02), wall = (y0, y1, a, b) => { const q = [[x, y0, a], [x, y0, b], [x, y1, b], [x, y1, a]]; S.quad(...(s < 0 ? q : [...q].reverse()), BLACK); S.quad(...(s > 0 ? q : [...q].reverse()), IRON); };
    wall(foot - .5, sill, c0 + .45, c1); wall(lintel, ch, c0 + .1, c1); wall(sill, lintel, c0 + .45, c0 + .7); wall(sill, lintel, c1 - .22, c1); wall(sill, lintel, (c0 + c1) / 2 + .2, (c0 + c1) / 2 + .27);
    S.bar([x, foot - .4, c0 + .08], [x, foot + 1.3, c0 + .08], .02, .02, 5, STEEL);
    for (let i = 0; i < 3; i++) S.box(s * (half - .25), .5 + i * .38, c0 + .2, .45, .04, .26, IRON, { bottom: true });
    S.quad(...(q => (s > 0 ? q : q.reverse()))([[s * (R + .16), boiler + .1, c1 + .01], [s * (half - .1), boiler + .1, c1 + .01], [s * (half - .1), lintel, c1 + .01], [s * (R + .16), lintel, c1 + .01]]), GLASS);
    S.quad(...(q => (s > 0 ? q : q.reverse()))([[0, foot, c1], [s * (half - .02), foot, c1], [s * (half - .02), ch, c1], [0, ch + .2, c1]]), BLACK);
  }
  S.box(0, foot - .06, (c0 + c1) / 2, wide - .1, .06, c1 - c0, IRON, { bottom: true });
  const arc = i => { const a = (i / 8 - .5) * 1.35; return [sin(a) / sin(.675) * (half + .02), ch - .02 + (cos(a) - cos(.675)) / (1 - cos(.675)) * .28]; };
  for (let i = 0; i < 8; i++) { const [a, ya] = arc(i), [b, yb] = arc(i + 1); S.quad([a, ya, c1 + .12], [b, yb, c1 + .12], [b, yb, c0 - .35], [a, ya, c0 - .35], BLACK); S.quad([b, yb - .02, c1 + .12], [a, ya - .02, c1 + .12], [a, ya - .02, c0 - .35], [b, yb - .02, c0 - .35], IRON); }
  yield;
  // tender: tank, coal space, two bogies
  const t1 = back - .1, t0 = -length / 2 + .3, th = foot + 1.25, tm = (t0 + t1) / 2, tl = t1 - t0;
  S.box(0, .92, tm, wide - .5, .25, tl, IRON, { bottom: true });
  S.box(0, 1.15, tm, wide - .16, th - 1.15, tl - .1, BLACK); for (const s of [-1, 1]) S.box(s * (half - .12), th, tm + tl * .16, .06, .5, tl * .62, BLACK, { bottom: true });
  S.box(0, th, tm - tl * .15, wide - .2, .5, .06, BLACK); S.rock(0, th, tm + tl * .16, half - .25, .62, tl * .3, COAL, { rough: .3, sunk: .3, sides: 11, rows: 4 });
  S.box(0, th, t0 + .8, .7, .16, .7, IRON); S.bar([0, .92, t0], [0, .92, -length / 2], .16, .13, 8, STEEL, 2);
  for (const s of [-1, 1]) S.bar([s * (half - .25), 1.1, t0 + .02], [s * (half - .25), th + .5, t0 + .02], .02, .02, 4, STEEL);
  for (const z of [t1 - 1.55, t0 + 1.65]) { for (const d of [-.85, .85]) small(S, z + d, .43); for (const s of [-1, 1]) { S.box(s * .98, .36, z, .12, .34, 2.1, IRON, { bottom: true }); for (const d of [-.85, .85]) S.box(s * 1.03, .3, z + d, .14, .3, .3, BLACK, { bottom: true }); } }
}
export const solids = ({ length, wide, high }) => [{ low: -1.4, top: high - .7, pts: [[-wide / 2, -length / 2], [wide / 2, -length / 2], [wide / 2, length / 2], [-wide / 2, length / 2]] }];
/** Board beside the driving wheels: [to port, ahead, turned from the heading] */
export const beside = ({ wide }) => [wide / 2 + 1.4, 1.5, PI / 2];
