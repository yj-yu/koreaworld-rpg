// Stone bridge over the Gomakcheon, Hampyeong, late 14th or 15th century: a slab bridge framed like a timber floor, 20 m on five
// piers, carried on to the Naju side by a stone causeway and a recent concrete deck. x runs from the Hampyeong bank (west) eastwards.
//   node scripts/regional-landmarks/heritage/bridges/hampyeong-gomakcheon-bridge.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS, range } from '../works/parts-site.mjs';
import { faces, spandrel } from './parts-arch.mjs';
import { boulders, reeds } from './parts-bank.mjs';
import { ramp, trodden } from './parts-deck.mjs';
import { bridgeWalls, channel, finishBridge, floors, valley } from './parts-ground.mjs';
import { bay, concreteDeck, trestle } from './parts-slabs.mjs';

const id = 'hampyeong-gomakcheon-bridge', lat = 35.033124, lon = 126.593301, ry = 0, W = 3.5, X0 = -10, X1 = 10, X2 = 17.6, X3 = 38, BED = -2.6;
const STONE = ['#8f8672', '#a09681', '#827a68', '#ada38f', '#97907f', '#76705f'], LINES = [-1.52, 0, 1.52];
const g = valley({ lat, lon, ry, base: 4.3, reach: 54, ref: [-20, 0], shape: channel({ bed: BED, bank: (x, z, raw) => (Math.abs(z) < 14 ? -.05 : Math.max(raw, -.2)), cx: 14, a: 22, b: 29, length: 46 }) });
const k = new Kit({ seed: 12730, rough: .93 }), S = (X1 - X0) / 6, deck = () => .2, y = deck();

for (let i = 0; i < 6; i++) { const a = X0 + i * S; bay(k, a, a + S, y, LINES, { tones: STONE, kind: i ? 'panel' : 'plank' }); if (i) trestle(k, a, y, BED, { lines: LINES, w: W, tones: STONE }); }
range(10, i => { const a = -8.5 + i * 1.9; for (const z of [-1.6, 0, 1.6]) k.box(a - .85, a + .85, BED - .3, BED + .06 + .06 * k.rng(), z - .7, z + .7, STONE[k.rng() * 6 | 0], { amt: .1 }); }); // floor of long slabs under the piers

// west abutment, causeway of field stones, concrete deck
const body = (x0, x1, w, low) => { const c = (x0 + x1) / 2, h = (x1 - x0) / 2, f = k.at(c, 0); faces(f, w, m => spandrel(m, -h, h, low, () => y - .05, [], { tones: STONE, mortar: '#565043', size: .62, proud: .08 })); for (const [x, q] of [[-h, -1], [h, 1]]) spandrel(f.at(x, 0, q * Math.PI / 2), -w / 2, w / 2, low, () => y - .05, [], { tones: STONE, mortar: '#565043', size: .62 }); };
body(X0 - 3, X0 + .25, W + .6, () => BED - .3); body(X1 - .25, X2, W + 1.2, () => BED - .3);
trodden(k, X0 - 3, X0, -W / 2 - .3, W / 2 + .3, deck, { tones: STONE, stone: .7, cover: 1.1 });
trodden(k, X1, X2, -W / 2 - .6, W / 2 + .6, deck, { tones: ['#6d6a62', '#7b776d', '#5f5d57', '#89847a'], stone: 1, cover: 1.5, earth: '#8f8874' });
const supports = concreteDeck(k, X2, X3, 3.2, y, BED, {});
boulders(k, g.at, [[-8.6, 3], [-9, -2.8, 1.2], [10.6, 3.2, 1.3], [12.4, 3.6], [14.6, 3.1, 1.2], [16.8, 3.4, .9], [11.4, -3.3], [13.8, -3.6, 1.3], [16.2, -3.2], [4.4, -3.4, .6], [-2.2, 3.4, .6]], { tones: ['#7d7667', '#8d8574', '#6d675a'], size: .62 });
reeds(k, g.at, [[9.4, 4.6, 1], [12.2, 5.2, 1.3], [15, 4.8, 1.2], [17.4, 5.4, 1.1], [18.6, 4.2, .9], [-11.5, 4.2, .9], [-12, -3.8, .8]], { tones: ['#66803d', '#748d49', '#86915a'], blades: 18, spread: .8 });
const west = x => Math.max(g.at(x, 0) + .05, Math.min(y, y + (x - X0 + 3) * .03)), east = x => Math.max(g.at(x, 0) + .05, y - (x - X3) * .03);
ramp(k, X0 - 7, X0 - 3, W, west, { hex: '#8c8068', ends: 'a', w1: W + .5 }); ramp(k, X3, X3 + 8, 3.2, east, { hex: '#8c8068', ends: 'b', n: 5 });

await finishBridge(k, g, {
  id, name: '함평 고막천 석교', en: 'Gomakcheon Stone Bridge, Hampyeong', gu: '함평', enGu: 'Hampyeong', lat, lon, ry, footprint: rect(X0 - 7, X3 + 8, -2.6, 2.6),
  coll: [...bridgeWalls({ deck, x0: X2, x1: X3, w: 3.2, t: .24, pieces: 3, piers: supports }), ...range(5, i => { const x = X0 + (i + 1) * S; return [x - .4, x + .4, -W / 2, W / 2, .16]; }),
    [X0 - 3, X0, -W / 2 - .3, W / 2 + .3, .16], [X1, X2, -W / 2 - .6, W / 2 + .6, .16]],
  plat: [...floors(deck, X0, X1, W, 5), ...floors(deck, X0 - 3, X0, W + .6, 3), ...floors(deck, X1, X2, W + 1.2, 4), ...floors(deck, X2, X3, 3.2, 10), ...floors(west, X0 - 7, X0 - 3, W, 1), ...floors(east, X3, X3 + 8, 3.2, 1.6)],
  notes: `Documented (${KHS}12|0013720000000|36): slab bridge 20 m long, 3.5 m wide, 2.5 m high on five piers, bearing blocks as in timber framing, a deck of slabs let in between long stones, the westernmost bay laid with stone planks, a floor of large rectangular slabs under the piers, a causeway of 7 to 8 m on the east side and a recent concrete deck beyond it. `
    + 'Estimated from the official photographs: posts per pier, sizes of the stones, length and piers of the concrete deck, planting. The heading (west to east, across the stream) follows the text; the wooden piles under the bed are not modelled. The game cuts the river itself where its map tiles show it, so the depth of the water can differ from the model.',
});
