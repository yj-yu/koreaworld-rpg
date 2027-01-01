// Geungnakjeon of Hwaamsa, Wanju (1605): the only hall in Korea whose eaves rest on ha-ang, slanted lever arms.
// Run: node scripts/regional-landmarks/heritage/halls-jeonbuk/wanju-hwaamsa-geungnakjeon.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit, C } from '../../gangwon/wonju-hanok.mjs';
import { slope, range, tones, finish } from './parts-site.mjs';
import { terrace, steps } from './parts-base.mjs';
import { blade, arm, spots } from './parts-brackets.mjs';
import { doorBay, wallBay, sideDoor } from './parts-doors.mjs';
import { hall } from './parts-frame.mjs';
import { nameBoard } from './parts-boards.mjs';
import { shrub } from './parts-yard.mjs';

const lat = 36.06642, lon = 127.28716, ry = -.31, G = slope(lat, lon, ry), k = new Kit({ seed: 1605, rough: .92 });
const WOOD = '#8d7157', PALE = '#a78b69', OLD = '#6f6a4c', BOARD = '#ab8d6c';
tones({ soffit: '#b5684a', red: '#7d5a45', stone: '#9b9384' });

const bx = [3.12, 3.69, 3.12], bz = [1.58, 3.08, 1.58], X = 4.965, Z = 3.12, base = .75;
const yard = G(0, Z + 3.4) + .15, T = Math.max(yard, range(G, -X - 1.4, X + 1.4, -Z - 1.2, Z + 1.4).hi - base + .1), y = T + base;
// court in front on its own low retaining wall, then the 75 cm rubble base of the hall
terrace(k, { x0: -X - 2.6, x1: X + 2.6, z0: -Z - 2, z1: Z + 6.2, top: T, G, opt: { size: .75 }, floor: '#b5a88f' });
terrace(k, { x0: -X - 1.5, x1: X + 1.5, z0: -Z - 1.5, z1: Z + 1.75, top: y, G: () => T, opt: { size: .5, deep: 1 }, floor: '#a89a82' });

const front = n => (f, w, a, b) => doorBay(f, w, a, b, { leaves: n, pattern: 'diagonal', pitch: .19, open: 2.12, sill: .3, wood: WOOD, frame: '#8f8a78', bar: '#8c9a8c', paper: '#e6dfcb', foot: .42, plaster: BOARD, glow: n === 4 });
const plain = (f, w, a, b) => wallBay(f, w, a, b, { panel: '#c9b48e', wood: WOOD, rails: [.45] });
const h = hall(k, {
  bx, bz, y, H: 3.08, r: .3, kind: 'matbae', over: 2.78, end: 1.75, rise: 3.75, shift: .24, post: WOOD, beam: PALE, plate2: BOARD, purlin: BOARD, dots: null, gableWall: '#c4ad86',
  sets: { all: { n: 2, step: .31, th: .24, wood: PALE, tip: '#c39a6c', arms: OLD, arms2: '#7e6d50', edge: '#a99a70', blocks: PALE, cap: PALE, top: null }, back: { rich: false, tongues: 'cut' } },
  between: [[1, 2, 1], 0], panel: { back: '#857252', field: '#b9a988', motif: '#8d9a86', tie: '#a5683f' }, droop: .1,
  walls: { s: [front(3), front(4), front(3)], n: [plain, plain, plain], e: [(f, w, a, b) => sideDoor(f, w, a, b, { lw: .85, wood: WOOD, frame: '#8f8a78', panel: '#c9b48e' }), plain, plain], w: [plain, plain, (f, w, a, b) => sideDoor(f, w, a, b, { lw: .85, wood: WOOD, frame: '#8f8a78', panel: '#c9b48e' })] },
  roofOpt: { gable: '#a8826a', rafterCol: '#8a6146', tip: '#a88763', split: 0 },
});

