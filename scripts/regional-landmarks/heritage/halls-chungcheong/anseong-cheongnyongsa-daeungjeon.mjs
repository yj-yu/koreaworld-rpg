// Daeungjeon of Cheongnyongsa in Anseong: a hip and gable hall whose side and rear columns are whole crooked tree trunks.
// Run: node scripts/regional-landmarks/heritage/halls-chungcheong/anseong-cheongnyongsa-daeungjeon.mjs
import { addStoneLantern } from '../../../lib/heritage-park-kit.mjs';
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { signboard, pillarBoard } from './parts-doors.mjs';
import { DANCHEONG, timberHall } from './parts-hall.mjs';
import { STONES, SOURCE, groundOf, terrace, block, flight, bannerPosts, pagoda, shrub } from './parts-yard.mjs';

const { sin, cos, PI } = Math;
const lat = 36.913528, lon = 127.289071, ry = -1.3131, G = groundOf(lat, lon, ry), k = new Kit({ seed: 31 });
const Y = 2, p = { ...DANCHEONG, column: '#7b4030', beam: '#6f3427', plaster: '#bf9d5a', transom: '#8a4a34', door: '#5b6f7e', lattice: '#34506b', paper: '#8e9fae', panel: '#6b4a3a', motif: '#c0855a', gable: '#5f2320', bud: '#c9705e' };

// Each trunk leans and swings in its own way, thick at the root. The front row is nearly straight.
const grown = (x, z, t) => {
  const s = x * 1.7 + z * 2.9, a = z > 4 ? .035 : .27, sway = sin(t * PI) * a, twist = sin(t * PI * 2 + s) * a * .55;
  return [sway * sin(s) + twist, sway * cos(s * 1.3) + twist * .6, z > 4 ? 1.04 - .1 * t : 1.3 - .5 * t + .13 * sin(t * 9 + s)];
};
const door = { t: 'door', leaves: 4, lattice: 'grid', step: .2, foot: .26 }, wall = { t: 'wall', rails: [.34, .74] }, side = [{ ...door, leaves: 2, lit: [0] }, wall, { ...wall, posts: [0] }, wall];
const hall = timberHall(k.at(0, 0, 0, Y), {
  bx: [3.9, 4.2, 3.9], bz: [2.15, 2.15, 2.15, 2.15], colH: 3.05, kind: 'paljak', over: [2.7, 2.75], rise: 4.1, r: .25, p, bend: grown, props: true, split: .46, lift: .7, pitch: .55, rafters: .65,
  set: { steps: 3, out: .27, h: .27, tongues: ['up', 'bud', 'bud', 'blunt'] }, between: { s: [2, 2, 2], n: [2, 2, 2], e: [1, 1, 1, 1], w: [1, 1, 1, 1] },
  faces: { s: [door, { ...door, lit: [1, 2] }, door], n: [wall, { ...door, foot: .4 }, wall], w: side, e: [...side].reverse() },
});
const f = k.at(0, 0, 0, Y);
signboard(f, hall.y1 + .16, hall.Z + 1.2, 2.9, 1.05, { bg: '#2c2622', ink: '#ece8dc', rim: '#5a2d25' });
for (const x of [-6, -2.1, 2.1, 6]) pillarBoard(f, x, .5, 2.55, hall.Z + .33, { n: 6 });

// Tawny field stone terrace with a lower step in front. The flights stand at both ends, none in the middle.
const w = 9.3, zf = 7.3;
terrace(k, block(w, zf, -7.6), Y, G, { tone: STONES.warm, w: 1.05, h: .46, floorHex: '#b0a48c', skip: [2] });
terrace(k, block(6.4, zf + 1.1, zf - .1), Y - 1.35, G, { tone: STONES.warm, w: .9, h: .4, skip: [2] });
for (const s of [-1, 1]) flight(k, s * 7.9, zf, 2.4, Y, G(s * 7.9, zf + 3.6) + .1, { rise: .22, tread: .34, hex: '#b9b5aa', cheek: '#a8a398' });
for (let i = 0; i < 9; i++) shrub(k, -5.4 + i * 1.35, zf + .55, Y - 1.35, .3 + k.rng() * .08);
const yard = z => G(0, z) + .02;
pagoda(k, 0, 11.6, yard(11.6), [[.33, .5, .55], [.27, .19, .47], [.22, .16, .4]], { base: [[.8, .14], [.42, .42], [.55, .12]], finial: .28 });
for (const s of [-1, 1]) { bannerPosts(k, s * 3.1, 10.4, yard(10.4), { h: 1.35, turn: PI / 2 }); addStoneLantern(k.b, { x: s * 9.9, z: 10.6, y: G(s * 9.9, 10.6), scale: .72 }); }

await finishSite(k.b, {
  id: 'anseong-cheongnyongsa-daeungjeon', name: '안성 청룡사 대웅전', en: 'Daeungjeon Hall of Cheongnyongsa Temple, Anseong', gu: '경기 안성시', enGu: 'Anseong, Gyeonggi', lat, lon, ry, town: false,
  footprint: block(10.6, 12.6, -7.9), coll: [[-w, w, -7.6, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 7], [-.8, .8, 10.8, 12.4, 1]],
  notes: `Documented: three bays by four, hip and gable roof, bracket sets on and between the columns with carved lotus flowers and buds on the tongues, columns of unworked trunks (${SOURCE('12|0008240000000|31')}); three steps of brackets, double eaves, field stone base (https://encykorea.aks.ac.kr/Article/E0056417). A three storey pagoda of 2.38 m stands in front. Place, heading and the 18 x 14.5 m roof follow the mapped outline; the ground falls to the west, which is taken as the front. From the official photographs by eye: blue lattice doors, yellow side walls, corner props under the hips, tawny stone terrace with flights at both ends. Estimated: bay widths, heights, the bend of every single trunk, bracket carving, yard. The board carries strokes, not the real letters.`,
});
