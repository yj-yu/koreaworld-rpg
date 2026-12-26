// Nahanjeon of Seonghyeolsa, Yeongju: a small hall of 1634, three bays by one, known for its front doors. The middle leaves are a lotus pond cut in openwork,
// the side leaves nets of blossoms and one panel of a single peony. Two lanterns on posts with coiled dragons stand in the yard.
// Run: node scripts/regional-landmarks/heritage/halls-yeongnam/yeongju-seonghyeolsa-nahanjeon.mjs
import { finishSite, tube } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { PAINTED, hall } from './parts-hall.mjs';
import { LATTICE, doors, plaster } from './parts-doors.mjs';
import { lotusPond, peony } from './parts-carving.mjs';
import { nameBoard } from './parts-boards.mjs';
import { bush, lanternHead, steps, terrace } from './parts-yard.mjs';

const k = new Kit({ seed: 832 }), { sin, cos, PI } = Math, FLOOR = .75, YARD = -.25;
const pal = { ...PAINTED, col: '#a3473b', beam: '#3c7f66', plate: '#7a4a3a', wall: '#2f4c3e', arm: ['#3a8468', '#4c9a7a'], side: ['#4c9a7a', '#357a60'], gable: '#8c2f2b', barge: '#6a2322', eave: '#4a7d58', bands: ['#5c9f86', '#2f6a56', '#5c9f86'] };

terrace(k, { x0: -4.9, x1: 4.9, z0: -3.1, z1: 3.1, top: FLOOR, foot: { s: YARD, e: -.7, w: -.5, n: .3 }, size: .5, hex: '#b1a083', cap: .14, capHex: '#c4bba6', slab: .9 });
terrace(k, { x0: -7.4, x1: 7.4, z0: 1.5, z1: 8.6, top: YARD, foot: { s: -2.7, e: -2.4, w: -2.6 }, size: .8, hex: '#a29a86', cap: 0, ground: '#bcb39c' });
steps(k, 0, 3.17, 1.1, FLOOR - .42, YARD, { rise: .3, tread: .36 });
terrace(k, { x0: 4.8, x1: 5.6, z0: -.5, z1: .7, top: FLOOR - .35, foot: { s: YARD, e: -.6 }, size: .7, cap: 0, ground: '#aaa08a' });

const OLD = '#a8875c', net = { leaves: 2, wood: '#a07d54', bars: OLD, paper: '#4a3d2e', panel: '#b08e62', frame: '#a3473b', lintel: '#3c7f66', jamb: .1, sill: .42, head: .12, foot: .12 };
const blossom = (gap, size) => (f, r) => LATTICE.blossom(f, r, OLD, { gap, size, petals: '#bb9a6b', core: '#8a6a45' });
const wide = { posts: [], rails: [], low: '#e3ddcd', tone: '#e3ddcd', wood: '#8f3b30' };
// Side bay: paper doors in a frame beside a green upright, white plaster.
const sideBay = back => (f, w, y0, y1) => {
  plaster(wide)(f, w, y0, y1); const g = f.at(back * w * .1, .02), X = w * .27;
  for (const x of [-X, 0, X]) g.box(x - .05, x + .05, y0 + .4, y1 - .1, 0, .06, '#4e463c', { skip: 'ntb' });
  for (const y of [y0 + .4, y0 + 1.3, y1 - .16]) g.box(-X - .05, X + .05, y - .04, y + .04, 0, .065, '#4e463c', { skip: 'new' });
  f.box(-back * w * .44 - .14, -back * w * .44 + .14, y0 + .1, y1, 0, .07, '#3c7f66', { skip: 'ntb' });
};
const h = hall(k.at(0, 0, 0, FLOOR), {
  bx: [2.35, 2.35, 2.35], bz: [3.3], colH: 2.65, r: .22, over: 1.55, overEnd: 1.25, rise: 2.1, kind: 'matbae', bh: 1, pal, lift: .26, pitch: .33, gableWall: '#e3ddcd', footing: .06, boardsLow: .1,
  set: { tiers: 2, step: .33, tongue: 'up', lotus: '#c98f6a' }, sets: { s: [1, 1, 1], n: [1, 1, 1] },
  pillar: (q, x, z, y0, y1, r) => { q.cyl(x, z, y0, y0 + .95, r, r * 1.1, 10, pal.col); q.cyl(x, z, y0 + .95, y1, r * 1.1, r * .86, 10, pal.col); },
  walls: {
    s: [doors({ ...net, lattice: blossom(.125, .05) }), doors({ ...net, lattice: (f, r, c, i) => lotusPond(f, r, i) }), doors({ ...net, lattice: (f, r, c, i) => (i ? peony(f, r) : blossom(.14, .058)(f, r)) })],
    e: [sideBay(1)], w: [sideBay(-1)], n: [plaster(wide), plaster(wide), plaster(wide)],
  },
});
const f = k.at(0, 0, 0, FLOOR);
nameBoard(f, '羅漢殿', { y: 2.98, z: h.Z + .8, size: .24, ground: '#ece6d6', ink: '#26211d', frame: '#8f3b30' });
// White strip under the sill with round air holes.
for (let i = 0; i < 3; i++) for (const u of [-.55, .35]) { const x = h.xs[i] + 1.17 + u; f.poly(Array.from({ length: 8 }, (_, j) => [x + cos(j * PI / 4) * .055, .17 + sin(j * PI / 4) * .055, h.Z + .115]), '#1b1714'); }
f.box(-3.3, 3.3, .02, .3, h.Z, h.Z + .1, '#e6e0d2', { skip: 'newb' });

