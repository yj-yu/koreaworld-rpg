// What stands on the ground of a relic: { shape, u, v, turn, w, d, ... } in the frame of the ground (u to the right, v to the front, towards the road).
// Pure rules, tested by tests/countryside-relics.mjs. ESTIMATED: a usual order of such places, sized to the ground that was found.
import { hash } from '../../nature/kit.js';

const { PI, max, min } = Math;
const THICK = .8;  // room of a wall with its small roof
const PIECE = 9;   // metres: longer walls are several things, so that only the near ones show their stones
const NORTH = 7000; // metres south of Seoul City Hall up to which dolmens are mostly tables. A rough line: tables are typical of the north, boards of the south

/** A straight run of wall or fence from u0 to u1 along v, or along the depth with turn a quarter */
function run(shape, from, to, across, turn, more) {
  const n = max(1, Math.round((to - from) / PIECE));
  const long = (to - from) / n;
  return Array.from({ length: n }, (_, k) => {
    const t = from + (k + .5) * long;
    const at = turn ? { u: across, v: -t } : { u: t, v: across };
    return { shape, ...at, turn, w: long, d: shape === 'wall' ? THICK : .3, ...more };
  });
}

/** Four sides round a ground of w by d with an opening in front, its middle at `door` */
function round(shape, w, d, door, open, more = {}) {
  const side = (shape === 'wall' ? THICK : .3) / 2;
  const [a, b] = [w / 2 - side, d / 2 - side];
  return [
    ...run(shape, -w / 2, door - open / 2, b, 0, more), ...run(shape, door + open / 2, w / 2, b, 0, more), ...run(shape, -w / 2, w / 2, -b, 0, more),
    ...[-a, a].flatMap(u => run(shape, -b + side, b - side, u, PI / 2, more)),
  ];
}

const notice = (u, v, sign) => ({ shape: 'notice', u, v, turn: 0, w: 1.3, d: .5, sign });

const PLAN = {
  honour: ({ w, d, sign }) => [
    { shape: 'honour', u: w > 8 ? -1 : -.6, v: -.6, w: 4.6, d: 4.4, sign },
    notice(w / 2 - .9, d / 2 - .8, sign),
  ],
  steles({ w, d, sign }, draw) {
    const large = w > 9;
    return [
      { shape: 'steles', u: large ? -1.6 : -.4, v: -d / 2 + 1.5, w: 5, d: 1.6, n: 4 + Math.floor(draw(1) * 3) },
      ...(large ? [{ shape: 'turtle', u: 3.7, v: -d / 2 + 2, w: 2.4, d: 3 }] : []),
      notice(w / 2 - .9, d / 2 - .7, sign),
    ];
  },
  dolmen({ w, d, sign, z }, draw) {
    const table = draw(1) < (z < NORTH ? .8 : .12);
    const first = { shape: 'dolmen', u: w > 12 ? -2.6 : -.6, v: -.6, w: 5, d: 4.2, form: table ? 'table' : 'board' };
    return [
      first,
      ...(w > 12 ? [{ shape: 'dolmen', u: 4.2, v: -1.6, w: 4.6, d: 4, form: 'board' }] : []),
      ...round('fence', w, d, 0, 2.4),
      notice(w / 2 - 1.4, d / 2 - 1.2, sign),
    ];
  },
  beacon: ({ w, d, sign }) => [{ shape: 'beacon', u: 0, v: -1.4, w: 13.4, d: 6.6 }, notice(w / 2 - 1.4, d / 2 - .8, sign)],
  tower({ w, d, sign }, draw) {
    const large = w > 24;
    const wide = large ? 11 : 8;
    const v = -d / 2 + wide / 2 + 1;
    return [
      { shape: 'obelisk', u: 0, v, w: wide, d: wide, high: (large ? 13 : 9) + 2 * draw(1), form: draw(2) < .5 ? 'shaft' : 'pair', sign },
      ...(large ? [-1, 1].map(e => ({ shape: 'relief', u: e * 9.2, v: v - 1, turn: -e * .35, w: 5, d: 1.2 })) : []),
      ...[-1, 1].map(e => ({ shape: 'flowers', u: e * (large ? 3.4 : 2.6), v: v + wide / 2 + 1.6, w: 1.6, d: 1 })),
      { shape: 'flagpoles', u: -w / 2 + 2.6, v: d / 2 - 2.2, w: 4, d: .8 },
      notice(w / 2 - 1.6, d / 2 - 1.4, sign),
    ];
  },
  shrine({ w, d, sign }) {
    const wide = min(7.4, w - 7);
    return [
      { shape: 'shrine', u: 0, v: -d / 2 + 5, w: wide, d: 5.6, sign },
      { shape: 'gatehouse', u: 0, v: d / 2 - 1.6, w: 4, d: 2.8 },
      ...round('wall', w, d - 2, 0, 4.2, { high: 1.4 }).map(p => ({ ...p, v: p.v - .6 })),
    ];
  },
  school({ w, d, sign }) {
    const wide = w > 15 ? 9 : 7.2;
    return [
      { shape: 'school', u: -w / 2 + wide / 2 + 1.6, v: -d / 2 + 4, w: wide, d: 5.4, sign },
      { shape: 'jars', u: w / 2 - 2.2, v: -d / 2 + 2.6, w: 2.4, d: 1.8 },
      ...round('wall', w, d, w * .12, 2.6, { high: 1.1 }),
      notice(w * .12 + 2.6, d / 2 - 1.8, sign),
    ];
  },
  home({ w, d, sign }, draw) {
    const thatch = sign === '생가' && draw(1) < .7;
    const wide = w > 17 ? 9.6 : 8;
    return [
      { shape: 'house', u: -w / 2 + wide / 2 + 1.3, v: -d / 2 + 4, w: wide, d: 5.4, thatch, sign },
      { shape: 'barn', u: w / 2 - 2.9, v: w > 17 ? 1 : .9, turn: -PI / 2, w: 5, d: 3.8, thatch },
      { shape: 'jars', u: w / 2 - 2.4, v: -d / 2 + 2.2, w: 2.4, d: 1.8 },
      ...round('wall', w, d, -w * .1, 2.8, { high: 1.3 }),
      notice(-w * .1 - 2.8, d / 2 - 1.8, sign),
    ];
  },
  spring: ({ w, d, sign }) => [
    { shape: 'basin', u: -w * .12, v: -d / 2 + 2.3, w: 4, d: 3.8 },
    { shape: 'bench', u: w > 9 ? w / 2 - 1.4 : w / 2 - .8, v: -.6, turn: -PI / 2, w: 1.9, d: .8 },
    ...(w > 9 ? [{ shape: 'bench', u: -w / 2 + 1.7, v: d / 2 - 1, w: 1.9, d: .8 }] : []),
    notice(w * .2, d / 2 - .8, sign),
  ],
};

export function piecesOf(relic) {
  const draw = i => hash(Math.round(relic.x), Math.round(relic.z), i + 60);
  return PLAN[relic.kind](relic, draw);
}
