// What the people do with their bodies: every task is a loop of four key poses, told by the bow of the trunk, the legs, and the places of the hands. The arms
// are worked out from these by skeleton.js once, when the first figures are drawn. Heights of the hands are over the ground the feet stand on.
// ESTIMATED: all of it, after how the work is usually done: weeding and picking on a low round seat on wheels, pulling garlic with a straight knee and a
//   deep bow, setting rice by hand with the bundle in the left hand.
import { CHANNELS, KEYS } from './body.js';
import { shaft } from './shaft.js';
import { reachFor } from './skeleton.js';
import { SPORT_TASKS } from './sport/poses.js';
import { VISITOR_TASKS } from './visitors/poses.js';

const { acos, cos, sin } = Math;

const UPRIGHT = { thigh: 0, knee: 0 };
const BOWED = { thigh: .32, knee: .34 }; // the hips go back over the heels
const HEELS = { thigh: 1.95, knee: 2.35, pSplay: .42 }; // hip joints .27 m up: on a low seat or on the heels
const STOOL = { pRoot: .36, thigh: 1.75, knee: 2.01, pSplay: .25 };
const CHAIR = { pRoot: .51, thigh: 1.35, knee: 1.62, pSplay: .12 }; // a chair, or the edge of a platform of .42 m
const FLOOR = { pRoot: .115, thigh: 1.42, knee: .05, pSplay: .8, pFold: 1.95, pHunch: .28 }; // cross-legged
export const RUNG = .9; // height of the step of the orchard ladder
export const SEAT = .19; // top of the low seat

/** Metres from the grip to the end of the long tools */
export const REACH = { broom: .98, rake: 1.12, trimmer: 1.12 };

const same = (...keys) => keys;
const sweeping = (long, swings, from, to) => swings.map((s, i) => {
  const z = i % 2 ? (from + to) / 2 : i ? to : from;
  return { ...shaft([.02 + .15 * s, .78, z], long, s, .2), pTwist: .5 * s };
});

/**
 * legs; what all keys share; keys: [{ l, r: places of the palms, ... }]; cycle: seconds of the loop; stride: metres of two steps
 */
