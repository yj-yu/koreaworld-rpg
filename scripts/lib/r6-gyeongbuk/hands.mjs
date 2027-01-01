// Hand of Harmony at Homigot, Pohang: a left hand on the sunrise square and a right hand rising from the sea, palms facing each other.
// Known: put up in 1999, bronze, sea hand 8.5 m and land hand 5.5 m high (https://www.famtimes.co.kr/news/articleView.html?idxno=706313).
// Places: both hands, the grey pad and the low square beside it can be made out in the aerial view (looked at only), 119 m apart
// on the middle line of the square. Estimated: sizes across, plinth, fire bowls and the shade of the patina.
// Form and green patina of the sea hand after the visitor photo on https://www.ktriptips.com/kor/tourspot/127131 (looked at only).
import { createLeveled, lathe, addBox } from '../leveled-kit.mjs';
import { addHand, bronze } from './hand-shape.mjs';
import { tone } from './hanok.mjs';

const SEA = { x: 119.1, z: 2.2, y: 1.9 - 7.87 }, PAD = .12;

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .55, metal: .15 } }), { b, d } = L;
  // Unit x (thumb) runs south for both, the palm looks at the other hand.
  const hand = (H, x, y, z, face, opt) => addHand(b, p => [x + p[2] * H * face, y + p[1] * H, z + p[0] * H], g => [g[2] * face, g[1], g[0]], opt);
  const h1 = 5.5 / 1.11, h2 = 8.5 / 1.11;
  hand(h1, 0, .4 + .42 * h1, 0, 1, { base: -.44, tone: bronze({ base: 0x5d7468, dark: 0x34423c, light: 0x8b9a88, gulls: .3, streak: .35, foot: .4 }) });
  hand(h2, SEA.x, SEA.y + .42 * h2, SEA.z, -1, { base: -.62, tone: bronze({ base: 0x578a80, dark: 0x335752, light: 0x7fa59a, gulls: .85, streak: .6, foot: .8 }) });
  // Land: a flush grey pad of small dark and light stones in the striped square, a plinth round the foot of the hand.
  const g = 0x9a9a93, X0 = -5.7, X1 = 15, Z0 = -7.3, Z1 = 7.9, n = 18, m = 13;
  // The square falls toward the sea.
  const yy = x => PAD - .054 * Math.max(0, x) + .03 * Math.max(0, -x), Y = PAD, W = yy(8.3), up = [0, 1, 0];
  for (const [x0, x1] of [[X0, 0], [0, X1]]) { b.pushQuad(0, [x0, yy(x0), Z0], [x0, yy(x0), Z1], [x1, yy(x1), Z1], [x1, yy(x1), Z0], g, up); for (const [z, k] of [[Z0, -1], [Z1, 1]]) b.pushQuad(0, [x0, yy(x0) - 1, z], [x0, yy(x0), z], [x1, yy(x1), z], [x1, yy(x1) - 1, z], g, [0, 0, k]); }
  for (const [x, k] of [[X0, -1], [X1, 1]]) b.pushQuad(0, [x, yy(x) - 1, Z0], [x, yy(x), Z0], [x, yy(x), Z1], [x, yy(x) - 1, Z1], g, [k, 0, 0]);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) { const w = (X1 - X0) / n, h = (Z1 - Z0) / m, x = X0 + i * w, q = Z0 + j * h; d.pushQuad(0, [x, yy(x) + .015, q], [x, yy(x) + .015, q + h], [x + w, yy(x + w) + .015, q + h], [x + w, yy(x + w) + .015, q], tone(0x8b8d89, .94 + .1 * ((i * 7 + j * 3) % 5) / 5), [0, 1, 0]); }
  lathe(b, 0, 0, [[1.75, Y - .5], [1.7, Y + .28], [1.55, Y + .34], [0, Y + .34]], 0x8c8980, { sides: 24 });
  // Low square east of the hand with three fire bowls on a block.
  for (const [x0, x1, z0, z1] of [[6.4, 10.2, -1.9, -1.6], [6.4, 10.2, 1.6, 1.9], [6.4, 6.7, -1.6, 1.6], [9.9, 10.2, -1.6, 1.6]]) addBox(b, x0, x1, W - .4, W + .36, z0, z1, 0xb3ada0);
  addBox(b, 7.3, 9.3, W - .2, W + .7, -.6, .6, 0x5d5c57);
  for (const x of [7.65, 8.3, 8.95]) lathe(b, x, 0, [[.12, W + .7], [.14, W + .85], [.27, W + 1.02], [.22, W + 1.02], [.05, W + .9]], 0x6d5f49, { sides: 12 });
  return L;
}
