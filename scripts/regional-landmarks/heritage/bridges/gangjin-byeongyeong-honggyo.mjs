// Honggyo ("rainbow bridge") of the Byeongyeong garrison, Gangjin, 18th century: one arch of 74 long granite stones in 26 rows,
// boulder walls beside it, a dragon head with a pearl in its mouth on the crown. x runs along the bridge.
//   node scripts/regional-landmarks/heritage/bridges/gangjin-byeongyeong-honggyo.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS } from '../works/parts-site.mjs';
import { arcade } from './parts-arch.mjs';
import { edging, ramp, trodden } from './parts-deck.mjs';
import { bridgeWalls, channel, ease, finishBridge, floors, landing, valley } from './parts-ground.mjs';
import { dragon, outwards } from './parts-heads.mjs';
import { boulders, pool } from './parts-bank.mjs';

const id = 'gangjin-byeongyeong-honggyo', lat = 34.721845, lon = 126.811927, ry = -.35, W = 3.1;
const GRANITE = ['#8d8474', '#9a9080', '#7f7768', '#a3988a', '#8a7f6c'], FIELD = ['#857a67', '#70685a', '#948973', '#7c705c', '#9b8f7b', '#6a6459'];
const g = valley({ lat, lon, ry, base: 44, reach: 34, ref: [14, 0], shape: channel({ bed: -3.4, bank: () => 0, a: 4, b: 11, length: 34 }) });
const k = new Kit({ seed: 41817, rough: .93 }), arch = { cx: 0, r: 3.375, y: -2.6, foot: -4.1, t: .5, n: 26 }, X = 11, L = 4;
const deck = x => 1.62 - 1.35 * ease(Math.abs(x), .5, X + 1), wall = x => deck(x) - .22, way = landing(deck, g, X, L);

arcade(k, { arches: [arch], w: W, x: X, wall, at: g.at, stone: GRANITE, field: FIELD, mortar: '#5d5547', ringOpt: { wild: .25 }, wallOpt: { size: .46 } });
dragon(k.at(0, W / 2), outwards(0, 1.12, .1), .62, { hex: '#96897a', pearl: true });
edging(k, [-11, -9.2, -7.4, -4.9, -2.3, .4, 2.9, 5.2, 7.5, 9.4, 11], W, deck, { tones: ['#77716a', '#847d74', '#6c6760'], t: .38, h: .42, up: .16, out: .08 });
trodden(k, -X, X, -W / 2 + .3, W / 2 - .3, deck, { earth: '#93897a', tones: ['#a09789', '#8b8377'], cover: .25 });
for (const s of [-1, 1]) ramp(k, ...(s < 0 ? [-X - L, -X] : [X, X + L]), W + .2, way, { hex: '#8a8270', ends: s < 0 ? 'a' : 'b' });
boulders(k, g.at, [[-4.6, 2.6], [-5.2, 4.4], [4.9, 2.7], [5.6, -3.4], [-5, -3.2], [5.3, 4.6], [3.6, 3.4]], { tones: ['#8f8675', '#7f776a', '#8a8172'], size: .75 });
pool(k, g.at, { y: -3, x: 6, z: 15 });

await finishBridge(k, g, {
  id, name: '병영성홍교', en: 'Honggyo Arched Bridge of Byeongyeong Fortress, Gangjin', gu: '강진', enGu: 'Gangjin', lat, lon, ry,
  footprint: rect(-X - 1, X + 1, -2.4, 2.4),
  coll: bridgeWalls({ deck, x0: -X, x1: X, w: W, piers: [[-7, -3.4], [3.4, 7]] }),
  plat: [...floors(deck, -X, X, W + .2), ...[[-X - L, -X], [X, X + L]].flatMap(([a, c]) => floors(way, a, c, W + .2, 1.4))],
  notes: `Documented (${KHS}21|0001290000000|36; heritage wiki and encyclopedia of the Academy of Korean Studies): one arch of 74 rectangular granite stones in 26 rows, boulders filled in beside it, clay on top, a dragon head with a pearl in its mouth on the crown; published size 4.5 m high, 6.75 m for the arch. `
    + 'Estimated from the one official photograph: width 3.1 m, ring depth, shape of the back, edge stones, length of the boulder walls, all carving. The map data has neither the stream nor the bridge: its heading and a short hollow with still water under it are assumed, and the modern concrete repair and the road bridge beside it are left out.',
});