// Ha-ang: over the second step a beam slants down and out from inside the hall, .675 m past the outer step, and carries the eave purlin.
const out = 2 * .31 + .675, y0 = h.yb + .2 + 3 * .24;
const lever = (f, dragon) => {
  const rail = z => y0 - .04 - z * .4; // foot of the lever at depth z
  blade(f, [[-.05, rail(-.05), rail(-.05) + .24], [.62, rail(.62), rail(.62) + .24], [out + .05, rail(out + .05), rail(out + .05) + .24], [out + .34, rail(out + .34) + .1, rail(out + .34) + .16]], .17, PALE, '#bd9468', { top: true });
  if (dragon) { // the front levers end in a dragon head: raised snout, open jaw, horns, scaled neck
    const Y = rail(out + .1) + .12, W = '#c2a279';
    blade(f, [[out - .1, Y, Y + .2], [out + .2, Y + .05, Y + .36], [out + .4, Y + .16, Y + .42], [out + .58, Y + .26, Y + .42]], .2, PALE, W, { top: true });
    blade(f, [[out + .1, Y - .12, Y + .02], [out + .32, Y - .1, Y - .01], [out + .5, Y + .0, Y + .06]], .16, W, W, { top: true });
    for (const s of [1, -1]) { f.beam([s * .08, Y + .34, out + .2], [s * .17, Y + .52, out - .1], .05, .06, W); f.box(s * .1 - .02, s * .1 + .02, Y + .24, Y + .31, out + .24, out + .31, '#2d2620'); }
    for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const z = .75 + i * .15, q = rail(z) + .05, P = [[s * .09, q, z + .06], [s * .09, q + .02, z - .05], [s * .092, q + .15, z - .02]]; f.poly(s > 0 ? P : P.reverse(), OLD); }
  } else blade(f, [[out - .1, rail(out) - .02, rail(out) + .2], [out + .1, rail(out) - .06, rail(out) + .16]], .15, PALE);
  arm(f, .62 + .1, rail(.62) - .16, .42, .15, OLD, '#a99a70'); arm(f, out, rail(out) + .22, .46, .14, OLD, '#a99a70');
};
const sets = spots(bx, [1, 2, 1]);
for (const s of [1, -1]) {
  const f = k.at(0, 0, s > 0 ? 0 : Math.PI).at(0, Z); for (const x of sets) lever(f.at(x, 0), s > 0);
  const q = y0 - .04 - out * .4 + .48; f.beam([-X - 1.4, q, out], [X + 1.4, q, out], .2, .22, BOARD, { ends: 'both', top: false });
}
// the name is written on three separate boards, one between each pair of brackets, because the levers leave no room for one board
[['極', 1.23], ['樂', 0], ['殿', -1.23]].forEach(([c, x]) => nameBoard(k, c, { x, y: h.yb + .12, z: Z + .5, h: .46, lean: .3, field: '#2b2925', ink: '#efe8d8', rim: '#4a3a2c', pad: .1, gap: .1 }));

const up = steps(k, { z: Z + 1.75, w: 2.1, y1: y, y0: T, G, rise: .19, tone: '#a49c8d' });
const down = steps(k, { x: -X - .6, z: Z + 6.2, w: 1.7, y1: T, G, tone: '#a49c8d' });
for (const [x, z] of [[X + 1.9, 5.2], [X + 1.9, 7.4], [-X - 1.9, 4.6]]) shrub(k, x, z, T, .5, { hex: '#54753f' });

await finish(k, {
  id: 'wanju-hwaamsa-geungnakjeon', name: '완주 화암사 극락전', en: 'Geungnakjeon Hall of Hwaamsa Temple, Wanju', gu: '완주', enGu: 'Wanju', lat, lon, ry, code: '11|0003160000000|35', maxTris: 18000,
  footprint: rect(-X - 2.8, X + 2.8, -Z - 2.4, Z + 8.4), coll: [[-X - 2.6, X + 2.6, -Z - 2, Z + 6.2, T], [-X - 1.5, X + 1.5, -Z - 1.5, Z + 1.75, y], [-X, X, -Z, Z, y + 4.6], up, down],
  notes: 'Documented: three by three bays, gable roof, bracket sets on and between the posts, built in 1605, the only ha-ang (lever arm) structure in Korea. Survey report of 1978 (https://koreascience.kr/article/JAKO197954058411283.pdf): bays of 3.12, 3.69 and 3.12 m by 1.58, 3.08 and 1.58 m, rubble base of about 75 cm, posts about 60 cm thick and 10 cheok tall, two outer bracket steps of 31 cm, levers reaching 67.5 cm further, front eave about 3 m and rear eave about 2.5 m, dragon heads on the front levers only, levers cut plain at the back. Lattice doors of three, four and three leaves (https://encykorea.aks.ac.kr/Article/E0064752). Name on three boards as in the photographs. Estimated: heading, taken from the official points of this hall and of Uhwaru south of it, because no outline is mapped; roof height, one or two bracket sets between posts, gable overhang, court and its retaining wall, steps, colours, strokes of the letters.',
});
