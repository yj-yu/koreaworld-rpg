// What people do with their bodies at sport, as rows of ../poses.js: four key poses for each act. For one who plays (play.js) the first pose is how the body
// stands between two acts, the second draws back, the third is the hit, the kick or the catch itself, on the beat, and the fourth lets it run out.
//   legs, `all` and keys are told as in ../poses.js. A key can move a leg of its own (pThighR, pKneeR ...) and lift the body off the ground (pRoot).
//   Right-handed and right-footed, all of them. ESTIMATED: all of it, after how each stroke is usually taught.
import { shaft } from '../shaft.js';

/** Metres from the right palm to the end of what it holds */
export const LONG = { racket: .56, club: .9, bat: .74, mallet: .7 };

const READY = { thigh: .3, knee: .55, pSplay: .1 };
const LOW = { thigh: .62, knee: 1.05, pSplay: .22 };
const EASY = { thigh: .08, knee: .14 };
const HEELS = { thigh: 1.95, knee: 2.35, pSplay: .42 };
const keys = (...k) => k;

const LOOSE = { r: [-.27, .84, .12], l: [.27, .84, .12] }; // arms of a player between two moves

// ---- on foot ----

const run = { r: [-.17, 1.03, .2], l: [.17, 1.03, .2] };
const brisk = { r: [-.24, .8, .12], l: [.24, .8, .12] };

const WAYS = {
  runLap: { legs: EASY, cycle: 3, stride: 1.9, all: { pBend: .06 }, keys: keys(run, { ...run, pLook: .1 }, run, { ...run, pLook: -.1 }) },
  walkLap: { legs: EASY, cycle: 4, stride: 1.25, all: { pBend: .04 }, keys: keys(brisk, { ...brisk, pLook: .15 }, brisk, { ...brisk, pLook: -.15 }) },
};

// ---- soccer, futsal, jokgu ----

const swingFoot = (back, hit, out, arms = {}) => ({
  legs: EASY, cycle: 1.4, all: {},
  keys: keys(
    { ...LOOSE, pBend: .12 },
    { r: [-.38, .92, -.13], l: [.47, 1.0, .22], pBend: .14, pTwist: -.25, ...back, ...arms },
    { r: [-.4, 1.0, .18], l: [.45, .99, .0], pTwist: .12, ...hit, ...arms },
    { r: [-.34, .98, .26], l: [.39, .97, -.08], pTwist: .3, ...out, ...arms },
  ),
});

const FEET = {
  footReady: { legs: READY, cycle: 1.6, all: { pBend: .2, pNod: .05 }, keys: keys(LOOSE, { r: [-.29, .87, .15], l: [.27, .82, .1] }, LOOSE, { r: [-.27, .82, .1], l: [.29, .87, .15] }) },
  kick: swingFoot({ pThighR: -.5, pKneeR: 1.15 }, { pThighR: .42, pKneeR: .3, pNod: .3 }, { pThighR: 1.05, pKneeR: .22 }),
  sidefoot: swingFoot({ pThighR: -.2, pKneeR: .6 }, { pThighR: .5, pKneeR: .55, pNod: .3 }, { pThighR: .7, pKneeR: .45 }),
  lift: swingFoot({ pThighR: .1, pKneeR: .6 }, { pThighR: .95, pKneeR: 1.1, pNod: .35 }, { pThighR: 1.15, pKneeR: .9 }), // the ball is taken up with the inner side of the foot
  highKick: swingFoot({ pThighR: -.45, pKneeR: 1.2, pBend: .1 }, { pThighR: 1.62, pKneeR: .3, pBend: -.35 }, { pThighR: 1.3, pKneeR: .3, pBend: -.2 }),
  throwIn: {
    legs: EASY, cycle: 1.5, all: {},
    keys: keys({ r: [-.12, 1.2, .3], l: [.12, 1.2, .3] }, { r: [-.12, 1.62, -.06], l: [.12, 1.62, -.06], pBend: -.12 }, { r: [-.12, 1.76, .24], l: [.12, 1.76, .24], pBend: .08 }, { r: [-.14, 1.2, .5], l: [.14, 1.2, .5], pBend: .25 }),
  },
  gather: {
    legs: EASY, cycle: 1.6, all: {},
    keys: keys(LOOSE, { r: [-.16, .6, .42], l: [.16, .6, .42], pBend: .8 }, { r: [-.13, .3, .5], l: [.13, .3, .5], pBend: 1.35, pThighL: .5, pKneeL: .8, pThighR: .5, pKneeR: .8 }, { r: [-.12, .85, .36], l: [.12, .85, .36], pBend: .4 }),
  },
};

