// Daeungjeon of Daedunsa in Gumi: a small east facing hall buried under four steps of brackets, worn ochre paint, eaves on eight sided props.
// Run: node scripts/regional-landmarks/heritage/halls2-east/gumi-daedunsa-daeungjeon.mjs
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, terrace, block, flight, shrub } from '../halls-chungcheong/parts-yard.mjs';
import { dragon } from '../halls-south/parts-brackets.mjs';
import { nameBoard } from '../halls2-south/parts-names.mjs';
import { eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { open, close } from '../halls2-south/parts-site.mjs';
import { infoBoard } from '../halls2-south/parts-stone.mjs';
import { shutEaves } from './parts-eaves.mjs';

const at = { lat: 36.336037, lon: 128.24191, ry: 1.52, seed: 1945 }, { k, G, up } = open(at);
const Y = 1.15, S = 3, M = 3.4, D = 2.34, f = up(Y); // 9.4 by 7.02 m, the 65.97 m2 of the record
const p = { ...DANCHEONG, column: '#6c3a30', beam: '#6f3c30', plaster: '#d6c6a0', transom: '#7a3a2d', door: '#a9c0b8', lattice: '#8fa9a2', paper: '#d9dcd2', panel: '#b5c7be', motif: '#b5c7be', lintel: '#8a7f5c', bands: ['#b99a5a', '#8c4a38', '#5b7a78'], tongue: ['#a98a5c', '#8a7a55', '#b39a6c'], arms: ['#8d7d54', '#7a5540', '#768062'], lip: '#cbb88c', under: '#54402f', block: '#a5824f', infill: '#7d6546', bud: '#b8745c', rafter: '#75503a', tip: '#9a8a62', gable: '#6b3a2f', soffit: '#7a6a50' };
const door = n => ({ t: 'door', leaves: n, lattice: 'diag', step: .2, foot: 0, head: .1 }), wall = { t: 'wall', rails: [.34, .72], posts: [0] }, small = { t: 'door', leaves: 2, lattice: 'diag', step: .2, foot: .2, head: .14 };
const hall = timberHall(f, {
  bx: [S, M, S], bz: [D, D, D], colH: 2.85, kind: 'paljak', over: [2.6, 2.55], rise: 3.6, r: .24, p, split: .5, lift: .75, pitch: .55, rafters: .85,
  set: { steps: 4, out: .28, h: .29, tongues: ['up', 'up', 'bud', 'bud', 'blunt'], half: .4 }, between: { s: [2, 2, 2], n: [1, 1, 1], e: [1, 1, 1], w: [1, 1, 1] },
  faces: { s: [door(3), { ...door(4), lit: [1, 2] }, door(3)], n: [wall, small, wall], e: [small, wall, wall], w: [wall, wall, small] },
});
eaveTiles(f, hall, { sides: 's', pitch: .55 }); ridgeEnds(f, hall, { size: .55 }); shutEaves(f, hall, p.infill);
nameBoard(f, '大雄殿', { y: hall.y1 + .42, z: hall.Z + 1.2, size: .5, ink: '#3a2f26', ground: '#d8ccae', rim: '#a5824f', edge: .09, lean: .34 });
for (const s of [-1, 1]) dragon(f, s * M / 2, hall.y1 + 1.42, hall.Z + .95, .72, '#a08a5c', { mouth: '#94483a', eye: '#e6dcc2' }); // heads over the middle columns
// Eight sided props under the four corners, each on a stone.
for (const x of [-1, 1]) for (const z of [-1, 1]) {
  const u = x * (hall.EX - .7), v = z * (hall.EZ - .7); f.cyl(u, v, .1, hall.eave + .16, .145, .115, 8, '#6d4636'); f.box(u - .24, u + .24, -.5, .14, v - .24, v + .24, '#a9a08d', { amt: .1 });
}

// Low base of long dressed stones; before it a planted strip on a dry stone wall, and granite steps through both.
const W = 7, zf = 5.6, z2 = 7.7, y2 = Y - .75, FIELD = { tone: STONES.rubble, w: .72, h: .38, floorHex: '#8d8a58' };
terrace(k, block(W, zf, -5.75), Y, G, { kind: 'ashlar', w: 1.8, h: .5, cap: .24, tone: ['#aaa08d', '#b7ad99', '#9a917f'], floorHex: '#b3a48a', skip: [2] });
for (const s of [-1, 1]) terrace(k, block(2.95, z2, zf - .1, s * 4.25), y2, G, { ...FIELD, skip: [2] });
flight(k, 0, zf, 2.1, Y, y2, { rise: .19, tread: .3, hex: '#b8b1a2', cheek: '#a69e8e' });
k.box(-1.35, 1.35, -5, y2, zf - .1, z2 - .1, '#aaa18f', { amt: .04 }); flight(k, 0, z2 - .1, 2.6, y2, G(0, z2 + 3), { rise: .2, tread: .3, hex: '#b8b1a2', cheek: '#a69e8e' });
for (const [x, h] of [[-6.3, 1.1], [-2.1, 1.9], [2.2, 1.1], [6.3, 1.6]]) { k.cyl(x, 6.7, y2 - .1, y2 + h * .35, .24, .42, 7, '#3f5f34'); k.cyl(x, 6.7, y2 + h * .35, y2 + h, .42, .05, 7, '#4b6c3b'); } // clipped junipers
for (let i = 0; i < 6; i++) { const x = (i < 3 ? -5.4 : 3.1) + (i % 3) * 1.1; shrub(k, x, 6.9 + k.rng() * .3, y2, .3 + k.rng() * .2, ['#5b7a3f', '#8f6a3c', '#6d8246'][i % 3]); }
infoBoard(k, 4.4, 6.2, y2, { w: 1.3, post: '#6d6a62' });

await close(k, at, {
  id: 'gumi-daedunsa-daeungjeon', name: '구미 대둔사 대웅전', en: 'Daeungjeon Hall of Daedunsa Temple, Gumi', gu: '구미', enGu: 'Gumi', code: '12|0019450000000|37',
  footprint: block(7.5, 8.2, -6.4), coll: [[-W, W, -5.75, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 6]],
  notes: 'Documented: three bays by three, 65.97 m2, hip and gable roof, brackets between the columns, base of long dressed stones on a tall stone wall in front with granite steps in the middle, round columns on natural stones, eight sided props under the four corners. Also documented (https://encykorea.aks.ac.kr/Article/E0014299): the hall faces east; four bracket steps, tongues that turn up and carry lotus buds, dragon heads. The map has no outline of the hall: it stands on the official point, turned to the east with the slope, with bay widths chosen to give the official area. From the photographs by eye: pale lattice doors, three leaves at the sides and four in the middle, red brown columns, brackets whose paint has faded to ochre, cream board, planted strip with junipers, notice board. Estimated: heights, two sets in every front bay and one elsewhere, side and rear walls, which columns carry the dragon heads, height of the walls on the steep ground.',
});
