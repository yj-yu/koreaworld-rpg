// Geungnakjeon of Baekheungam, a hermitage of Eunhaesa in Yeongcheon: hip and gable hall of 1643 in weathered timber with three steps of brackets,
// slender props under the hips, and the narrow yard before it between the fronts of two plain wings.
// Run: node scripts/regional-landmarks/heritage/halls-yeongnam/yeongcheon-baekheungam-geungnakjeon.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { BARE, hall } from './parts-hall.mjs';
import { LATTICE, boards, disc, doors, plaster, sideDoor } from './parts-doors.mjs';
import { nameBoard } from './parts-boards.mjs';
import { bush, notice, steps, terrace } from './parts-yard.mjs';
import { wing } from './parts-wing.mjs';

const k = new Kit({ seed: 790 }), FLOOR = .25, YARD = -1.1, END = 13.4;
const pal = { ...BARE, col: '#6b4a34', beam: '#74523a', plate: '#66472f', wall: '#6a5239', rafter: '#80583a', tip: '#a47e58', cap: '#7a573b', arm: ['#7a573c', '#6b4b33'], side: ['#735137', '#62452f'], block: '#84603f', gable: '#5a4030' };

terrace(k, { x0: -7, x1: 7, z0: -5.8, z1: 5.7, top: FLOOR, foot: { s: YARD, e: -1.6, w: -2.4 }, size: .72, hex: '#a08b6c', capHex: '#aaa08c' });
terrace(k, { x0: -9.6, x1: 9.6, z0: 5, z1: END, top: YARD, foot: { s: -5.6, e: -4.2, w: -5.4 }, size: 1.3, hex: '#988c76', cap: .2, slab: 1.7, ground: '#b7a37c' });
steps(k, 0, 5.78, 2.3, FLOOR, YARD, { rise: .19, tread: .32, color: '#98938a', cheek: true });

// Small rosettes in a square net: the pale spots of the front lattices.
const net = (f, r, c) => {
  const [x0, x1, y0, y1] = r, n = 2, m = 5, w = (x1 - x0) / n, h = (y1 - y0) / m;
  for (let i = 0; i <= n; i++) f.box(Math.max(x0, x0 + w * i - .035), Math.min(x1, x0 + w * i + .035), y0, y1, .02, .04, c, { skip: 'ntbew' });
  for (let j = 0; j <= m; j++) f.box(x0, x1, Math.max(y0, y0 + h * j - .06), Math.min(y1, y0 + h * j + .06), .02, .046, c, { skip: 'ntbew' });
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) disc(f, x0 + w * (i + .5), y0 + h * (j + .5), .035, .05, c, 4);
};
const old = { wood: '#7b583d', bars: '#6a4a33', frame: '#6a4831', lintel: '#6a4831', panel: '#7d5a3e', paper: '#d8cfb8', foot: .4, jamb: .2, head: .24 };
const h = hall(k.at(0, 0, 0, FLOOR), {
  bx: [3.05, 3.6, 3.05], bz: [2.5, 2.9, 2.5], colH: 3.35, r: .25, over: 2.15, rise: 3.4, kind: 'paljak', split: .5, bh: 1.35, pal, lift: .62, pitch: .5, rafters: .7, sideLod: 2,
  set: { tiers: 3, step: .3, tongue: 'up', half: .4 }, sets: { s: [2, 2, 2], n: [1, 1, 1], e: [1, 1, 1], w: [1, 1, 1] },
  walls: {
    s: [doors({ ...old, leaves: 3, lattice: net, open: [0] }), doors({ ...old, leaves: 4, lattice: (f, r, c, i) => (i % 3 ? LATTICE.grid(f, r, c, { gap: .115 }) : net(f, r, c)), glow: [1, 2] }), doors({ ...old, leaves: 3, lattice: net })],
    e: [sideDoor({ tone: '#cbbb98', wood: '#6a4831' }), plaster({ tone: '#cbbb98' }), plaster({ tone: '#cbbb98' })],
    w: [plaster({ tone: '#cbbb98' }), plaster({ tone: '#cbbb98' }), sideDoor({ tone: '#cbbb98', wood: '#6a4831' })],
    n: [0, 1, 2].map(() => boards({ board: .6 })),
  },
});
nameBoard(k.at(0, 0, 0, FLOOR), '極樂殿', { y: 3.75, z: h.Z + 1.12, size: .42, ink: '#d8cba6', frame: '#5d4330' });
// Slender eight sided props carry the hips at the front corners.
for (const s of [-1, 1]) { const x = s * (h.EX - .95), z = h.EZ - .95; k.cyl(x, z, FLOOR - .1, FLOOR + .3, .24, .2, 6, '#a59d8d', { cap: true }); k.cyl(x, z, FLOOR + .3, FLOOR + h.eave + .1, .1, .085, 8, '#8a6a4c'); }

