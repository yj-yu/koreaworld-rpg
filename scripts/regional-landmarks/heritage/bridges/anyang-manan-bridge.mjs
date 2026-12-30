// Manan Bridge, Anyang, 1795: seven arches in a row and a wide level deck of stone slabs, laid for the king's way to Suwon and moved
// here in 1980, with its stele on a turtle at the south end. x runs along the bridge, south at +x.
//   node scripts/regional-landmarks/heritage/bridges/anyang-manan-bridge.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS, range, shifted } from '../works/parts-site.mjs';
import { arcade } from './parts-arch.mjs';
import { boulders, pool, reeds } from './parts-bank.mjs';
import { edging, paving, ramp } from './parts-deck.mjs';
import { bridgeWalls, channel, finishBridge, floors, landing, valley } from './parts-ground.mjs';
import { lattice, slab, turtle } from './parts-stele.mjs';

const id = 'anyang-manan-bridge', ry = -.93, { lat, lon } = shifted(37.414458, 126.911852, 10, -12, ry), W = 8, X = 15.6, L = 3.5, PITCH = 4.36;
const STONE = ['#a8977c', '#b5a58a', '#9a8b72', '#bdae95', '#a39a88', '#8f826c'], PAVE = ['#bdb3a1', '#aca28f', '#c7bdaa', '#a0967f'];
const hollow = channel({ bed: -3.3, bank: () => 0, a: 12, b: 20, length: 17 });
const g = valley({ lat, lon, ry, base: 28.3, reach: 32, ref: [22, 0], shape: (x, z, raw) => (Math.abs(z) > 16 ? null : hollow(x, z, Math.abs(z) < 11 ? raw * .3 : raw)) });
// The hollow has to fit between the main road and the footpath, which keep their ground.
const k = new Kit({ seed: 17950, rough: .92 }), deck = x => .62 - .4 * (x / X) ** 2, wall = x => deck(x) - .2;
const arches = range(7, i => ({ cx: (i - 3) * PITCH, r: 1.78, y: -2.25, foot: -3.9, t: .42, n: 13 }));

arcade(k, { arches, w: W, x: X, wall, at: g.at, stone: STONE, field: STONE, mortar: '#6b604e', ringOpt: { wild: .12 }, wallOpt: { style: 'squared', size: .6, row: .44, block: 1.3 } });
edging(k, range(13, i => -X + i * X / 6), W, deck, { tones: PAVE, t: .5, h: .36, up: .1, out: .08 });
paving(k, -X, X, -W / 2 + .4, W / 2 - .4, deck, { tones: PAVE, rows: 9, len: 1.5 });
const way = landing(deck, g, X, L);
for (const s of [-1, 1]) ramp(k, ...(s < 0 ? [-X - L, -X] : [X, X + L]), W, way, { hex: '#a89f8d', ends: s < 0 ? 'a' : 'b' });
pool(k, g.at, { y: -2.75, x: 13, z: 14 });
boulders(k, g.at, [[-9, 6.5], [-4, 7.5, .7], [7, 6.2], [10, 7.4, 1.2], [-7, -6.4], [3, -7.2, .8], [9.5, -6.6]], { tones: ['#9a9182', '#857d70', '#a69c8a'], size: .5 });
reeds(k, g.at, [[-11, 7, .8], [11.5, 5.8, .9], [-10.5, -6, .8], [5, 8.4, .7]], { tones: ['#5f7a3c', '#6d8746', '#7b8f52'] });

const S = [21, 7.4], base = g.at(...S), monument = k.at(...S, .25, base + .06);
monument.box(-2.1, 2.1, -1.5, .02, -2.1, 2.1, '#a79d8b'); slab(monument, turtle(monument, 2.1)); lattice(monument, 1.95, .02);

await finishBridge(k, g, {
  id, name: '만안교', en: 'Manan Bridge, Anyang', gu: '안양', enGu: 'Anyang', lat, lon, ry, footprint: [[-X - 1, -4.6], [24, -4.6], [24, 10], [18, 10], [17, 4.6], [-X - 1, 4.6]],
  coll: [...bridgeWalls({ deck, x0: -X, x1: X, w: W, kerb: .1, piers: [...range(6, i => { const c = (i - 2.5) * PITCH; return [c - .4, c + .4]; }), [-X + .2, -14.9], [14.9, X - .2]] }), [S[0] - 2.1, S[0] + 2.1, S[1] - 2.1, S[1] + 2.1, base + 1.1]],
  plat: [...floors(deck, -X, X, W, 3), ...[[-X - L, -X], [X, X + L]].flatMap(([a, c]) => floors(way, a, c, W, 1.8))],
  notes: `Documented (${KHS}21|0000380000000|31; encyclopedia of the Academy of Korean Studies): built 1795, seven round arches of finely dressed long stones, 31.2 m long and 8 m wide, a road surface of long slabs, moved here in 1980 from a place 200 m to the south, the old stele beside its south end. `
    + 'Estimated from the two official photographs: spans, stone layout, the turtle, the roof stone and the lattice of the stele; its three characters are only hinted at with red strokes. The map shows no outline and no stream: the bridge is set parallel to the main road, 16 m from the official point where the strip between road and footpath leaves room, over an assumed hollow with still water. Its feet stand in sand in reality too, so the full height is not known.',
});
