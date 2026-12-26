// Geungnakjeon of Daejeoksa, Cheongdo: small painted gable hall with ochre side walls on a high platform of old carved slabs:
// raised lines like an H, lotus flowers and turtles on the front, a dragon along each cheek of the steps.
// Run: node scripts/regional-landmarks/heritage/halls-yeongnam/cheongdo-daejeoksa-geungnakjeon.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { PAINTED, hall } from './parts-hall.mjs';
import { disc, doors, plaster, sideDoor, strip } from './parts-doors.mjs';
import { nameBoard, verse } from './parts-boards.mjs';
import { bush, notice, steps, terrace } from './parts-yard.mjs';

const k = new Kit({ seed: 836 }), { sin, cos, PI } = Math, FLOOR = 1.25, BED = -.15;
const pal = { ...PAINTED, col: '#6f2a26', beam: '#4b6a58', plate: '#5b5a48', wall: '#6d6a4e', arm: ['#4f6b58', '#5e7a63'], side: ['#6c7c5e', '#4f6b58'], block: '#8a5a40', rafter: '#5e3a2c', gable: '#74241f', barge: '#54181a', hip: '#4b6a58', cap: '#7a4032', bands: ['#b99a55', '#9a4a38', '#d2c6a6'] };
const SLAB = '#a39c8b', LINE = '#c2bba9';

// A front slab: raised frame, an H of raised lines, and a flower or a turtle where they cross.
function slab(f, x0, x1, y0, y1, z, motif) {
  const c = f.v(SLAB, .1), l = f.v(LINE, .06), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = .07;
  f.poly([[x0 + .012, y0, z], [x1 - .012, y0, z], [x1 - .012, y1, z], [x0 + .012, y1, z]], c);
  for (const y of [y0 + .08, y1 - .08]) strip(f, [x0 + .05, y], [x1 - .05, y], w, z + .02, l);
  for (const x of [x0 + .24, x1 - .24]) strip(f, [x, y0 + .1], [x, y1 - .1], w, z + .024, l);
  strip(f, [x0 + .24, cy], [x1 - .24, cy], w, z + .02, l);
  if (motif === 'lotus') { for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; disc(f, cx + cos(a) * .13, cy + sin(a) * .13, .075, z + .034, f.v(LINE, .1), 5, .045, a); } disc(f, cx, cy, .075, z + .045, SLAB, 6); }
  if (motif === 'turtle') {
    disc(f, cx, cy, .17, z + .045, l, 7, .13); disc(f, cx + .22, cy + .05, .06, z + .04, l, 5, .045);
    for (const [u, v] of [[-.13, .13], [.13, .12], [-.13, -.12], [.13, -.13]]) disc(f, cx + u, cy + v, .05, z + .035, l, 4);
    strip(f, [cx - .17, cy], [cx - .27, cy - .04], .03, z + .035, l); strip(f, [cx - .08, cy + .09], [cx + .06, cy - .09], .018, z + .055, SLAB); strip(f, [cx - .08, cy - .09], [cx + .06, cy + .09], .018, z + .06, SLAB);
  }
}

// Platform: two courses of slabs between a footing and a coping, plain long stones at the sides.
const X = 5.6, Z0 = -4.4, Z1 = 4.1, cap = .2;
terrace(k, { x0: -X, x1: X, z0: Z0, z1: Z1 - .02, top: FLOOR, foot: { e: -.7, w: -.3, n: -.2 }, size: .85, slab: 1.5, cap, capHex: '#b0a998', hex: SLAB });
k.poly([[-X, -4, Z1 - .04], [X, -4, Z1 - .04], [X, FLOOR, Z1 - .04], [-X, FLOOR, Z1 - .04]], '#6a6456');
for (const s of [-1, 1]) for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
  const a = 1.42 + i * (X - 1.42) / 4, c = a + (X - 1.42) / 4, y = BED + .02 + j * .6, m = j ? ['lotus', null, 'turtle', 'lotus'][i] : [null, 'lotus', null, 'turtle'][i];
  slab(k, s > 0 ? a : -c, s > 0 ? c : -a, y, y + .58, Z1, m);
}
for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = (X - 1.4) / 3, a = 1.4 + w * i; k.box(s > 0 ? a : -a - w, s > 0 ? a + w - .02 : -a - .02, FLOOR - cap, FLOOR + .012, Z1 - .5, Z1 + .1, '#b0a998', { skip: 'newb', amt: .1 }); }

// Steps of worn slabs between cheeks; a dragon is carved along each outer face.
steps(k, 0, Z1 + .02, 2.1, FLOOR, BED, { rise: .2, tread: .29 });
const run = 2.05;
for (const s of [-1, 1]) {
  const x = s * 1.24, prof = [[Z1, BED - .5], [Z1 + run, BED - .5], [Z1 + run, BED + .22], [Z1 + run - .3, BED + .42], [Z1 + .25, FLOOR + .02], [Z1, FLOOR + .02]];
  for (const q of [-1, 1]) { const P = prof.map(([z, y]) => [x + q * .15, y, z]); k.poly(q > 0 ? P.reverse() : P, k.v('#aaa392', .04)); }
  for (let i = 1; i < 5; i++) { const [z0, y0] = prof[i], [z1, y1] = prof[i + 1]; k.poly([[x - .15, y0, z0], [x + .15, y0, z0], [x + .15, y1, z1], [x - .15, y1, z1]], k.v('#b8b1a0', .05)); }
  const g = k.at(x, 0, s * PI / 2), S = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [-s * (Z1 + .22 + t * (run - .55)), FLOOR - .3 - t * .78 + sin(t * 9) * .085]; });
  for (let i = 0; i < 8; i++) strip(g, S[i], S[i + 1], .1 - i * .008, .165 + i % 2 * .004, LINE);
  disc(g, S[0][0], S[0][1] + .04, .11, .18, LINE, 6); for (const i of [2, 4, 6]) strip(g, S[i], [S[i][0] + .1, S[i][1] - .14], .035, .172, LINE);
}

