// Chapel station at Gochogol, Yongin: a Korean house of five bays by three with white plaster between dark bent posts, papered lattice
// windows on the yard side, and at its south-east end a deck of boards under the drawn out eave where the people enter.
import { pot } from '../churches-east/parts-yard.mjs';
import { stoneFace } from '../halls-south/parts-yard.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { bench, tree } from '../houses2/parts-garden.mjs';
import { slope } from '../modern-east/parts-roofs.mjs';
import { platform, tiledRoof, tint, whiteHouse } from './parts-frame.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(708), b = k.b, WOOD = '#46332a', NEW = '#b0693a', Y = .42, TOP = 3, X = 6.5, Z = 3.4, coll = [], TILE = { tile: '#2f3541', tileHi: '#59606e', ridge: '#282d37' };
tint({ wood: WOOD, tip: '#e4e0d4', gable: NEW, soffit: '#e6e2d6', ...TILE });

platform(k, -X - .1, X + .7, -Z - .75, Z + .8, Y - .05, { hex: '#b9ae9a', top: '#c0b5a1', block: 2.6 }); coll.push([-X - .1, X + .7, -Z - .75, Z + .8, Y - .05]);

// ---- walls: yard side with two closed and two open windows and the lattice door at the far end ----
const px = [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5], pz = [-Z, -1.15, 1.15, Z], shut = { kind: 'lattice', w: 1.15, h: 1.05, y: Y + 1.28, grid: [4, 6], bar: '#4a372c', paper: '#5b4d42' }, open = { w: 2, h: 1.05, y: Y + 1.28, leaves: 4, grid: [2, 4], bar: '#5a4335' };
const rear = [{ ...shut }, { ...open, w: 1.4, leaves: 2 }, { ...open, w: 1.4, leaves: 2, lit: true }, { ...shut }].map(o => [o]);
const { left } = whiteHouse(k, px, pz, Y, TOP, {
  front: [[shut], [shut], [{ ...open, lit: true }], [open], [{ ...shut, kind: 'door', w: .95, h: 2.05, y: Y + .16, leaves: 1, grid: [6, 9], x: -.1 }]],
  right: [[], [], []], back: [[{ ...shut, kind: 'door', w: .9, h: 2, y: Y + .16, leaves: 1 }], ...rear],
  left: [[], [{ w: 1.7, h: 2.05, y: Y + .16, leaves: 2, grid: [2, 5], panel: .3, bar: '#6a4531', lit: true }], []],
}, { wood: WOOD, white: '#efece3', rails: [Y + .1, Y + 1.2], wave: .07, thick: .17, post: .22 });
tiledRoof(k, X, Z, TOP, { over: 1.05, rise: 2.5, lift: .34 });

