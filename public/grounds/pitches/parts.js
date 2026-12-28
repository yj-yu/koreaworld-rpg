// A pitch as the sites it is drawn with: pieces of ground of at most SIDE metres, the paint, and each goal, net, basket, fence and mast on its own.
//   A site: { k, x, z, r, reach (metres from which it is listed), pitch, part, u, v and what its part needs }. u, v: its middle in the frame of the pitch.
import { hash } from '../../nature/kit.js';
import { cornerOf, homeOf, outfield } from './diamond.js';
import { FAN, LANE, baseOf, goalOf } from './sizes.js';
import { isHalf } from './marks/courts.js';

const { PI, hypot, cos, sin } = Math;
const SIDE = 36;
const [FAR, THINGS, SMALL] = [220, 180, 130];

/** Pieces of a rectangle round the middle */
export function tiles(long, wide) {
  const [n, m] = [Math.ceil(long / SIDE), Math.ceil(wide / SIDE)];
  const out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out.push({ u: ((i + .5) / n - .5) * long, v: ((j + .5) / m - .5) * wide, long: long / n, wide: wide / m });
  return out;
}

const plates = (long, wide) => tiles(long, wide).map(t => ({ part: 'tile', ...t, r: hypot(t.long, t.wide) / 2, reach: FAR }));

/** The courts of a pitch: middle, size, and whether they lie across */
export function courtsOf(p) {
  const out = [];
  const [du, dv] = p.turned ? [p.stepWide, p.stepLong] : [p.stepLong, p.stepWide];
  for (let i = 0; i < p.cols; i++) {
    for (let j = 0; j < p.rows; j++) {
      out.push({ kind: p.kind, u: (i - (p.cols - 1) / 2) * du, v: (j - (p.rows - 1) / 2) * dv, long: p.courtLong, wide: p.courtWide, turned: !!p.turned });
    }
  }
  return out;
}

const onCourt = (c, a) => (c.turned ? { u: c.u, v: c.v + a } : { u: c.u + a, v: c.v });

function courts(p) {
  return courtsOf(p).flatMap(c => {
    const out = [{ part: 'court', u: c.u, v: c.v, court: c, r: hypot(c.long, c.wide) / 2 + 1.5, reach: FAR }];
    if (c.kind === 'basketball') {
      for (const way of isHalf(c.kind, c.long, c.wide) ? [1] : [1, -1]) out.push({ part: 'hoop', ...onCourt(c, way * (c.long / 2 - .3)), court: c, way, r: 2, reach: SMALL });
    } else if (c.kind === 'gateball') out.push({ part: 'gates', u: c.u, v: c.v, court: c, r: hypot(c.long, c.wide) / 2, reach: 60 });
    else out.push({ part: 'net', u: c.u, v: c.v, court: c, r: c.wide / 2 + 1.5, reach: SMALL });
    return out;
  });
}

function field(p) {
  const size = goalOf(p.kind, p.lineLong);
  return [
    { part: 'marks', u: 0, v: 0, r: hypot(p.lineLong, p.lineWide) / 2 + .5, reach: 110 },
    ...[1, -1].map(way => ({ part: 'goal', u: way * (p.lineLong / 2 + size[2] / 2), v: 0, end: p.lineLong / 2, way, size, r: hypot(size[0], size[2]) / 2 + .4, reach: THINGS })),
  ];
}

/** Sides with a fence: bit 1 at +u, 2 at -u, 4 at +v, 8 at -v. The way in is on the first of them */
function fences(p) {
  const [a, b] = [p.long / 2 - .1, p.wide / 2 - .1];
  const high = p.kind === 'tennis' ? 3.5 : 4; // ESTIMATED
  const sides = [[[a, -b], [a, b]], [[-a, b], [-a, -b]], [[a, b], [-a, b]], [[-a, -b], [a, -b]]].filter((_, i) => p.fence >> i & 1);
  return sides.flatMap(([from, to], s) => {
    const long = hypot(to[0] - from[0], to[1] - from[1]);
    const n = Math.ceil(long / SIDE);
    const at = t => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
    return Array.from({ length: n }, (_, i) => {
      const [c, d, m] = [at(i / n), at((i + 1) / n), at((i + .5) / n)];
      return { part: 'fence', u: m[0], v: m[1], a: c, b: d, high, gap: !s && !i && long / n > 4 ? [1.2, 2.6] : null, r: long / n / 2 + .3, reach: SMALL };
    });
  });
}

function masts(p) {
  const big = Math.max(p.long, p.wide) > 60;
  const high = big ? 14 : 8;
  const [a, b] = p.kind === 'track' ? [p.straight / 2, p.radius + p.lanes * LANE - .3] : [big ? p.long * .3 : p.long / 2 - .5, p.wide / 2 - .5];
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([e, g]) => ({ part: 'mast', u: e * a, v: g * b, high, turn: Math.atan2(-e * a, -g * b), r: 1.6, reach: FAR }));
}

