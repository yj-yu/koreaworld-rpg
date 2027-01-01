// Daeungjeon of Gaesimsa in Seosan, 1484: an early hall with sober drooping tongues, blue door frames and a slim five storey pagoda.
// Run: node scripts/regional-landmarks/heritage/halls-chungcheong/seosan-gaesimsa-daeungjeon.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { signboard, pillarBoard } from './parts-doors.mjs';
import { DANCHEONG, timberHall } from './parts-hall.mjs';
import { SOURCE, groundOf, terrace, block, flight, pagoda, shrub } from './parts-yard.mjs';

const lat = 36.747053, lon = 126.590419, ry = .405, G = groundOf(lat, lon, ry), k = new Kit({ seed: 41 });
const Y = 1.45, p = { ...DANCHEONG, column: '#7d3a2e', beam: '#2f4c86', transom: '#5a4a44', plaster: '#dcd2bb', gableWall: '#dcd2bb', door: '#54786c', lattice: '#4b6f63', paper: '#8c9c8d', panel: '#5c8072', motif: '#8a9a72', gable: '#6f4236', tongue: ['#3a6b5a', '#2f5d50', '#476f7a'], infill: '#4a3a30' };
const door = { t: 'door', leaves: 4, lattice: 'grid', foot: .2, head: .1 }, white = { t: 'wall', rails: [.4, .78] };
const hall = timberHall(k.at(0, 0, 0, Y), {
  bx: [3.3, 3.6, 3.3], bz: [3, 3, 3], colH: 3.15, over: [1.75, 2.35], rise: 3.85, r: .24, p, lift: .32,
  // Two steps outwards. The first two tongues droop, the third is a plain cut end.
  set: { steps: 2, out: .33, h: .31, tongues: ['down', 'down', 'blunt'], half: .45 }, between: { s: [2, 2, 2], n: [2, 2, 2] },
  faces: { s: [door, { ...door, open: [1, 2] }, { ...door, lit: [1] }], n: [white, { t: 'door', leaves: 2, lattice: 'slat', foot: .3 }, white], w: [white, white, { t: 'door', leaves: 2, lattice: 'slat', foot: .3 }], e: [{ t: 'door', leaves: 2, lattice: 'slat', foot: .3 }, white, white] },
});
const f = k.at(0, 0, 0, Y);
signboard(f, hall.y1 + .28, hall.Z + .95, 2.7, .8, { bg: '#24211f', ink: '#e8e2d2', rim: '#5b4335', n: 4 });
for (const x of [-5.1, -1.8, 1.8, 5.1]) pillarBoard(f, x, .55, 2.65, hall.Z + .3, { bg: '#1f2030', ink: '#e4dfd0', n: 7 });

// Base of dressed stones: a ground course, broad upright slabs, a coping. Steps in the axis.
const zf = 6.35, w = 6.75;
terrace(k, block(w, zf, -6.1), Y, G, { kind: 'ashlar', w: 1.7, h: .62, floorHex: '#b5a78f', tone: ['#b8ae9b', '#a89d8a', '#c2b8a5', '#9c927f'], skip: [2] });
flight(k, 0, zf, 2.3, Y, G(0, zf + 2.4), { rise: .2, tread: .32, hex: '#aaa08e', cheek: '#9a907e' });
// Flower bed with ragged stones along the foot of the base, left open at the steps.
for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
  const x = s * (2.2 + i * .82), z = zf + 1.35 + k.rng() * .2, y = G(x, z), r = .16 + k.rng() * .1;
  k.at(x, z, k.rng() * 3).box(-r * 1.4, r * 1.4, y - .4, y + r, -r, r, k.v('#8b8274', .15)); if (i % 2 === 0) shrub(k, x, zf + .65, G(x, zf + .65), .3 + k.rng() * .16, i ? '#4f6d3a' : '#6d7d45');
}
// Five storeys on one tall base, each with a thick roof stone, on a low square of kerbs.
const px = .3, pz = 11.4, py = G(px, pz) + .05;
for (const [x0, x1, z0, z1] of [[-1.35, 1.35, 1.15, 1.35], [-1.35, 1.35, -1.35, -1.15], [-1.35, -1.15, -1.15, 1.15], [1.15, 1.35, -1.15, 1.15]]) k.box(px + x0, px + x1, py - .8, py + .24, pz + z0, pz + z1, k.v('#9d9788', .1));
const high = pagoda(k, px, pz, py, [[.36, .62, .66], [.3, .27, .57], [.27, .24, .5], [.23, .21, .43], [.2, .19, .37]], { base: [[.92, .2], [.52, .62], [.7, .15]], finial: .45 });

await finishSite(k.b, {
  id: 'seosan-gaesimsa-daeungjeon', name: '서산 개심사 대웅전', en: 'Daeungjeon Hall of Gaesimsa Temple, Seosan', gu: '충남 서산시', enGu: 'Seosan, Chungnam', lat, lon, ry, town: false,
  footprint: [[-7.1, 7.05], [-3.6, 7.3], [-3.4, 13], [2.6, 13], [3.4, 9.2], [7.1, 8.6], [7.1, -7.1], [-7.1, -7.1]], coll: [[-w, w, -6.1, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 7], [px - 1.35, px + 1.35, pz - 1.35, pz + 1.35, high]],
  notes: `Documented: rebuilt in 1484, three bays by three, gable roof, bracket sets on and between the columns (${SOURCE('12|0001430000000|34')}); two steps of brackets outside, two stiff drooping tongues under a cut beam end, base of dressed ground stones, broad slabs and coping (https://encykorea.aks.ac.kr/Article/E0001680). Place and the 14 x 14 m roof follow the mapped outline. That outline is square, so the front is inferred: the L shaped residence stands front left of the hall in the photographs and in the outlines, which makes the hall face south by south-west. From the official photographs by eye: blue door frames, green lattice, dark pillar boards, four character board, five storey pagoda in the axis. Estimated: bay widths, heights, pagoda sizes, flower bed. The strokes on the boards are not the real letters.`,
});
