// Daeungjeon of Ssanggyesa, Nonsan: five equal bays, each with two leaves of carved and painted flowers in six patterns.
// Run: node scripts/regional-landmarks/heritage/halls-jeonbuk/nonsan-ssanggyesa-daeungjeon.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit, C } from '../../gangwon/wonju-hanok.mjs';
import { slope, range, tones, finish } from './parts-site.mjs';
import { terrace, steps } from './parts-base.mjs';
import { doorBay, wallBay, leaf } from './parts-doors.mjs';
import { hall } from './parts-frame.mjs';
import { nameBoard } from './parts-boards.mjs';

const lat = 36.105507, lon = 127.20585, ry = -3.1293, G = slope(lat, lon, ry), k = new Kit({ seed: 1739, rough: .88 });
tones({ soffit: '#4f7468', red: '#86402e', green: '#3a6a5b', greenHi: '#9dbba0', teal: '#3f6b72', ochre: '#cc7a3c' });
const w = 3.85, bx = [w, w, w, w, w], bz = [2.7, 3.4, 2.7], X = w * 2.5, Z = 4.4, base = 1.15, zb = Z + 1.9, zf = zb + 3.6;
// The survey of the ground is coarser than the levelled yard: the rear stands up to half a metre in the slope, and a strip of yard on a lower wall takes the fall in front.
const y = range(G, -X, X, -Z, Z).hi - .5, T = y - base;
terrace(k, { x0: -X - 2.4, x1: X + 2.4, z0: -Z - 1.8, z1: zf, top: T, G, opt: { size: 1.3 }, floor: '#b7ac96' });
terrace(k, { x0: -X - 1.9, x1: X + 1.9, z0: -Z - 1.7, z1: zb, top: y, G: (x, z) => Math.max(T, G(x, z)), opt: { size: .95, deep: 1 }, floor: '#a8a08e' });

// six flower patterns in turn: petals, and whether the rows alternate
const FLOWERS = [
  [['#c9674f', '#d8c7a0'], true], [['#5f8d78'], false], [['#d9b765', '#b8583f'], true],
  [['#c98a7a'], false], [['#8fae86', '#d6c39a'], true], [['#b9563f', '#6d8f8c'], true],
];
const frame = '#8d4a33', flowers = n => (f, W, a, b) => {
  doorBay(f, W, a, b, { leaves: 0, open: 2.6, sill: .3, jamb: .2, wood: C.red, plaster: '#7a3b2b' });
  const j = W / 2 - .2; [0, 1].forEach(i => { const [petals, mixed] = FLOWERS[(n + i * 3) % 6]; leaf(f, -j + i * j, i * j, a + .3, a + 2.9, { pattern: 'flower', pitch: .27, petals, mixed, frame, bar: '', heart: null, paper: '#5f3a2c', foot: .46, panel: '#c98a5a', f: .09 }); });
};
const planks = n => (f, W, a, b) => { // plank doors fill the end walls, as in the photograph of the gable side
  wallBay(f, W, a, b, { panel: '#b4553d', rails: [.86], posts: 0 });
  const L = W / n; for (let i = 0; i < n; i++) leaf(f.at(0, .03), -W / 2 + i * L + .03, -W / 2 + (i + 1) * L - .03, a + .22, a + (b - a) * .84, { pattern: 'board', frame: '#b4654b', relief: false });
};
const back = (f, W, a, b) => wallBay(f, W, a, b, { panel: '#c9a27a', rails: [.5], posts: 1 });
const h = hall(k, {
  bx, bz, y, H: 3.75, r: .29, over: 2.75, rise: 4.9, band: ['#5e8f8a', '#d3cdb6'], paint: ['#d8d0b8', C.teal, C.ochre, C.red], ends: '#d8b47a', between: [[1, 1, 1, 1, 1], [1, 1, 1]], purlin: '#a34f33', beam: '#3f7364',
  sets: { all: { n: 4, step: .27, th: .215, wood: '#7f4a35', tip: '#df7a37', arms: '#4d5f4c', arms2: '#3c5e5c', edge: '#c9a878', blocks: null, cap: '#4c6a58', short: .34, long: .54 }, front: { top: 'dragon', horn: '#a8452f' }, side: { rich: false } },
  panel: { back: '#4b2a20', field: '#9b4630', tie: '#a5512f' },
  walls: { s: [0, 1, 2, 3, 4].map(flowers), n: [back, back, back, back, back], e: [planks(2), planks(3), planks(2)], w: [planks(2), planks(3), planks(2)] },
  roofOpt: { gable: '#8a3b30', rafterCol: '#447a69', tip: '#dfae5e', rafters: .85, rows: 3, split: .5, lift: .85 },
});
nameBoard(k, '大雄殿', { y: h.yb + .06, z: h.Z + 1.15, h: .72, lean: .3, field: '#26221e', rim: '#7a4632' });

const flights = [-w * 1.6, 0, w * 1.6].map((x, i) => steps(k, { x, z: zb, w: i === 1 ? 2.6 : 1.8, y1: y, y0: T, G, rise: .23, rough: i === 1 }));
flights.push(steps(k, { z: zf, w: 3, y1: T, G, rise: .23 }));
await finish(k, {
  id: 'nonsan-ssanggyesa-daeungjeon', name: '논산 쌍계사 대웅전', en: 'Daeungjeon Hall of Ssanggyesa Temple, Nonsan', gu: '논산', enGu: 'Nonsan', lat, lon, ry, code: '12|0004080000000|34',
  footprint: rect(-X - 2.9, X + 2.9, -Z - 2.9, zf + 1.6), coll: [[-X - 2.4, X + 2.4, -Z - 1.8, zf, T], [-X - 1.9, X + 1.9, -Z - 1.7, zb, y], [-X, X, -Z, Z, y + 5.2], ...flights],
  notes: 'Documented: five by three bays, hip and gable roof, bracket sets on and between the posts, five equal front bays of two leaves each with carved and painted flowers in six patterns (lotus, peony and others), rebuilt about 1739. Base of field stones, double eaves, four outer bracket steps (https://encykorea.aks.ac.kr/Article/E0034081). Place, heading and the 25 x 14.5 m roof follow the mapped outline; the front faces north, towards the pavilion on the same axis and the falling ground. From the photographs: orange tongues on the brackets, red plank doors in the end walls, red boarded gable, steps in the field stone base. Estimated: heights, bay depths, number of steps and their places, simplified flowers, the lower wall that carries the strip of yard, name board and its strokes.',
});
