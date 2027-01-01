// Staff house of the Mungyeong Financial Cooperative (1945): a small Japanese style timber house on an L plan, two hipped roofs with
// white mortar ridges and finials joined by a lower ridge, a green pent roof round the wall, the entrance at the back.
import { addBox, addPolyFrustum, bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { courses } from '../modern-west/parts-walls.mjs';
import { sash } from '../works/parts-timber.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { skirtRoof } from '../civic-west/parts-timber.mjs';
import { shrub } from '../modern-west/parts-yard.mjs';
import { glasshouse, hoops, pots, rows } from './parts-allotment.mjs';
import { broadTree } from './parts-garden.mjs';
import { cutGable } from './parts-roofs.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(45), b = k.b, FLOOR = .42, TOP = 3.05, PENT = 2.52, WOOD = '#3b2c24', WHITE = 0xe4e1d6, LIME = '#e6e3da';
const TILE = { ...COVER.tile, step: .28, rows: 3, lo: '#363d47', hi: '#535c68', ridge: LIME, under: '#6b5a49', edge: LIME, rw: .2, rh: .2 };
const GREEN = { ...COVER.tin, step: .5, rows: 1, lo: '#46786c', hi: '#568a7d', ridge: LIME, under: '#8d8877', edge: LIME }, CLEAR = { ...COVER.tin, step: .3, rows: 1, round: .5, lo: '#a9aca6', hi: '#bdbfb8', ridge: '#c9cbc6', under: '#9fa29c', edge: '#d8dad5' };

/**
 * One wall of the plan from p to q (left to right seen from outside): concrete foot, plaster between posts, openings
 * { x, w, y, h, leaves, grid, panel, lit }, pent roof over from..to with mitred corners.
 */
function side(p, q, { openings = [], pent = null, posts = [] } = {}) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), f = k.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(p[1] - q[1], q[0] - p[0])), at = (u, y, d) => f.w([u, y, d]), H = L / 2;
  courses(b, at, -H, H, FLOOR, TOP, { hex: WHITE, row: 3, run: 9, amount: .02, holes: openings.map(o => [o.x - o.w / 2, o.x + o.w / 2, o.y, o.y + o.h]) });
  bar(b, at, -H - .04, H + .04, -3.3, FLOOR - .1, 0, .05, 0xa39e92); bar(b, at, -H, H, FLOOR - .1, FLOOR + .06, 0, .07, 0x4a392f);
  for (const y of [PENT + .02, TOP - .1]) f.box(-H, H, y - .07, y + .07, 0, .06, WOOD, { skip: 'new' });
  const n = Math.max(1, Math.round(L / .95)); for (let i = 1; i < n; i++) { const x = -H + L * i / n; f.box(x - .045, x + .045, PENT, TOP, 0, .045, WOOD, { skip: 'nbt' }); }
  for (const x of [-H + .06, H - .06, ...posts]) f.box(x - .06, x + .06, FLOOR, TOP, 0, .07, WOOD, { skip: 'nbt' });
  for (const o of openings) sash(f, o.x - o.w / 2, o.x + o.w / 2, o.y, o.y + o.h, { leaves: o.leaves ?? 2, grid: o.grid ?? [1, 3], bar: o.bar ?? '#6b5444', frame: WOOD, panel: o.panel ?? 0, lit: o.lit });
  if (pent) skirtRoof(f, pent.from ?? -H, pent.to ?? H, PENT - .3, PENT, .78, { cover: GREEN, mitre: pent.mitre ?? '' });
  return f;
}
const tall = { y: FLOOR + .06, h: 1.95 }, low = { y: 1.25, h: 1.1 };
side([-4.7, 3.9], [1.4, 3.9], { openings: [{ ...tall, x: .55, w: 4.2, leaves: 4, grid: [2, 4], panel: .2, lit: true }], pent: { from: -2.95, mitre: 'r' }, posts: [-1.65, 2.75] });
side([1.4, 3.9], [1.4, 1.1], { openings: [{ ...tall, x: 0, w: 1.75, panel: .2 }], pent: { to: 1.4, mitre: 'l' } });
const south = side([1.4, 1.1], [6.7, 1.1], { openings: [{ ...tall, x: -.9, w: 2.7, leaves: 4, panel: .2, lit: true }, { ...low, x: 1.75, w: 1.3 }], pent: { from: -2.65, to: 1.1 } });
side([6.7, 1.1], [6.7, -3.5], { openings: [{ ...low, x: -.9, w: 1.5 }, { ...low, x: 1.35, w: .8, h: .6, y: 1.7, leaves: 1 }], pent: {} });
const back = side([6.7, -3.5], [.5, -3.5], { openings: [{ ...tall, x: -.6, w: 1.75, grid: [2, 5], panel: .25, lit: true }, { ...low, x: -2.2, w: .9 }, { ...low, x: 1.75, w: 1.5 }], pent: { from: -3.1, to: -1.7 } });
side([.5, -3.5], [.5, -2.6]); side([.5, -2.6], [-3.8, -2.6], { openings: [{ ...low, x: .3, w: 1.6 }, { ...low, x: -1.45, w: .6, h: .6, y: 1.7, leaves: 1 }] });
side([-3.8, -2.6], [-3.8, 1.1], { openings: [{ ...low, x: 0, w: 1.5 }] }); side([-3.8, 1.1], [-4.7, 1.1]); side([-4.7, 1.1], [-4.7, 3.9]);

