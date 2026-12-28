// The shapes of the people: one body in work clothes, a head for each kind of hat or hair, and what they hold or sit on. Near in at most 336 triangles, from
// afar in at most 84. The body is made standing upright with hanging arms; motion.js bends it. A tool is made hanging down from the right palm.
//   Heads: sun hat with a cloth over the neck and cheeks (the usual one in the fields), cap, short permed hair, the hood and mask of a diver, a child.
//   Sizes: low round seats on wheels are some 30 cm across; the float of a diver is as thick as that of ../harbour/shore.js. ESTIMATED: all other sizes.
import { model } from '../animals/loft.js';
import { ANKLE, ARM, ELBOW, FOOT, FOREARM, GROUND, HEAD, HIP, HIP_X, KNEE, NECK, PELVIS, SHIN, SHOULDER, SHOULDER_X, THIGH, TOOL, TRUNK, follows } from './body.js';
import { BOOT, GEAR, HAIR, HAT, IRON, LEAF, LEGS, LOAD, SKIN, SLEEVE, STRAW, TOP } from './dress.js';
import { REACH, RUNG, SEAT } from './poses.js';

const UP = -Math.PI / 2; // tubes that run upright: w is half the width, h half the depth, `low` the colour of the back
const ring = (y, w, h, part, c, more) => ({ y, z: 0, w, h, a: UP, part, c, ...more });

// ---- body ----

/** loose: wide trousers, slim: a rubber suit */
function trunk(m, near, { loose, slim }) {
  const hip = loose ? .165 : slim ? .145 : .15;
  const low = ring(HIP - .09, hip * .8, .1, PELVIS, LEGS);
  const seat = ring(HIP + .04, hip, .115, PELVIS, LEGS);
  const chest = ring(1.18, slim ? .15 : .165, .108, TRUNK + .5, TOP, { z: .01 });
  const top = ring(SHOULDER + .035, .15, .07, TRUNK + .5, TOP, { z: -.012 });
  const neck = ring(NECK + .03, .046, .05, TRUNK + .5, slim ? TOP : SKIN);
  const waist = ring(1, slim ? .125 : .145, .098, follows(TRUNK, .5), TOP);
  if (near) m.tube(6, [low, seat, waist, chest, top, neck], [true, false]);
  else m.tube(4, [{ ...low, w: hip * .9 }, { ...chest, w: .14, h: .09 }, { ...neck, w: .07, c: TOP }], [false, false]);
}

function legs(m, near, { loose }) {
  for (const [i, x] of [[0, HIP_X], [1, -HIP_X]]) {
    const wide = loose ? 1.18 : 1;
    const at = (y, w, h, part, c) => ring(y, w, h, part, c, { x });
    const rings = [
      at(HIP - .01, .078 * wide, .09 * wide, follows(THIGH + i, .5), LEGS),
      at(KNEE, .058 * wide, .066 * wide, follows(SHIN + i, .5), LEGS),
      at(ANKLE + .17, .056 * wide, .06, SHIN + i + .5, BOOT),
      at(ANKLE - .02, .042, .05, SHIN + i + .5, BOOT),
    ];
    if (near) {
      m.tube(4, rings, [false, false]);
      m.box([x - .043, 0, -.07], [x + .043, .075, .17], BOOT, FOOT + i);
    } else {
      m.tube(3, [rings[0], rings[1], { ...rings[3], y: .02 }].map(r => ({ ...r, w: r.w * 1.15 })), [false, false]);
    }
  }
}

function arms(m, near, { slim }) {
  for (const [i, s] of [[0, 1], [1, -1]]) {
    const x = s * SHOULDER_X;
    const thick = slim ? .9 : 1;
    const at = (y, w, h, part, c) => ring(y, w * thick, h * thick, part, c, { x });
    const rings = [
      at(SHOULDER + .035, .04, .05, follows(ARM + i, .5), TOP),
      at(SHOULDER - .06, .05, .058, ARM + i + .5, TOP),
      at(ELBOW, .041, .046, follows(FOREARM + i, .5), SLEEVE),
      at(.81, .031, .034, FOREARM + i + .5, SLEEVE),
      at(.7, .024, .04, FOREARM + i + .5, SKIN),
    ];
    if (near) m.tube(4, rings, [true, true]);
    else {
      // two sheets, seen from both sides
      const pts = r => [[r.x, r.y, -r.h], [r.x, r.y, r.h]];
      for (const [a, b] of [[rings[1], rings[2]], [rings[2], rings[4]]]) {
        const [p, q, u, v] = [...pts(a), ...pts(b)];
        for (const three of [[p, q, v], [p, v, u]]) m.flat(three, 0, 0, [s, .3, .5]);
        // every corner keeps the part of its ring
        m.done().slice(-6).forEach(c => { Object.assign(c, Math.abs(c.p[1] - a.y) < 1e-9 ? { part: a.part, colour: a.c } : { part: b.part, colour: b.c }); });
      }
    }
  }
}

