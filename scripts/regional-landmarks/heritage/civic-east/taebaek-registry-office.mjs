// Former Taebaek registry office (1956): two white storeys behind a row of upright concrete fins, a thin cantilevered canopy over
// the entrance and another over the roof house, blind end walls with one tall slit of glass, a small annex at the back.
import { addBox, bar, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { banded, spread } from '../schools-west/parts-walls.mjs';
import { chimney } from '../schools-west/parts-roofs.mjs';
import { downpipe, plaque, shrub } from '../modern-west/parts-yard.mjs';
import { notice } from '../industry/parts-fence.mjs';
import { slab } from '../civic-west/parts-front.mjs';
import { brickPost } from './parts-gate.mjs';
import { broadTree } from './parts-garden.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(56), b = k.b, X = 12.6, Z = 3.35, FLOOR = .25, FH = 3.45, ROOF = FLOOR + 2 * FH, WHITE = 0xe9eae8, SHADE = 0xd3d5d3, FRAME = 0x5b6062;
const S = sides(-X, X, -Z, Z), BAYS = 19, P = 2 * (X - .35) / BAYS, U = spread(-X + .35, X - .35, BAYS);
const plaster = { hex: WHITE, row: 3.6, run: 9, amount: .012 }, dark = { frame: FRAME, depth: .1, lit: .3 };

// ---- front: nineteen bays, the wall drawn back behind the fins; three bays stay open for the entrance ----
const door = u => Math.abs(u) < P * 1.6, W = P - .2, recess = .42;
{
  const f = (u, y, d) => S.front(u, y, d - recess);
  banded(b, f, -X + .3, X - .3, FLOOR, ROOF + .15, U.flatMap(u => [{ ...dark, u, y: FLOOR + FH + .95, w: W, h: 1.75, cols: 2, rows: 4 }, ...(door(u) ? [] : [{ ...dark, u, y: FLOOR + .8, w: W, h: 1.75, cols: 2, rows: 4 }])]), plaster);
  bar(b, f, -X + .3, X - .3, -4.4, FLOOR, 0, .06, SHADE); bar(b, f, -X + .3, X - .3, ROOF + .15, ROOF + .3, -.2, .1, WHITE);
  for (const [y, h] of [[FLOOR + .7, .1], [FLOOR + FH + .85, .1]]) for (const u of U) if (y > 2 || !door(u)) bar(b, f, u - W / 2, u + W / 2, y, y + h, 0, .1, WHITE);
  for (let i = 1; i < BAYS; i++) {
    const u = -X + .35 + i * P, inside = Math.abs(u) < P * 1.2, y0 = inside ? FLOOR + 3 : -4.4;
    bar(b, f, u - .085, u + .085, y0, ROOF + .62, 0, recess, WHITE); addBox(b, u - .085, u + .085, ROOF + .3, ROOF + .62, Z - recess - .45, Z - recess, WHITE);
  }
  // Doors in the shade below the canopy.
  const D = P * 1.5 - .1; panel(b, f, -D, D, FLOOR, FLOOR + 2.75, .02, 0x54646a, 2);
  for (const u of [-D, -.95, 0, .95, D]) bar(b, f, u - .045, u + .045, FLOOR, FLOOR + 2.75, 0, .09, FRAME); for (const y of [FLOOR + .06, FLOOR + 2.15, FLOOR + 2.7]) bar(b, f, -D, D, y - .045, y + .045, 0, .08, FRAME);
  // Canopy: thin towards its front edge.
  const C = P * 1.5 + .75, y = FLOOR + 3.02, z0 = Z - recess, z1 = Z + 1.45;
  for (const [e, q] of [[-1, 1], [1, -1]]) { const T = [[e * C, y - .16, z0], [e * C, y + .1, z1], [e * C, y + .22, z1], [e * C, y + .22, z0]]; b.pushQuad(0, ...(q > 0 ? T : T.reverse()), SHADE); }
  b.pushQuad(0, [-C, y + .1, z1], [C, y + .1, z1], [C, y + .22, z1], [-C, y + .22, z1], WHITE); b.pushQuad(0, [-C, y + .22, z1], [C, y + .22, z1], [C, y + .22, z0], [-C, y + .22, z0], SHADE); b.pushQuad(0, [-C, y - .16, z0], [C, y - .16, z0], [C, y + .1, z1], [-C, y + .1, z1], shade(WHITE, .85));
  panel(b, (u, h, d) => [u, y - .06, Z + .3 - h], -.25, .25, -.2, .2, 0, 0xf3ead2, 2);
  addBox(b, -D - .3, D + .3, -4.4, FLOOR - .02, Z - recess, Z + .9, 0xb4b1a8); steps(b, { u: 0, w: 3.8, edge: Z + .9, y0: -1.05, y1: FLOOR - .02, n: 6, tread: .32, hex: 0xb4b1a8, cheek: false, base: -4 });
}

// ---- back: small windows above, wider ones below ----
{
  const f = S.back; banded(b, f, -X + .25, X - .25, FLOOR, ROOF + .15, [...spread(-X + .8, X - .8, 8).map(u => ({ ...dark, frame: 0xd0d3d2, u, y: FLOOR + FH + 1.1, w: 1.1, h: 1.35, cols: 2, rows: 2 })), ...spread(-X + .8, X - .8, 7).filter(u => Math.abs(u - .5) > 1).map(u => ({ ...dark, frame: 0xd0d3d2, u, y: FLOOR + .9, w: 1.9, h: 1.6, cols: 4, rows: 3 }))], plaster);
  bar(b, f, -X + .25, X - .25, -4.4, FLOOR, 0, .08, SHADE); bar(b, f, -X + .25, X - .25, ROOF + .15, ROOF + .45, -.2, .06, WHITE);
  for (const u of [-9.3, 3.2, 9.3]) downpipe(b, f, u, .3, ROOF - .1, WHITE);
}

// ---- end walls: higher than the roof, a slit of glass over both floors, one pier with a sloping foot ----
const PEAK = ROOF + 1.05;
for (const [side, s] of [['left', -1], ['right', 1]]) {
  const f = S[side], q = s < 0 ? 1 : -1, slit = 1.35 * q, pier = -1.05 * q, a = -Z - .02, c = Z + .02, front = c * q, back = a * q; // q: direction of the front along the wall
  const line = [[a, -4.4], [c, -4.4], [c, q > 0 ? PEAK : ROOF + .5], [a, q > 0 ? ROOF + .5 : PEAK]], hole = [[slit - .3, FLOOR + .5], [slit - .3, FLOOR + 6.2], [slit + .3, FLOOR + 6.2], [slit + .3, FLOOR + .5]];
  slab(b, f, line, -.35, 0, WHITE, { back: true, holes: [hole], edge: SHADE });
  panel(b, f, slit - .3, slit + .3, FLOOR + .5, FLOOR + 6.2, -.14, 0x4b5a61, 1); panel(b, f, slit - .3, slit + .3, FLOOR + 2.75, FLOOR + 3.75, -.12, shade(WHITE, .93));
  for (const u of [slit - .28, slit, slit + .28]) panel(b, f, u - .022, u + .022, FLOOR + .5, FLOOR + 6.2, -.1, FRAME); for (let i = 0; i <= 12; i++) { const y = FLOOR + .5 + i * 5.7 / 12; panel(b, f, slit - .3, slit + .3, y - .02, y + .02, -.09, FRAME); }
  bar(b, f, slit - .42, slit + .42, FLOOR + .38, FLOOR + .5, 0, .08, WHITE);
  bar(b, f, pier - .24, pier + .24, -4.4, ROOF + .95, 0, .26, WHITE);
  const foot = (u, w) => { const L = [f(u - w, -4.4, .3), f(u + w, -4.4, .3), f(u + w, .15, .3), f(u - w, .15, .3)], O = [f(u - w, -4.4, 1), f(u + w, -4.4, 1), f(u + w, -.3, 1), f(u - w, -.3, 1)];
    b.pushQuad(0, ...O, WHITE); b.pushQuad(0, O[3], O[2], L[2], L[3], WHITE); b.pushQuad(0, L[0], O[0], O[3], L[3], SHADE); b.pushQuad(0, O[1], L[1], L[2], O[2], SHADE); };
  foot(pier, .24); downpipe(b, f, slit + .75 * q, .1, ROOF - .3, 0xc9cccb);
  for (const y of [FLOOR + 1.9, FLOOR + FH, FLOOR + 5.2]) for (const [p, r] of [[a, Math.min(pier, slit) - .35], [Math.max(pier, slit) + .35, c]]) panel(b, f, p, r, y, y + .02, .004, 0xb9bdbc);
}

// ---- flat roof, stair house with its slab reaching forward, chimney ----
addBox(b, -X + .3, X - .3, ROOF, ROOF + .12, -Z + .1, Z - recess - .1, 0xb7b4ab);
{
  const w = 2.3, z0 = -1.6, z1 = 1.5, h = ROOF + 2.45, R = sides(-w, w, z0, z1);
  banded(b, R.front, -w, w, ROOF, h, [{ ...dark, u: -1.1, y: ROOF + 1.05, w: 1.2, h: .95, cols: 2, rows: 2 }, { u: .9, y: ROOF + .15, w: .95, h: 2, kind: 'door', leaves: 1, glass: .5, hex: 0xa9b2b4 }], plaster);
  for (const [f, a, c] of [[R.back, -w, w], [R.left, z0, z1], [R.right, -z1, -z0]]) banded(b, f, a, c, ROOF, h, [], plaster);
  addBox(b, -w - .75, w + .75, h, h + .2, z0 - .35, z1 + 1.35, WHITE, 0, { bottom: true });
  chimney(b, 2.75, -1.9, .6, .6, ROOF, h + .75, WHITE, { cap: SHADE });
}

// ---- annex behind the middle, joined by a covered passage ----
{
  const [x0, x1, z0, z1] = [-2.6, 4.6, -8.3, -4.7], R = sides(x0, x1, z0, z1), h = 3.7, cy = -(x0 + x1) / 2;
  for (const [f, a, c, O] of [[R.back, -x1, -x0, [{ ...dark, u: cy, y: 2.1, w: 1.6, h: 1.1 }]], [R.front, x0, x1, [{ ...dark, u: 3.2, y: 2, w: 1.2, h: 1.2 }]], [R.left, z0, z1, [{ ...dark, u: (z0 + z1) / 2, y: 2, w: 1.3, h: 1.2 }]], [R.right, -z1, -z0, [{ u: -(z0 + z1) / 2, y: 1.2, w: .95, h: 2.05, kind: 'door', leaves: 1, glass: .4, hex: 0x8a969a }]]]) banded(b, f, a, c, -3.6, h, O, { ...plaster, hex: 0xdcdcd6 });
  addBox(b, x0 - .45, x1 + .45, h, h + .22, z0 - .45, z1 + .3, 0x9d998f, 0, { bottom: true }); addBox(b, -.6, 1.5, -3.6, FLOOR, z1, -Z, 0xaaa79f); addBox(b, -.7, 1.6, 3.1, 3.22, z1, -Z, 0x4b78ad, 0, { bottom: true });
  chimney(b, x1 + .35, z1 - 1, .42, .42, -3, 4.7, WHITE, { cap: SHADE });
}

// ---- forecourt: grey block gate piers and notice board on the road side, tree, clipped shrubs and a hedge at the other end ----
{
  for (const [z, y] of [[6.3, -1.95], [10.2, -2.65]]) brickPost(b, -11.8, z, .62, 1.7, 0x8f8d86, { row: .2, cap: 0xa8a59c, y });
  notice(k.at(-11.9, 4.8, -Math.PI / 2, -1.7), 0, 0, 0, { w: 1.5, h: 1.6, foot: .5, hex: '#4d6f94', face: '#d9dcd9' });
  broadTree(b, -9.2, 6.4, 7, 2.1, -1.9, { seed: 4 });
  for (const [x, z, r] of [[13.9, 1.6, .75], [14.2, -.6, .65], [14, 3.1, .45]]) shrub(b, x, z, r, -.1, 0x4b7a2f, Math.round(x * 3 + z));
  addBox(b, 13.4, 14.3, -4, 1.75, -6.6, -1.7, 0x4a7430); plaque(b, 3.4, Z + 2.2, -1.1);
}

const RY = 1.64;
await publish(k, {
  id: 'taebaek-registry-office', town: 'taebaek', record: '79-0001660000000-51', name: '구 태백등기소', en: 'Former Taebaek Registry Office',
  ...anchor([37.102437, 129.021084], 0, [.5, -3.5], RY),
  footprint: rect(-13, 14.6, -8.9, 5.2),
  yOff: .3,
  coll: [[-X, X, -Z, Z, 8], [-2.6, 4.6, -8.3, -4.7, 3.9], [-.6, 1.5, -4.7, -Z, 3.2], [13.4, 14.3, -6.6, -1.7, 1.75], [-12.1, -11.5, 6, 6.6, .6]],
  documented: 'Oldest public office left in Taebaek, 1956: two storeys, 168.48 m2 on the ground and 335.28 m2 in all, symmetrical about a stair hall in the middle, cantilevered roofs over the entrance and over the roof house, repeated upright louvres and no ornament.',
  estimated: 'the map has no outline of it: length 25.2 m and depth 6.7 m were chosen to give the documented area with the nineteen bays counted on the photographs; place and heading (front to the east) come from the official point, the roads and the neighbouring buildings seen in the photographs. Heights, the back, the annex and the forecourt are estimated too.',
});