const wide = { r: [-.4, .93, .28], l: [.4, .93, .28] };
const KEEPER = {
  keeperReady: { legs: LOW, cycle: 1.8, all: { pBend: .3 }, keys: keys(wide, { r: [-.41, .9, .3], l: [.4, .93, .28] }, wide, { r: [-.4, .93, .28], l: [.41, .9, .3] }) },
  clasp: { legs: READY, cycle: 1.4, all: { pBend: .22 }, keys: keys(wide, { r: [-.2, 1.1, .42], l: [.2, 1.1, .42] }, { r: [-.12, 1.1, .4], l: [.12, 1.1, .4] }, { r: [-.12, 1.02, .28], l: [.12, 1.02, .28] }) },
  hurl: {
    legs: READY, cycle: 1.5, all: { pBend: .12 },
    keys: keys({ r: [-.14, 1.02, .28], l: [.14, 1.02, .28] }, { r: [-.47, 1.53, -.22], l: [.2, 1.22, .48], pTwist: -.5 }, { r: [-.26, 1.72, .22], l: [.3, .95, .15], pTwist: .1 }, { r: [.08, .95, .42], l: [.3, .85, -.05], pTwist: .5, pBend: .4 }),
  },
};

// ---- basketball, volleyball, dodgeball ----

const front = { r: [-.24, .98, .32], l: [.24, .98, .32] };
const HANDS = {
  hoopReady: { legs: READY, cycle: 1.5, all: { pBend: .25 }, keys: keys(front, { r: [-.26, 1.03, .3], l: [.24, .94, .33] }, front, { r: [-.24, .94, .33], l: [.26, 1.03, .3] }) },
  dribble: { legs: READY, cycle: 1.5, all: { pBend: .3 }, keys: keys({ r: [-.26, .9, .36], l: [.3, 1.0, .25] }, { r: [-.26, .84, .36], l: [.3, 1.0, .25] }, { r: [-.26, .92, .36], l: [.3, 1.0, .25] }, { r: [-.26, .84, .36], l: [.3, 1.0, .25] }) },
  chestPass: { legs: READY, cycle: 1.3, all: { pBend: .2 }, keys: keys(front, { r: [-.13, 1.12, .24], l: [.13, 1.12, .24] }, { r: [-.12, 1.14, .5], l: [.12, 1.14, .5] }, { r: [-.18, 1.05, .46], l: [.18, 1.05, .46] }) },
  jumpShot: {
    legs: READY, cycle: 1.4, all: {},
    keys: keys({ ...front, pRoot: .78, pBend: .2 }, { r: [-.1, 1.3, .3], l: [.08, 1.28, .32], pRoot: .7, pBend: .15 }, { r: [-.13, 1.98, .26], l: [.12, 1.85, .28], pRoot: 1.05, pNod: -.3 }, { r: [-.14, 1.7, .32], l: [.24, 1.3, .3], pRoot: .8 }),
  },
  guard: { legs: LOW, cycle: 1.5, all: { pBend: .18 }, keys: keys({ r: [-.45, 1.08, .34], l: [.45, 1.08, .34] }, { r: [-.42, 1.31, .34], l: [.48, .95, .28] }, { r: [-.45, 1.08, .34], l: [.45, 1.08, .34] }, { r: [-.48, .95, .28], l: [.42, 1.31, .34] }) },
  rebound: {
    legs: READY, cycle: 1.4, all: {},
    keys: keys({ ...front, pRoot: .78 }, { r: [-.2, 1.2, .3], l: [.2, 1.2, .3], pRoot: .72 }, { r: [-.14, 1.92, .22], l: [.14, 1.92, .22], pRoot: 1.02, pNod: -.4 }, { r: [-.14, 1.15, .34], l: [.14, 1.15, .34], pRoot: .76 }),
  },
  dig: { legs: LOW, cycle: 1.2, all: { pBend: .4 }, keys: keys({ r: [-.22, .8, .38], l: [.22, .8, .38] }, { r: [-.08, .68, .42], l: [.08, .68, .42] }, { r: [-.07, .74, .52], l: [.07, .74, .52] }, { r: [-.12, .8, .52], l: [.12, .8, .52] }) },
  setUp: { legs: READY, cycle: 1.2, all: { pBend: .02, pNod: -.35 }, keys: keys(front, { r: [-.13, 1.45, .24], l: [.13, 1.45, .24] }, { r: [-.12, 1.64, .22], l: [.12, 1.64, .22] }, { r: [-.16, 1.6, .26], l: [.16, 1.6, .26] }) },
  spike: {
    legs: READY, cycle: 1.4, all: {},
    keys: keys({ ...front, pRoot: .78, pBend: .2 }, { r: [-.43, 1.66, -.04], l: [.24, 1.9, .3], pRoot: 1.0, pBend: -.12, pTwist: -.4 }, { r: [-.2, 2.05, .2], l: [.26, 1.5, .25], pRoot: 1.16 }, { r: [.02, 1.15, .42], l: [.28, 1.05, .1], pRoot: .82, pBend: .3, pTwist: .3 }),
  },
  serveHand: {
    legs: EASY, cycle: 1.5, all: {},
    keys: keys({ r: [-.26, .9, .12], l: [.1, 1.05, .4] }, { r: [-.45, 1.56, -.09], l: [.16, 1.6, .38], pTwist: -.35, pNod: -.3 }, { r: [-.18, 1.78, .22], l: [.26, 1.1, .2], pTwist: .1 }, { r: [.02, 1.0, .44], l: [.28, .9, .05], pTwist: .35, pBend: .2 }),
  },
};