// ---- heads ----

const H = HEAD + .5;

/** back: colour of the back of the head, crown: of its top from afar, k: its size */
function face(m, near, back, crown = back, k = 1) {
  const at = (y, w, h, z = 0) => ({ ...ring(NECK + y * k, w * k, h * k, H, SKIN, { low: back }), z });
  if (near) m.tube(6, [at(.012, .042, .05, .012), at(.075, .068, .083, .01), at(.15, .074, .094), at(.215, .058, .076, -.004)], [true, true]);
  else m.tube(4, [at(.01, .052, .066), { ...at(.22, .06, .074), c: crown }], [false, true]);
}

const HEADS = {
  sunhat(m, near) {
    face(m, near, HAT);
    const at = (y, w, h, z = 0) => ({ ...ring(y, w, h, H, HAT), z });
    if (near) {
      m.tube(6, [at(1.525, .2, .22, .012), at(1.565, .088, .105), at(1.64, .066, .08)], [false, true]);
      // the cloth hangs down to the shoulders at the back and the sides
      for (const s of [-1, 1]) m.flat([[s * .1, 1.55, .03], [0, 1.55, -.12], [0, 1.35, -.13], [s * .12, 1.36, -.02]], H, HAT, [s, .2, -1]);
    } else m.tube(4, [at(1.52, .17, .19), at(1.63, .06, .07)], [false, true]);
  },
  cap(m, near) {
    face(m, near, HAIR, HAT);
    if (near) {
      m.tube(6, [ring(1.525, .081, .1, H, HAT), ring(1.6, .068, .085, H, HAT)], [false, true]);
      m.flat([[-.07, 1.533, .08], [.07, 1.533, .08], [.05, 1.515, .175], [-.05, 1.515, .175]], H, HAT);
    } else m.flat([[-.075, 1.54, .02], [.075, 1.54, .02], [0, 1.52, .19]], H, HAT);
  },
  perm(m, near) {
    face(m, near, HAIR);
    if (near) m.tube(6, [{ ...ring(1.47, .083, .075, H, HAIR), z: -.035 }, { ...ring(1.555, .097, .108, H, HAIR), z: -.014 }, { ...ring(1.635, .06, .072, H, HAIR), z: -.014 }], [true, true]);
    else m.tube(4, [{ ...ring(1.53, .08, .09, H, HAIR), z: -.02 }, ring(1.64, .05, .06, H, HAIR)], [false, true]);
  },
  hood(m, near) {
    face(m, near, HAT);
    if (!near) return;
    m.tube(6, [{ ...ring(1.5, .083, .09, H, HAT), z: -.018 }, { ...ring(1.6, .062, .08, H, HAT), z: -.006 }], [false, true]);
    // the round glass is pushed up on the forehead
    m.tube(6, [{ y: 1.55, z: .06, w: .062, h: .04, a: .3, part: H, c: HAT }, { y: 1.56, z: .11, w: .058, h: .036, a: .3, part: H, c: GEAR }], [false, true]);
  },
  child(m, near) {
    face(m, near, HAIR, HAIR, 1.16);
    if (near) m.tube(6, [{ ...ring(1.53, .09, .1, H, HAIR), z: -.016 }, { ...ring(1.63, .072, .09, H, HAIR), z: -.01 }], [false, true]);
    m.box([-.12, 1, -.26], [.12, 1.3, -.09], LOAD, TRUNK + .5); // school bag
  },
};

// ---- tools, held in the right palm and hanging down from it ----

const T = TOOL + .5;
const G = GROUND + .5;
/** A stick of three sides from y to y */
const stick = (m, y0, y1, r, c = GEAR) => m.tube(3, [ring(y0, r, r, T, c), ring(y1, r, r, T, c)], [false, false]);

