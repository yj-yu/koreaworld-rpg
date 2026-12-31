import {
  wood, oak, brass, cream, dark, steel, blue, glass, red, ink, teal,
  bench, cabinet, frame, book, jar,
} from './shape.js';
import { blackboard, satchel, letters } from './workshop.js';

function chair(m, color, aisle) {
  bench(m, .66, .44, color);
  m.box(0, .43, -.26, .66, .54, .14, color);
  m.box(0, .44, 0, .58, .08, .5, color === red ? '#df7561' : oak);
  if (aisle) m.box(.32 * aisle, .24, 0, .09, .43, .56, wood);
}

function lens(m, radius) {
  m.round(0, 0, 0, radius, .17, dark);
  m.round(0, .17, 0, radius * .82, .035, glass);
  m.round(-.06, .205, .03, radius * .24, .01, cream);
}

function tripod(m, h) {
  for (const a of [0, 2.094, 4.189]) {
    const leg = m.group(0, 0, 0, a);
    leg.face([[-.04,h,0],[.04,h,0],[.35,0,0],[.26,0,0]], steel, .95);
    leg.face([[0,h,-.04],[0,h,.04],[.3,0,.04],[.3,0,-.04]], dark, 1);
  }
  m.round(0, h - .05, 0, .12, .12, brass);
}

export const cinema = [
  (m, w) => {
    bench(m, w, .78, dark);
    m.box(0, .78, 0, .55, .29, .28, dark);
    m.round(.22, .94, 0, .09, .18, brass, .11, 'x');
    for (const x of [-.16, .16]) {
      m.round(x, 1.17, -.06, .145, .12, steel, .145, 'z');
      m.round(x, 1.17, .06, .045, .02, ink, .045, 'z');
    }
  },
  m => chair(m, red, -1),
  m => chair(m, red, 1),
  (m, w) => cabinet(m, w, 5, 2, dark),
  (m, w) => {
    m.box(0, 1.37, 0, w, .08, .08, brass);
    for (let i = 0; i < 8; i++) m.box((i - 3.5) * w / 8, .02, 0, w / 8, 1.36, i % 2 ? .13 : .21, i % 2 ? dark : ink);
  },
  (m, w) => {
    tripod(m, .52);
    frame(m.group(0, .52, 0), w, dark, '#fff9e8', .92);
  },
  m => {
    m.box(0, 0, 0, .53, .47, .38, red);
    m.box(0, .47, 0, .55, .06, .42, oak);
    m.box(0, .53, 0, .28, .01, .055, dark);
    m.box(.02, .54, 0, .14, .13, .02, cream);
  },
  m => {
    frame(m, .61, wood, '#d7ad78', .47);
    m.round(.12, .28, .06, .068, .02, cream, .068, 'z');
    m.box(0, .08, .07, .47, .09, .02, teal);
  },
  m => lens(m, .27),
  m => {
    m.round(0, 0, 0, .1, .42, dark);
    m.round(0, .42, 0, .1, .15, steel, .16);
    m.round(0, .57, 0, .14, .02, cream);
  },
];

export const stars = [
  m => {
    tripod(m, .95);
    m.round(-.39, 1.13, 0, .105, .7, blue, .15, 'x');
    m.round(.31, 1.13, 0, .17, .1, dark, .17, 'x');
    m.round(.41, 1.13, 0, .14, .015, glass, .14, 'x');
  },
  m => {
    m.box(0, 0, 0, .65, .21, .45, blue);
    m.box(0, .21, 0, .68, .045, .48, ink);
    for (const x of [-.2, 0, .2]) m.round(x, .26, 0, .038, .01, cream);
  },
  (m, w) => {
    bench(m, w, .68);
    book(m.group(0, .68, 0), blue);
  },
  m => {
    satchel(m, teal);
    m.round(.17, .43, 0, .1, .16, steel);
    m.round(.17, .59, 0, .09, .09, red);
  },
  m => chair(m, blue),
  m => {
    m.round(0, 0, 0, .18, .08, dark);
    m.round(0, .08, 0, .145, .32, red, .145, 'y', true);
    m.round(0, .4, 0, .2, .13, dark, .09);
  },
  blackboard,
  m => {
    for (let i = 0; i < 5; i++) {
      const ray = m.group(0, 0, 0, i * Math.PI * .4);
      ray.face([[-.13,.02,0],[0,.19,0],[0,.02,.37]], brass, 1.1);
      ray.face([[.13,.02,0],[0,.19,0],[0,.02,.37]], oak, .9);
    }
  },
  m => lens(m, .34),
  letters,
];

function spool(m, color, height = .32) {
  m.round(0, 0, 0, .13, .04, oak);
  m.round(0, .04, 0, .1, height - .08, color);
  m.round(0, height - .04, 0, .13, .04, oak);
}

export const sewing = [
  (m, w) => {
    bench(m, w, .67);
    m.box(0, .67, 0, .65, .07, .32, ink);
    m.box(.2, .74, 0, .2, .32, .23, ink);
    m.box(0, 1.01, 0, .6, .12, .2, ink);
    m.box(-.23, .88, 0, .14, .21, .18, dark);
    m.round(-.23, .74, 0, .012, .14, steel);
    m.round(.31, 1.02, 0, .13, .04, brass, .13, 'x');
    spool(m.group(.14, 1.13, 0, 0, .52), red);
  },
  (m, w) => {
    bench(m, w, .81, teal);
    m.box(0, .81, 0, w * .8, .014, .48, glass);
    m.box(0, .83, .15, w * .67, .02, .08, brass);
  },
  m => {
    for (const [i, color] of [red, blue, cream].entries()) {
      m.round((i - 1) * .26, 0, 0, .12, .92 + i * .12, color);
      m.round((i - 1) * .26, .92 + i * .12, 0, .06, .01, wood);
    }
  },
  (m, w) => {
    bench(m, w, .72, glass, .38);
    m.box(.17, .72, 0, .27, .12, .16, steel);
    m.box(.17, .84, 0, .16, .07, .08, dark);
  },
  m => {
    m.box(0, 0, 0, .81, .11, .37, wood);
    for (const [i, color] of [brass, red, teal].entries()) spool(m.group((i - 1) * .26, .11, 0), color);
  },
  m => jar(m, blue, red, .24),
  m => {
    for (const x of [-.29, .29]) m.box(x, 0, 0, .05, 1.05, .24, steel);
    m.box(0, 1, 0, .7, .05, .065, dark);
    for (const [i, color] of [cream, oak, blue].entries()) {
      m.box((i - 1) * .19, .85, 0, .03, .17, .03, brass);
      m.box((i - 1) * .19, .23, 0, .11, .65, .48, color);
    }
  },
  m => {
    m.round(0, 0, 0, .27, .11, brass);
    m.round(0, .11, 0, .1, .02, dark);
    m.box(.12, .02, .26, .51, .03, .09, cream);
  },
  m => {
    m.round(0, 0, 0, .23, .18, red, .13);
    for (let i = -1; i <= 1; i++) {
      m.round(i * .1, .15, 0, .014, .21, steel);
      m.round(i * .1, .36, 0, .038, .05, brass);
    }
  },
  m => {
    for (const [i, color] of [red, blue, brass, teal].entries()) {
      m.group(0, i * .05, 0, i * .32).box(0, 0, 0, .53, .05, .39, color);
    }
  },
];
