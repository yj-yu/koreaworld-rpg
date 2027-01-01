import { compileStreet } from './stride.js';
import { words } from './words.js';

const slab = (id, x, z, kind = 'yard', y = 0) => {
  const [w, d] = { yard: [1.54, 1.32], crate: [.88, .84], unit: [1.2, .76],
    wall: [.62, 1.56], mat: [1.51, .94] }[kind];
  return { id, x, z, w, d, kind, y, shelter: kind === 'mat' };
};
const lamp = (x, z, half, range, angles) => ({ x, y: 1.48, z, half, range, angles });

function delivery(id, coat, turns, rain, lamps, pads, stops) {
  const letters = stops.map((at, n) => ({ at, text: words[id + 'Note' + n] }));
  return compileStreet({
    id, coat, turns, rain, pads, visitors: [], start: 'step', accent: 0xe19754,
    title: words[id + 'Title'], intro: words[id + 'Intro'], ending: words[id + 'Ending'],
    guest: { at: 'bowl', start: 0, end: turns - 1 },
    barriers: pads.filter(p => p.shelter).map(p => ({
      id: 'tile-' + p.id, kind: 'canopy', x: p.x, z: p.z, w: p.w, d: p.d,
      base: p.y + 1.7, y: p.y + 1.88,
    })),
    post: { letters, lamps, limit: 2 },
  });
}

const cinema = delivery('cinema', 'cheese', 17, [], [
  lamp(.05, -3.45, 26, 7, [32, 64, 96, 128, 158, 128, 96, 64]),
], [
  slab('step', -4, 2), slab('paving', -2, 2), slab('drain', 0, 2),
  slab('stool', 2, 2, 'crate', .47), slab('porch', 4, 2, 'mat', .8),
  slab('box', -4, 0, 'crate', .54), slab('rail', -2, 0, 'wall', 1.42),
  slab('soap', 0, 0, 'crate', .63), slab('gate', 2, 0, 'wall', 1.36),
  slab('cart', 4, 0, 'crate', .62), slab('quilt', -4, -2, 'mat', 1.09),
  slab('fan', -2, -2, 'unit', .84), slab('ledge', 2, -2, 'unit', .72), slab('bowl', 4, -2),
], ['box', 'stool']);

const pressroom = delivery('pressroom', 'mackerel', 22, [[4, 8], [14, 17]], [
  lamp(-4.9, 1, 19, 7.4, [-42, -19, 4, 26, 4, -19]),
  lamp(4.9, -1, 23, 7.2, [148, 176, 201, 176]),
], [
  slab('step', 4, 2), slab('box', 4, 0, 'crate', .52), slab('ledge', 4, -2, 'unit', 1.08),
  slab('porch', 2, 2, 'mat', .32), slab('gate', 2, 0, 'wall', 1.27), slab('cart', 2, -2, 'crate', .58),
  slab('drain', 0, 2), slab('soap', 0, 0, 'crate', .57), slab('paving', 0, -2),
  slab('stool', -2, 2, 'crate', .56), slab('rail', -2, 0, 'wall', 1.51),
  slab('quilt', -2, -2, 'mat', .96), slab('fan', -4, 2, 'unit', 1.02), slab('bowl', -4, -2),
], ['ledge', 'drain', 'quilt']);

const pierpost = delivery('pierpost', 'calico', 26, [[8, 11]], [
  lamp(-1, -3.45, 22, 7.4, [90, 135, 90, 45, 27, 45]),
  lamp(1, 3.45, 22, 7.8, [233, 270, 307, 325, 307, 270, 233, 210]),
], [
  slab('step', 0, 2), slab('box', -2, 2, 'crate', .54), slab('fan', -4, 2, 'unit', 1.11),
  slab('porch', -4, 0, 'mat', .67), slab('paving', -4, -2), slab('stool', -2, -2, 'crate', .52),
  slab('gate', -2, 0, 'wall', 1.48), slab('drain', 0, 0), slab('bowl', 0, -2),
  slab('cart', 2, 2, 'crate', .6), slab('rail', 2, 0, 'wall', 1.5), slab('soap', 2, -2, 'crate', .44),
  slab('quilt', 4, 2, 'mat', 1.04), slab('ledge', 4, 0, 'unit', .64), slab('bonnet', 4, -2),
], ['paving', 'quilt', 'bonnet']);

export const deliveries = [cinema, pressroom, pierpost];
