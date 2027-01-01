// The road of a training course: straights, bends, junctions, the hill and the bays for right-angled parking, with kerbs and painted lines, laid on the ground
// as it is. Sizes: format.js. ESTIMATED: colours, the age of the asphalt.
import { tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { LIFT, PAINT, arc, line, spacing } from '../drape.js';
import { lay } from '../golf/surface.js';
import { BAY, CORE, HILL, JUNCTION, ROAD } from './format.js';

const ASPHALT = [[.33, .33, .34], [.37, .37, .37], [.3, .31, .32]];
const KERB = [.68, .67, .63];
const WHITE = [.86, .86, .83];
const YELLOW = [.84, .66, .2];
const SKIN = LIFT + PAINT;
const { half, edge, kerb, high, line: thin } = ROAD;
const quarter = Math.PI / 2;

const straight = (long, step) => {
  const n = Math.max(1, Math.ceil(long / step - 1e-6));
  return Array.from({ length: n + 1 }, (_, i) => ({ u: (i / n - .5) * long, v: 0, a: 0, b: 1 }));
};

/** A skin along a way. way: points { u, v } with the unit vector { a, b } to the right of who goes along it. profile: [[metres to the right, height] ...]. up(i): height of the way itself */
function ribbon(S, f, way, profile, colour, up = () => 0) {
  f.zero(S);
  sheet(S, way.map(({ u, v, a, b }, i) => profile.map(([d, h]) => [u + a * d, f.ground(u + a * d, v + b * d) + h + up(i), v + b * d])), colour, { flat: true });
}

const surface = (S, f, way, colour, up) => {
  S.mark(1);
  ribbon(S, f, way, [[-half, LIFT], [0, LIFT], [half, LIFT]], colour, up);
  S.mark();
};
const stripe = (S, f, way, at, wide, colour, up) => {
  S.mark(1);
  ribbon(S, f, way, [[at - wide / 2, SKIN], [at + wide / 2, SKIN]], colour, up);
  S.mark();
};
const edging = (S, f, way, side) => ribbon(S, f, way, [[half, LIFT - .02], [half, LIFT + high], [half + kerb, LIFT + high], [half + kerb, -.08]].map(([d, h]) => [d * side, h]), KERB);

/** What every piece of road has: the middle line and those along both edges */
function lines(S, f, way, up) {
  stripe(S, f, way, 0, thin, YELLOW, up);
  for (const e of [-1, 1]) stripe(S, f, way, e * edge, thin, WHITE, up);
}

const colourOf = ({ look }) => ASPHALT[look % ASPHALT.length];

export function* road(site, f, out) {
  const way = straight(site.long, Math.min(10, spacing(f.ground, { long: site.long, wide: 2 * half })));
  surface(out.far, f, way, colourOf(site));
  yield;
  lines(out.far, f, way);
  for (const [bit, side] of [[1, -1], [2, 1]]) if (site.kerbs & bit) edging(out.far, f, way, side);
}

export function* bend(site, f, out) {
  const r = ROAD.turn;
  const m = site.piece.w / 2;
  // round the corner of its box at -u, +v
  const way = arc(-m, m, r, -quarter, 0, 28).map(([u, v]) => ({ u, v, a: -(u + m) / r, b: (m - v) / r }));
  surface(out.far, f, way, colourOf(site));
  yield;
  lines(out.far, f, way);
  for (const side of [-1, 1]) edging(out.far, f, way, side);
}

/** Corners of a junction, by quarters: a rounded one where both roads are there, a plain one else. [[u, v] ...] each */
export function cornersOf(arms) {
  return [0, 1, 2, 3].map(k => {
    const [here, next] = [arms >> k & 1, arms >> (k + 1) % 4 & 1];
    const turn = ([u, v]) => [[u, v], [-v, u], [-u, -v], [v, -u]][k];
    if (here && next) return arc(CORE, CORE, JUNCTION.corner, -quarter, -2 * quarter, 16).map(turn);
    if (here) return [[CORE, half]].map(turn);
    if (next) return [[half, CORE]].map(turn);
    return [[half, half]].map(turn);
  });
}

export function* core(site, f, out) {
  const corners = cornersOf(site.arms);
  const S = out.far;
  lay(S, f, corners.flat(), LIFT, colourOf(site), 150);
  yield;
  // kerbs round the corners, and across where no road leaves
  corners.forEach((P, k) => {
    const both = site.arms >> k & 1 && site.arms >> (k + 1) % 4 & 1;
    const Q = both ? P : site.arms >> k & 1 ? [P[0], corners[(k + 1) % 4].at(-1)] : null;
    if (!Q || Q.length < 2) return;
    const way = Q.map(([u, v], i) => {
      const [p, q] = [Q[Math.max(0, i - 1)], Q[Math.min(Q.length - 1, i + 1)]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return { u, v, a: (q[1] - p[1]) / l, b: (p[0] - q[0]) / l }; // away from the road
    });
    ribbon(S, f, way, [[0, LIFT - .02], [0, LIFT + high], [kerb, LIFT + high], [kerb, -.08]], KERB);
  });
}

/** Crossing 2 m wide, 2 m before it the stop line over the lane of those who come */
export function* arm(site, f, out) {
  const from = -site.piece.w / 2 + .15;
  const S = out.far;
  for (let v = -edge + .45; v < edge; v += .9) line(S, f, [[from, v], [from + JUNCTION.walk, v]], .45, WHITE);
  const u = from + JUNCTION.walk + JUNCTION.before + JUNCTION.stop / 2;
  line(S, f, [[u, -edge + .1], [u, -.1]], JUNCTION.stop, WHITE);
}

export function* bar({ size }, f, out) {
  line(out.far, f, [[0, .12], [0, edge - .1]], size, WHITE);
}

/** Height of the hill t metres from its middle, its edges a little rounded */
export function rise(t) {
  const [a, b] = [HILL.high / HILL.up, HILL.high / HILL.down];
  const at = s => Math.max(0, Math.min(HILL.high, (s + HILL.long / 2) / a * HILL.high, (HILL.long / 2 - s) / b * HILL.high));
  return [-1, -.5, 0, .5, 1].reduce((s, d) => s + at(t + d), 0) / 5;
}

export function* hill(site, f, out) {
  const S = out.far;
  const way = straight(HILL.long, 1.8);
  const up = i => rise(way[i].u);
  surface(S, f, way, tint(colourOf(site), 1.1), up);
  yield;
  lines(S, f, way, up);
  // the stretch on which one stops: from 1 m after its foot to 1 m before the top
  const stop = [-HILL.long / 2 + 1, -HILL.long / 2 + HILL.high / HILL.up - 1];
  for (const u of stop) stripe(S, f, [{ u: u - .15, v: 0, a: 0, b: 1 }, { u: u + .15, v: 0, a: 0, b: 1 }], edge / 2, edge - .2, WHITE, i => rise(u + (i - .5) * .3) + .01);
  yield;
  for (const e of [-1, 1]) {
    // the wall goes down to the ground at both ends and on the outside
    f.zero(S);
    sheet(S, way.map(({ u }, i) => [[half, LIFT], [half, HILL.wall], [half + .2, HILL.wall]].map(([d, h]) => [u, f.ground(u, e * d) + h + up(i), e * d]).concat([[u, f.ground(u, e * (half + .2)) - .1, e * (half + .2)]])), tint(KERB, .95), { flat: true });
  }
  const y = f.ground(0, 0);
  out.path(site.x, site.z, y, site.yaw, way.map(({ u }, i) => [u, f.ground(u, 0) - y + LIFT + up(i)]), half, HILL.wall);
}

/** Lane with a bay at right angles to it, on the side of v that `side` says. The first and the last point are the two sides of the way in */
export function bayOutline(side) {
  const { lane, bay, deep, long, corner } = BAY;
  const [a, b] = [long / 2, lane / 2];
  const [l, r] = [-bay / 2, bay / 2];
  const P = [
    [-a, -b], [a, -b], [a, b],
    ...arc(r + corner, b + corner, corner, -quarter, -2 * quarter, 12), [r, b + deep], [l, b + deep],
    ...arc(l - corner, b + corner, corner, 0, -quarter, 12), [-a, b],
  ];
  return side > 0 ? P : P.map(([u, v]) => [u, -v]).reverse();
}

export function* bay(site, f, out) {
  const { side } = site;
  const P = bayOutline(side);
  lay(out.far, f, P, LIFT, colourOf(site), 90);
  yield;
  line(out.far, f, P, thin, YELLOW, { step: 4 });
  const v = side * (BAY.lane / 2 + BAY.deep - BAY.check);
  line(out.far, f, [[-BAY.bay / 2 + .1, v], [BAY.bay / 2 - .1, v]], .15, YELLOW);
}

/** Asphalt with places for cars along its back, 2.5 by 5 m */
export function* yard(site, f, out) {
  const { long, wide } = site;
  lay(out.far, f, [[-long / 2, -wide / 2], [long / 2, -wide / 2], [long / 2, wide / 2], [-long / 2, wide / 2]], LIFT, colourOf(site), 200);
  yield;
  const n = Math.floor((long - 1) / 2.5);
  for (let k = 0; k <= n; k++) {
    const u = (k - n / 2) * 2.5;
    line(out.far, f, [[u, -wide / 2 + .4], [u, -wide / 2 + 5.4]], .1, WHITE);
  }
}
