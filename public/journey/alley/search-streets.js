import { compileStreet } from './stride.js';
import { words } from './words.js';

// Turn windows are inclusive. The three investigations use a different
// mix of open ground, narrow ledges and covered hiding places.
const yard = (id, x, z, shelter = false) => ({ id, x, z, y: 0, w: 1.56, d: 1.34, kind: 'yard', shelter });
const crate = (id, x, z, y = .5) => ({ id, x, z, y, w: .84, d: .96, kind: 'crate' });
const roof = (id, x, z, y) => ({ id, x, z, y, w: 1.39, d: .94, kind: 'mat', shelter: true });
const unit = (id, x, z, y) => ({ id, x, z, y, w: 1.18, d: .74, kind: 'unit' });
const wall = (id, x, z, y) => ({ id, x, z, y, w: .66, d: 1.64, kind: 'wall' });
const stop = (at, kind, note, window) => ({ at, kind, note: words[note], window });

function caseFile(id, coat, turns, rain, visitors, pads, hidden, stations) {
  const places = pads.filter(p => p.id !== 'step').map(p => p.id);
  return compileStreet({
    id, title: words[id + 'Title'], intro: words[id + 'Intro'], ending: words[id + 'Ending'],
    coat, turns, rain, pads, start: 'step', visitors, accent: 0x708d65,
    guest: { at: 'step', start: 0, end: turns - 1 },
    barriers: pads.filter(p => p.shelter).map(p => ({
      id: 'cover-' + p.id, kind: 'canopy', x: p.x, z: p.z, w: p.w, d: p.d,
      base: p.y + 1.69, y: p.y + 1.86,
    })),
    search: { places, hidden, stations },
  });
}

const florist = caseFile('florist', 'calico', 18, [], [], [
  yard('step', -3.65, 2.12), crate('box', -3.71, .18), wall('rail', -3.84, -1.72, 1.11),
  yard('paving', -1.74, 2.23), crate('stool', -1.66, .2), roof('quilt', -1.7, -1.68, 1.24),
  yard('drain', .24, 2.23), crate('soap', .25, .15, .65), unit('fan', .31, -1.8, 1.46),
  yard('porch', 2.19, 2.22, true), crate('cart', 2.24, .27), wall('gate', 2.17, -1.78, 1.06),
  yard('bowl', 4.12, .16), unit('ledge', 4.09, -1.83, .76),
], 'cart', [
  stop('box', 'bell', 'flowerBell'), stop('paving', 'prints', 'flowerMud'),
  stop('soap', 'fur', 'flowerStem'), stop('fan', 'shadow', 'flowerShade'),
]);

const tailor = caseFile('tailor', 'cheese', 21, [[4, 8]], [
  { at: 'cart', period: 3, phase: 1 }, { at: 'paving', period: 5, phase: 2 },
], [
  yard('step', 4.1, -1.97), crate('stool', 4.05, .05), wall('gate', 4.09, 2.06, 1.08),
  yard('drain', 2.12, -1.85), crate('cart', 2.08, .01, .58), roof('quilt', 2.1, 2.19, 1.26),
  yard('paving', .12, -1.92), crate('soap', .08, .13), unit('fan', .22, 2.15, 1.03),
  yard('porch', -1.86, -1.96, true), crate('box', -1.94, -.01), wall('rail', -1.84, 2.1, .95),
  yard('bowl', -3.91, -1.98), roof('ledge', -3.86, .03, 1.06),
], 'ledge', [
  stop('drain', 'shadow', 'threadSun', [0, 3]), stop('cart', 'bell', 'threadBell'),
  stop('fan', 'fur', 'threadWool'), stop('paving', 'prints', 'threadStep', [5, 15]),
]);

const bindery = caseFile('bindery', 'mackerel', 24, [[1, 4], [12, 15]], [
  { at: 'box', period: 4, phase: 3 }, { at: 'cart', period: 3, phase: 0 },
], [
  roof('step', -.05, 2.48, .98), crate('box', -2.06, 2.36), yard('paving', -4.02, 2.47),
  wall('rail', -4.09, .3, .77), unit('fan', -4, -1.86, 1.18), roof('quilt', -2.04, -1.86, .9),
  crate('stool', -2.05, .19), yard('drain', -.03, .22), crate('soap', .06, -1.88),
  unit('ledge', 2.08, 2.25, 1.29), crate('cart', 2.04, .16), yard('porch', 2.1, -1.86, true),
  wall('gate', 4.06, .22, 1.09), yard('bowl', 4.09, -1.85),
], 'rail', [
  stop('box', 'shadow', 'paperSun', [4, 11]), stop('drain', 'bell', 'paperBell'),
  stop('soap', 'prints', 'paperDust'), stop('quilt', 'fur', 'paperFur'),
  stop('ledge', 'bell', 'paperEcho', [5, 19]),
]);

export const searches = [florist, tailor, bindery];
