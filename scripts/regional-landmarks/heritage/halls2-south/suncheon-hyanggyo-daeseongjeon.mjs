// Daeseongjeon of Suncheon Hyanggyo: the shrine of a county school, five bays with an open porch of thick red columns under broad gable eaves.
// Run: node scripts/regional-landmarks/heritage/halls2-south/suncheon-hyanggyo-daeseongjeon.mjs
import { quad } from '../halls-chungcheong/parts-doors.mjs';
import { DANCHEONG, timberHall, trunk } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, terrace, block, flight } from '../halls-chungcheong/parts-yard.mjs';
import { path } from '../halls-south/parts-yard.mjs';
import { nameBoard } from './parts-names.mjs';
import { eaveBoards, eaveTiles, ridgeEnds } from './parts-roof.mjs';
import { open, close } from './parts-site.mjs';
import { fill } from './parts-walls.mjs';

const at = { lat: 34.954354, lon: 127.479097, ry: 1.5585, seed: 2101 }, { k, G, up } = open(at);
const Y = 1.25, f = up(Y), bx = [2.75, 2.85, 3, 2.85, 2.75], D = [2.7, 2.7, 1.85];
const RED = '#8d3a2c', SAGE = '#8f9c6c', WHITE = '#e8e2d2';
const p = { ...DANCHEONG, column: RED, beam: '#80342a', plaster: WHITE, lintel: SAGE, bands: ['#c98a5c', '#e2d3ae', '#a8483a'], tongue: ['#8c9468', '#a39a6c', '#7f8a5f'], arms: ['#a59c70', '#8a9266', '#b08a5e'], lip: '#d9b98a', under: '#7d5a40', block: '#b5885a', infill: WHITE, rafter: '#7f8f63', tip: '#c99a6e', barge: '#8c2f22', gable: '#a33426', gableWall: WHITE, soffit: '#cfc3a4', stone: '#b3aa98' };
const wall = { t: 'wall', rails: [.34, .74], posts: [0] }, hole = { t: 'open' };
const hall = timberHall(f, {
  bx, bz: D, colH: 3.1, over: [1.75, 2.35], rise: 3.6, r: .27, p, lift: .42, rafters: .5, pitch: .46,
  set: { steps: 2, out: .33, h: .3, tongues: ['up', 'up', 'blunt'], half: .5 }, between: { s: [0, 0, 0, 0, 0], n: [0, 0, 0, 0, 0] },
  faces: { s: [hole, hole, hole, hole, hole], n: [wall, wall, wall, wall, wall], e: [hole, wall, wall], w: [wall, wall, hole] },
});
eaveTiles(f, hall, { sides: 'sn', pitch: .46, hex: '#a9a79f' }); ridgeEnds(f, hall, { size: .55 }); eaveBoards(f, hall, p.gable);

