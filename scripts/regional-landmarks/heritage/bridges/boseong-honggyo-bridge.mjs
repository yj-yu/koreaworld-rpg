// Honggyo in Beolgyo, Boseong, 1729 and 1737: three wide arches over a tidal river with a dragon head hanging from each crown, a
// broad deck of long slabs between heavy kerbs, and a flat deck on piers to the far bank. x runs from the south-west bank (-x)
// to the north-east bank.
//   node scripts/regional-landmarks/heritage/bridges/boseong-honggyo-bridge.mjs
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { KHS, range } from '../works/parts-site.mjs';
import { arcade, spandrel } from './parts-arch.mjs';
import { bankWall, boulders, reeds } from './parts-bank.mjs';
import { beamEnds, edging, paving, ramp } from './parts-deck.mjs';
import { bridgeWalls, channel, ease, finishBridge, floors, valley } from './parts-ground.mjs';
import { dragon, hanging } from './parts-heads.mjs';
import { concreteDeck } from './parts-slabs.mjs';

const id = 'boseong-honggyo-bridge', lat = 34.850087, lon = 127.338423, ry = 1.137, W = 4.5, X = 13.8, FAR = -39, END = 20, BED = -3.4;
const STONE = ['#a59680', '#b3a48c', '#958672', '#9d9180', '#8b7e6c'], NEW = ['#b4b0a6', '#a9a59b', '#bfbbb1', '#9e9b92'], PAVE = ['#b3a698', '#a89a8d', '#bdb1a3', '#a39c92'];
const g = valley({ lat, lon, ry, base: 4.6, reach: 52, ref: [24, 0], shape: channel({ bed: BED, bank: (x, z, raw) => (Math.abs(z) < 13 ? 0 : Math.max(raw, -.2)), cx: -12, a: 24, b: 31, length: 50 }) });
const k = new Kit({ seed: 17290, rough: .92 }), deck = x => 1 - .75 * ease(Math.abs(x), .5, X + 2), wall = x => deck(x) - .2;
const arches = [[-7.95, 3.1, 17], [0, 3.63, 21], [8.05, 3.55, 21]].map(([cx, r, n]) => ({ cx, r, n, y: deck(cx) - .78 - r, foot: -4.6, t: .5 }));

arcade(k, { arches, w: W, x: X, wall, at: () => BED, stone: STONE, field: STONE, mortar: '#665b4c', ringOpt: { wild: .15 }, wallOpt: { style: 'squared', size: .62, row: .4 } });
for (const c of [-4.35, 4.1]) k.box(c - .7, c + .7, -4.8, BED + .35, -W / 2 - .3, W / 2 + .3, STONE[2], { amt: .05 }); // low footings of the river piers
const joints = [-13.8, -11.4, -8.9, -6.2, -3.6, -.9, 1.8, 4.4, 7, 9.5, 11.7, 13.8];
edging(k, joints, W, deck, { tones: NEW, t: .55, h: .44, up: .16, out: .16 });
beamEnds(k, range(13, i => -12.6 + 2.1 * i), W, deck, { tones: NEW, size: .4, out: .36, drop: .27 });
paving(k, -X, X, -W / 2 + .3, W / 2 - .3, deck, { tones: PAVE, rows: 5, len: 1.9 });
for (const a of arches) dragon(k, hanging(a.cx, a.y + a.r + .05), .55, { hex: '#8d8171' });

const y1 = deck(-X), supports = concreteDeck(k, FAR, -X, W, y1, BED, { hex: '#b1aca0', span: 5, kerb: .16 });
const near = x => Math.max(g.at(x, 0) + .05, deck(X) - (x - X) * .03), far = x => Math.max(g.at(x, 0) + .05, y1 + (x - FAR) * .04);
ramp(k, X, END, W, near, { hex: '#a39d90', ends: 'b' }); ramp(k, FAR - 5, FAR, W, far, { hex: '#a39d90', ends: 'ab' });
spandrel(k.at(-X, 0, -Math.PI / 2), -W / 2, W / 2, () => BED, () => wall(X), [], { tones: STONE, mortar: '#665b4c', style: 'squared', size: .62, row: .4 }); // end of the old masonry under the later deck
for (const [a, b] of [[-11, -W / 2], [W / 2, 11]]) bankWall(k, [X + .2, a], [X + .2, b], () => -.1, () => BED, { tones: ['#7f7869', '#8f8778', '#746d5f'], mortar: '#544d41', size: .55 });
for (const s of [-1, 1]) ramp(k.at(0, s * (W / 2 + 11) / 2), X + .2, END, 11 - W / 2, () => -.1, { hex: '#7d7a58', side: '#6b674e', ends: 'b' }); // level bank behind them
boulders(k, g.at, [[4.6, 3.6], [-4.8, 4], [11.4, 3.4, 1.2], [-3.6, -3.8], [5.2, -4.4, 1.2], [-11.8, 3.6, .8]], { tones: ['#857b6b', '#968c7c'], size: .5 });
reeds(k, g.at, [[12.2, 4.6, 1.1], [10.6, 6, 1.3], [6, 5.2, .9], [12, -4.6, 1.2], [9.6, -6, 1], [-3, 5.4, .8], [-5.4, -5, .9]], { tones: ['#7b8a4e', '#8c9359', '#a19a62'], blades: 20, spread: .9 });

await finishBridge(k, g, {
  id, name: '보성 벌교 홍교', en: 'Honggyo Arched Bridge in Beolgyo, Boseong', gu: '보성', enGu: 'Boseong', lat, lon, ry, footprint: rect(FAR - 5, END, -3, 3),
  coll: [...bridgeWalls({ deck, x0: -X, x1: X, w: W, pieces: 8, piers: [[-4.8, -3.7], [3.7, 4.5], [-X, -11.1], [11.7, X]] }), ...bridgeWalls({ deck: () => y1, x0: FAR, x1: -X, w: W, t: .24, pieces: 3, piers: supports })],
  plat: [...floors(deck, -X, X, W + .2), ...floors(() => y1, FAR, -X, W, 9), ...floors(near, X, END, W, 1.6), ...floors(far, FAR - 5, FAR, W, 1.3), ...[[-11, -W / 2], [W / 2, 11]].map(([a, c]) => ({ pts: rect(X + .2, END, a, c), h: -.05 }))],
  notes: `Documented (${KHS}12|0003040000000|36; encyclopedia of the Academy of Korean Studies): built 1729, rebuilt with three arches in 1737, repaired 1981 to 1984, 27.6 m long and 4.5 m wide, a carved dragon head pointing down from the crown of every arch, tidal water under it. The spans of 6.2, 7.26 and 7.1 m are the photo estimates recorded with the unplaced asset boseong-beolgyo-honggyo in this repository. `
    + 'Estimated from the official photographs: stone layout, kerbs, beam ends, carving. The old bridge was up to 80 m long; the plain deck on piers that leads to the south-west bank stands for the later link and its form is a guess. The map has no outline: the heading is square to the river, and the arches are put against the north-east bank because the ground is lowest on the other side. The game cuts the river itself.',
});