// Planted strip and a low course of long stones in front.
terrace(k, { x0: -7.2, x1: -1.5, z0: 3.6, z1: 6.8, top: BED, foot: { s: -.62, w: -.8 }, size: .8, cap: .14, slab: 1.6, ground: '#76814f' });
terrace(k, { x0: 1.5, x1: 7.2, z0: 3.6, z1: 6.8, top: BED, foot: { s: -.9, e: -1 }, size: .8, cap: .14, slab: 1.6, ground: '#76814f' });
steps(k, 0, 6.2, 2.4, BED, -.85, { rise: .23, tread: .4 });
k.poly([[-1.5, BED, 6.22], [1.5, BED, 6.22], [1.5, BED, 4], [-1.5, BED, 4]], '#a8977a');

const blue = { lattice: 'comb', opt: { n: 5 }, wood: '#3a56a8', bars: '#6b7fae', paper: '#e2dcc4', panel: '#cfd3d6', frame: '#355c52', lintel: '#355c52', foot: .22 };
const ochre = { tone: '#cf9b3a', low: '#cf9b3a', wood: '#5c2a24' };
const h = hall(k.at(0, 0, 0, FLOOR), {
  bx: [2.6, 3.3, 2.6], bz: [2.5, 2.5], colH: 2.75, r: .19, over: 1.75, overEnd: 1.7, rise: 2.7, kind: 'matbae', bh: 1.05, pal, lift: .32, pitch: .33, gableWall: '#cf9b3a',
  set: { tiers: 2, step: .34, tongue: 'up', lotus: '#c9b27a' }, sets: { s: [1, 2, 1], n: [1, 2, 1] },
  walls: {
    s: [doors({ ...blue, leaves: 2 }), doors({ ...blue, leaves: 3, glow: [1] }), doors({ ...blue, leaves: 2 })],
    e: [sideDoor({ ...ochre, lattice: 'comb', bars: '#3a56a8', paper: '#d8d4c4' }), plaster({ ...ochre, posts: [.5], rails: [.5] })],
    w: [plaster({ ...ochre, posts: [.5], rails: [.5] }), sideDoor({ ...ochre, lattice: 'comb', bars: '#3a56a8', paper: '#d8d4c4' })],
    n: [plaster(ochre), plaster({ ...ochre, posts: [.33, .67] }), plaster(ochre)],
  },
});
const f = k.at(0, 0, 0, FLOOR);
nameBoard(f, '極樂殿', { y: 3.05, z: h.Z + .95, size: .36, ink: '#e9e6dc', frame: '#5b3a2c' });
for (const x of h.xs) verse(f, x, h.Z + .26, .3, 2.45, { ground: '#5e1f20', ink: '#e9e4d6', w: .2, tip: '#c9583f' });
[[-6.3, 5.3, .7], [-4.6, 5.1, .85], [-3, 5.5, .6], [3, 5.2, .7], [4.7, 5.4, .95], [6.4, 5, .7]].forEach(([x, z, r], i) => bush(k, x, z, BED, r, { hex: i % 2 ? '#5b7a35' : '#48692f', seed: i + 4 }));
notice(k, -6.6, 7.6, -.75, { w: .7, h: .9 });

await finishSite(k.b, {
  id: 'cheongdo-daejeoksa-geungnakjeon', name: '청도 대적사 극락전', en: 'Geungnakjeon Hall of Daejeoksa Temple, Cheongdo', gu: '청도', enGu: 'Cheongdo',
  lat: 35.715987, lon: 128.71973, ry: .3682, town: false, night: .7,
  footprint: [[-7.4, -4.9], [7.4, -4.9], [7.4, 7.2], [-7.4, 7.2]],
  coll: [[-7.2, -1.5, 3.6, 6.8, BED], [1.5, 7.2, 3.6, 6.8, BED], [-X, X, Z0, Z1, FLOOR], [-4.45, 4.45, -2.7, 2.7, FLOOR + 7]],
  notes: 'Geungnakjeon of Daejeoksa in Cheongdo. Documented by the Korea Heritage Service open API (https://www.khs.go.kr, record 1123708360000): 3 by 2 bays, gable roof, multi-cluster brackets, lotus and turtle reliefs and H shaped raised lines on the front of the platform and dragons on the sides of the steps. The official photographs show blue lattice doors, dark red columns with verse boards, ochre side walls, dark red gable boards and the planted strip in front. Place and heading follow the mapped outline (13.5 by 9 m, eaves). Estimated: bay widths and heights, the number of sets between the columns, which slab carries which relief, the rear wall and the simplified strokes of the name board.',
});