const TOOLS = {
  hoe(m) {
    stick(m, .05, -.12, .013);
    m.flat([[0, -.12, 0], [.012, -.2, .03], [.055, -.2, -.07], [-.02, -.16, -.03]], T, IRON, [0, .4, 1]); // the bent blade of a homi
  },
  broom(m) {
    stick(m, .5, -.42, .014);
    m.tube(4, [ring(-.4, .022, .02, T, STRAW), ring(-REACH.broom + .01, .17, .03, T, STRAW)], [false, true]);
  },
  rake(m) {
    stick(m, .5, -REACH.rake, .014);
    for (let k = -2; k <= 2; k++) m.flat([[k * .035 - .01, -REACH.rake + .2, 0], [k * .035 + .01, -REACH.rake + .2, 0], [k * .085, -REACH.rake, .02]], T, STRAW, [0, .3, 1]);
  },
  /** The engine is carried on the back, the shaft ends in a guarded head */
  trimmer(m, near) {
    stick(m, .3, -REACH.trimmer, .014);
    m.flat([[-.13, -REACH.trimmer + .02, -.08], [.13, -REACH.trimmer + .02, -.08], [.09, -REACH.trimmer, .1], [-.09, -REACH.trimmer, .1]], T, IRON, [0, .5, 1]);
    if (near) m.box([-.13, .98, -.36], [.13, 1.28, -.11], LOAD, TRUNK + .5);
  },
  pole(m) {
    stick(m, .55, -2.3, .014);
    m.tube(3, [ring(-2.2, .02, .02, T, LOAD), ring(-2.42, .09, .09, T, LOAD)], [false, false]); // a small net bag takes the fruit
  },
  /** Rice seedlings: a few in the right hand, the bundle in the left one */
  seedlings(m) {
    m.flat([[-.01, .03, 0], [.01, .03, 0], [.03, -.17, .02], [-.03, -.17, -.02]], T, LEAF, [0, .3, 1]);
    const [x, y] = [SHOULDER_X, .75];
    for (const a of [0, 1.6]) {
      const [u, v] = [.06 * Math.cos(a), .06 * Math.sin(a)];
      m.flat([[x - u, y + .1, -v], [x + u, y + .1, v], [x + u * .5, y - .1, v * .5], [x - u * .5, y - .1, -v * .5]], FOREARM + .5, LEAF, [.2, .5, 1]);
    }
  },
  /** A mat of seedlings between both hands */
  tray(m) { m.box([-.02, -.07, -.13], [.5, .06, .15], LEAF, T); },
  fan(m) {
    stick(m, .02, -.12, .008);
    m.flat([[-.03, -.12, 0], [.03, -.12, 0], [.12, -.24, 0], [.07, -.36, 0], [-.07, -.36, 0], [-.12, -.24, 0]], T, LOAD, [0, .3, 1]);
  },
  /** Four small wheels, a frame up to the hands and a bag that is a seat as well */
  walker(m, near) {
    for (const s of [-1, 1]) {
      m.flat([[s * .21, .86, .36], [s * .21, .84, .44], [s * .23, .06, .72], [s * .23, .06, .66]], G, GEAR, [s, .3, .3]);
      if (near) m.flat([[s * .23, .06, .3], [s * .23, .12, .3], [s * .22, .5, .56], [s * .22, .44, .56]], G, GEAR, [s, .3, .3]);
      for (const z of near ? [.32, .7] : []) m.flat([[s * .24, 0, z], [s * .24, .08, z + .08], [s * .24, .16, z], [s * .24, .08, z - .08]], G, HAIR, [s, 0, .2]);
    }
    m.box([-.19, .36, .46], [.19, .58, .7], LOAD, G);
  },
  /** Float and net bag slung over the shoulder, as the divers come out of the sea */
  float(m, near) {
    const B = TRUNK + .5;
    m.tube(near ? 6 : 4, [{ ...ring(1.02, .06, .06, B, LOAD), z: -.25 }, { ...ring(1.14, .17, .15, B, LOAD), z: -.27 }, { ...ring(1.28, .07, .07, B, LOAD), z: -.25 }], [near, near]);
    if (near) m.tube(4, [{ ...ring(.98, .13, .07, B, GEAR), z: -.2 }, { ...ring(.62, .07, .07, B, GEAR), z: -.22 }], [false, true]);
  },
  net(m) {
    // the net over the knees and in a heap at the feet
    m.flat([[-.22, .5, .18], [.24, .5, .18], [.3, .44, .5], [-.26, .44, .5]], G, GEAR, [0, 1, .3]);
    m.flat([[-.26, .44, .5], [.3, .44, .5], [.42, .02, .78], [-.4, .02, .74]], G, GEAR, [0, .7, .7]);
  },
};

