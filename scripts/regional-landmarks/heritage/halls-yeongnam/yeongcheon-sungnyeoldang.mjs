// Sungnyeoldang, Yeongcheon: house of a general, 1433, now his shrine. Five bays by three, a deep open floor between two rooms, beak shaped arms on the columns,
// and a gable roof over the three middle bays with a lean-to roof added over each end bay.
// Run: node scripts/regional-landmarks/heritage/halls-yeongnam/yeongcheon-sungnyeoldang.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit, wall } from '../../gangwon/wonju-hanok.mjs';
import { wingArm } from './parts-brackets.mjs';
import { BARE, hall, sum } from './parts-hall.mjs';
import { LATTICE, boards, doors, plaster, sideDoor } from './parts-doors.mjs';
import { nameBoard } from './parts-boards.mjs';
import { bush, slopeOf, steps, terrace } from './parts-yard.mjs';

const lat = 35.966408, lon = 128.928929, ry = .1841, G = slopeOf(lat, lon, ry);
const k = new Kit({ seed: 521 }), FLOOR = .75, DECK = .52;
const pal = { ...BARE, col: '#9a6a43', beam: '#a06f47', plate: '#8d613d', wall: '#ddd5c2', rafter: '#8f653f', tip: '#a98a62', soffit: '#d0c4a8', gable: '#7b6a58', cap: '#a4754c', arm: ['#a06f47'], side: ['#99693f'], block: '#a97a50', eave: '#6f4c33', barge: '#5b4231' };
const bx = [2.55, 2.88, 2.88, 2.88, 2.55], bz = [2.05, 2.8, 2.05], CLAY = '#e0d8c5', WOOD = '#94643d';

terrace(k, { x0: -8.3, x1: 8.3, z0: -4.8, z1: 4.8, top: FLOOR, foot: { s: -.95, e: -.95, w: -.2, n: .1 }, size: .62, hex: '#a1927a', cap: 0, ground: '#c3b699' });
for (const x of [-2.9, 2.9]) steps(k, x, 4.84, 1.5, FLOOR, -.85, { rise: .22, tread: .32 });

const clay = { tone: CLAY, low: CLAY, wood: WOOD }, small = { ...clay, lattice: 'grid', bars: '#6f4c33', dw: .75, dh: .8 }, back = boards({ panel: '#8d6440', wood: WOOD, board: .4, rails: [.35, .7] });
const h = hall(k.at(0, 0, 0, FLOOR), {
  bx, bz, colH: 2.95, r: .19, over: 1.6, overEnd: 1.55, rise: 2.95, kind: 'paljak', split: .56, bh: .42, pal, lift: .3, pitch: .4, rafters: .52, double: false, plateBeam: false, gableWall: '#c9b48d',
  walls: {
    s: bx.map(() => null), n: [plaster(clay), back, back, back, plaster(clay)],
    e: [null, sideDoor({ ...small, sill: 1.25 }), sideDoor({ ...small, dw: 1.1, dh: 1.9, sill: .45, lattice: null, panel: '#a2693a' })],
    w: [sideDoor({ ...small, dw: 1.1, dh: 1.9, sill: .45, lattice: null, panel: '#a2693a' }), sideDoor({ ...small, sill: 1.25 }), null],
  },
});
const f = k.at(0, 0, 0, FLOOR), zi = h.zs[2], [xa, xb] = [h.xs[1], h.xs[4]];
for (const [ang, at, d] of [[0, h.xs, h.Z], [Math.PI, h.xs, h.Z], [Math.PI / 2, h.zs, h.X], [-Math.PI / 2, h.zs, h.X]]) for (const x of at) wingArm(f.at(0, 0, ang), x, d, h.colH + .02, .58, { pal });

// Floor of boards with an apron and dark space below, ceiling open to the timbers.
for (let i = 0; i < 16; i++) { const a = -h.X + 2 * h.X * i / 16, c = a + h.X / 8; f.poly([[a, DECK, h.Z - .1], [c - .012, DECK, h.Z - .1], [c - .012, DECK, -h.Z], [a, DECK, -h.Z]], f.v('#a27a50', .08)); }
f.box(-h.X, h.X, DECK - .2, DECK + .01, h.Z - .2, h.Z + .02, '#a3734a', { skip: 'new' }); f.poly([[-h.X, 0, h.Z - .5], [h.X, 0, h.Z - .5], [h.X, DECK - .2, h.Z - .5], [-h.X, DECK - .2, h.Z - .5]], '#2b231c');
for (let i = 0; i < 12; i++) { const a = xa + (xb - xa) * (i + .5) / 12; for (const s of [-1, 1]) f.beam([a, h.plate + .3, s * h.Z], [a, h.plate + 1.5, 0], .13, .13, pal.rafter, { ends: '', top: false }); }
for (const s of [-1, 1]) { const P = [[xa, h.plate + .36, s * h.Z], [xb, h.plate + .36, s * h.Z], [xb, h.plate + 1.56, 0], [xa, h.plate + 1.56, 0]]; f.poly(s > 0 ? P : P.reverse(), '#cbbd9e'); }

