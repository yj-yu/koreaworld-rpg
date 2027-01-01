// Daeungjeon of Yulgoksa, Sancheong: hip and gable hall of 1679 with three steps of round cut bracket arms all round and turquoise star lattice doors,
// above a terrace of squared stones on a steep slope, with a small stone pagoda in the yard.
// Run: node scripts/regional-landmarks/heritage/halls-yeongnam/sancheong-yulgoksa-daeungjeon.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { PAINTED, hall } from './parts-hall.mjs';
import { disc, doors, plaster, sideDoor } from './parts-doors.mjs';
import { nameBoard, verse } from './parts-boards.mjs';
import { bush, notice, steps, terrace } from './parts-yard.mjs';

const k = new Kit({ seed: 374 }), FLOOR = .5, YARD = -1;
const pal = { ...PAINTED, col: '#a03a2c', beam: '#5fae9a', plate: '#3f9480', wall: '#2c5a4c', arm: ['#2f8068', '#3d9a7e'], side: ['#58ab90', '#37866e'], block: '#7cc0a8', end: '#d9cf9a', eave: '#4c8a74', gable: '#862a26', soffit: '#8a7a52', rafter: '#8a4030', bands: ['#e0a24a', '#dfe3d4', '#d9744a'] };

terrace(k, { x0: -7.6, x1: 7.6, z0: -6.2, z1: 5.9, top: FLOOR, foot: { s: YARD, e: -1.6, w: -1.8 }, size: .85, cap: .22, slab: 1.4 });
terrace(k, { x0: -10, x1: 9, z0: 5, z1: 12, top: YARD, foot: { s: -4.3, e: -3.4, w: -4 }, size: 1.05, cap: 0, ground: '#c0ab84' });
steps(k, 0, 5.98, 2.7, FLOOR, YARD, { rise: .2, tread: .31, cheek: true });

// Turquoise leaves: star lattice, white cloud shapes on the foot panel.
const cloud = (f, x0, x1, y0, y1) => { const x = (x0 + x1) / 2, y = (y0 + y1) / 2, r = (x1 - x0) * .4; for (const v of [.24, -.24]) disc(f, x, y + v * (y1 - y0), r, .04, '#cfe6df', 8, (y1 - y0) * .15); };
const teal = { lattice: 'star', opt: { gap: .135, w: .034 }, wood: '#2a9d90', bars: '#239083', paper: '#cfe0d2', panel: '#2a9d90', frame: '#b5342c', lintel: '#b5342c', jamb: .2, head: .28, foot: .26, tile: cloud };
const side = { tone: '#d99a4e', low: '#d99a4e', wood: '#a23a2e' };
const h = hall(k.at(0, 0, 0, FLOOR), {
  bx: [3.6, 4.1, 3.6], bz: [2.7, 3, 2.7], colH: 3.2, r: .24, over: 2.05, rise: 3.45, kind: 'paljak', split: .5, bh: 1.3, pal, lift: .62, pitch: .5, rafters: .68,
  set: { tiers: 3, step: .3, tongue: 'round' }, sets: { s: [1, 2, 1], n: [1, 2, 1], e: [1, 1, 1], w: [1, 1, 1] },
  walls: {
    s: [doors({ ...teal, leaves: 3 }), doors({ ...teal, leaves: 4, glow: [1, 2] }), doors({ ...teal, leaves: 3 })],
    e: [sideDoor({ ...side, lattice: 'star', bars: '#239083', paper: '#cfe0d2', dw: 1.1, dh: 2.1 }), plaster({ ...side, posts: [], rails: [] }), plaster({ ...side, posts: [], rails: [] })],
    w: [plaster({ ...side, posts: [], rails: [] }), plaster({ ...side, posts: [], rails: [] }), sideDoor({ ...side, lattice: 'star', bars: '#239083', paper: '#cfe0d2', dw: 1.1, dh: 2.1 })],
    n: [plaster(side), plaster(side), plaster(side)],
  },
});
const f = k.at(0, 0, 0, FLOOR);
nameBoard(f, '大雄殿', { y: 3.62, z: h.Z + 1.08, size: .48, ground: '#23302c', ink: '#eeeae0', frame: '#3f8a78' });
for (const x of h.xs) verse(f, x, h.Z + .33, .7, 2.6, { ground: '#efece4', ink: '#2b5b52' });

// Small pagoda at the left of the yard: worn roof stones over low bodies.
{ const g = k.at(-7.2, 9.6, 0, YARD), c = '#8f897b'; g.box(-.75, .75, -.5, .25, -.75, .75, c); g.box(-.5, .5, .25, .75, -.5, .5, c); g.box(-.62, .62, .75, .9, -.62, .62, c, { skip: '' });
  for (let i = 0; i < 5; i++) { const y = .9 + i * .5, r = .36 - i * .045; g.box(-r, r, y, y + .26, -r, r, c); g.cyl(0, 0, y + .26, y + .34, r * 1.6, r * 2.25, 4, c, { low: .6 }); g.cyl(0, 0, y + .34, y + .5, r * 2.25, r * 1.2, 4, c); }
  g.cyl(0, 0, 3.4, 3.75, .13, .06, 6, c, { cap: true }); }
bush(k, 4.6, 7.2, YARD, 1.35, { h: 1.05, hex: '#4c6130', sub: 1 }); bush(k, -4.3, 7, YARD, .6, { hex: '#5a6a36' }); bush(k, 7.6, 8.2, YARD, .8, { hex: '#4c6130', seed: 8 });
notice(k, -5.6, 10.6, YARD, { w: .9 });

await finishSite(k.b, {
  id: 'sancheong-yulgoksa-daeungjeon', name: '산청 율곡사 대웅전', en: 'Daeungjeon Hall of Yulgoksa Temple, Sancheong', gu: '산청', enGu: 'Sancheong',
  lat: 35.416412, lon: 127.966614, ry: 1.129, town: false, night: .7,
  footprint: [[-10.2, -6.8], [9.2, -6.8], [9.2, 12.2], [-10.2, 12.2]],
  coll: [[-10, 9, 5.9, 12, YARD], [-7.6, 7.6, -6.2, 5.9, FLOOR], [-5.9, 5.9, -4.45, 4.45, FLOOR + 8.4], [-8, -6.4, 8.8, 10.4, YARD + 3.6]],
  notes: 'Main hall of Yulgoksa in Sancheong. Documented by the Korea Heritage Service open API (https://www.khs.go.kr, record 1123803740000): 3 by 3 bays, hip and gable roof, multi-cluster brackets, patterned front lattices, rebuilt in 1679. The Encyclopedia of Korean Culture (E0042733) describes brackets with three steps on all four sides whose arms are cut round without tongues. The official photographs show turquoise doors in red frames, ochre side walls, the platform of squared stones with a flight of steps and a small stone pagoda. Place and heading follow the mapped outline (16.5 by 12.5 m, eaves). Estimated: bay widths, heights, the sets between the columns of the sides, the rear wall, the yard level, which follows the elevation data, and the simplified strokes of the name board.',
});