// ---- things on the ground that belong to one person ----

const THINGS = {
  /** Round low seat on wheels, strapped to the hips */
  seat(m, near) {
    m.tube(near ? 6 : 3, [ring(.07, .13, .13, G, GEAR, { z: -.03 }), ring(SEAT, .15, .15, G, LOAD, { z: -.03 })], [false, near]);
  },
  basket(m, near) {
    const at = (y, r) => ({ ...ring(y, r, r, G, LOAD), x: .42, z: .3 });
    m.tube(near ? 4 : 3, [at(0, .13), at(.26, .18)], [false, near]);
  },
  stool(m) { m.box([-.17, 0, -.18], [.17, .27, .14], LOAD, G); },
  basin(m, near) {
    m.tube(near ? 6 : 4, [{ ...ring(0, .2, .2, G, LOAD), z: .5 }, { ...ring(.17, .27, .27, G, LOAD), z: .5 }], [false, false]);
    if (near) m.tube(6, [{ ...ring(.1, .22, .22, G, GEAR), z: .5 }, { ...ring(.21, .1, .1, G, GEAR), z: .5 }], [false, true]);
  },
  /** Light step ladder of the orchards, its back leg reaches into the row */
  ladder(m, near) {
    for (const s of [-1, 1]) m.flat([[s * .3, 0, -.26], [s * .26, 0, -.26], [s * .19, 1.62, .24], [s * .23, 1.62, .24]], G, GEAR, [0, .3, -1]);
    for (let k = near ? 1 : 3; k <= 3; k++) m.box([-.24, k * RUNG / 3 - .03, -.12 - (3 - k) * .09], [.24, k * RUNG / 3, .14 - (3 - k) * .09], GEAR, G);
    m.flat([[-.02, 1.6, .24], [.02, 1.6, .24], [.02, 0, 1.05], [-.02, 0, 1.05]], G, GEAR, [1, .2, .4]);
  },
};

/** head, loose trousers, slim suit, tool in the hands, thing on the ground */
export const FIGURES = {
  weeder: { head: 'sunhat', loose: true, tool: 'hoe', thing: 'seat' },
  picker: { head: 'sunhat', loose: true, thing: ['seat', 'basket'] },
  worker: { head: 'sunhat', loose: true },
  farmer: { head: 'cap' },
  planter: { head: 'sunhat', loose: true, tool: 'seedlings' },
  carrier: { head: 'cap', tool: 'tray' },
  sweeper: { head: 'cap', tool: 'broom' },
  raker: { head: 'sunhat', tool: 'rake' },
  mower: { head: 'cap', tool: 'trimmer' },
  poler: { head: 'cap', tool: 'pole' },
  climber: { head: 'sunhat', loose: true, thing: 'ladder' },
  stroller: { head: 'perm', loose: true, tool: 'walker' },
  granny: { head: 'perm', loose: true },
  fanner: { head: 'perm', loose: true, tool: 'fan' },
  cook: { head: 'perm', loose: true, thing: ['seat', 'basin'] },
  mender: { head: 'cap', tool: 'net', thing: 'stool' },
  diver: { head: 'hood', slim: true, tool: 'float' },
  sorter: { head: 'hood', slim: true, thing: 'basket' },
  child: { head: 'child' },
};
export const FIGURE_NAMES = Object.keys(FIGURES);

/** Corners of a figure: [{ p, n, part, colour }] */
export function shapeOf(name, near) {
  const f = FIGURES[name];
  const m = model();
  trunk(m, near, f);
  legs(m, near, f);
  arms(m, near, f);
  HEADS[f.head](m, near);
  if (f.tool) TOOLS[f.tool](m, near);
  for (const t of [f.thing || []].flat()) THINGS[t](m, near);
  return m.done();
}
