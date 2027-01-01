import { compileStreet } from './stride.js';
import { words } from './words.js';

const floor = (id, x, z, shelter = false) => ({ id, x, z, y: 0, w: 1.55, d: 1.3, kind: 'yard', shelter });
const crate = (id, x, z, y) => ({ id, x, z, y, w: .98, d: .88, kind: 'crate' });
const wall = (id, x, z, y) => ({ id, x, z, y, w: .68, d: 1.52, kind: 'wall' });
const cushion = (id, x, z, y) => ({ id, x, z, y, w: 1.6, d: 1.25, kind: 'mat', shelter: true });
const air = (id, x, z, y) => ({ id, x, z, y, w: 1.11, d: .73, kind: 'unit' });
const car = (x, z) => ({ id: 'bonnet', x, z, y: .83, w: 1.64, d: 1.21, kind: 'car' });
const animal = (at, kind, from, shy, text) => ({ at, kind, from, shy, message: words[text] });

function crossing(id, coat, turns, rain, pads, flood) {
  const barriers = pads.filter(p => p.shelter).map(p => ({
    id: 'roof-' + p.id, kind: 'canopy', x: p.x, z: p.z,
    base: p.y + 1.8, y: p.y + 1.94, w: p.w + .11, d: p.d + .14,
  }));
  return compileStreet({
    id, title: words[id + 'Title'], intro: words[id + 'Intro'], ending: words[id + 'Ending'],
    coat, turns, rain, pads, flood, barriers, start: 'step', visitors: [], accent: 0x477f8e,
    guest: { at: flood.boat, start: 0, end: turns - 1 },
  });
}

const quay = crossing('quay', 'cheese', 20, [[3, 6]], [
  floor('step', -4, 2.31), crate('box', -3.82, .33, .51),
  wall('rail', -3.91, -1.76, 1.03), floor('drain', -1.98, -1.79),
  floor('paving', -1.84, .37), car(-1.74, 2.46),
  air('fan', .25, 2.4, 1.18), crate('cart', .24, .4, .52),
  crate('soap', .37, -1.83, .75), wall('gate', 2.18, -1.51, 1.24),
  floor('porch', 2.28, .62, true), cushion('quilt', 4.05, 1.82, 1.21),
  crate('stool', 4.14, -.19, .64), air('ledge', 4.06, -2.12, 1.39),
], {
  rises: [[5, 8], [9, 47], [14, 64], [17, 88]],
  switchAt: 'cart', boat: 'quilt', duration: 5, relief: 54,
  animals: [animal('box', 'pup', 0, false, 'pupStory'), animal('gate', 'chick', 3, true, 'chickStory')],
});

const depot = crossing('depot', 'mackerel', 22, [[0, 4], [11, 14]], [
  floor('step', 4.06, 2.39), crate('box', 2.12, 2.53, .49),
  car(.1, 2.42), floor('paving', -1.95, 2.44), cushion('quilt', -3.98, 2.44, 1.29),
  wall('gate', 4.12, .33, .98), crate('soap', 2.04, .32, .42),
  cushion('porch', .06, .22, .77), crate('cart', -1.85, .12, .58),
  wall('rail', -3.96, .02, 1.13), air('fan', -3.85, -2.08, 1.34),
  crate('stool', -1.73, -2.1, .47), air('ledge', .35, -1.97, 1.26),
  floor('drain', 2.3, -1.94), crate('bowl', 4.08, -1.88, .75),
], {
  rises: [[4, 9], [7, 44], [11, 58], [15, 78], [19, 108]],
  switchAt: 'porch', boat: 'quilt', duration: 6, relief: 62,
  animals: [animal('soap', 'chick', 0, false, 'downStory'), animal('stool', 'pup', 10, true, 'collarStory'),
    animal('rail', 'rabbit', 9, true, 'earsStory')],
});

const embankment = crossing('embankment', 'calico', 26, [[2, 6], [13, 17]], [
  floor('step', -4.1, -2.08), crate('soap', -2.02, -2.05, .64),
  air('ledge', .06, -2.22, 1.17), wall('gate', 1.98, -1.92, .94),
  crate('box', 3.91, -2.11, .76), wall('rail', -4.03, .16, 1.12),
  crate('stool', -2.13, .15, .4), car(.04, .13), crate('cart', 1.95, .25, .54),
  cushion('porch', 4.01, .07, 1.18), air('fan', -3.99, 2.44, 1.36),
  cushion('quilt', -1.96, 2.39, 1.07), floor('paving', .04, 2.27),
  crate('bowl', 2.13, 2.44, .65), floor('drain', 4.07, 2.22),
], {
  rises: [[3, 13], [6, 41], [10, 68], [14, 81], [18, 98], [23, 113]],
  switchAt: 'bonnet', boat: 'porch', duration: 10, relief: 66,
  animals: [animal('stool', 'rabbit', 0, true, 'crateStory'), animal('bowl', 'pup', 11, false, 'ropeStory'),
    animal('ledge', 'chick', 14, true, 'roofStory')],
});

export const floods = [quay, depot, embankment];
