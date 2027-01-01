// Old main hall of Goesan Middle School (1949): a single storey of local granite 77 m long, with stone gables at both ends whose
// ventilation slots are set between protruding stones.
import { addBox, addStrut, bar, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { downpipe, plaque } from '../modern-west/parts-yard.mjs';
import { raking } from '../modern-west/parts-walls.mjs';
import { gable } from '../schools-west/parts-roofs.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { spread } from '../schools-west/parts-walls.mjs';
import { landing } from './parts-fronts.mjs';
import { dressings, rockWall, toothedSlot } from './parts-stone.mjs';
import { deodar } from './parts-trees.mjs';

const b = start(1949), k = kitOf(b), STONE = 0x99968c, SMOOTH = 0xa9a69c, WOOD = 0x6b4f38, X = 38, Z = 5.25, FLOOR = .6, EAVE = 4.35, APEX = 7.2;
const F = Object.fromEntries([['front', Z], ['back', Z], ['left', X], ['right', X]].map(([s, d]) => [s, wallFrame(s, d)]));
const win = { y: 1.55, w: 1.15, h: 1.95, cols: 2, rows: 1, meet: .66, frame: WOOD, lit: .3, depth: .3 }, door = { y: FLOOR, w: 1.75, h: 2.4, kind: 'door', leaves: 2, glass: .55, hex: 0x74563c, lit: .7, depth: .28 };
const stone = { hex: STONE, row: .43, len: 1.2 };

// Long walls: windows one by one, doors in place of one of them, an eaves course of flat stones.
const range = (f, U, doors) => {
  const O = U.map(u => (doors.includes(u) ? { u, ...door } : { u, ...win })); rockWall(b, f, -X, X, -.35, EAVE - .22, O, stone); dressings(b, f, O, SMOOTH);
  for (let i = 0; i < 32; i++) { const w = X / 16; bar(b, f, -X + i * w + .01, -X + (i + 1) * w - .01, EAVE - .22, EAVE, -.1, .12, shade(SMOOTH, .92 + b.rng() * .14)); }
};
const front = spread(-X + .6, X - .6, 23), rear = spread(-X + .6, X - .6, 21);
range(F.front, front, [front[5], front[11], front[17]]); range(F.back, rear, [rear[10]]);
for (const u of [front[5], front[11], front[17]]) { landing(b, u, 2.9, Z, 1.1, FLOOR, 0xb2afa5, { n: 3, tread: .36 }); bar(b, F.front, u - 1.25, u + 1.25, 3.35, 3.47, 0, .8, 0xb8b5ab); }
for (const f of [F.front, F.back]) for (const u of [-X + .35, -12.7, 12.7, X - .35]) downpipe(b, f, u, 0, EAVE - .35, 0x7f8582);

// Gable ends, window and door side by side. The coping follows a slope that flattens at the shoulders.
const slopeAt = y => (y <= EAVE ? Z : Z * (APEX - y) / (APEX - EAVE)), limit = y => [-slopeAt(y), slopeAt(y)], top = [[-Z - .35, EAVE - .02], [-Z + .55, EAVE + .28], [0, APEX + .05], [Z - .55, EAVE + .28], [Z + .35, EAVE - .02]];
for (const side of ['right', 'left']) {
  const f = F[side], s = side === 'right' ? 1 : -1, O = [{ u: -2.35 * s, ...win, w: 1.3 }, { u: 2.35 * s, ...door }];
  rockWall(b, f, -Z, Z, -.35, APEX, O, { ...stone, len: 1.05, limit }); dressings(b, f, O, SMOOTH);
  raking(b, f, top, SMOOTH, { layers: [[-.06, .15, .16]], back: -.4 });
  // Three tall slots high in the gable, a step of single protruding stones on both sides below them.
  toothedSlot(b, f, 0, 4.95, .2, 1.25, STONE, { teeth: 5 }); for (const v of [-1, 1]) toothedSlot(b, f, v * .62, 4.8, .2, 1.05, STONE, { teeth: 4 });
  for (const v of [-1, 1]) for (const [u, y] of [[1.15, 4.72], [1.5, 4.72], [1.95, 4.85], [2.45, 4.72], [1.3, 5.15]]) bar(b, f, v * u - .13, v * u + .13, y, y + .16, 0, .22, shade(STONE, .85 + b.rng() * .3));
  const zd = -2.35, w = 3.4; addBox(b, s > 0 ? X - .05 : -X - 1.5, s > 0 ? X + 1.5 : -X + .05, -3.2, FLOOR, zd - w / 2, zd + w / 2, 0xb2afa5);
  for (const [i, d] of [[1, 1.9], [2, 2.3]]) addBox(b, s > 0 ? X : -X - d, s > 0 ? X + d : -X, -3, FLOOR - i * .2, zd - w / 2 - (i - 1) * .3 - .3, zd + w / 2 + (i - 1) * .3 + .3, shade(0xb2afa5, 1 - i * .05));
  addBox(b, s * (X + .08) - .08, s * (X + .08) + .08, 3.15, 3.35, -.1, .1, 0xefe3be, 2, { bottom: true });
}
addBox(b, -X, X, -3.4, FLOOR, -Z, Z, shade(STONE, .7));
gable(b, -X, X, 0, Z, EAVE + .12, APEX + .02, { hex: 0x7d7f7c, step: 2.3, rib: .05, amount: .05, over: .5, end: -.05, thick: .12, edge: 0x6b6d69, under: 0x6d6254 });
for (const z of [Z + .58, -Z - .58]) addStrut(b, [-X + .1, EAVE - .17, z], [X - .1, EAVE - .17, z], .07, 0x8b918e);

// Gravel strip with a kerb at the ends, low shrubs on the yard side and an old conifer.
for (const s of [-1, 1]) { const a = s > 0 ? X : -X - 3.6; addBox(b, a, a + 3.6, -2.5, .03, -Z - .8, Z + 1.2, 0x9d9488); addBox(b, s > 0 ? X + 3.6 : -X - 3.75, s > 0 ? X + 3.75 : -X - 3.6, -2.5, .14, -Z - .8, Z + 1.2, 0x7f7d76); }
for (const [i, x] of [-34, -29.5, -25, -13, -8.6, -4.2, 5, 9.5, 14, 26, 30.4, 34.5].entries()) shrub(k, x, Z + 1.6, .75, { h: .6, seed: i + 1, sub: 0, hex: i % 3 ? '#66713f' : '#7a6a45' });
deodar(b, X + 6.4, 6.6, 6.5, { seed: 3, r: 2.1, hex: 0x66714a, tiers: 7, n: 8 }); plaque(b, X - 5, Z + 3.4);

await publish(b, {
  id: 'goesan-middle-school-main-hall', record: '79-0003540000000-33', name: '괴산중학교 구 본관', en: 'Old Main Hall of Goesan Middle School', gu: '괴산', enGu: 'Goesan',
  ...placeAt([36.797279, 127.783645], 0, [.5, .9]), ry: .4173,
  footprint: [[-X - 1, -Z - 1], [X + 1, -Z - 1], [X + 1, Z + 1.6], [-X - 1, Z + 1.6]], coll: [[-X, X, -Z, Z, 6]],
  documented: 'Built in 1949 by Korean builders soon after the liberation for the middle school opened in 1946, the only stone school house of the province; 77 m long, one storey, 725.06 m2, faced with granite quarried nearby.',
  estimated: 'depth (the mapped outline is a little larger than the recorded area), heights, numbers of windows and doors on the long sides, the roof covering, which end the photographs show (taken as the eastern one from the light), and the other end, made alike.',
});
