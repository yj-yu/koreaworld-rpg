// The shapes of those who play, as rows of ../figures.js: shorts and bare or covered knees, short sleeves, hair without a hat, and what they hold.
//   Sizes: rackets of tennis 68 cm, bats 84 cm, drivers up to 114 cm, a gateball stick 75 cm, a skateboard 80 cm, a Korean bow some 125 cm: usual sizes, ESTIMATED.
//   The electric cart of Korean courses carries four players and the caddie: 3.6 x 1.3 x 1.9 m, ESTIMATED.
import { ANKLE, ARM, ELBOW, FOOT, FOREARM, HIP, HIP_X, KNEE, SHIN, SHOULDER, SHOULDER_X, THIGH, follows } from '../body.js';
import { BOOT, GEAR, HAIR, HAT, LEGS, LOAD, SKIN, SLEEVE, TOP } from '../dress.js';
import { G, H, T, face, ring, stick } from '../forms.js';
import { LONG } from './poses.js';

// ---- dress ----

/** Shorts that end above the knee, socks, light shoes */
function shorts(m, near) {
  for (const [i, x] of [[0, HIP_X], [1, -HIP_X]]) {
    const at = (y, w, h, part, c) => ring(y, w, h, part, c, { x });
    if (!near) {
      m.tube(3, [at(HIP - .01, .09, .1, follows(THIGH + i, .5), LEGS), at(KNEE + .03, .066, .074, follows(SHIN + i, .5), LOAD), at(.02, .052, .06, SHIN + i + .5, HAT)], [false, false]);
      continue;
    }
    m.tube(4, [at(HIP - .01, .086, .098, follows(THIGH + i, .5), LEGS), at(KNEE + .1, .086, .094, THIGH + i + .5, LEGS)], [false, false]);
    m.tube(4, [at(KNEE + .13, .064, .072, THIGH + i + .5, LOAD), at(KNEE, .05, .058, follows(SHIN + i, .5), LOAD), at(ANKLE + .2, .05, .056, SHIN + i + .5, HAT), at(ANKLE - .02, .036, .044, SHIN + i + .5, HAT)], [false, false]);
    m.box([x - .042, 0, -.07], [x + .042, .07, .18], BOOT, FOOT + i);
  }
}

function shortSleeves(m, near) {
  for (const [i, s] of [[0, 1], [1, -1]]) {
    const x = s * SHOULDER_X;
    const at = (y, w, h, part, c) => ring(y, w, h, part, c, { x });
    if (near) {
      m.tube(4, [at(SHOULDER + .035, .04, .05, follows(ARM + i, .5), SLEEVE), at(SHOULDER - .06, .052, .06, ARM + i + .5, SLEEVE), at(SHOULDER - .17, .05, .056, ARM + i + .5, SLEEVE)], [true, false]);
      m.tube(4, [at(SHOULDER - .15, .036, .042, ARM + i + .5, LOAD), at(ELBOW, .034, .039, follows(FOREARM + i, .5), LOAD), at(.8, .026, .03, FOREARM + i + .5, LOAD), at(.7, .023, .038, FOREARM + i + .5, SKIN)], [false, true]);
      continue;
    }
    // two sheets, seen from both sides
    const sheet = (y0, h0, a, c0, y1, h1, b, c1) => {
      const [p, q, u, v] = [[x, y0, -h0], [x, y0, h0], [x, y1, h1], [x, y1, -h1]];
      m.flat([p, q, u, v], 0, 0, [s, .3, .5]);
      m.done().slice(-6).forEach(c => Object.assign(c, c.p[1] === y0 ? { part: a, colour: c0 } : { part: b, colour: c1 }));
    };
    sheet(SHOULDER - .02, .06, ARM + i + .5, SLEEVE, ELBOW, .044, follows(FOREARM + i, .5), LOAD);
    sheet(ELBOW, .044, follows(FOREARM + i, .5), LOAD, .7, .036, FOREARM + i + .5, SKIN);
  }
}

// ---- heads ----

function crop(m, near) {
  face(m, near, HAIR);
  if (near) m.tube(6, [{ ...ring(1.5, .07, .07, H, HAIR), z: -.036 }, { ...ring(1.56, .083, .1, H, HAIR), z: -.01 }, { ...ring(1.63, .054, .07, H, HAIR), z: -.01 }], [false, true]);
  else m.tube(4, [{ ...ring(1.53, .068, .08, H, HAIR), z: -.02 }, ring(1.63, .046, .056, H, HAIR)], [false, true]);
}

function ponytail(m, near) {
  crop(m, near);
  m.tube(3, [{ ...ring(1.57, .03, .035, H, HAIR), z: -.115 }, { ...ring(1.36, .026, .03, H, HAIR), z: -.165 }], [true, true]);
}

function kidHead(m, near) {
  face(m, near, HAIR, HAIR, 1.16);
  if (near) m.tube(6, [{ ...ring(1.53, .09, .1, H, HAIR), z: -.016 }, { ...ring(1.63, .072, .09, H, HAIR), z: -.01 }], [false, true]);
}

/** Wide brim with the cloth of the sun hat, as caddies wear it */
const cloth = 'sunhat';

// ---- in the hands ----

function racket(m, near) {
  stick(m, .08, -.24, .013);
  const [y, w, h] = [-.24 - (LONG.racket - .24) / 2 - .02, .12, (LONG.racket - .2) / 2];
  const rim = Array.from({ length: near ? 8 : 4 }, (_, i) => [w * Math.sin(i * Math.PI / (near ? 4 : 2)), y + h * Math.cos(i * Math.PI / (near ? 4 : 2)), 0]);
  if (!near) return m.flat(rim, T, HAT, [0, .2, 1]);
  m.flat(rim.map(([a, b]) => [a * .86, (b - y) * .88 + y, 0]), T, HAT, [0, .2, 1]); // strings
  rim.forEach((p, i) => { const q = rim[(i + 1) % 8]; m.flat([p, q, [q[0] * .86, (q[1] - y) * .88 + y, .004]], T, GEAR, [0, .2, 1]); });
  return m;
}

