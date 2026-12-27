// Minae Bridge near Ganggyeong, 1731: three arches of granite, the middle one the largest, on a dry bed since the river was moved behind
// its dyke. A tiger looks out of the middle crown and a dragon out of the northern one. x runs along the bridge, north at -x.
//   node scripts/regional-landmarks/heritage/bridges/nonsan-minae-bridge.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS, range } from '../works/parts-site.mjs';
import { arcade } from './parts-arch.mjs';
import { beamEnds, edging, paving, ramp } from './parts-deck.mjs';
import { bridgeWalls, channel, ease, finishBridge, floors, landing, valley } from './parts-ground.mjs';
import { dragon, outwards, tiger } from './parts-heads.mjs';

const id = 'nonsan-minae-bridge', lat = 36.153296, lon = 127.030978, ry = -Math.PI / 2, W = 2.8, X = 15, L = 5;
const STONE = ['#aaa08e', '#b5ab99', '#9c9381', '#a59b8c', '#bdb4a3'], EDGE = ['#b9b2a4', '#c3bcae', '#aca596'];
const g = valley({ lat, lon, ry, base: 4.9, reach: 34, ref: [20, 0], shape: channel({ bed: -2.2, bank: (x, z, raw) => (Math.abs(z) < 12 ? .1 : raw), a: 9, b: 17, length: 30 }) });
const k = new Kit({ seed: 17310, rough: .92 }), deck = x => 2.25 - 2 * ease(Math.abs(x), 1, X + 2), wall = x => deck(x) - .2;
const arches = [{ cx: 0, r: 3.5, y: -2.15, foot: -3.2, t: .55, n: 19 }, ...[-1, 1].map(s => ({ cx: s * 8.1, r: 2.85, y: -2.2, foot: -3.2, t: .5, n: 17 }))];

arcade(k, { arches, w: W, x: X, wall, at: g.at, stone: STONE, field: STONE, mortar: '#6d6558', wallOpt: { style: 'squared', size: .75, row: .46 } });
for (const s of [-1, 1]) for (const c of [-4.4, 4.4]) k.box(c - .75, c + .75, -3.4, -1.85, s * (W / 2 + .02), s * (W / 2 + .3), STONE[1], { skip: s > 0 ? 'nb' : 'sb' }); // footing courses of long stones
const joints = range(11, i => -X + 3 * i);
edging(k, joints, W, deck, { tones: EDGE, t: .44, h: .4, up: .16, out: .14 });
beamEnds(k, joints.slice(1, -1).filter(x => Math.abs(x) > 1), W, deck, { tones: EDGE, size: .42, out: .42 });
paving(k, -X, X, -W / 2 + .26, W / 2 - .26, deck, { tones: STONE, rows: 3, len: 1.25 });
for (const q of [0, Math.PI]) {
  const s = q ? -1 : 1, f = k.at(0, s * W / 2, q);
  tiger(f, outwards(0, 1.62, .32), .62, { hex: '#a89e8c' });
  dragon(f, outwards(s * -8.1, .92, .15), .5, { hex: '#a59b89' });
}
const way = landing(deck, g, X, L);
for (const s of [-1, 1]) ramp(k, ...(s < 0 ? [-X - L, -X] : [X, X + L]), W + .2, way, { hex: '#837b62', ends: s < 0 ? 'a' : 'b' });

await finishBridge(k, g, {
  id, name: '강경미내다리', en: 'Minae Bridge, Ganggyeong', gu: '논산', enGu: 'Nonsan', lat, lon, ry, footprint: rect(-X - 1, X + 1, -2.6, 2.6),
  coll: bridgeWalls({ deck, x0: -X, x1: X, w: W, pieces: 10, piers: [[-5.3, -3.5], [3.5, 5.3], [-X + 1, -10.9], [10.9, X - 1]] }),
  plat: [...floors(deck, -X, X, W + .2), ...[[-X - L, -X], [X, X + L]].flatMap(([a, c]) => floors(way, a, c, W + .2, 1.7))],
  notes: `Documented (${KHS}21|0000110000000|34; encyclopedia of the Academy of Korean Studies): built 1731, granite, three arches with the middle one the largest, 30 m long and 4.5 m high, a tiger face on the middle keystone, a dragon head on the northern one, none on the southern; out of use since the river was moved, taken down in 1998 and rebuilt by 2003. The record gives a width of 28 m, a slip for the 2.8 m of the encyclopedia, which is used here. `
    + 'Estimated from one official photograph taken before the repair: spans of 7 and 5.7 m, stone layout, beam ends, edge stones, all carving. The heading north to south follows the text; the hollow under the arches is assumed, about 2 m deep in the flat ground beside the dyke. The worn flower patterns on the edge stones and the rock with the lost stele are left out.',
});