export const TASKS = {
  weed: {
    legs: HEELS, cycle: 2.6, all: { pBend: .72, pNod: .35, pTool: .55 },
    keys: same({ r: [-.1, .3, .52], l: [.2, .16, .48] }, { r: [-.08, .2, .55], l: [.18, .12, .5] }, { r: [-.1, .19, .36], l: [.16, .12, .46] }, { r: [-.12, .26, .36], l: [.2, .2, .42] }),
  },
  pick: {
    legs: HEELS, cycle: 4.4, all: { pBend: .4, pNod: .3 },
    keys: same({ r: [-.12, .5, .5], l: [.12, .42, .5] }, { r: [-.06, .6, .5], l: [.16, .5, .48] }, { r: [.18, .36, .4], l: [.34, .34, .3], pTwist: .3 }, { r: [-.16, .42, .46], l: [.08, .55, .5] }),
  },
  stir: {
    legs: HEELS, cycle: 3.6, all: { pBend: .8, pNod: .3 },
    keys: same({ r: [-.3, .12, .5], l: [.02, .12, .56] }, { r: [-.12, .1, .54], l: [.14, .1, .56] }, { r: [.02, .12, .56], l: [.3, .12, .5] }, { r: [-.12, .16, .44], l: [.12, .16, .44] }),
  },
  kimjang: {
    legs: HEELS, cycle: 2.2, all: { pBend: .55, pNod: .35 },
    keys: same({ r: [-.1, .3, .4], l: [.16, .28, .46] }, { r: [-.02, .26, .52], l: [.16, .28, .46] }, { r: [-.14, .28, .5], l: [.14, .28, .46] }, { r: [-.16, .32, .38], l: [.14, .3, .44] }),
  },
  pull: {
    legs: BOWED, cycle: 4, all: { pHunch: .3, pNod: .1 },
    keys: same({ r: [-.1, .2, .46], l: [.1, .2, .46], pBend: 1.5 }, { r: [-.08, .3, .5], l: [.1, .32, .5], pBend: 1.35 }, { r: [.22, .32, .46], l: [.42, .3, .38], pBend: 1.35, pTwist: .5 }, { r: [-.02, .25, .52], l: [.2, .28, .5], pBend: 1.45, pTwist: .1 }),
  },
  plant: {
    legs: BOWED, cycle: 2.8, all: { pBend: 1.5, pHunch: .32, pNod: -.05 },
    keys: same({ r: [-.12, .2, .46], l: [.14, .42, .46] }, { r: [-.04, .3, .5], l: [.14, .42, .46] }, { r: [-.02, .41, .5], l: [.14, .42, .46] }, { r: [-.04, .22, .52], l: [.14, .42, .46] }),
  },
  trays: {
    legs: BOWED, cycle: 6.5, all: {},
    keys: same({ r: [-.24, .3, .48], l: [.24, .3, .48], pBend: 1.3, pHunch: .25 }, { r: [-.17, .92, .36], l: [.3, .92, .26], pBend: .1, pTwist: .2 }, { r: [.12, .62, .5], l: [.5, .62, .2], pBend: .75, pTwist: .75 }, { r: [-.14, .84, .38], l: [.33, .84, .24], pBend: .2, pTwist: .3 }),
  },
  sweep: { legs: UPRIGHT, cycle: 1.9, stride: .4, all: { pBend: .3, pNod: .35 }, keys: sweeping(REACH.broom, [-.45, 0, .45, .1], .29, .32) },
  rake: { legs: UPRIGHT, cycle: 2.6, all: { pBend: .3, pNod: .3 }, keys: sweeping(REACH.rake, [.05, .12, .2, .12], .36, .28) },
  mow: {
    legs: UPRIGHT, cycle: 3.4, stride: .4, all: { pBend: .14, pNod: .4 },
    keys: [-.6, 0, .6, 0].map(s => ({ ...shaft([-.2 + .05 * s, .8, .22], REACH.trimmer, s, 0, .07), l: [.2 + .08 * s, .92, .36], pTwist: .4 * s })),
  },
  stroll: { legs: UPRIGHT, cycle: 5, stride: .62, all: { pBend: .3, pHunch: .38, pNod: -.25 }, keys: same({}, {}, {}, {}).map(() => ({ r: [-.21, .84, .4], l: [.21, .84, .4] })) },
  haul: {
    legs: UPRIGHT, cycle: 2.4, stride: .8, all: { pBend: .22, pHunch: .1, pNod: -.05 },
    keys: same({ r: [-.17, 1.2, .3], l: [.26, .76, .2] }, { r: [-.17, 1.2, .3], l: [.26, .74, .12] }, { r: [-.17, 1.2, .3], l: [.26, .76, .02] }, { r: [-.17, 1.2, .3], l: [.26, .74, .12] }),
  },
  floor: {
    legs: FLOOR, cycle: 9, all: { pBend: .06 },
    keys: same({ r: [-.2, .2, .26], l: [.2, .2, .26], pLook: .5 }, { r: [-.2, .2, .26], l: [.2, .2, .26], pLook: .35, pNod: .1 }, { r: [-.1, .46, .3], l: [.2, .2, .26], pLook: -.4 }, { r: [-.18, .3, .3], l: [.2, .2, .26] }),
  },
  fan: {
    legs: FLOOR, cycle: .9, all: { pBend: .02, pTool: 2.5 },
    keys: same({ r: [-.12, .5, .24], l: [.2, .2, .26], pSwing: .5 }, { r: [-.14, .48, .26], l: [.2, .2, .26] }, { r: [-.18, .47, .27], l: [.2, .2, .26], pSwing: -.5 }, { r: [-.14, .48, .26], l: [.2, .2, .26] }),
  },
  edge: {
    legs: CHAIR, cycle: 8, all: { pBend: .1, pHunch: .24 },
    keys: same({ r: [-.12, .62, .3], l: [.12, .62, .3], pLook: -.3 }, { r: [-.12, .62, .3], l: [.12, .62, .3], pLook: .4 }, { r: [-.12, .62, .3], l: [.1, .84, .3], pLook: .5 }, { r: [-.12, .62, .3], l: [.12, .62, .3], pNod: .15 }),
  },
  angle: {
    legs: CHAIR, cycle: 11, all: { pBend: .16, pHunch: .12, pNod: .12 },
    keys: same({ r: [-.1, .62, .34], l: [.1, .62, .34] }, { r: [-.1, .62, .34], l: [.1, .62, .34], pLook: .2 }, { r: [-.18, .56, .42], l: [.1, .62, .34], pBend: .3 }, { r: [-.1, .62, .34], l: [.1, .62, .34], pLook: -.2 }),
  },
  mend: {
    legs: STOOL, cycle: 3.2, all: { pBend: .3, pHunch: .22, pNod: .4 },
    keys: same({ r: [-.06, .5, .36], l: [.12, .5, .36] }, { r: [-.22, .62, .36], l: [.12, .5, .36] }, { r: [-.34, .62, .32], l: [.12, .5, .36] }, { r: [-.12, .54, .4], l: [.12, .48, .36] }),
  },
  pole: {
    legs: UPRIGHT, cycle: 5, all: { pNod: -.55, pBend: -.06, pSwing: 0 },
    keys: same({ r: [-.1, 1.3, .3], l: [.08, 1.0, .24], pTool: 2.86 }, { r: [-.1, 1.36, .32], l: [.08, 1.06, .25], pTool: 2.84 }, { r: [-.04, 1.34, .32], l: [.08, 1.04, .25], pTool: 2.9 }, { r: [-.12, 1.22, .3], l: [.08, .92, .24], pTool: 2.86 }),
  },
  reach: {
    legs: UPRIGHT, cycle: 4.6, all: {},
    keys: same({ r: [-.12, 1.66, .3], l: [.1, 1.5, .34], pNod: -.4 }, { r: [-.08, 1.58, .32], l: [.12, 1.2, .3], pNod: -.2 }, { r: [-.06, 1.0, .3], l: [.14, 1.0, .28], pNod: .4 }, { r: [-.14, 1.45, .36], l: [.08, 1.5, .34], pNod: -.3 }),
  },
  ladder: {
    legs: { ...UPRIGHT, pRoot: RUNG + .82 }, cycle: 5.2, all: {},
    keys: same({ r: [-.12, 2.5, .32], l: [.16, 1.8, .34], pNod: -.3 }, { r: [-.1, 2.4, .36], l: [.16, 1.8, .34], pNod: -.2 }, { r: [-.04, 1.9, .3], l: [.16, 1.8, .34], pNod: .35 }, { r: [-.2, 2.42, .3], l: [.16, 1.8, .34], pNod: -.25, pTwist: -.15 }),
  },
  wait: {
    legs: UPRIGHT, cycle: 7, all: {},
    keys: same({ r: [-.12, 1.14, .16], l: [.12, 1.14, .16], pLook: .5 }, { r: [-.12, 1.14, .16], l: [.24, .8, .06], pTwist: .15 }, { r: [-.24, .78, .05], l: [.24, .78, .05], pLook: -.4, pTwist: -.2 }, { r: [-.12, 1.14, .16], l: [.24, .8, .06], pNod: .3 }),
  },
  stand: {
    legs: UPRIGHT, cycle: 10, all: { pBend: .06, pHunch: .16 },
    keys: same({ r: [-.05, .88, -.17], l: [.05, .88, -.17], pLook: .4 }, { r: [-.05, .88, -.17], l: [.05, .88, -.17] }, { r: [-.05, .88, -.17], l: [.05, .88, -.17], pLook: -.5, pTwist: -.12 }, { r: [-.05, .88, -.17], l: [.05, .88, -.17], pNod: .15 }),
  },
  ...SPORT_TASKS,
  ...VISITOR_TASKS,
};
export const TASK_NAMES = Object.keys(TASKS);

