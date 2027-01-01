// Daeungjeon of Gapsa in Gongju: five bays under one long gable roof, on a high terrace of squared stones with flights at its ends.
// Run: node scripts/regional-landmarks/heritage/halls-chungcheong/gongju-gapsa-daeungjeon.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { signboard, pillarBoard } from './parts-doors.mjs';
import { DANCHEONG, timberHall } from './parts-hall.mjs';
import { SOURCE, groundOf, terrace, block, flight, bannerPosts, stoneFace } from './parts-yard.mjs';

const lat = 36.365357, lon = 127.187666, ry = -1.5708, G = groundOf(lat, lon, ry), k = new Kit({ seed: 71 });
const Y = 1.45, p = { ...DANCHEONG, column: '#7a3a30', transom: '#4a7f70', door: '#4f8c80', lattice: '#447a70', paper: '#9fb9ae', panel: '#5a9688', motif: '#b98a5a', gable: '#8a2c2c', gableWall: '#d5c8ac', infill: '#3f6f60', tongue: ['#4a8a74', '#3f7a66', '#58937f'], arms: ['#5b9a84', '#4a8a74', '#7c4a3a'] };
// 8 and 12 feet of the old measure: 2.45 and 3.67 m.
const S = 2.45, L = 3.67, wide = { t: 'door', leaves: 4, lattice: 'flower', foot: .24, head: .1 }, end = { ...wide, leaves: 2 }, ochre = { t: 'wall', rails: [.34, .74] };
const hall = timberHall(k.at(0, 0, 0, Y), {
  bx: [S, L, L, L, S], bz: [S, L, S], colH: 3.2, over: [1.5, 2.35], rise: 3.75, r: .24, p, lift: .36, rafters: .62,
  set: { steps: 2, out: .32, h: .32, tongues: ['up', 'up', 'bud'] }, between: { s: [1, 2, 2, 2, 1], n: [1, 1, 1, 1, 1] },
  faces: { s: [end, { ...wide, open: [2] }, { ...wide, open: [1, 2] }, { ...wide, lit: [1] }, end], n: [ochre, ochre, { ...end, lattice: 'slat' }, ochre, ochre], w: [ochre, ochre, { ...end, lattice: 'slat' }], e: [{ ...end, lattice: 'slat' }, ochre, ochre] },
});
const f = k.at(0, 0, 0, Y);
signboard(f, hall.y1 + .22, hall.Z + .86, 3.1, 1.15, { bg: '#1c1a18', ink: '#d9a93c', rim: '#8c6a34', lean: .26 });
for (const x of [-7.96, -5.5, -1.83, 1.83, 5.5, 7.96]) pillarBoard(f, x, .5, 2.75, hall.Z + .3, { bg: '#262a2a', ink: '#ddd8c8', n: 6 });

// Main terrace, a flight on either side of it and outer retaining walls beyond them.
const zf = 6.4, w = 8.9, out = 11.7;
terrace(k, block(w, zf, -5), Y, G, { kind: 'ashlar', w: 1.5, h: .46, floorHex: '#b9ad98', skip: [2], tone: ['#aaa598', '#b8ae9a', '#98938a', '#bba98c', '#a19b8f'] });
for (const s of [-1, 1]) {
  const a = s > 0 ? w : -out, y = Y - .02;
  terrace(k, [[a, zf - 1.9], [a + out - w, zf - 1.9], [a + out - w, -2.6], [a, -2.6]], y, G, { kind: 'ashlar', skip: [2, s > 0 ? 3 : 1], floorHex: '#b3a994' });
  flight(k, s * (w + out) / 2, zf - 1.9, out - w - .5, y, G(s * 10.3, zf + 1.6), { rise: .19, tread: .34, hex: '#b2ada2', cheek: '#9d978c' });
}
// Low kerb of rough blocks before the wall, with the two pairs of banner stones against it.
for (const s of [-1, 1]) { const x = s * 4.3, z = zf + .75; bannerPosts(k, x, z, G(x, z), { h: 1.6, gap: .3, w: .32, t: .24 }); }
stoneFace(k, [-w, zf + .22], [w, zf + .22], -.55, G, { kind: 'ashlar', w: 1.8, h: .5, cap: .2 });

await finishSite(k.b, {
  id: 'gongju-gapsa-daeungjeon', name: '공주 갑사 대웅전', en: 'Daeungjeon Hall of Gapsa Temple, Gongju', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat, lon, ry, town: false,
  footprint: [[-11.9, 7.6], [11.9, 7.6], [11.9, -4.4], [9.6, -7], [-9.6, -7], [-11.9, -4.4]], coll: [[-w, w, -5, zf, Y], [-out, -w, -2.6, zf - 1.9, Y], [w, out, -2.6, zf - 1.9, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 7]],
  notes: `Documented: early 17th century, five bays by three laid out in simple lengths of 8 and 12 feet, gable roof, bracket sets of one form at even distances on front and rear (${SOURCE('12|0021200000000|34')}). Place, heading and the 16 x 9.5 m size follow the mapped outline; end bays of 8 and middle bays of 12 feet (2.45 and 3.67 m) add up to its length. The ground falls to the west, which is the front. From the official photographs by eye: green lattice doors, gilt letters on a black board, dark pillar boards, red plank gables, terrace of squared stones with flights at both ends, two pairs of banner stones. Estimated: heights, carving, side walls, terrace depth; the rear has one set less a bay than the front to save geometry. The strokes on the board are not the real letters.`,
});