// ---- roofs: a near pyramid over the front room, a hip over the long part, a lower ridge between them ----
const A = k.at(-1.65, .65, Math.PI / 2), B = k.at(3.55, -1.2), a = hip(A, { X: 3.25, Z: 3.05, top: TOP, pitch: .56, over: .7, cover: TILE }), c = hip(B, { X: 3.15, Z: 2.3, top: TOP, pitch: .6, over: .7, cover: TILE });
cutGable(k.at(1.1, -1.2), { X: 1.6, Z: 2.3, top: TOP - .07, pitch: .5, over: .7, end: 0, cover: TILE, board: LIME, ends: '' });
for (const [f, r] of [[A, a], [B, c]]) for (const s of [-1, 1]) {
  const [x, , z] = f.w([s * r.x, 0, 0]);
  addPolyFrustum(b, { cx: x, cz: z, y0: r.y + .1, y1: r.y + .3, r0: .13, r1: .08, sides: 6, hex: 0xe6e3da }); addPolyFrustum(b, { cx: x, cz: z, y0: r.y + .3, y1: r.y + .42, r0: .07, r1: .12, sides: 6, hex: 0xe6e3da }); addPolyFrustum(b, { cx: x, cz: z, y0: r.y + .42, y1: r.y + .68, r0: .12, r1: .01, sides: 6, hex: 0xe6e3da });
}

// ---- entrance at the back: small roof on two brackets, two steps, letter box ----
{
  const f = back.at(-.6, 0); skirtRoof(f, -1.25, 1.25, 2.38, 2.62, 1, { cover: { ...TILE, rows: 2 } });
  for (const x of [-1.05, 1.05]) { f.beam([x, 1.85, .05], [x, 2.38, .85], .08, .08, WOOD, { ends: '' }); f.beam([x, 2.36, 0], [x, 2.36, .95], .08, .1, WOOD); }
  f.box(-1.05, 1.05, -2.5, .28, 0, .75, '#aaa59a', { skip: 'nb' }); f.box(-.85, .85, -2.5, .14, .75, 1.1, '#a29d92', { skip: 'nb' }); f.box(1.25, 1.55, 1.3, 1.65, 0, .14, '#a8433a', { skip: 'n' });
  const [x, y, z] = f.w([0, 2.3, .5]); panel(b, (u, h) => [x + u, y, z - h], -.14, .14, -.14, .14, 0, 0xf4e8c8, 2);
}

