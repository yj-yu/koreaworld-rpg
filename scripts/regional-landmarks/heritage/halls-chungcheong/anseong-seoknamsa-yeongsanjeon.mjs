// Yeongsanjeon of Seoknamsa in Anseong: a small hall almost hidden under a broad hip and gable roof with crowded brackets.
// Run: node scripts/regional-landmarks/heritage/halls-chungcheong/anseong-seoknamsa-yeongsanjeon.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { signboard, pillarBoard } from './parts-doors.mjs';
import { DANCHEONG, timberHall } from './parts-hall.mjs';
import { SOURCE, groundOf, terrace, block, flight, shrub } from './parts-yard.mjs';

const lat = 36.93989, lon = 127.30675, ry = .7731, G = groundOf(lat, lon, ry), k = new Kit({ seed: 61 });
const Y = 1.15, p = { ...DANCHEONG, column: '#8f3a2e', plaster: '#e4dfd3', transom: '#33584c', door: '#3b8a7c', lattice: '#3b8a7c', paper: '#c9d2c6', panel: '#479283', motif: '#c9b06a', tongue: ['#7e4a34', '#3b6a56', '#8a4a36'], arms: ['#3f7a64', '#9a5138', '#4a6d74'], infill: '#5a2c24', lip: '#c79a78' };
const teal = { t: 'door', leaves: 2, lattice: 'flower', foot: .26, head: .08 }, white = { t: 'wall', rails: [.78] };
const hall = timberHall(k.at(0, 0, 0, Y), {
  bx: [2.35, 2.6, 2.35], bz: [2.4, 2.4], colH: 2.45, kind: 'paljak', over: [2.05, 2.1], rise: 2.75, r: .19, p, split: .45, lift: .55, panels: true, rafters: .46,
  // Short tongues that droop a little, a manner of early Joseon halls. Seated figures are painted between the sets.
  set: { steps: 2, out: .29, h: .3, tongues: ['down', 'down', 'blunt'], half: .36 }, between: { s: [1, 2, 1], n: [1, 2, 1], e: [1, 1], w: [1, 1] },
  faces: { s: [{ ...teal, open: [0] }, { ...teal, leaves: 4, lattice: 'grid', open: [1, 2], swing: 1.9 }, { ...teal, open: [1], lit: [0] }], n: white, w: [white, white], e: [{ ...teal, leaves: 1, lattice: 'grid' }, white] },
});
const f = k.at(0, 0, 0, Y);
signboard(f, hall.y1 + .3, hall.Z + .74, 1.35, .6, { bg: '#1d2422', ink: '#eceae0', rim: '#7e4a34' });
for (const x of [-3.65, -1.3, 1.3, 3.65]) pillarBoard(f, x, .4, 2.05, hall.Z + .25, { bg: '#efeee8', ink: '#22344a', w: .24, n: 6 });

// Rough low base on a wider ledge that is held by a field stone wall.
const ledge = .55, zf = 3.55;
terrace(k, block(4.9, zf, -3.3), Y, G, { w: .8, h: .32, floorHex: '#c0b8a8' });
terrace(k, block(5.9, zf + 1.7, zf - .1), ledge, G, { w: .8, h: .38, skip: [2], floorHex: '#b5ad98' });
flight(k, 0, zf, 1.7, Y, ledge, { rise: .2, deep: .3, hex: '#a89f8f' }); flight(k, 3.9, zf + 1.7, 1.6, ledge, G(3.9, zf + 4.4), { rise: .2, hex: '#a89f8f', cheek: '#928979' });

// Long stone stairs that climb past the hall to the main hall of the temple, between boulders and clipped shrubs.
const sx = 8.1, step = .62;
for (let i = 0; i < 27; i++) {
  const z = 9.4 - i * step, y = Math.max(G(sx - 1, z - step), G(sx, z - step / 2)) + .08, e = k.rng() * .16; k.box(sx - 1.25 - e, sx + 1.25 + e * .6, y - .9, y, z - step, z, k.v('#a0978a', .12), { skip: 'nb' });
  if (i % 3 === 0) for (const s of [-1, 1]) { const x = sx + s * 1.7, g = G(x, z), r = .28 + k.rng() * .14; k.at(x, z, k.rng() * 2).box(-r * 1.2, r * 1.2, g - .5, g + r * 1.3, -r, r, k.v('#8d8577', .14)); if (i % 6 === 0) shrub(k, x + s * .55, z - .7, G(x + s * .55, z - .7), .5, s > 0 ? '#4e6f3b' : '#5d7d42'); }
}

await finishSite(k.b, {
  id: 'anseong-seoknamsa-yeongsanjeon', name: '안성 석남사 영산전', en: 'Yeongsanjeon Hall of Seoknamsa Temple, Anseong', gu: '경기 안성시', enGu: 'Anseong, Gyeonggi', lat, lon, ry, town: false,
  footprint: [[-6.3, 6.2], [6, 6.2], [6.4, 9.6], [10.2, 9.6], [10.2, -7.6], [6.2, -7.6], [6, -4.7], [-6.3, -4.7]], coll: [[-4.9, 4.9, -3.3, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 5.6], [-5.9, 5.9, zf, zf + 1.7, ledge]],
  notes: `Documented: three bays by two, hip and gable roof, bracket sets on and between the columns whose tongues are short and droop slightly, a trait of early Joseon halls (${SOURCE('12|0008230000000|31')}); double eaves, low field stone base and rough column stones, round columns (https://encykorea.aks.ac.kr/Article/E0028375). The map has no outline for the hall. It stands on the official point, its front turned down the slope to the south-east, parallel to the mapped long building below. Bay widths of 2.4 to 2.6 m are estimates from the photographs. From the official photographs by eye: green lattice doors, white side walls, painted seated figures between the brackets, white pillar boards, long stone stairs that pass the hall on the way up. Estimated: heights, ledge and its wall, course of the stairs, stones and shrubs. The strokes on the boards are not the real letters.`,
});
