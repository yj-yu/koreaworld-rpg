// Daeungjeon of Yongmunsa on Namhae: a small hall under a very large hipped roof, on a high front terrace, eight sided props at its corners.
// Run: node scripts/regional-landmarks/heritage/halls2-south/namhae-yongmunsa-daeungjeon.mjs
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, terrace, block, flight, bannerPosts, shrub } from '../halls-chungcheong/parts-yard.mjs';
import { head } from '../halls-jeonbuk/parts-brackets.mjs';
import { dragon } from '../halls-south/parts-brackets.mjs';
import { verse } from '../halls-yeongnam/parts-boards.mjs';
import { nameBoard } from './parts-names.mjs';
import { eaveTiles, ridgeEnds } from './parts-roof.mjs';
import { open, close } from './parts-site.mjs';
import { infoBoard, stoneBowl } from './parts-stone.mjs';

const at = { lat: 34.788134, lon: 127.923165, ry: -.1473, seed: 1849 }, { k, G, up } = open(at);
const Y = 1.15, f = up(Y);
const p = { ...DANCHEONG, column: '#8a4334', beam: '#5c4436', plaster: '#c3a878', transom: '#574237', door: '#8d7a66', lattice: '#8d7a66', paper: '#6f6152', panel: '#7f6c5a', motif: '#9a6a50', lintel: '#5b6654', bands: ['#a58a58', '#7c4537', '#4d6470'], tongue: ['#6d7a63', '#8a7860', '#5f7264'], arms: ['#5e7060', '#7a4a3a', '#6e8069'], lip: '#b8a682', under: '#4d392d', block: '#97784f', infill: '#43342a', bud: '#c08a78', rafter: '#6d4637', tip: '#6e8a77', gable: '#6f3a30', soffit: '#5e5a4a' };
const door = (lit, open) => ({ t: 'door', leaves: 4, lattice: 'diag', step: .23, foot: .1, head: .07, open, lit, swing: 1.5, back: '#6f6152' }), wall = { t: 'wall', rails: [.36, .74], posts: [0] }, small = { t: 'door', leaves: 2, lattice: 'slat', foot: .28 };
const S = 2.55, M = 3.3, hall = timberHall(f, {
  bx: [S, M, S], bz: [2.2, 2.6, 2.2], colH: 2.75, kind: 'paljak', over: [2.7, 2.45], rise: 3.55, r: .22, p, split: .47, lift: .8, pitch: .62, rafters: .85,
  set: { steps: 3, out: .31, h: .34, tongues: ['up', 'bud', 'bud', 'blunt'], half: .4 }, between: { s: [2, 2, 2], n: [1, 1, 1], e: [1, 1, 1], w: [1, 1, 1] },
  faces: { s: [door([], [1]), door([], [2]), door([], [2])], n: [wall, small, wall], e: [small, wall, wall], w: [wall, wall, small] },
});
eaveTiles(f, hall, { sides: 'sew', pitch: .62 }); ridgeEnds(f, hall, { size: .6 });
nameBoard(f, '大雄殿', { y: hall.y1 + .5, z: hall.Z + 1.02, size: .46, ink: '#e2a72e', ground: '#241d19', rim: '#4a372b', lean: .32 });
// Beam ends: dragons over the middle columns, phoenix heads over the others.
for (const s of [-1, 1]) {
  dragon(f, s * M / 2, hall.y1 + 1.05, hall.Z + .75, .95, '#5f8f7c', { mouth: '#a4483a', eye: '#e8e0ca' });
  for (const [x, z] of [[s * hall.X, hall.Z], [s * (M / 2 + S * .5), hall.Z]]) head(f.at(x, z), 'phoenix', 1, hall.y1 + 1.15, f.v('#7b8468'), { tip: '#c79a52' });
}
for (const x of [-hall.X, -M / 2, M / 2, hall.X]) verse(f, x, hall.Z + .3, .45, 2.35, { ground: '#d9d2c0', ink: '#2a2522', w: .22 });
// Eight sided timber props on tall eight sided stones, as the record describes them.
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  const x = sx * (hall.EX - .75), z = sz * (hall.EZ - .75); f.cyl(x, z, -1.4, .95, .2, .15, 8, '#cfc8b8', { cap: true, low: .85 }); f.cyl(x, z, .95, hall.eave + .14, .12, .105, 8, '#a57a5e');
}

// The front drops in two steps of field stone, sides and rear in one. Broad stairs with flower pots, banner stones, notice boards.
const W = 6.7, zf = 5.95, z2 = 7.4, y2 = -.35, wall2 = { tone: STONES.rubble, w: .6, h: .36, floorHex: '#a3977f' };
terrace(k, block(W, zf, -5.7), Y, G, { ...wall2, skip: [2] });
for (const s of [-1, 1]) terrace(k, s > 0 ? block(2.4, z2, zf - .2, 4.3) : block(2.4, z2, zf - .2, -4.3), y2, G, { ...wall2, skip: [2], floorHex: '#6f7a4a' });
const run = flight(k, 0, zf, 3.2, Y, G(0, zf + 4.2) + .04, { rise: .21, tread: .33, hex: '#cfc5ae', cheek: '#a89d88' });
for (const s of [-1, 1]) {
  for (let i = 0; i < 4; i++) { const t = (i + .6) / 4, x = s * 1.35, z = zf + run * t, y = Y - (Y - G(0, zf + run)) * t; k.cyl(x, z, y - .12, y + .2, .11, .15, 6, '#7a4a36'); shrub(k, x, z, y + .24, .2, i % 2 ? '#d9b62e' : '#a65a8c'); }
  const z = z2 + .75, x = s * 3; bannerPosts(k, x, z, G(x, z), { h: 2, gap: .42, w: .3, t: .24, hex: '#b5ad9c' });
  infoBoard(k, s * 5.3, z2 + .5, G(s * 5.3, z2 + .5));
  for (let i = 0; i < 3; i++) shrub(k, s * (2.4 + i * 1.25), zf + .75, y2, .45 + k.rng() * .25, ['#46683a', '#5b7a3f', '#3c5c38'][i]);
}
stoneBowl(k, 0, 14.2, G(0, 14.2));

await close(k, at, {
  id: 'namhae-yongmunsa-daeungjeon', name: '남해 용문사 대웅전', en: 'Daeungjeon Hall of Yongmunsa Temple, Namhae', gu: '남해', enGu: 'Namhae', code: '12|0018490000000|38',
  footprint: block(7.2, 8.6, -6.2), coll: [[-W, W, -5.7, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 6]],
  notes: 'Documented: built in 1666, repaired in 1773, three bays by three, hip and gable roof that is large for the hall, three steps of brackets, two sets in every front and rear bay and one at the sides (the rear is drawn with one to save geometry), tongues with lotus flowers and buds, dragon and phoenix heads on the beam ends, eight sided props on eight sided stones under the four corners, a terrace of two tiers in front and one elsewhere, 58.62 m2. Place and heading follow the mapped outline of 12.9 by 10 m; the photograph shows wider eaves, 13.8 by 11.9 m here. From the one photograph by eye: worn paint, lattice doors with a leaf ajar in each bay, gilt letters, verse boards, broad stairs with flower pots, banner stones, notice boards, the dark stone bowl in the yard. Estimated: bay widths, heights, side and rear walls, colours of the carving.',
});