/** Answers one key pose with all its numbers: { pRoot, ..., off: metres its hands miss their places by }. last: the pose before it, from which the arms are sought first */
export function* solve({ thigh, knee, ...legs }, all, { l, r, ...own }, last = null) {
  const p = Object.fromEntries(CHANNELS.map(c => [c, 0]));
  Object.assign(p, { pThighL: thigh, pThighR: thigh, pKneeL: knee, pKneeR: knee }, legs, all, own);
  const left = l.arm ? { arm: l.arm, off: 0 } : yield* reachFor(p, 1, l, last && [last.pRaiseL, last.pOutL, last.pElbowL]); // an arm may be told by its joints as well
  const right = yield* reachFor(p, -1, r, last && [last.pRaiseR, last.pOutR, last.pElbowR]);
  [p.pRaiseL, p.pOutL, p.pElbowL] = left.arm;
  [p.pRaiseR, p.pOutR, p.pElbowR] = right.arm;
  return { ...p, off: Math.max(left.off, right.off) };
}

const solved = new Map();
/** Works out the key poses of all tasks in small steps */
export function* solveAll(names = TASK_NAMES) {
  let last = null; // of the act before: most arms are not far from it
  for (const name of names) {
    if (solved.has(name)) continue;
    const { legs, all, keys } = TASKS[name];
    const poses = [];
    for (const k of keys) poses.push(last = yield* solve(legs, all, k, name in SPORT_TASKS ? last : null));
    solved.set(name, poses);
  }
}

/** The key poses of a task */
export function posesOf(name) {
  if (!solved.has(name)) for (const _ of solveAll([name]));
  return solved.get(name);
}

/** The numbers of a pose between two keys. at: 0 to 1 through the loop. As in shader.js */
export function blend(name, at) {
  const P = posesOf(name);
  const t = at * KEYS;
  const i = Math.floor(t);
  const q = t - i;
  const k = q * q * (3 - 2 * q);
  return Object.fromEntries(CHANNELS.map(c => [c, P[i % KEYS][c] * (1 - k) + P[(i + 1) % KEYS][c] * k]));
}
