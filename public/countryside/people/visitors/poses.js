// What visitors and workers of the grounds outside Seoul do with their bodies, rows for the table of ../poses.js (see there for the numbers): children at play,
// people on benches, at railings and stalls, dog owners, gardeners, anglers, and the hands of a building site.
// ESTIMATED: all of it, after how these things are usually done. Seats: a child on a swing sits .42 m up at .8 of the full size, a bench is .44 m high.

const UPRIGHT = { thigh: 0, knee: 0 };
const BOWED = { thigh: .32, knee: .34 };
const HEELS = { thigh: 1.95, knee: 2.35, pSplay: .42 };
export const UNDER = .09; // metres from the hip joints down to the seat
const BENCH = { pRoot: .53, thigh: 1.3, knee: 1.45 };
const LOW = { pRoot: .36, thigh: 1.75, knee: 2.01, pSplay: .16 };
export const SITS = { bench: BENCH.pRoot - UNDER, crouch: LOW.pRoot - UNDER, ride: BENCH.pRoot - UNDER }; // height of the seat each pose needs, at size 1
export const GRIP = 1.83; // of the bar somebody hangs from

/** The swing: at 0 it is lowest on its way back, at a quarter furthest back, at a half lowest on its way ahead. ../motion.js turns it, both have the same clock */
export const SWING = { size: .8, seat: .42, pivot: 2.24, cycle: 2.7, wide: .46, out: .44 }; // metres; a pendulum of 1.82 m takes 2.7 s; out: radians
const ROPE = SWING.wide / 2 / SWING.size;
const onSwing = (pBend, thigh, knee) => ({ r: [-ROPE, 1.32, .04], l: [ROPE, 1.32, .04], pBend, pThighL: thigh, pThighR: thigh, pKneeL: knee, pKneeR: knee });

/** Both hands alike, at x to either side */
const both = (x, y, z, more) => ({ r: [-x, y, z], l: [x, y, z], ...more });
const legs = (a, b) => ({ pThighL: a, pKneeL: a + .05, pThighR: b, pKneeR: b + .05 });

