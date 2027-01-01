// Daeungjeon of Daebisa, Cheongdo: gable hall of the 16th century in bare timber, drooping bracket tongues and deep red gable boards over two low stone terraces.
// Run: node scripts/regional-landmarks/heritage/halls-yeongnam/cheongdo-daebisa-daeungjeon.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { BARE, hall } from './parts-hall.mjs';
import { doors, plaster, sideDoor } from './parts-doors.mjs';
import { nameBoard, verse } from './parts-boards.mjs';
import { bush, lantern, steps, terrace } from './parts-yard.mjs';

const k = new Kit({ seed: 834 }), pal = { ...BARE, col: '#8a6444', beam: '#96704a', wall: '#8a5b46', gable: '#7d2f2a', barge: '#5e2420' };
const front = { lattice: 'bias', opt: { gap: .12 }, wood: '#87633f', frame: '#94704b', bars: '#6d4e33', paper: '#a99676', foot: .3 };
const red = '#a2564c', FLOOR = .4, BED = -.25, YARD = -1.35;

terrace(k, { x0: -7.2, x1: 7.2, z0: -6, z1: 5.6, top: FLOOR, foot: { s: BED, e: BED - .4, w: BED - .4 }, size: .7 });
terrace(k, { x0: -8.6, x1: 8.6, z0: 4, z1: 8.4, top: BED, foot: { s: YARD - .1, e: -2, w: -2.2 }, size: .62, cap: 0, ground: '#7f8a55' });
terrace(k, { x0: -9.4, x1: 9.4, z0: 8, z1: 12.4, top: YARD, foot: { s: -3.1, e: -3, w: -3.2 }, size: .8, cap: 0 });
steps(k, 0, 5.66, 2.6, FLOOR, BED, { tread: .32 });
steps(k, 0, 8.42, 2.2, BED, YARD);

const h = hall(k.at(0, 0, 0, FLOOR), {
  bx: [3.1, 3.7, 3.1], bz: [2.5, 2.9, 2.5], colH: 3.25, r: .25, over: 2.1, overEnd: 1.7, rise: 3.7, kind: 'matbae', bh: 1.1, pal, lift: .3, gableWall: '#cdbfa3',
  set: { tiers: 2, step: .36, tongue: 'down' }, sets: { s: [2, 2, 2], n: [2, 2, 2] },
  walls: {
    s: [doors({ ...front, leaves: 3 }), doors({ ...front, leaves: 4 }), doors({ ...front, leaves: 3 })],
    e: [sideDoor({ dw: 1, dh: 2, low: red, tone: '#ddd5c2' }), plaster({ low: red, tone: '#ddd5c2' }), plaster({ low: red, tone: red })],
    w: [plaster({ low: red, tone: red }), plaster({ low: red, tone: '#ddd5c2' }), sideDoor({ dw: 1, dh: 2, low: red, tone: '#ddd5c2' })],
    n: [plaster({ tone: '#ddd5c2' }), sideDoor({ dw: 1.4, tone: '#ddd5c2' }), plaster({ tone: '#ddd5c2' })],
  },
});
const f = k.at(0, 0, 0, FLOOR);
nameBoard(f, '大雄殿', { y: 3.72, z: h.Z + .95, size: .46, ink: '#d9c27a' });
for (const x of h.xs) verse(f, x, h.Z + .33, .95, 2.75);
for (const x of [-5.6, 5.6]) lantern(k, x, 10.8, YARD, 1.05);
[[-7.4, 7.2, .5], [-5.4, 7.4, .42], [-3.2, 7.1, .55], [2.9, 7.3, .45], [4.8, 7, .6], [7.2, 7.4, .5]].forEach(([x, z, r], i) => bush(k, x, z, BED, r, { seed: i + 2, sub: i % 2 }));

await finishSite(k.b, {
  id: 'cheongdo-daebisa-daeungjeon', name: '청도 대비사 대웅전', en: 'Daeungjeon Hall of Daebisa Temple, Cheongdo', gu: '청도', enGu: 'Cheongdo',
  lat: 35.656318, lon: 128.93608, ry: 1.755, town: false, night: .7,
  footprint: [[-9.5, -6.8], [9.5, -6.8], [9.5, 12.6], [-9.5, 12.6]],
  coll: [[-9.4, 9.4, 8, 12.4, YARD], [-8.6, 8.6, 4, 8.4, BED], [-7.2, 7.2, -6, 5.6, FLOOR], [-4.95, 4.95, -3.95, 3.95, FLOOR + 8]],
  notes: 'Main hall of Daebisa in Cheongdo. Documented by the Korea Heritage Service open API (https://www.khs.go.kr, record 1123708340000): 3 by 3 bays, gable roof, thought to date from the 16th century. The Encyclopedia of Korean Culture (E0014449) describes multi-cluster brackets with two steps outwards and tongues that droop slightly. The official photographs show bare timber, lattice doors with diagonal bars, white verse boards, dark red gable boards and low rough stone terraces with two lanterns. Place and heading follow the mapped outline (13 by 12.5 m, eaves). Estimated: bay widths, heights, the count of door leaves at the sides, the rear wall, the terrace levels, which follow the elevation data, and the simplified strokes of the name board.',
});
