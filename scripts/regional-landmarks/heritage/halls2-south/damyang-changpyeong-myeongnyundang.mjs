// Myeongnyundang of Changpyeong Hyanggyo in Damyang: a lecture hall whose front stands fully open to the shrine yard, with bare gables.
// Run: node scripts/regional-landmarks/heritage/halls2-south/damyang-changpyeong-myeongnyundang.mjs
import { C, roof, wall } from '../../gangwon/wonju-hanok.mjs';
import { quad } from '../halls-chungcheong/parts-doors.mjs';
import { bracketSet } from '../halls-chungcheong/parts-brackets.mjs';
import { BARE } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, terrace, block } from '../halls-chungcheong/parts-yard.mjs';
import { column } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { nameBoard } from './parts-names.mjs';
import { eaveTiles, ridgeEnds } from './parts-roof.mjs';
import { open, close } from './parts-site.mjs';
import { gablePlaster, purlins, rafterCeiling, truss, underside } from './parts-truss.mjs';

const at = { lat: 35.216733, lon: 126.984354, ry: 2.2335, seed: 2100 }, { k, G, up } = open(at);
const Y = .95, f = up(Y), WOOD = '#735a44', DARK = '#57432f', LIME = '#e9e5db', { PI } = Math;
Object.assign(C, { red: '#6b523d', redDark: '#4f3b2b', greenHi: '#8a6f57', soffit: '#c9bfad' });
const xs = [-6.2, -3.1, 0, 3.1, 6.2], X = 6.2, Z = 2.95, H = 2.7, FLOOR = .42;
const EX = 7.25, EZ = 4.25, reach = .42, plate = H + .77, seat = plate + .02 + .28 * reach, eave = plate + .36 - .28 * (EZ - Z - reach), rise = 2.35, lift = .22;
const top = underside({ eave, rise, EZ });
roof(f, { EX, EZ, eave, rise, kind: 'matbae', lift, pitch: .42, rows: 3, rafters: .42, plate: seat - .12, wallX: X, wallZ: Z, rafterCol: WOOD, tip: '#a08468', buried: true });
const cap = { EX, EZ, eave, rise, lift, GX: EX }; eaveTiles(f, cap, { sides: 'sn', hex: '#8f8f8a' }); ridgeEnds(f, cap, { size: .45 });

// Columns: four bays in front and behind, three bays on the left gable, two on the right, each on a natural stone.
const post = (x, z, h = H, r = .2) => column(f, x, z, 0, h, { r, c: k.rng() > .5 ? WOOD : '#7d644c', n: 9, foot: .24, stone: '#b5ab98' });
for (const x of xs) for (const z of [-Z, Z]) post(x, z);
const left = [-Z, -Z / 3, Z / 3, Z], right = [-Z, .2, Z];
for (const z of left.slice(1, -1)) post(-X, z, H + .3); post(X, .2, H + .3);

// Long walls: lintel, plaster over it on both faces, one bracket set on every column with a pointed tongue over a carved arm.
const set = { ...BARE, tongue: ['#7d654e', '#8a7057', '#74604c'], arms: ['#866c54', '#7b634d'], lip: '#a18a70', block: '#927a60' };
for (const turn of [0, PI]) {
  const g = f.at(0, 0, turn);
  g.beam([-X - .4, H - .17, Z], [X + .4, H - .17, Z], .2, .32, WOOD, { ends: 'both' });
  for (const [z, s] of [[Z - .04, 1], [Z - .1, -1]]) { const q = [[-X, H, z], [X, H, z], [X, seat + .2, z], [-X, seat + .2, z]]; g.poly(s > 0 ? q : q.reverse(), LIME); }
  for (const x of xs) {
    bracketSet(g.at(x, Z, 0, H), set, { steps: 1, out: reach, h: .27, tongues: ['down', 'up'], half: .46 });
    g.poly([[-.06, H - .34, Z + .19], [.06, H - .34, Z + .19], [.06, H - .02, Z + .58], [-.06, H - .02, Z + .58]].map(([u, y, z]) => [x + u, y, z]), DARK); // half arm that springs from the column
    for (const s of [-1, 1]) { const q = [[x + s * .06, H - .34, Z + .15], [x + s * .06, H - .3, Z + .4], [x + s * .06, H - .1, Z + .5], [x + s * .06, H, Z + .6], [x + s * .06, H, Z + .15]]; g.poly(s > 0 ? q.reverse() : q, '#7a624b'); }
  }
  g.beam([-X - .8, plate + .02, Z + reach], [X + .8, plate + .02, Z + reach], .18, .2, WOOD, { ends: 'both', top: false });
}
// Roof frame, open to view from the yard and at both gables.
rafterCeiling(f, { x0: -EX + .2, x1: EX - .2, Z, top }); purlins(f, { x0: -EX + .35, x1: EX - .35, Z, top });
for (const x of xs) truss(f, x, { Z, H, top, sides: x === -X ? [-1, 1] : [1, -1] });