// ---- rackets ----

const held = (r, l, pTool, pSwing, more) => ({ r, l, pTool, pSwing, ...more });
const RACKETS = {
  racketReady: { legs: READY, cycle: 1.4, all: { pBend: .22 }, keys: keys(held([-.12, .98, .34], [.06, 1.04, .42], 1.9, .5), held([-.14, 1.0, .34], [.04, 1.06, .42], 1.9, .45), held([-.12, .98, .34], [.06, 1.04, .42], 1.9, .5), held([-.1, .96, .34], [.08, 1.02, .42], 1.9, .55)) },
  forehand: {
    legs: READY, cycle: 1.2, all: { pBend: .16 },
    keys: keys(held([-.12, .98, .34], [.06, 1.04, .42], 1.9, .5), held([-.54, 1.0, -.15], [.17, 1.04, .44], 1.8, -2.2, { pTwist: -.7 }), held([-.46, .92, .34], [.32, 1.0, .1], 1.55, -1.15, { pTwist: .05 }), held([.12, 1.35, .38], [.32, 1.1, .02], 2.3, .9, { pTwist: .6 })),
  },
  backhand: {
    legs: READY, cycle: 1.2, all: { pBend: .18 },
    keys: keys(held([-.12, .98, .34], [.06, 1.04, .42], 1.9, .5), held([.26, .92, .22], [.34, .98, .16], 1.7, 1.9, { pTwist: .8 }), held([.12, .92, .48], [.22, .96, .42], 1.55, 1.1, { pTwist: .3 }), held([-.42, 1.3, .36], [.28, .96, .16], 2.3, -.4, { pTwist: -.2 })),
  },
  overhead: {
    legs: EASY, cycle: 1.4, all: {},
    keys: keys(held([-.16, 1.0, .3], [.06, 1.06, .38], 1.9, .3), held([-.36, 1.52, -.08], [.18, 1.68, .26], 2.3, -2.6, { pTwist: -.5, pNod: -.35 }), held([-.24, 1.8, .16], [.28, 1.2, .24], 2.85, -.2, { pTwist: .05, pNod: -.25 }), held([.12, .98, .42], [.28, .95, .05], .9, .6, { pTwist: .45, pBend: .25 })),
  },
};

// ---- baseball ----