// The two wings that frame the yard, only their first three bays; they turn their porches to each other.
const grey = { ...pal, col: '#7a5c43', beam: '#74553d', gable: '#5b4433' }, brown = boards({ board: .42, panel: '#8a5a36', wood: '#6b4a33' }), paper = doors({ leaves: 2, lattice: 'grid', opt: { gap: .2 }, wood: '#6b4a33', foot: .3, jamb: .12, paper: '#d9d0b8', frame: '#6b4a33', lintel: '#6b4a33' });
for (const s of [-1, 1]) {
  k.box(s > 0 ? 5.7 : -9.5, s > 0 ? 9.5 : -5.7, YARD - .1, YARD + .28, 6.3, END - .1, '#a59c89', { amt: .03 });
  wing(k.at(s * 7.65, 9.9, -s * Math.PI / 2, YARD + .28), { bx: [2.1, 2.1, 2.1], pal: grey, porch: 1.1, room: 2.1, rooms: s > 0 ? [brown, paper, brown] : [paper, brown, brown], floor: .5 });
}
bush(k, 2.5, 6.6, YARD, .75, { h: .75, hex: '#6f8a34' }); bush(k, -3.4, 6.4, YARD, .6, { hex: '#5b7a35', seed: 7 }); bush(k, 3.9, 6.3, YARD, .5, { hex: '#4f6d30', seed: 5 });
notice(k, -2.2, 6.9, YARD, { w: 1, wood: '#3b3a38' });

await finishSite(k.b, {
  id: 'yeongcheon-baekheungam-geungnakjeon', name: '영천 은해사 백흥암 극락전', en: 'Geungnakjeon Hall of Baekheungam Hermitage, Eunhaesa Temple, Yeongcheon', gu: '영천', enGu: 'Yeongcheon',
  lat: 35.99662, lon: 128.76773, ry: -.2, town: false, night: .7,
  footprint: [[-9.8, -6.2], [9.8, -6.2], [9.8, END + .2], [-9.8, END + .2]],
  coll: [[-9.6, 9.6, 5.7, END, YARD], [-7, 7, -5.8, 5.7, FLOOR], [-5.1, 5.1, -4.2, 4.2, FLOOR + 8.4], [-9.4, -6, 6.6, 13.2, YARD + 4.4], [6, 9.4, 6.6, 13.2, YARD + 4.4]],
  notes: 'Geungnakjeon of the hermitage Baekheungam near Eunhaesa in Yeongcheon. Documented by the Korea Heritage Service open API (https://www.khs.go.kr, record 1123707900000): built in 1643 and repaired several times, 3 by 3 bays, hip and gable roof, multi-cluster brackets. The Encyclopedia of Korean Culture (E0042920) gives three steps of brackets, two sets between the columns at the front and one at the sides, and round columns on natural stones. The official photographs show weathered timber, pale lattice doors, a stone base with central steps, a prop under the hip and a narrow yard between two wings with porches. The map has no outline of this hall: the place is the official point and the heading is estimated from the fall of the ground and the neighbouring mapped buildings. Also estimated: bay widths, heights, side and rear walls, the levels and the wall that holds the yard, and the wings, of which only three shortened bays each are shown.',
});
