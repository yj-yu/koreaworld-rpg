// Pihyangjeong, Jeongeup: open pavilion of five by four bays on 28 round stone posts beside a lotus pond.
// Run: node scripts/regional-landmarks/heritage/halls-jeonbuk/jeongeup-pihyangjeong.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit, C } from '../../gangwon/wonju-hanok.mjs';
import { slope, range, tones, finish } from './parts-site.mjs';
import { terrace, dressed, steps, rubble } from './parts-base.mjs';
import { wingBracket, bud } from './parts-brackets.mjs';
import { face } from './parts-doors.mjs';
import { hall } from './parts-frame.mjs';
import { nameBoard } from './parts-boards.mjs';

const { PI, sin, cos } = Math;
const lat = 35.651361, lon = 126.942969, ry = 1.8408 - PI, G = slope(lat, lon, ry, { town: true }), k = new Kit({ seed: 1716, rough: .9 });
tones({ soffit: '#e4d8bd', red: '#6f4334', green: '#4a6a55', greenHi: '#8fa386', teal: '#45666a', ochre: '#b58a56', stone: '#a39b8b' });
const bx = [2.5, 2.5, 2.7, 2.5, 2.5], bz = [2.15, 2.2, 2.2, 2.15], X = 6.35, Z = 4.35, OLD = '#6b4636', PLANK = '#8a7763';
const T = range(G, -X - 1, X + 1, -Z - 1, Z + 1).hi + .3, y = T + 1.42, px = X + 1.7, pz = Z + 1.6;
terrace(k, { x0: -px, x1: px, z0: -pz, z1: pz, top: T, G, face: dressed(1, { h: .3, block: 1.8, deep: 3 }), floor: '#a4957c' });

const h = hall(k, {
  bx, bz, y, H: 2.55, r: .2, stone: 0, over: 1.85, rise: 3.5, post: OLD, beam: '#5d6a54', plate2: '#6a5a48', purlin: '#5a6b58', ends: C.ochre, wing: wingBracket, panel: { back: '#7a5a44' }, band: ['#5a7360', C.ochre], droop: .1,
  sets: { all: { n: 0 } }, roofOpt: { gable: '#77493a', rafterCol: '#4d6b5a', tip: '#a8a27f', rafters: .5, rows: 3, split: .45, lift: .7 },
});
// 28 stone posts, no two alike: the 6 by 5 grid without the two in the middle. The timber posts inside rise to the roof beams.
h.xs.forEach((x, i) => h.zs.forEach((z, j) => {
  const inner = i > 0 && i < 5 && j > 0 && j < 4; if (inner && j === 2 && (i === 2 || i === 3)) return;
  const r = .3 + .06 * k.rng(); k.cyl(x, z, T - .6, y - .3, r * 1.08, r * .95, 9, C.stone, { low: .75 });
  if (inner) k.cyl(x, z, y, h.plate + .5, .21, .19, 8, OLD, { low: .8 });
}));
// plank floor in a frame of long joists (umulmaru), open below
const F = .42, X2 = X + F, Z2 = Z + F;
k.box(-X2, X2, y - .3, y - .04, -Z2, Z2, '#5c4435', { skip: 't' });
h.xs.slice(0, -1).forEach((x, i) => { const a = i ? x : -X2, b = i < 4 ? h.xs[i + 1] : X2, n = 13; for (let j = 0; j < n; j++) { const z = -Z2 + 2 * Z2 * j / n; k.poly([[a + .11, y, z + 2 * Z2 / n - .02], [b - .11, y, z + 2 * Z2 / n - .02], [b - .11, y, z], [a + .11, y, z]], k.v(PLANK, .13)); } });
k.poly([[-X2, y - .015, Z2], [X2, y - .015, Z2], [X2, y - .015, -Z2], [-X2, y - .015, -Z2]], '#6d5a49');
// ceiling: coffers over the two end thirds, bare rafters over the middle
const c = h.plate + .3;
k.poly([[-1.35, c + .3, -Z + .8], [1.35, c + .3, -Z + .8], [1.35, c + .3, Z - .8], [-1.35, c + .3, Z - .8]], '#d9ccb0');
for (const z of h.zs) k.beam([-X, c - .05, z], [X, c - .05, z], .2, .26, '#56705c', { ends: '', top: false });
for (const x of h.xs.slice(1, -1)) k.beam([x, c - .18, -Z], [x, c - .18, Z], .26, .34, '#4f6a58', { ends: '', top: false });
for (let i = 0; i < 12; i++) { const x = -1.2 + i * 2.4 / 11; k.beam([x, c + .24, -Z + .4], [x, c + .24, Z - .4], .12, .12, '#4d6b5a', { ends: '', top: false }); }
for (const s of [1, -1]) { // coffered part: dark boards with a grid of ribs
  const a = s > 0 ? 1.35 : -X, b = s > 0 ? X : -1.35; k.poly([[a, c + .12, -Z], [b, c + .12, -Z], [b, c + .12, Z], [a, c + .12, Z]], '#6e3a2c');
  for (let i = 1; i < 11; i++) k.beam([a + (b - a) * i / 11, c + .06, -Z], [a + (b - a) * i / 11, c + .06, Z], .08, .1, '#8f7a5a', { ends: '', top: false });
  for (let j = 1; j < 17; j++) k.beam([a, c + .05, -Z + 2 * Z * j / 17], [b, c + .05, -Z + 2 * Z * j / 17], .08, .09, '#8f7a5a', { ends: '', top: false });
}
// curved-post railing (gyeja nangan) round the edge, open in the middle bay at the front and back
const railing = (f, a, b) => {
  const n = Math.round((b - a) / .62), z = .02;
  f.beam([a, y + .52, z + .16], [b, y + .52, z + .16], .09, .09, OLD, { ends: 'both' }); f.beam([a, y + .3, z + .02], [b, y + .3, z + .02], .06, .06, OLD, { ends: '' }); f.beam([a, y + .05, z], [b, y + .05, z], .08, .1, OLD, { ends: 'both' });
  face(f, a, b, y + .08, y + .28, z, '#7f5b44');
  for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; f.beam([x, y - .16, z + .05], [x, y + .28, z + .2], .07, .1, OLD, { ends: '', under: false }); f.beam([x, y + .28, z + .2], [x, y + .5, z + .16], .06, .07, OLD, { ends: '', under: false }); if (i < n) face(f, x + .2, x + .42, y + .13, y + .22, z + .015, '#2f241d'); }
};
for (const r of [0, PI]) { const f = k.at(0, 0, r).at(0, Z2 - .06); railing(f, -X2, -1.35); railing(f, 1.35, X2); }
for (const r of [PI / 2, -PI / 2]) railing(k.at(0, 0, r).at(0, X2 - .06), -Z2, Z2);
nameBoard(k, '湖南第一亭', { y: h.yc - .02, z: h.Z + .78, h: .4, lean: .3, field: '#2a2622', rim: '#5a4336', ink: '#e4dcc8' });
for (const [x, z] of [[-2.6, -1.98], [2.6, -1.98], [0, -1.98]]) k.box(x - .75, x + .75, h.yc - .1, h.yc + .4, z - .05, z, '#2f2a25', { skip: 'b' }); // poem boards inside