const glove = { r: [-.12, .82, .34], l: [.16, .82, .35] };
const BASES = {
  fielding: { legs: LOW, cycle: 2, all: { pBend: .5 }, keys: keys({ r: [-.21, .62, .39], l: [.21, .62, .41] }, { r: [-.22, .65, .38], l: [.21, .62, .41] }, { r: [-.21, .62, .39], l: [.21, .62, .41] }, { r: [-.21, .62, .39], l: [.23, .65, .4] }) },
  scoop: { legs: LOW, cycle: 1.6, all: {}, keys: keys({ ...glove, pBend: .5 }, { r: [-.13, .4, .5], l: [.13, .4, .52], pBend: 1.1 }, { r: [-.12, .24, .52], l: [.12, .24, .52], pBend: 1.45 }, { r: [-.06, .85, .34], l: [.06, .85, .36], pBend: .35 }) },
  gloveCatch: { legs: READY, cycle: 1.5, all: { pBend: .08 }, keys: keys(glove, { r: [-.08, 1.15, .4], l: [.12, 1.25, .46] }, { r: [-.02, 1.18, .42], l: [.1, 1.25, .48] }, { r: [-.05, 1.0, .28], l: [.06, 1.02, .32] }) },
  pitch: {
    legs: EASY, cycle: 2.2, all: {},
    keys: keys({ r: [-.05, 1.02, .28], l: [.05, 1.02, .32] }, { r: [-.2, 1.05, .26], l: [-.02, 1.1, .3], pThighL: 1.35, pKneeL: 1.5, pTwist: -.7 }, { r: [-.32, 1.62, .3], l: [.24, 1.05, .22], pThighL: .55, pKneeL: .2, pThighR: -.5, pKneeR: .5, pBend: .3 }, { r: [.1, .62, .5], l: [.28, .9, .1], pBend: .85, pTwist: .5, pThighL: .3, pKneeL: .3 }),
  },
  batting: {
    legs: READY, cycle: 1.6, all: { pBend: .16 },
    keys: keys(held([-.26, 1.2, .16], [-.11, 1.1, .32], 2.7, -2.4, { pLook: 1.3, pTwist: -.5 }), held([-.36, 1.24, .02], [-.23, 1.13, .29], 2.6, -2.5, { pLook: 1.4, pTwist: -.8 }), held([-.02, .95, .46], [.1, .94, .44], 1.5, .25, { pLook: .5, pTwist: .4 }), held([.2, 1.28, .3], [.35, 1.19, .18], 2, 2.6, { pLook: .3, pTwist: .9 })),
  },
  awaiting: {
    legs: READY, cycle: 2, all: { pBend: .16, pTwist: -.5, pLook: 1.3 },
    keys: [2.7, 2.85, 2.7, 2.55].map(pTool => held([-.26, 1.2, .16], [-.11, 1.1, .32], pTool, -2.4)),
  },
  crouch: { legs: HEELS, cycle: 2, all: { pBend: .3, pNod: -.1 }, keys: keys({ r: [-.2, .42, .3], l: [.08, .62, .52] }, { r: [-.2, .42, .3], l: [.06, .66, .52] }, { r: [-.2, .42, .3], l: [.08, .6, .54] }, { r: [-.2, .42, .3], l: [.1, .62, .5] }) },
};

// ---- golf ----

const club = (r, pSwing, more) => ({ ...shaft(r, LONG.club, pSwing, .1), ...more });
const putter = s => ({ ...shaft([-.02 + .08 * s, .74, .3], LONG.club, .5 * s, .1), pTwist: .1 * s });
const GOLF = {
  drive: {
    legs: { thigh: .24, knee: .4, pSplay: .14 }, cycle: 2.6, all: { pNod: .2 },
    keys: keys(club([-.03, .72, .3], 0, { pBend: .42 }), { r: [-.38, 1.4, .02], l: [-.26, 1.41, .27], pTool: 2.55, pSwing: -1.9, pTwist: -1, pBend: .3 }, club([.01, .72, .32], .1, { pBend: .42, pTwist: .2 }), { r: [.27, 1.46, .16], l: [.34, 1.38, .06], pTool: 2.5, pSwing: 2.2, pTwist: 1.2, pBend: 0 }),
  },
  putt: { legs: { thigh: .24, knee: .36, pSplay: .1 }, cycle: 2.4, all: { pBend: .55, pNod: .45 }, keys: keys(putter(0), putter(-.7), putter(.1), putter(.8)) },
  /** Waits with the club upright before the feet */
  clubRest: {
    legs: EASY, cycle: 7, all: {},
    keys: [.4, .1, -.4, 0].map(pLook => ({ r: [-.2, .9, .28], l: [.23, .78, .06], pTool: 0, pLook })),
  },
};