// ---- entrance: two levels of boards, posts of planed timber, tiled roof that goes on from the eave behind a new fascia ----
{
  const x0 = -X - 3.1, x1 = -X - .1, y = .3, w = Z + .1, out = x0 - .45, hi = TOP + .16, lo = TOP - .42, cover = { step: .44, rows: 2, round: .75, lo: TILE.tile, hi: TILE.tileHi, ridge: TILE.ridge, under: '#c89a6c', edge: NEW, rw: .3, rh: .26 };
  deck(k, [x0, x1], [-w, w], y, { hex: '#6f4a3c', joint: '#3f2a22', edges: 'sewn' }); deck(k, [x1 - .75, x1], [-w + .1, w - .1], y + .2, { hex: '#7a5242', joint: '#3f2a22', edges: 'sewn' });
  k.box(x0 + .12, x1, -2.5, y - .14, -w + .12, w - .12, '#4a3c33', { skip: 'bt' }); coll.push([x0, x1, -w, w, y], [x1 - .75, x1, -w + .1, w - .1, y + .2]);
  for (const z of [-w + .25, -1.2, 1.2, w - .25]) { k.box(x0 + .15, x0 + .41, y, lo - .12, z - .13, z + .13, '#5a3a2e', { skip: 'bt' }); coll.push([x0 + .15, x0 + .41, z - .13, z + .13, lo]); }
  const f = k.at(0, 0, -Math.PI / 2), d = -out, e = X + .7; // f looks out of the end wall: its x runs along z of the model
  slope(f, [-w - .7, lo, d], [w + .7, lo, d], [-w - .7, hi, e], [w + .7, hi, e], cover, { t: .1 });
  for (let i = 0; i <= 18; i++) { const u = -w - .5 + (2 * w + 1) * i / 18; f.beam([u, hi + .03, e], [u, lo + .03, d], .15, .1, TILE.tileHi, { under: false }); }
  f.box(-w - .72, w + .72, lo - .26, lo - .03, d - .1, d - .02, NEW, { skip: '' }); f.box(-w, w, lo - .3, lo - .08, -x0 - .42, -x0 - .16, '#5a3a2e', { skip: '' });
  for (const s of [-1, 1]) { f.beam([s * (w + .68), hi - .14, e - .5], [s * (w + .68), lo - .14, d - .03], .07, .3, NEW, { ends: 'both' }); f.beam([s * (w + .66), hi + .1, e], [s * (w + .66), lo + .1, d], .28, .2, TILE.ridge, { ends: 'both', under: false }); }
  for (let i = 0; i <= 12; i++) { const u = -w + 2 * w * i / 12; f.beam([u, hi - .2, X], [u, lo - .16, d - .14], .12, .13, WOOD, { top: false, endCol: '#e4e0d4' }); }
  left.box(Z - 2.05, Z - 1.35, y + .2, y + 1.15, .12, .55, '#8a5236', { skip: 'n' }); for (const v of [.42, .68, .94]) left.box(Z - 1.99, Z - 1.41, y + v, y + v + .02, .55, .565, '#4f2c1c', { skip: 'nbew' }); // chest of drawers by the door
  k.box(x1 - 1.3, x1 - 1.1, lo + .1, lo + .28, -.1, .1, '#f4e6be', { bucket: 2, skip: 't' });
  pot(k, x0 + .5, w - .75, y, .7, '#b98c5e'); pot(k, -4.7, Z + 1.7, -.05, 1.5, '#9fa6ac'); pot(k, -3.6, Z + 1.8, -.05, 1.1, '#c79a3c');
}

// ---- dry stone walls round the back corner, trees behind them, two benches in the yard ----
for (const [p, q, turn] of [[[7.9, -4.9], [7.9, 1.6], -Math.PI / 2], [[-2, -5.6], [7.9, -5.6], Math.PI]]) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], h = 1.05, t = .3;
  for (const s of [0, Math.PI]) { const f = k.at(c[0], c[1], turn + s).at(-L / 2, t); stoneFace(f, 0, L, -.3, h, 0, { size: .45, hex: '#8d8475', joint: '#4d473e', deep: 2.5 }); }
  const top = k.at(c[0], c[1], turn); for (let i = 0, n = Math.round(L / .6); i < n; i++) top.box(-L / 2 + L * i / n, -L / 2 + L * (i + 1) / n - .03, h - .1, h + .02 + .1 * k.rng(), -t - .03, t + .03, '#978e7e', { amt: .14 });
  const [a, d] = turn > 0 ? [L / 2, t] : [t, L / 2]; coll.push([c[0] - a, c[0] + a, c[1] - d, c[1] + d, h + .1]);
}
tree(k, 6.6, -8, 6.4, 2.4, { y: -.2, seed: 4 }); tree(k, 1.4, -8.2, 7, 2.6, { y: -.2, seed: 8 });
bench(k, -1.2, 7.4, 2.4, .5, { y: -.05, h: .45, hex: '#5b5149' }); bench(k, 3.4, 7.7, 2.4, .5, { y: -.05, h: .45, hex: '#6a5040' });

coll.push([-X, X, -Z, Z, 4.8]);
await publish(k, {
  id: 'yongin-gochogol-chapel', place: 'yongin', record: '79-0007080000000-31', name: '용인 고초골 공소', en: 'Gochogol Catholic Chapel Station, Yongin',
  ...anchor([37.154007, 127.280971], 0, [19.7, -38.6], Math.PI * .75 - .012), town: false,
  footprint: [[-10.1, -4.6], [7.9, -4.6], [7.9, 4.6], [-10.1, 4.6]], coll,
  documented: 'Chapel station of the Catholic diocese of Suwon in the form of a Korean house, one storey, 124 m2, a type that changed step by step to serve worship. Five bays by three, white plaster between dark bent timbers, the lattice windows, the row of rafter ends under a white soffit, the deck of boards with its lower roof at the entrance end, the boarded gable and the dry stone walls follow the photographs of the record.',
  estimated: 'the place: the official point lies on open ground, and the model takes the mapped outline of 119 m2 about 43 m north of it, the only one near that has the size and shape of the building. Which side faces the yard is read from the house in the background of the photographs. Heights, the rear side, the length of the walls and the trees are assumptions.',
});