function bat(m) {
  m.tube(4, [ring(.1, .014, .014, T, GEAR), ring(-.28, .017, .017, T, GEAR), ring(-LONG.bat, .034, .034, T, GEAR)], [false, true]);
}

function golfClub(m) {
  stick(m, .2, -LONG.club + .02, .009);
  m.box([-.05, -LONG.club, -.02], [.05, -LONG.club + .05, .07], HAIR, T);
}

function mallet(m, near) {
  stick(m, .16, -LONG.mallet + .02, .011);
  m.box([-.03, -LONG.mallet - .01, -.1], [.03, -LONG.mallet + .05, .12], near ? LOAD : GEAR, T);
}

/** The glove of the left hand */
const mitt = m => m.box([SHOULDER_X - .07, .62, -.05], [SHOULDER_X + .06, .8, .09], GEAR, FOREARM + .5);

/** A bow stands across the left forearm: lying ahead while the arm hangs down, upright once it is raised to the side */
function bow(m, near) {
  const at = (z, y, w) => ({ ...ring(y, w, w * .6, FOREARM + .5, GEAR), x: SHOULDER_X, z, a: 0 });
  const y = z => .72 + .28 * Math.min(1, (z / .56) ** 2) - (Math.abs(z) > .5 ? .06 : 0);
  m.tube(3, (near ? [-.62, -.42, -.2, 0, .2, .42, .62] : [-.6, 0, .6]).map(z => at(z, y(z), .013)), [false, false]);
}

// ---- on the ground ----

function board(m, near) {
  m.box([-.4, .085, -.1], [.4, .105, .1], GEAR, G);
  if (near) for (const x of [-.26, .26]) m.box([x - .03, .01, -.09], [x + .03, .07, .09], LOAD, G);
}

/** Twenty faces, each cut in four: the middle ones of a ball for soccer are dark. Radius 1 */
function ball(m) {
  const q = (1 + Math.sqrt(5)) / 2;
  const unit = p => { const l = Math.hypot(...p); return p.map(v => v / l); };
  const P = [[-1, q, 0], [1, q, 0], [-1, -q, 0], [1, -q, 0], [0, -1, q], [0, 1, q], [0, -1, -q], [0, 1, -q], [q, 0, -1], [q, 0, 1], [-q, 0, -1], [-q, 0, 1]].map(unit);
  const F = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  const mid = (a, b) => unit(a.map((v, i) => v + b[i]));
  for (let i = 0; i < 60; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => P[F[i + k]]);
    const [d, e, f] = [mid(a, b), mid(b, c), mid(c, a)];
    for (const [t, colour] of [[[a, d, f], TOP], [[d, b, e], TOP], [[f, e, c], TOP], [[d, e, f], SLEEVE]]) for (const p of t) m.done().push({ p, n: p, part: G, colour });
  }
}

/** Two benches under a roof, bags behind. It looks to z */
function cart(m, near) {
  m.box([-.62, .28, -1.7], [.62, .5, 1.45], TOP, G);
  m.box([-.6, .5, 1.05], [.6, .92, 1.6], TOP, G);
  for (const z of near ? [-1.1, 1.05] : []) for (const s of [-1, 1]) m.box([s * .6 - .07, 0, z - .22], [s * .6 + .07, .44, z + .22], HAT, G);
  for (const z of [.35, -.65]) {
    m.box([-.56, .5, z - .25], [.56, .78, z + .25], SLEEVE, G);
    if (near) m.box([-.56, .78, z - .32], [.56, 1.2, z - .22], SLEEVE, G);
  }
  m.box([-.66, 1.86, -1.4], [.66, 1.92, 1.25], TOP, G);
  if (!near) return m.box([-.5, .5, -1.65], [.5, 1.4, -1.25], SLEEVE, G);
  for (const [x, z] of [[.6, 1.15], [-.6, 1.15], [.6, -1.3], [-.6, -1.3]]) m.tube(3, [{ ...ring(.5, .025, .025, G, SLEEVE), x, z }, { ...ring(1.88, .025, .025, G, SLEEVE), x, z }], [false, false]);
  for (const [k, x] of [-.42, -.14, .14, .42].entries()) m.tube(6, [{ ...ring(.5, .11, .12, G, k % 2 ? HAT : SLEEVE), x, z: -1.5 }, { ...ring(1.42, .12, .13, G, k % 2 ? HAT : SLEEVE), x, z: -1.6 }], [false, true]);
  return m;
}

// ---- figures ----

const SPORTS = { legs: shorts, arms: shortSleeves, head: crop };

export const SPORT_FIGURES = {
  player: SPORTS,
  schoolkid: { ...SPORTS, head: kidHead },
  runnerWoman: { ...SPORTS, head: ponytail },
  racketMan: { ...SPORTS, tool: racket },
  racketWoman: { ...SPORTS, head: ponytail, tool: racket },
  golfer: { head: 'cap', arms: shortSleeves, tool: golfClub },
  caddie: { head: cloth },
  fielder: { head: 'cap', arms: shortSleeves, tool: mitt },
  batter: { head: 'cap', arms: shortSleeves, tool: bat },
  gateballer: { head: 'cap', arms: shortSleeves, tool: mallet },
  bowman: { head: 'cap', tool: bow },
  skater: { head: 'cap', arms: shortSleeves, thing: board },
  ball: { bare: true, thing: ball },
  cart: { bare: true, thing: cart },
};