for (const s of [-1, 1]) { const a = s > 0 ? xb : -h.X, c = s > 0 ? h.X : xa; f.poly([[a, h.plate + .3, -h.Z], [c, h.plate + .3, -h.Z], [c, h.plate + .3, h.Z], [a, h.plate + .3, h.Z]], '#8f7b60'); }
f.poly([[-h.X, DECK - .03, h.Z - .1], [h.X, DECK - .03, h.Z - .1], [h.X, DECK - .03, -h.Z], [-h.X, DECK - .03, -h.Z]], '#4b3728');

// Rooms behind the porch at both ends, inner columns, beams, and the boarded rear wall seen from the floor.
for (const x of h.xs) { f.cyl(x, zi, DECK, h.colH + .5, .18, .17, 8, pal.col); f.beam([x, h.colH + .3, -h.Z], [x, h.colH + .3, h.Z], .24, .34, pal.beam, { ends: '' }); }
f.beam([-h.X, h.colH - .05, zi], [h.X, h.colH - .05, zi], .18, .26, pal.beam, { ends: '' });
const room = sideDoor({ ...small, dw: 1.05, dh: 1.15, sill: .85 });
for (const s of [-1, 1]) {
  room(f.at(s * (h.X + xb) / 2, zi), 2.55, DECK, h.colH - .1);
  const g = f.at(s * xb, -(h.Z - zi) / 2 - .02, -s * Math.PI / 2); doors({ leaves: 4, lattice: 'grid', opt: { gap: .2 }, wood: WOOD, frame: WOOD, lintel: WOOD, paper: '#e4dcc6', foot: .22, jamb: .3, glow: s > 0 ? [1, 2] : [] })(g, h.Z + zi, DECK, h.colH);
}
for (let i = 1; i < 4; i++) back(f.at((h.xs[i] + h.xs[i + 1]) / 2, -h.Z + .06), 2.7, DECK, h.colH - .1);
nameBoard(f, '崇烈堂', { y: 3.0, z: h.Z + .13, size: .34, ground: '#e4dcc8', ink: '#2a2420', frame: '#4b3527', lean: .12 });

// Vent of crossed laths in each end gable, stone chimney stub and fire hole at the east end.
for (const s of [-1, 1]) { const g = f.at(0, 0, s * Math.PI / 2), x = h.EX - .56 * h.EZ - .4, y = h.eave + 1.38; LATTICE.bias(g.at(0, x), [-.95, .95, y, y + .5], '#4b3a2c', { gap: .16 }); }
k.box(8.05, 8.45, -1.4, FLOOR + .75, .9, 1.35, '#8f8674'); f.poly([[h.X + .1, .02, 1.05], [h.X + .1, .02, .6], [h.X + .1, .34, .6], [h.X + .1, .34, 1.05]], '#1a1512');

// Clay wall with a tiled top round the rear and the sides of the yard.
const P = [[11.6, 9.4], [11.9, 2], [11.4, -7.4], [2, -7.8], [-8, -7.8], [-12.2, -7.2], [-12.4, 1.5], [-12, 9.4]].map(([x, z]) => [x, z, G(x, z)]);
wall(k, P, { h: 1.75, seg: 3.2, body: '#b9a27c' });
bush(k, -10.6, 7.6, G(-10.6, 7.6) - .1, .9, { h: .9, hex: '#5f7f3b' }); bush(k, 10.2, 7.2, G(10.2, 7.2) - .1, .7, { hex: '#55752f', seed: 6 }); bush(k, 10.3, -5.4, G(10.3, -5.4) - .1, 1, { h: 1.1, hex: '#4c6b30', seed: 9 });

await finishSite(k.b, {
  id: 'yeongcheon-sungnyeoldang', name: '영천 숭렬당', en: 'Sungnyeoldang Hall, Yeongcheon', gu: '영천', enGu: 'Yeongcheon',
  lat, lon, ry, town: false, night: .9,
  footprint: [[-12.8, -8.3], [12.3, -8.3], [12.3, 9.8], [-12.8, 9.8]],
  coll: [[-8.3, 8.3, -4.8, 4.8, FLOOR], [-sum(bx) / 2, sum(bx) / 2, -3.45, zi, FLOOR + 6.3], ...P.slice(1).map(([x, z], i) => { const [a, c] = P[i]; return [Math.min(a, x) - .25, Math.max(a, x) + .25, Math.min(c, z) - .25, Math.max(c, z) + .25, 2]; })],
  notes: 'House of a general who fought under King Sejong, now his shrine, in Yeongcheon. Documented by the Korea Heritage Service open API (https://www.khs.go.kr, record 1123705210000): built in 1433, 5 by 3 bays with end bays about 30 cm narrower, a gable roof with a lean-to roof over each end bay, beak shaped arms on the columns and open rafters. The Encyclopedia of Korean Culture (E0032056) adds the base of rough stones, round columns, half bays before and behind the core, rooms in the end bays and unpainted timber. The official photographs show the open floor of three bays, the board with the name, the side with a door and small windows and a clay wall with a tiled top. Place and heading follow the mapped outline (17.5 by 10.5 m, eaves). Estimated: bay widths, heights, the rear wall, inner partitions, the course of the yard wall and the simplified strokes of the name board. The break between the main roof and the lean-to roofs is drawn as a hip and gable roof with a high gable.',
});