// steps of big stones at the front and at the back, free of the timber
const front = steps(k, { z: Z2 + .12, w: 1.75, y1: y - .12, y0: T, G, rise: .22, tread: .36, tone: '#a79f8f' });
const rear = steps(k.at(0, 0, PI), { z: Z2 + .12, w: 1.75, y1: y - .12, y0: T, G, rise: .22, tread: .36, tone: '#a79f8f' }).map(([a, b, z0, z1, t]) => [-b, -a, -z1, -z0, t]);

// near bank of the lotus pond: stone edge, water, leaves standing above it, pink and white flowers
const qx0 = -10, qx1 = 12, qz0 = pz + 5.2, qz1 = qz0 + 11, W = range(G, qx0, qx1, qz0, qz1).hi + .1, rim = W + .22;
for (const [x, z, r, L] of [[qx0, qz1, 0, qx1 - qx0], [qx1, qz1, PI / 2, qz1 - qz0], [qx1, qz0, PI, qx1 - qx0], [qx0, qz0, -PI / 2, qz1 - qz0]]) {
  const f = k.at(x, z, r), gx = u => G(x + u * cos(r), z - u * sin(r)); rubble(f, L, rim, gx, { size: .8, deep: 3 });
  f.poly([[L - .5, W - .3, -.55], [.5, W - .3, -.55], [.5, rim, -.55], [L - .5, rim, -.55]], C.stoneDark);
}
k.poly([[qx0 + .4, W, qz1 - .4], [qx1 - .4, W, qz1 - .4], [qx1 - .4, W, qz0 + .4], [qx0 + .4, W, qz0 + .4]], '#46584c', 1);
for (let i = 0; i < 110; i++) {
  const x = qx0 + 1.2 + k.rng() * (qx1 - qx0 - 2.4), z = qz0 + 1.8 + k.rng() ** .8 * (qz1 - qz0 - 3), r = .3 + .3 * k.rng(), Y = W + (i % 3 ? .12 + .45 * k.rng() : .02), t = k.v(i % 4 ? '#5c8a4a' : '#7a9d58', .15), a0 = k.rng() * 6;
  k.poly(Array.from({ length: 6 }, (_, j) => [x + sin(a0 + j * PI / 3) * r, Y + .05 * sin(j * 2 + i), z + cos(a0 + j * PI / 3) * r]), Array.from({ length: 6 }, (_, j) => (j % 2 ? t : t.map(v => v * .75))));
  if (i % 7 === 0) bud(k, x, Y + .3, z, .15, .24, i % 14 ? '#e9a3b8' : '#f3ece6', '#d76f94');
}

await finish(k, {
  id: 'jeongeup-pihyangjeong', name: '정읍 피향정', en: 'Pihyangjeong Pavilion, Jeongeup', gu: '정읍', enGu: 'Jeongeup', lat, lon, ry, code: '12|0002890000000|35', town: true,
  footprint: rect(-px - .5, px + .5, -pz - .8, pz + .8), coll: [[-px, px, -pz, pz, T], ...h.xs.flatMap(x => [h.zs[0], h.zs.at(-1)].map(z => [x - .35, x + .35, z - .35, z + .35, y])), [-X2, X2, -Z2, Z2, y], front, rear, [qx0, qx1, qz0, qz1, rim]],
  notes: 'Documented: five by four bays, open on all sides, hip and gable roof, simple bracket like a bird beak on each post, railing of short carved posts all round, bare rafters with coffers over the parts to the left and right, present size of 1716. Floor about 1.42 m above the ground on 28 granite posts, railing open in the middle bay of the front and back where stone steps lead up, board 湖南第一亭 over the front (https://encykorea.aks.ac.kr/Article/E0060497). Place, heading and the 16.5 x 12.5 m roof follow the mapped outline. Of the two lotus ponds that gave the name the upper one was filled in and the lower one remains (https://www.koreatriptips.com/tourist-attractions/126396.html). Estimated: which long side is the front, bay widths, heights, the two places left without a stone post. The pond here is only a stretch of 22 x 11 m, set closer to the pavilion than the large real one and with a raised edge, because the ground of the game is not dug out.',
});