function track(p) {
  const { straight: s, radius, lanes } = p;
  const outer = radius + lanes * LANE;
  const mid = radius + lanes * LANE / 2;
  const out = [1, -1].flatMap(way => [
    { part: 'bend', u: way * (s / 2 + outer / 2), v: 0, way, r: hypot(outer, outer / 2) + .5, reach: FAR },
    { part: 'straight', u: 0, v: way * mid, way, r: hypot(s, lanes * LANE) / 2 + .5, reach: FAR },
  ]);
  if (!p.infield) return out;
  out.push(...tiles(s, 2 * radius).map(t => ({ part: 'infield', ...t, r: hypot(t.long, t.wide) / 2, reach: FAR })));
  for (const way of [1, -1]) {
    for (const g of [0, 1]) {
      const a = (way > 0 ? -PI / 2 : PI / 2) + g * PI / 2;
      const t = a + PI / 4;
      out.push({ part: 'end', way, a, b: a + PI / 2, u: way * s / 2 + radius * .5 * cos(t), v: radius * .5 * sin(t), r: radius * .75, reach: FAR });
    }
  }
  return out;
}

function diamond(p) {
  const [, corner] = cornerOf(p);
  const [, home] = homeOf(p);
  const base = baseOf(p.radius);
  return [
    ...outfield(p).map(t => {
      const [mid, d] = [(t.a + t.b) / 2, (t.from + t.to) / 2];
      const [u, v] = [d * cos(mid), corner + d * sin(mid)];
      const r = Math.max(...[t.from, t.to].flatMap(q => [t.a, mid, t.b].map(w => hypot(q * cos(w) - u, corner + q * sin(w) - v))));
      return { part: 'outfield', ...t, u, v, r: r + .2, reach: FAR };
    }),
    { part: 'infield9', u: 0, v: home - base * .7, r: base * 1.25, reach: FAR },
    { part: 'foul', u: 0, v: corner - p.radius * .5, r: p.radius * .75, reach: 110 },
    { part: 'backstop', u: 0, v: corner - p.radius * .06, r: p.radius * .15 + 1, reach: THINGS },
  ];
}

/** Ramps along the edges and boxes and rails between them */
function ramps(p) {
  const seed = Math.floor(hash(p.x, p.z, 72) * 1e6);
  const out = [];
  if (p.wide > 9) for (const e of [1, -1]) out.push({ piece: 'quarter', u: e * (p.long / 2 - 3.6), v: (hash(seed, e) - .5) * (p.wide - 7), turn: e > 0 ? -PI / 2 : PI / 2 });
  const n = Math.min(4, Math.floor((p.long - 14) / 7));
  for (let i = 0; i < n; i++) out.push({ piece: hash(seed, i, 2) < .5 ? 'box' : 'rail', u: ((i + .5) / n - .5) * (p.long - 14), v: (hash(seed, i, 4) - .5) * Math.max(0, p.wide - 7), turn: (hash(seed, i, 5) < .5) * PI / 2 });
  return out.map((o, i) => ({ part: 'ramp', ...o, seed: seed + i, r: o.piece === 'quarter' ? 4.2 : 2.9, reach: THINGS }));
}

/** Targets at -u, the line to shoot from at +u. A range for the Korean bow has three, any other one for every 4 m */
function targets(p) {
  const gukgung = p.range === 145;
  const n = gukgung ? Math.min(3, Math.max(1, Math.floor(p.wide / 7))) : Math.max(1, Math.min(6, Math.floor(p.wide / 4)));
  const u = p.long / 2 - 3 - p.range;
  return [
    { part: 'shooting', u: p.long / 2 - 3, v: 0, r: p.wide / 2 + .5, reach: 60 },
    ...Array.from({ length: n }, (_, i) => ({ part: 'target', u, v: (i - (n - 1) / 2) * (gukgung ? 7 : 4), turn: PI / 2, gukgung, r: 2.6, reach: THINGS })),
  ];
}

const FIELD = p => [...plates(p.long, p.wide), ...field(p)];
const COURTS = p => [...plates(p.long, p.wide), ...courts(p)];
const MAKE = {
  plain: p => plates(p.long, p.wide), yard: FIELD, soccer: FIELD, futsal: FIELD, handball: FIELD, hockey: FIELD,
  tennis: COURTS, basketball: COURTS, badminton: COURTS, volleyball: COURTS, beach: COURTS, jokgu: COURTS, gateball: COURTS,
  baseball: diamond, track, skate: p => [...plates(p.long, p.wide), ...ramps(p)], archery: p => [...plates(p.long, p.wide), ...targets(p)],
  sprint: p => [{ part: 'sprint', u: 0, v: 0, r: hypot(p.long, p.wide) / 2, reach: FAR }],
};

export function partsOf(p) {
  const [s, c] = [sin(p.yaw), cos(p.yaw)];
  const all = [...MAKE[p.kind](p), ...(p.fence ? fences(p) : []), ...(p.lit && p.kind !== 'baseball' ? masts(p) : [])];
  const key = `${Math.round(p.x * 10)},${Math.round(p.z * 10)},${p.kind}`;
  return all.map((t, i) => ({ ...t, k: `${key},${i}`, pitch: p, x: p.x + c * t.u + s * t.v, z: p.z - s * t.u + c * t.v }));
}

/** Metres from its middle that a pitch reaches */
export const reachOf = p => (p.kind === 'baseball' ? FAN.reach * p.radius : hypot(p.long, p.wide) / 2) + 2;