export const VISITOR_TASKS = {
  // ---- play ----
  swing: {
    legs: { pRoot: SWING.seat / SWING.size + UNDER, ...UPRIGHT }, cycle: SWING.cycle, stride: -SWING.out, all: {},
    keys: [onSwing(.05, 1.4, 1.55), onSwing(.14, 1.4, 1.8), onSwing(-.08, 1.5, 1.1), onSwing(-.24, 1.6, .6)],
  },
  push: { legs: UPRIGHT, cycle: SWING.cycle, all: { pNod: .2 }, keys: [both(.16, .88, .3), both(.15, .86, .3, { pBend: .1 }), both(.14, .86, .46, { pBend: .2 }), both(.17, .84, .26)] },
  ride: { legs: { ...BENCH, pSplay: .5 }, cycle: 2, all: {}, keys: [both(.14, .78, .38, { pBend: .04 }), both(.14, .78, .38, { pBend: .16 }), both(.14, .78, .38, { pBend: .06 }), both(.14, .78, .38, { pBend: -.06 })] },
  hang: {
    legs: { pRoot: .82, ...UPRIGHT }, cycle: 2.6, all: { pNod: -.15 },
    keys: [both(.17, GRIP, .03, legs(.05, .05)), both(.17, GRIP, .03, legs(.32, .1)), both(.17, GRIP, .03, legs(.05, .05)), both(.17, GRIP, .03, legs(.1, .32))],
  },
  run: {
    legs: UPRIGHT, cycle: .62, stride: 1.2, all: { pBend: .12, pNod: -.08 },
    keys: [{ r: [-.2, 1.02, .26], l: [.24, .86, -.1], pTwist: .12 }, { r: [-.22, .96, .08], l: [.22, .96, .08] }, { r: [-.24, .86, -.1], l: [.2, 1.02, .26], pTwist: -.12 }, { r: [-.22, .96, .08], l: [.22, .96, .08] }],
  },
  crouch: { legs: LOW, cycle: 6, all: { pBend: .2, pHunch: .1 }, keys: [both(.13, .54, .36, { pLook: .4 }), both(.13, .54, .36, { pNod: .2 }), both(.13, .54, .36, { pLook: -.4 }), { r: [-.13, .54, .36], l: [.2, .74, .36] }] },

  // ---- people at leisure ----
  bench: {
    legs: { ...BENCH, pSplay: .1 }, cycle: 10, all: { pBend: -.04 },
    keys: [both(.13, .64, .3, { pLook: .4 }), { r: [-.06, .84, .32], l: [.13, .64, .3], pNod: .25 }, both(.13, .64, .3, { pLook: -.35 }), { r: [-.13, .64, .3], l: [.16, .92, .34], pLook: .3 }],
  },
  talk: {
    legs: UPRIGHT, cycle: 7, all: {},
    keys: [{ r: [-.23, .79, .08], l: [.23, .79, .08], pLook: .2 }, { r: [-.2, 1.06, .32], l: [.23, .79, .08], pTwist: .06 }, { r: [-.23, .79, .08], l: [.22, 1, .3], pLook: -.25 }, { r: [-.23, .8, .1], l: [.23, .79, .06], pNod: .12 }],
  },
  pram: { legs: UPRIGHT, cycle: 5, stride: .95, all: { pBend: .08, pNod: .1 }, keys: [0, 1, 2, 3].map(() => both(.18, .94, .38)) },
  aim: { legs: UPRIGHT, cycle: 9, all: {}, keys: [both(.07, 1.42, .32), both(.07, 1.44, .32, { pTwist: .15 }), both(.07, 1.42, .32, { pTwist: -.1 }), both(.09, 1.12, .32, { pNod: .3 })] },
  lean: { legs: BOWED, cycle: 11, all: { pBend: .3 }, keys: [0, 1, 2, 3].map(i => ({ r: [-.04, 1.14, .5], l: [.1, 1.16, .48], pLook: [.35, 0, -.4, .1][i], pNod: [-.2, -.2, -.2, .1][i] })) },
  fill: { legs: BOWED, cycle: 6, all: { pBend: .3, pNod: .25 }, keys: [{ r: [-.03, .98, .46], l: [.13, .92, .46] }, { r: [-.03, .97, .46], l: [.13, .92, .46] }, { r: [-.05, 1.02, .4], l: [.12, .96, .42] }, { r: [-.03, .98, .46], l: [.13, .92, .46] }] },
  eat: { legs: UPRIGHT, cycle: 5, all: {}, keys: [{ r: [-.09, 1.28, .28], l: [.12, 1.04, .28] }, { r: [-.16, 1.1, .32], l: [.12, 1.04, .28], pNod: .15 }, { r: [-.16, 1.1, .32], l: [.14, 1.02, .28], pLook: .4 }, { r: [-.16, 1.12, .32], l: [.12, 1.04, .28] }] },
  wade: { legs: UPRIGHT, cycle: 3.4, all: {}, keys: [both(.42, 1.0, .2), both(.3, 1.02, .4, { pLook: .3 }), both(.18, 1.04, .44), both(.36, 1.02, .32, { pLook: -.3 })] },
  sort: { legs: UPRIGHT, cycle: 4.2, all: { pBend: .12, pNod: .2 }, keys: [{ l: [-.06, .84, .32], r: [-.24, .8, .2] }, { l: [.1, 1.05, .48], r: [-.24, .8, .2] }, { l: [.12, 1.02, .52], r: [-.24, .8, .2] }, { l: [.04, .92, .4], r: [-.24, .8, .2] }] },
  cast: {
    legs: UPRIGHT, cycle: 12, all: { pTwist: .1 },
    keys: [{ r: [-.08, 1.02, .34], l: [.06, .92, .24], pTool: 2.05 }, { r: [-.08, 1.02, .34], l: [.08, .94, .27], pTool: 2.05, pLook: -.3 }, { r: [-.08, 1.12, .28], l: [.06, .96, .22], pTool: 2.4 }, { r: [-.08, 1.02, .34], l: [.04, .9, .27], pTool: 2.05 }],
  },

  // ---- gardeners ----
  water: { legs: UPRIGHT, cycle: 4.6, all: { pBend: .16, pNod: .3, pTool: .35 }, keys: [-.3, .1, .4, .1].map(s => ({ r: [-.17 + .2 * s, .82, .38], l: [.24, .8, .1], pTwist: .4 * s, pSwing: s })) },
  tie: { legs: BOWED, cycle: 5, all: { pBend: .4, pNod: .2 }, keys: [both(.08, .84, .5), { r: [-.16, .92, .46], l: [.04, .82, .52] }, { r: [-.03, .8, .52], l: [.18, .9, .46] }, both(.05, .82, .5)] },

  // ---- building sites ----
  signal: { legs: UPRIGHT, cycle: 2.4, all: {}, keys: [{ r: [-.36, 1.3, .3], l: [.24, .8, .1], pTool: 2.8 }, { r: [-.4, 1.12, .34], l: [.24, .8, .1], pTool: 2.1 }, { r: [-.36, 1.3, .3], l: [.24, .8, .1], pTool: 2.8, pLook: .4 }, { r: [-.3, 1.42, .2], l: [.24, .8, .1], pTool: 3.2 }] },
  hoist: { legs: UPRIGHT, cycle: 3, all: { pNod: -.55 }, keys: [[-.2, 1.79, .1], [-.12, 1.8, .16], [-.2, 1.77, .22], [-.28, 1.79, .15]].map(r => ({ r, l: [.14, 1.28, .26], pTool: 3.1 })) },
  bear: { legs: UPRIGHT, cycle: 5, stride: .8, all: { pBend: -.04 }, keys: [0, 1, 2, 3].map(() => both(.3, .84, .3)) },
  weld: { legs: HEELS, cycle: 6, all: { pBend: .5, pNod: .4, pTool: .7 }, keys: [{ r: [-.08, .44, .5], l: [.12, .5, .48] }, { r: [-.05, .43, .51], l: [.12, .5, .48] }, { r: [-.02, .43, .52], l: [.13, .5, .48] }, { r: [-.06, .47, .49], l: [.13, .5, .47] }] },
  sight: { legs: BOWED, cycle: 9, all: { pBend: .2 }, keys: [{ r: [-.1, 1.22, .42], l: [.12, 1.2, .42] }, { r: [-.1, 1.22, .42], l: [.12, 1.2, .42] }, { r: [-.14, 1.24, .4], l: [.12, 1.2, .42] }, { r: [-.22, .84, .22], l: [.12, 1.16, .42], pNod: -.1, pLook: .3 }] },
};