// Lantern on a post round which a dragon coils upwards.
const stone = '#a79f8d', rough = '#b9b2a0';
for (const s of [-1, 1]) {
  const x = s * 4.15, z = 6.2, y = YARD;
  k.cyl(x, z, y - .4, y + .16, .44, .4, 8, stone, { cap: true }); k.cyl(x, z, y + .16, y + 1.3, .2, .17, 8, stone);
  const coil = Array.from({ length: 25 }, (_, i) => { const t = i / 24, a = s * (t * 2.6 * 2 * PI + .6), r = .225 - .03 * t; return k.w([x + sin(a) * r, y + .22 + t * 1.02, z + cos(a) * r]); });
  tube(k.b, coil.slice(0, 13), .085, stone, { sides: 5 }); tube(k.b, coil.slice(12), .075, rough, { sides: 5 });
  const e = coil.at(-1), p = [e[0], e[2]]; k.box(p[0] - .1, p[0] + .1, e[1] - .08, e[1] + .1, p[1] - .02, p[1] + .16, rough, { skip: '' });
  k.cyl(x, z, y + 1.28, y + 1.5, .2, .42, 8, stone, { low: .7 }); k.cyl(x, z, y + 1.5, y + 1.6, .42, .4, 8, rough, { cap: true });
  lanternHead(k, x, z, y + 1.6, .82, { hex: stone, sides: 6 });
}
[[-6.6, 2.4, .5], [6.7, 2.2, .6], [-6.9, 7.8, .45]].forEach(([x, z, r], i) => bush(k, x, z, YARD, r, { seed: i + 2, hex: '#5b6f35' }));

await finishSite(k.b, {
  id: 'yeongju-seonghyeolsa-nahanjeon', name: '영주 성혈사 나한전', en: 'Nahanjeon Hall of Seonghyeolsa Temple, Yeongju', gu: '영주', enGu: 'Yeongju',
  lat: 36.95073, lon: 128.54295, ry: .822, town: false, night: .6,
  footprint: [[-7.5, -3.6], [7.5, -3.6], [7.5, 8.8], [-7.5, 8.8]],
  coll: [[-7.4, 7.4, 3.1, 8.6, YARD], [-4.9, 4.9, -3.1, 3.1, FLOOR], [-3.75, 3.75, -1.9, 1.9, FLOOR + 6], [-4.5, -3.8, 5.8, 6.6, 2.6], [3.8, 4.5, 5.8, 6.6, 2.6]],
  notes: 'Hall of the arhats at Seonghyeolsa in Yeongju. Documented by the Korea Heritage Service open API (https://www.khs.go.kr, record 1123708320000): first built in 1553 and rebuilt in 1634, 3 by 1 bays, gable roof, carved front doors with fish, crab, a child, lotus and birds in the middle bay. The Encyclopedia of Korean Culture (E0029695) gives one bracket set between the columns of each bay, two steps outwards, with tongues. The official photographs show red columns, bare timber lattices, a base of rough stones and two lanterns on posts with coiled dragons. The map has no outline of this hall: the place is the official point, the heading is that of the nearest mapped temple building, which faces down the slope, and the bays are estimated at 2.35 m from the photographs. Also estimated: heights, the exact place of each carving on the doors, the peony panel, the rear wall, the yard level and the simplified strokes of the name board.',
});