// Rear bays: pairs of plank doors between boards, seen from the slope outside and from the hall; the floor stands clear of the ground.
const doors = { t: 'plank', n: 2, side: .42, sill: .1, top: .97, wood: DARK, leaf: '#6a543f', fill: '#75604a', over: '#75604a', rails: [.12, .5, .88] };
for (let i = 0; i < 4; i++) for (const [turn, d] of [[PI, Z], [0, -Z + .12]]) panel(f.at(0, 0, turn).at(0, d), xs[i] + .2, xs[i + 1] - .2, FLOOR, H - .33, doors);
for (const [turn, d] of [[PI, Z - .06], [0, -Z + .06]]) quad(f.at(0, 0, turn), -X, X, FLOOR, H - .2, d - .01, '#3a2e24'); // no daylight through the joints
quad(f.at(0, 0, PI), -X, X, -.1, FLOOR, Z - .25, '#1d1915');
// Gables: lime plaster in a timber frame, tall white paper windows below the middle rail.
for (const [s, lines] of [[-1, left], [1, right]]) {
  const g = f.at(0, 0, s * PI / 2), P = s > 0 ? lines.map(z => -z).reverse() : lines;
  gablePlaster(f, s * X, s, { Z, y0: -.05, top, hex: LIME });
  for (const y of [.14, 1.98, H - .16]) g.beam([-Z, y, X - .03], [Z, y, X - .03], .28, .2, WOOD, { ends: 'both' });
  P.slice(1).forEach((b, i) => {
    const a = P[i] + .2, w = b - .2 - a;
    for (let j = 0; j < 2; j++) { const u = a + w * j / 2 + .04, e = u + w / 2 - .08; g.box(u, e, .26, 1.86, X, X + .05, DARK, { skip: 'n' }); quad(g, u + .06, e - .06, .32, 1.8, X + .056, j === i % 2 ? '#e7dcc0' : '#f0ede4', s > 0 && i === 0 && j ? 2 : 0); }
  });
}
f.poly([[-X, FLOOR - .03, Z - .1], [X, FLOOR - .03, Z - .1], [X, FLOOR - .03, -Z], [-X, FLOOR - .03, -Z]], '#33281f');
// Boarded floor with its edge beam, stone steps in the middle, the name over the rear wall, record boards beside it.
for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const a = xs[i] + 3.1 * j / 6; f.poly([[a + .01, FLOOR, Z - .1], [a + 3.1 / 6 - .01, FLOOR, Z - .1], [a + 3.1 / 6 - .01, FLOOR, -Z], [a + .01, FLOOR, -Z]], f.v('#6f5a46', .14)); }
f.beam([-X, FLOOR - .1, Z - .08], [X, FLOOR - .1, Z - .08], .22, .24, WOOD, { ends: '' }); quad(f, -X, X, -.1, FLOOR - .2, Z - .3, '#211c18');
for (const x of [-4.65, 1.55]) f.box(x - .55, x + .55, -.1, .22, Z + .15, Z + .65, '#aaa08e', { amt: .1 });
nameBoard(f, '明倫堂', { x: 0, y: H - .1, z: -Z + .42, size: .5, ink: '#1f1c19', ground: '#ebe7dc', rim: '#4a3a2c', edge: .07, lean: .16 });
for (const x of [-5.2, -4.1, -2.2, 2.2, 3.9, 5]) { f.box(x - .4, x + .4, H - .02, H + .34, -Z + .1, -Z + .17, '#3a3027', { skip: 'n' }); for (let i = 0; i < 6; i++) quad(f, x - .32 + i * .11, x - .29 + i * .11, H + .06, H + .28, -Z + .176, '#cfc7b3'); }

// Low base in the yard; behind it the field stone wall that holds the hall over the slope, and the tiled yard walls at both ends.
terrace(k, block(7, 3.95, -4.4), Y, G, { tone: STONES.rubble, w: .7, h: .3, floorHex: '#b5a78c' });
terrace(k, block(9.6, -4.3, -6.5), Y - .3, G, { tone: STONES.warm, w: .62, h: .4, floorHex: '#7f8453', skip: [0] });
for (const s of [-1, 1]) { const q = [[s * 7.15, -4.5], [s * 9.4, -4.9], [s * 12.6, -4.7]].map(([x, z]) => [x, z, G(x, z) + (Math.abs(x) < 10 ? .5 : 0)]); wall(k, s > 0 ? q : q.reverse(), { h: 1.5, body: '#c9b795' }); }

await close(k, at, {
  id: 'damyang-changpyeong-myeongnyundang', name: '담양 창평향교 명륜당', en: 'Myeongnyundang Hall of Changpyeong Hyanggyo, Damyang', gu: '담양', enGu: 'Damyang', code: '12|0021000000000|36',
  footprint: block(8, 4.7, -6.7), coll: [[-X - .3, X + .3, -Z - .3, -Z + .25, Y + 4], [-X - .3, -X + .3, -Z, Z, Y + 4], [X - .3, X + .3, -Z, Z, Y + 4], ...xs.slice(1, -1).map(x => [x - .25, x + .25, Z - .25, Z + .25, Y + 3]), [-7, 7, -4.4, 3.95, Y]],
  notes: 'Documented: present form of 1689, four bays by three on the left gable and two on the right, gable roof without wind boards so that the frame shows, front towards the shrine fully open without doors, a carved half arm in the column heads that carries the bracket, pointed tongues, lotus boards under the ridge. Place, heading and the 14.5 by 8.5 m of the roof follow the mapped outline that lies on the axis of the shrine; the open front is turned north east to the shrine yard, the slope falls away behind. From the photographs by eye: plank doors in the rear wall over a field stone retaining wall, white gables with tall paper windows, boarded floor, white name board inside, stone walls with tiles at both ends. Estimated: heights, bay widths, roof frame details, the record boards, the length of the yard walls.',
});
