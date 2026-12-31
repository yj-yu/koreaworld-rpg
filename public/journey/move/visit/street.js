import {
  wood, oak, brass, cream, dark, steel, blue, glass, red, ink, teal,
  bench, cabinet, book, jar,
} from './shape.js';
import { satchel, letters } from './workshop.js';

function tyre(m, r, color) {
  m.round(0, r, -.055, r, .11, color, r, 'z');
  for (const z of [-.065, .055]) m.round(0, r, z, r * .82, .01, steel, r * .82, 'z');
  m.round(0, r, -.08, r * .2, .16, dark, r * .2, 'z');
}

export const bike = [
  (m, w) => {
    bench(m, w, .74, dark);
    m.box(-.18, .74, 0, .29, .16, .34, teal);
    for (const x of [-.27, -.09]) m.box(x, .9, 0, .08, .14, .38, steel);
    m.round(.18, .78, -.2, .04, .42, red, .04, 'z');
  },
  m => {
    m.box(0, 0, 0, .76, .09, .42, dark);
    tyre(m.group(0, .09, 0), .36, ink);
    for (const z of [-.1, .1]) m.box(0, .09, z, .05, .4, .05, red);
  },
  m => {
    m.box(0, 0, 0, .44, .08, .2, dark);
    m.round(0, .08, 0, .074, .62, red);
    m.round(0, .7, 0, .035, .24, steel);
    m.round(-.24, .94, 0, .05, .48, dark, .05, 'x');
  },
  m => tyre(m, .29, dark),
  m => {
    m.round(0, 0, 0, .056, .33, steel);
    m.box(0, .33, -.11, .42, .09, .22, wood);
    m.box(0, .33, .12, .15, .09, .32, wood);
  },
  m => {
    m.box(0, 0, 0, .58, .07, .43, oak);
    for (const sign of [-1, 1]) {
      m.box(.27 * sign, 0, 0, .04, .41, .44, wood);
      for (let y = .09; y < .42; y += .09) m.box(0, y, .2 * sign, .58, .06, .05, oak);
    }
    m.box(0, .4, 0, .05, .15, .43, dark);
  },
  m => book(m, teal),
  m => {
    m.box(0, 0, 0, .5, .1, .26, dark);
    m.box(0, .1, 0, .45, .04, .21, red, true);
  },
  m => {
    m.round(0, 0, 0, .2, .075, dark);
    m.round(0, .075, 0, .21, .18, brass, .1);
    m.box(.16, .09, 0, .23, .04, .06, ink);
  },
  m => {
    m.round(0, 0, 0, .29, .06, dark);
    m.round(0, .06, 0, .3, .23, blue, .17);
    for (const x of [-.09, .09]) m.box(x, .29, 0, .042, .01, .18, dark);
  },
];

export const press = [
  (m, w) => cabinet(m, w, 5, 4),
  (m, w) => {
    bench(m, w, .59, dark);
    m.box(0, .59, 0, .61, .13, .47, steel);
    for (const x of [-.27, .27]) m.box(x, .72, 0, .07, .45, .12, dark);
    m.box(0, 1.15, 0, .63, .09, .14, dark);
    m.round(0, .95, 0, .045, .4, brass);
    m.box(0, .9, 0, .45, .09, .31, steel);
    m.box(-.07, 1.33, 0, .51, .05, .07, red);
  },
  m => {
    for (let i = 0; i < 7; i++) m.box(0, i * .058, 0, .66, .055, .47, i % 2 ? cream : '#f3d6a2');
    m.box(0, 0, 0, .05, .42, .48, wood);
  },
  m => satchel(m, blue),
  m => book(m, red, .34, .45),
  m => {
    m.box(0, 0, 0, .65, .09, .48, oak);
    m.box(0, 0, -.2, .065, .99, .065, steel);
    m.box(0, .85, -.09, .09, .06, .24, dark);
    m.round(0, .71, .05, .16, .26, ink);
    m.round(0, .59, .05, .08, .12, steel);
  },
  m => {
    m.box(0, 0, 0, .33, .11, .31, wood);
    m.round(0, .11, 0, .056, .17, oak, .11);
    m.round(0, .28, 0, .12, .055, red);
  },
  (m, w) => {
    for (const x of [-1, 1]) m.box(x * (w / 2 - .04), 0, 0, .06, 1.22, .19, wood);
    m.box(0, 1.15, 0, w, .02, .02, dark);
    for (const x of [-.26, 0, .26]) {
      m.box(x * w, .84, 0, .19, .31, .025, cream);
      m.box(x * w, .89, .016, .15, .23, .02, glass);
      m.box(x * w, 1.11, .028, .04, .1, .05, brass);
    }
  },
  m => jar(m, ink, dark),
  letters,
];
