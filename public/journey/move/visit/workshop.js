import {
  wood, oak, brass, cream, dark, steel, blue, glass, leaf, red, ink, teal,
  bench, cabinet, frame, book, jar, plant,
} from './shape.js';

function dial(m, x, y, z, r, face = cream) {
  m.round(x, y, z, r, .06, dark, r, 'z');
  m.round(x, y, z + .06, .84 * r, .02, face, .84 * r, 'z');
  m.box(x, y, z + .085, .025, r * .67, .012, red);
}

function radioSet(m, broken) {
  m.box(0, 0, 0, .7, .44, .32, broken ? teal : wood);
  m.box(.13, .08, .168, .32, .26, .02, dark);
  for (let i = 0; i < 5; i++) m.box(.13, .1 + i * .05, .18, .3, .015, .015, steel);
  dial(m, -.18, .23, .16, .11);
  if (broken) {
    for (let x = -.25; x <= .26; x += .1) m.round(x, .44, 0, .03, .27 + .12 * Math.cos(x * 14), leaf);
  } else {
    m.round(.24, .44, -.08, .014, .53, steel);
    m.box(.13, .76, -.08, .24, .16, .02, cream);
    m.box(.13, .84, -.066, .14, .018, .01, red);
  }
}

export const radio = [
  (m, w) => {
    bench(m, w, .74);
    m.box(0, .74, -.24, w, .42, .08, oak);
    for (const x of [-.22, 0, .22]) {
      m.box(x, .84, -.19, .045, .26, .04, steel);
      m.box(x, .82, -.17, .07, .11, .05, red);
    }
    m.box(-w * .25, .74, .09, .3, .08, .28, dark);
  },
  (m, w) => cabinet(m, w, 4, 3, teal),
  m => bench(m, .61, .38, blue, .5),
  m => {
    for (let i = 0; i < 3; i++) {
      const color = [red, dark, brass][i];
      m.round(0, i * .11, 0, .3, .1, color);
    }
    m.round(0, .33, 0, .12, .008, ink);
    m.box(.15, .34, 0, .24, .025, .08, cream);
  },
  m => {
    book(m, teal);
    book(m.group(.03, .115, 0, .22), wood);
  },
  m => {
    for (const x of [-.21, .21]) {
      m.box(x, 0, 0, .36, .72, .38, dark);
      dial(m, x, .24, .19, .14, x < 0 ? cream : oak);
      dial(m, x, .54, .19, .085, steel);
    }
  },
  m => {
    m.box(0, 0, 0, .32, .25, .5, brass);
    m.box(0, .25, -.1, .25, .02, .2, glass);
    m.round(0, .25, .12, .075, .04, dark);
    for (const x of [-.24, .24]) {
      m.round(x, 0, 0, .03, .26, x < 0 ? dark : red);
      m.round(x, .26, 0, .02, .12, steel, .005);
    }
  },
  m => radioSet(m, true),
  m => {
    m.box(0, 0, 0, .75, .13, .4, cream);
    for (const x of [-.22, 0, .22]) {
      m.round(x, .13, 0, .09, .09, dark);
      m.round(x, .22, 0, .088, .25, glass);
      m.round(x, .47, 0, .088, .08, glass, .025);
    }
  },
  m => radioSet(m, false),
];

function apron(m, x, color, h) {
  m.box(x, h, .07, .16, .14, .05, color);
  m.box(x, h - .4, .07, .27, .4, .05, color);
  m.box(x, h - .26, .1, .2, .12, .025, cream);
}