// ---- gateball, archery, skateboard ----

const mallet = (r, pTool, more) => ({ r, l: [.03, r[1] + .1, r[2] - .02], pTool, ...more });
const OTHERS = {
  malletHit: { legs: { thigh: .2, knee: .34, pSplay: .3 }, cycle: 2.4, all: { pBend: .5, pNod: .4 }, keys: keys(mallet([-.02, .72, .26], .05), mallet([-.02, .74, .2], -.6), mallet([-.02, .72, .28], .1), mallet([-.02, .76, .38], .6)) },
  malletRest: { legs: EASY, cycle: 8, all: { pHunch: .14 }, keys: [.5, 0, -.4, .1].map(pLook => ({ r: [-.24, .76, .14], l: [.23, .78, .05], pTool: .1, pLook })) },
  /** The left arm holds the bow out to the side, with the head turned along it; told by its joints, so that the bow stands upright */
  loose: {
    legs: EASY, cycle: 5, all: {},
    keys: keys({ r: [-.05, .95, .28], l: { arm: [.5, .1, .5] }, pLook: .4 }, { r: [.08, 1.3, .47], l: { arm: [1.35, 1.3, .1] }, pLook: 1.2 }, { r: [-.15, 1.41, .18], l: { arm: [1.5, 1.48, .06] }, pLook: 1.25, pTwist: -.1 }, { r: [-.36, 1.52, .04], l: { arm: [1.45, 1.48, .06] }, pLook: 1.25, pTwist: -.1 }),
  },
  bowRest: { legs: EASY, cycle: 8, all: {}, keys: [.6, .2, -.2, .8].map(pLook => ({ r: [-.23, .77, .05], l: { arm: [.35, .1, .45] }, pLook })) },
  /** Both feet on the board, the left shoulder ahead */
  glide: { legs: { thigh: .5, knee: .85, pSplay: .5 }, cycle: 2.4, all: { pLook: 1.1, pBend: .25 }, keys: keys({ r: [-.55, .94, .13], l: [.58, .97, .14] }, { r: [-.6, 1.0, .1], l: [.5, .94, .16] }, { r: [-.55, .94, .13], l: [.58, .97, .14] }, { r: [-.48, .92, .16], l: [.64, 1.05, .08] }) },
};

// ---- lessons and lookers-on ----

const LESSON = {
  armsUp: { legs: EASY, cycle: 3.2, all: {}, keys: keys({ r: [-.24, .77, .05], l: [.24, .77, .05] }, { r: [-.71, 1.32, .06], l: [.71, 1.32, .06] }, { r: [-.14, 1.8, .05], l: [.14, 1.8, .05] }, { r: [-.71, 1.32, .06], l: [.71, 1.32, .06] }) },
  trunkTurn: { legs: { thigh: .02, knee: .04 }, cycle: 3.6, all: {}, keys: [0, .8, 0, -.8].map(t => ({ r: [-.71 * Math.cos(t), 1.34, .71 * Math.sin(t)], l: [.71 * Math.cos(t), 1.34, -.71 * Math.sin(t)], pTwist: t })) },
  applaud: { legs: EASY, cycle: 1.1, all: { pBend: .04 }, keys: keys({ r: [-.13, 1.1, .32], l: [.13, 1.1, .32] }, { r: [-.03, 1.12, .34], l: [.03, 1.12, .34] }, { r: [-.13, 1.1, .32], l: [.13, 1.1, .32] }, { r: [-.03, 1.12, .34], l: [.03, 1.12, .34] }) },
};

export const SPORT_TASKS = { ...WAYS, ...FEET, ...KEEPER, ...HANDS, ...RACKETS, ...BASES, ...GOLF, ...OTHERS, ...LESSON };