// The wall behind the porch: green lattice doors with boards below, the last bay standing open, white plaster over the doors.
const inner = f.at(0, hall.Z - D[2]), xs = bx.reduce((a, v) => [...a, a.at(-1) + v], [-hall.X]), top = 3.1, green = { n: 2, kind: 'grid', leaf: '#7f9270', paper: '#b9bd9a', wood: '#94362a', fill: '#94362a', side: .32, sill: .22, top: .84, foot: .42, over: WHITE };
xs.forEach((x, i) => {
  if (i && i < 5) trunk(inner, [[x, 0, 0, .27], [x, top, 0, .25]], RED, 8); else inner.box(x - .1, x + .1, 0, 3.6, -.2, .2, RED, { skip: 'b' });
  if (i === 5) return;
  const w = bx[i] - .42, b = inner.at(x + bx[i] / 2, 0);
  if (i === 4) {
    quad(b, -w / 2, w / 2, .1, 2.5, -.12, '#1d1a17'); quad(b, -.35, .35, .8, 1.35, -.1, '#7e5a2c', 2); quad(b, -w / 2, w / 2, 2.5, top + .6, 0, WHITE);
    b.box(-w / 2, w / 2, 2.44, 2.6, 0, .1, '#94362a', { skip: 'new' });
    for (const s of [-1, 1]) { const leaf = b.at(s * w / 2, .06, s < 0 ? -1.75 : 1.75); fill({ t: 'wall', fill: '#8a9a76', wood: '#7f9270', rails: [.42, .97] }).draw(leaf.at(s * -.5, 0), 1, .15, 2.45); }
  } else { fill({ t: 'door', ...green, lit: i === 2 }).draw(b, w, .02, top); quad(b, -w / 2, w / 2, top - .02, top + .6, 0, WHITE); }
  b.box(-w / 2 - .1, w / 2 + .1, top - .1, top + .08, -.02, .12, SAGE, { skip: 'n' });
});
// Porch beams from the front columns to the wall, and small carved struts on the lintel in every bay.
for (const [i, x] of xs.entries()) {
  f.beam([x, 2.86, hall.Z], [x, 2.86, hall.Z - D[2]], .2, .32, '#8a9468', { ends: '' });
  if (i === 5) break;
  const g = f.at(x + bx[i] / 2, hall.Z), y = hall.y1;
  g.poly([[-.12, y, .05], [.12, y, .05], [.36, y + .36, .05], [.2, y + .46, .05], [0, y + .36, .05], [-.2, y + .46, .05], [-.36, y + .36, .05]], '#a89d6b');
  g.poly([[-.07, y + .06, .07], [.07, y + .06, .07], [.17, y + .32, .07], [0, y + .27, .07], [-.17, y + .32, .07]], '#b8563f'); g.box(-.24, .24, y + .46, y + .6, -.02, .1, '#b5885a', { skip: 'n', low: .6 });
  f.poly([[x + .2, 3, hall.Z - D[2]], [x + bx[i] - .2, 3, hall.Z - D[2]], [x + bx[i] - .2, 3.3, hall.Z], [x + .2, 3.3, hall.Z]].reverse(), '#cfc3a4');
}
nameBoard(f, '大成殿', { y: hall.y1 + .02, z: hall.Z + .5, size: .66, ink: '#f1ede2', ground: '#3a3530', rim: '#6d675c', edge: .08, lean: .26, weight: .15 });

// Two low tiers of old stone, three flights to the upper one as at shrines, a paved way up the yard.
const W = 9, z1 = 5.9, y2 = Y - .62, z2 = 8.6, cut = { kind: 'ashlar', w: 1.5, h: .4, cap: .22, tone: STONES.ashlar, floorHex: '#b9a98a' };
terrace(k, block(W, z1, -5.6), Y, G, cut);
terrace(k, block(8.4, z2, z1 - .2), y2, G, { ...cut, tone: STONES.rubble, floorHex: '#a59a6a', skip: [2] });
for (const [x, w] of [[-5.9, 1.4], [0, 1.9], [5.9, 1.4]]) { flight(k, x, z1, w, Y, y2, { hex: '#b8b0a0', rise: .2 }); flight(k, x, z2, w + .3, y2, G(x, z2 + 1.4), { hex: '#aaa294', rise: .2 }); }
path(k, 0, 1.7, z2 + 1.8, z2 + 6.4, (x, z) => G(x, z) + .05, { irregular: true, step: .7, cols: 2 });

await close(k, at, {
  id: 'suncheon-hyanggyo-daeseongjeon', name: '순천향교 대성전', en: 'Daeseongjeon Shrine of Suncheon Hyanggyo', gu: '순천', enGu: 'Suncheon', code: '12|0021010000000|36',
  footprint: [[-8.6, 9.6], [9.2, 9.6], [9.2, -7.2], [-9.2, -7.2], [-9.2, 6.9], [-8.6, 6.9]], coll: [[-W, W, -5.6, z1, Y], [-hall.X, hall.X, -hall.Z, hall.Z - D[2], Y + 6]],
  notes: 'Documented: building of 1649, moved with its members in 1780 and 1801, five bays by three with an open porch in front, bracket sets on the columns only, two steps outwards with three tongues and cut arms, alike on front and rear. Place, heading and the 18 by 14 m of the roof follow the mapped outline; the ground falls to the east, which is the front, towards the lecture hall. From the photographs by eye: gable roof with red slatted wind boards, thick red columns, pale green beams with ochre patterns, green doors with lattice in the upper part, the right hand bay open, a grey board with white letters, two low stone tiers. Estimated: bay widths, heights, the struts between the columns, the flights at the sides, the rear wall.',
});