export const bakery = [
  m => {
    m.round(0, 0, 0, .28, .66, cream, .33);
    m.round(0, .66, 0, .35, .07, teal);
    m.box(0, .73, 0, .2, .055, .08, wood);
    for (const x of [-.34, .34]) m.box(x, .48, 0, .13, .07, .12, dark);
  },
  (m, w) => {
    bench(m, w, .66, oak);
    m.round(-.23, .73, 0, .075, .46, wood, .075, 'x');
    m.round(-.34, .73, 0, .028, .68, brass, .028, 'x');
  },
  m => {
    for (let i = 0; i < 3; i++) {
      const tray = m.group(0, i * .09, 0, (i - 1) * .17);
      tray.box(0, 0, 0, .56, .14, .34, steel);
      tray.box(0, .14, 0, .48, .01, .26, dark);
    }
  },
  m => satchel(m, red),
  m => {
    m.box(0, 0, 0, .77, .06, .32, oak);
    m.box(0, .06, 0, .065, 1.18, .065, wood);
    m.box(0, 1.16, 0, .8, .065, .06, oak);
    apron(m, -.19, teal, 1.04);
    apron(m, .19, red, .8);
  },
  m => {
    m.box(0, 0, 0, .48, .09, .46, teal);
    m.box(0, .09, 0, .32, .4, .21, teal);
    dial(m, 0, .29, .1, .18);
    m.round(0, .49, 0, .13, .13, steel, .32);
  },
  m => {
    m.box(0, 0, 0, .42, .09, .28, dark);
    dial(m, 0, .33, -.08, .31);
    m.box(0, .32, .02, .18, .025, .018, ink);
    m.box(.19, .31, .014, .05, .05, .02, brass);
  },
  m => blackboard(m, .72),
  m => {
    jar(m.group(-.19, 0, -.09), red, cream);
    jar(m.group(.19, 0, .09), '#b74650', brass);
  },
  m => {
    m.box(0, 0, 0, .65, .06, .44, wood);
    m.box(0, .06, 0, .55, .26, .34, oak);
    for (let i = -1; i <= 1; i++) m.round(i * .18, .31, -.17, .105, .34, '#c57832', .105, 'z');
  },
];

export function blackboard(m, w) {
  for (const x of [-1, 1]) m.box(x * (w / 2 - .07), 0, 0, .07, 1.05, .08, wood);
  frame(m.group(0, .29, 0), w, oak, '#284c47', .82);
  for (let i = 0; i < 4; i++) m.box(-.04, .48 + i * .13, .07, w * (i % 2 ? .45 : .6), .022, .01, cream);
}

export function satchel(m, color) {
  m.box(0, 0, 0, .61, .43, .32, color);
  m.box(0, .24, .17, .62, .19, .04, wood);
  m.box(0, .18, .2, .08, .14, .04, brass);
  for (const x of [-.15, .15]) m.box(x, .43, 0, .05, .14, .06, dark);
  m.box(0, .55, 0, .35, .05, .06, dark);
}

export const garden = [
  (m, w) => {
    for (const y of [0, .33, .66]) m.box(0, y, 0, w, .06, .52, oak);
    for (const x of [-1, 1]) m.box(x * (w / 2 - .03), 0, 0, .06, .7, .52, wood);
    plant(m.group(-.15, .72, 0), teal, .57);
  },
  m => {
    m.round(0, 0, 0, .27, .42, '#9c7554', .32);
    m.round(0, .42, 0, .32, .15, oak, .07);
    m.round(0, .57, 0, .1, .05, red);
  },
  m => {
    m.round(-.09, 0, 0, .21, .34, teal);
    m.round(.07, .24, 0, .06, .29, teal, .04, 'x');
    m.round(.33, .24, 0, .04, .09, brass, .12, 'x');
    m.box(-.09, .34, 0, .35, .15, .045, teal);
  },
  m => bench(m, .72, .52, teal),
  m => {
    for (const x of [-.2, .2]) {
      m.round(x, 0, 0, .11, .26, '#b36249', .17);
      m.round(x, .24, 0, .18, .06, '#cf7752');
      m.round(x, .3, 0, .14, .01, wood);
    }
  },
  m => {
    m.box(-.13, 0, 0, .18, .04, .22, steel);
    m.box(-.13, .04, -.16, .06, .07, .32, oak);
    for (const x of [.1, .25]) m.box(x, 0, 0, .13, .06, .33, brass);
  },
  (m, w) => cabinet(m, w, 3, 2),
  m => plant(m),
  m => plant(m, glass, .8),
  m => letters(m),
];

export function letters(m) {
  for (let i = 0; i < 4; i++) m.group(0, i * .038, 0, i * .12).box(0, 0, 0, .57, .035, .32, i % 2 ? cream : oak);
  m.box(0, .16, 0, .04, .01, .51, red);
  m.box(0, .16, 0, .65, .01, .04, red);
}
