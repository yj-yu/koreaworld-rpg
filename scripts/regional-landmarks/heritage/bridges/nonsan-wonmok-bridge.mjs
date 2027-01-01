// Wonmok Bridge (Wonhang-gyo), Nonsan, rebuilt in 1900 after a flood: three small arches with fieldstones packed between them, dragon
// heads on both ends of the middle keystone, a kerb of new long stones on projecting beam ends. x runs along the bridge.
//   node scripts/regional-landmarks/heritage/bridges/nonsan-wonmok-bridge.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS } from '../works/parts-site.mjs';
import { arcade } from './parts-arch.mjs';
import { reeds } from './parts-bank.mjs';
import { beamEnds, edging, ramp, trodden } from './parts-deck.mjs';
import { bridgeWalls, channel, ease, finishBridge, floors, landing, valley } from './parts-ground.mjs';
import { dragon, outwards } from './parts-heads.mjs';

const id = 'nonsan-wonmok-bridge', lat = 36.164886, lon = 127.057496, ry = .49, W = 2.4, X = 8, L = 4;
const RING = ['#a3937a', '#b09f86', '#978870', '#b8a990', '#9f8f7c'], FIELD = ['#9c8b72', '#87785f', '#ad9c82', '#93836b', '#a5957f', '#7d705c'], NEW = ['#c4c1ba', '#cdcac3', '#b9b6af'];
const g = valley({ lat, lon, ry, base: 6, reach: 30, ref: [13, 0], shape: channel({ bed: -1.4, bank: () => .1, a: 5, b: 11, length: 28 }) });
const k = new Kit({ seed: 19004, rough: .93 }), deck = x => 1.42 - 1.15 * ease(Math.abs(x), .6, X + 1.5), wall = x => deck(x) - .16;
const arches = [{ cx: 0, r: 1.75, y: -1, foot: -2.2, t: .42, n: 13 }, ...[-1, 1].map(s => ({ cx: s * 4.45, r: 1.5, y: -1.15, foot: -2.2, t: .4, n: 11 }))];

arcade(k, { arches, w: W, x: X, wall, at: g.at, stone: RING, field: FIELD, mortar: '#5f5646', ringOpt: { wild: .3, proud: .07 }, wallOpt: { size: .34, proud: .06, gap: .04 } });
edging(k, [-8, -5.7, -3.4, -1.1, 1.2, 3.5, 5.7, 8], W, deck, { tones: NEW, t: .36, h: .32, up: .15, out: .12 });
beamEnds(k, [-6.8, -5.7, -3.4, -2.2, 2.3, 3.5, 5.7, 6.9], W, deck, { tones: NEW, size: .34, out: .3, drop: .16 });
trodden(k, -X, X, -W / 2 + .2, W / 2 - .2, deck, { earth: '#8b7f63', tones: ['#a89c86', '#998d77', '#b5aa96'], stone: .55, cover: .8 });
for (const q of [0, Math.PI]) dragon(k.at(0, (q ? -1 : 1) * W / 2, q), outwards(0, .94, .08), .5, { hex: '#7f7566' });
const way = landing(deck, g, X, L);
for (const s of [-1, 1]) ramp(k, ...(s < 0 ? [-X - L, -X] : [X, X + L]), W + .2, way, { hex: '#837b62', ends: s < 0 ? 'a' : 'b' });
reeds(k, g.at, [[-3, 3.2, 1.6], [2.2, 4.2, 2], [5.6, 2.8, 1.5], [-5.8, -3.4, 1.6], [1, -4, 1.8], [6, -3, 1.4], [-6.4, 3.6, 1.5]]);

await finishBridge(k, g, {
  id, name: '논산원목다리', en: 'Wonmok Bridge, Nonsan', gu: '논산', enGu: 'Nonsan', lat, lon, ry, footprint: rect(-X - 1, X + 1, -2, 2),
  coll: bridgeWalls({ deck, x0: -X, x1: X, w: W, piers: [[-2.9, -1.8], [1.8, 2.9], [-X + .5, -6], [6, X - .5]] }),
  plat: [...floors(deck, -X, X, W + .2, 1.2), ...[[-X - L, -X], [X, X + L]].flatMap(([a, c]) => floors(way, a, c, W + .2, 1.4))],
  notes: `Documented (${KHS}21|0000100000000|34): three arches of granite, 16 m long, 2.4 m wide, 2.8 m high, the middle arch the highest, dragon heads on both ends of its keystone, dressed and rough stones packed between the arches, most kerb stones renewed; rebuilt in 1900 after a flood, no longer in use. `
    + 'Estimated from the one official photograph: spans of 3.5 and 3 m, stone layout, spacing of the beam ends, reeds, carving. The map has no outline and no stream here: the heading is taken from the railway that runs 40 m beside it, and the shallow dry bed is assumed. The inscribed stele in front of the bridge is left out, for no photograph shows it.',
});