// ---- glasshouse in the angle of the L, garden and its wall with a blue coping ----
glasshouse(south.at(-.1, .06), -1.55, 2.6, 3.45, 2.36, 1.98, { cover: CLEAR });
hoops(b, -5.2, 5.1, 8.7, 2.6); rows(b, -6.4, -4, 5, 8.8, 5);
rows(b, -1.5, 5.6, 6.7, 8.9, 3); for (let i = 0; i < 3; i++) addBox(b, .5 + i * .75, .78 + i * .75, -.6, .24, 6.6, 8.5, jitter(b, 0x7d8380, .1));
pots(b, 1.6, 6.1, 5.15, 7, { seed: 2 }); pots(b, -2.9, .6, 5.1, 6, { seed: 5 }); pots(b, -2.4, -.4, 6.2, 4, { seed: 9 });
shrub(b, -2.9, 7.3, .75, 0, 0x5c8236, 4); shrub(b, 6.5, 6.7, .7, 0, 0x7d3f3c, 6); broadTree(b, 8.3, 4, 3.8, 1.35, -.1, { hex: 0x5d8438, seed: 3 });
{
  const z = 9.45, x0 = -7.3, x1 = 7.6, F = (u, y, d) => [u, y, z + d], n = 22, w = (x1 - x0) / n;
  addBox(b, x0, x1, -3.3, 1.02, z - .09, z + .09, 0xa19c91);
  for (let i = 0; i < n; i++) for (const s of [1, -1]) { const g = s > 0 ? F : (u, y, d) => [-u + x0 + x1, y, z - d], u = x0 + i * w; panel(b, g, u + .03, u + w - .03, 1.04, 1.26, .06, 0xd9d6cb); for (let j = 0; j < 3; j++) panel(b, g, u + .1 + j * w * .3, u + .1 + j * w * .3 + w * .17, 1.09, 1.21, .066, 0x2f3133); }
  addBox(b, x0, x1, 1.02, 1.28, z - .06, z + .06, 0xc7c4b9);
  for (let i = 0; i < 11; i++) { const p = x0 - .05 + i * (x1 - x0 + .1) / 11, q = p + (x1 - x0 + .1) / 11 - .015, t = jitter(b, 0x2f66b5, .08); for (const s of [1, -1]) { const Q = [[p, 1.28, z + s * .2], [q, 1.28, z + s * .2], [q, 1.48, z], [p, 1.48, z]]; b.pushQuad(0, ...(s > 0 ? Q : Q.reverse()), t); } }
  addBox(b, x0 - .09, x0 + .09, -3.3, 1.55, -4, z - .09, 0xd2cfc5); addBox(b, x0 - .16, x0 + .16, 1.55, 1.64, -4, z - .09, shade(0xd2cfc5, .85), 0, { bottom: true });
}

await publish(k, {
  id: 'mungyeong-cooperative-house', town: 'mungyeong', record: '79-0002890000000-37', name: '구 문경금융조합 사택', en: 'Former Mungyeong Financial Cooperative Staff House',
  ...anchor([36.611998, 128.258588], .1134, [0, 0], .1134),
  footprint: [[-7.5, -4.3], [7.5, -4.3], [7.8, 9.7], [-7.5, 9.7]],
  coll: [[-4.7, 1.4, 1.1, 3.9, 3.4], [-3.8, .5, -2.6, 1.1, 3.4], [.5, 6.7, -3.5, 1.1, 3.4], [2.4, 6.55, 1.1, 4.6, 2.2], [-7.3, 7.6, 9.36, 9.54, 1.4], [-7.4, -7.2, -4, 9.4, 1.6]],
  documented: 'Japanese style house for the staff of the financial cooperative, 1945, one storey, 62.8 m2, hipped roof, the entrance at the back, an alcove (tokonoma) in the main room, which the model does not show. Outline and heading from the regional map, whose area is that of the record.',
  estimated: 'heights, openings, the whole back with the entrance, garden and walls. Tiles, mortar ridges, the green pent roof and the glasshouse follow the photograph of the record, which shows the garden side only.',
});
