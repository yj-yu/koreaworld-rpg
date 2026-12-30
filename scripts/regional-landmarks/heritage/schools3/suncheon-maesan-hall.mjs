// Maesan Hall of Maesan Middle School, Suncheon: a mission school of rough granite under a low hipped roof with three white dormers,
// its middle a little before the wings, above the steps that look down on the playing field.
import { addBox, bar, handrail, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { deepDoor, storeys } from '../schools-east/parts-fronts.mjs';
import { clippedJuniper } from '../schools-east/parts-trees.mjs';
import { hip } from '../schools-west/parts-roofs.mjs';
import { spread } from '../schools-west/parts-walls.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { casings, fieldstone, gabledDormer } from './parts-fieldstone.mjs';

const b = start(1930), k = kitOf(b), STONE = 0x776d5f, WARM = 0x8f8069, WHITE = 0xe9e9e3, ROOF = 0x54453d;
const X = 15.4, Z = 12.2, XM = 6.35, OUT = .9, EAVE = 6.75, OVER = .75, RISE = 3.7, K = RISE / (Z + OVER);
const rows = [[.8, 1.9], [4.1, 1.9]], sash = { rows: 3, frame: WHITE, depth: .16, lit: .18 }, masonry = { hex: STONE, warm: WARM }, plain = { ...masonry, row: .55, len: 1 };
const face = (f, u0, u1, O, opt = masonry) => { fieldstone(b, f, u0, u1, 0, EAVE - .1, O, opt); casings(b, f, O.filter(o => o.kind !== 'none'), WHITE); bar(b, f, u0, u1, -4.5, .04, -.3, .05, shade(STONE, .8)); };

// Front: two wide windows on each wing, three narrower ones in the middle.
const front = wallFrame('front', Z), mid = wallFrame('front', Z + OUT);
for (const s of [-1, 1]) {
  const [u0, u1] = s < 0 ? [-X, -XM] : [XM, X]; face(front, u0, u1, storeys([s * 8.85, s * 13], rows, { ...sash, w: 3.35, cols: 4 }));
  const e = wallFrame(s < 0 ? 'left' : 'right', XM), [v0, v1] = s < 0 ? [Z, Z + OUT] : [-Z - OUT, -Z]; panel(b, e, v0, v1, -4.5, EAVE, 0, shade(STONE, .85));
  downpipe(b, front, s * (XM + .2), 0, EAVE - .5, 0x4a423c);
  const end = wallFrame(s < 0 ? 'left' : 'right', X); face(end, -Z, Z, storeys(spread(-Z, Z, 5), rows, { ...sash, w: 2.2, cols: 3 }), plain); downpipe(b, end, Z - .25, 0, EAVE - .5, 0x4a423c);
}
face(mid, -XM, XM, rows.flatMap(([y, h]) => [[-3.85, 2.2, 3], [-.1, 2.65, 4], [3.65, 2.2, 3]].map(([u, w, cols]) => ({ u, w, cols, y, h, ...sash }))));
{ // Rear with the way in: the photographs show no door on the side of the field.
  const f = wallFrame('back', Z), O = storeys(spread(-X, X, 7), rows, { ...sash, w: 2.2, cols: 3 }, (u, r) => !r && Math.abs(u) < 1), door = { u: 0, y: .12, w: 2.4, h: 2.7 };
  fieldstone(b, f, -X, X, 0, EAVE - .1, [...O, { ...door, lit: 0, frame: WHITE, cols: 1, rows: 1 }], plain); casings(b, f, O, WHITE); bar(b, f, -X, X, -4.5, .04, -.3, .05, shade(STONE, .8));
  deepDoor(b, f, 0, door.y, door.w, door.h, { depth: .14, wall: STONE, frame: WHITE, leaves: 4 }); addBox(b, -2, 2, -4, .12, -Z - 1.6, -Z, 0xa49d90);
}

// Roof: low hips in brown shingle courses, a shallow apron over the projecting middle, and the dormers in a row.
hip(b, -X, X, -Z, Z, EAVE, RISE, { hex: ROOF, step: 3.4, rib: 0, over: OVER, fascia: .2, fasciaHex: 0x3f3732, amount: .035, ridgeR: .08 });
{
  const x = XM + .6, z1 = Z + OVER + OUT, z0 = Z + OVER - 6, y0 = EAVE + 6 * K + .02;
  b.pushQuad(0, [-x, EAVE, z1], [x, EAVE, z1], [x, y0, z0], [-x, y0, z0], jitter(b, ROOF, .02));
  addBox(b, -x, x, EAVE - .2, EAVE, Z, z1, 0x3f3732, 0, { top: false, bottom: true });
  for (const s of [-1, 1]) { const T = [[s * x, EAVE, z1], [s * x, EAVE, Z + OVER], [s * x, y0, z0]]; b.pushTri(0, ...(s > 0 ? T : [T[0], T[2], T[1]]), shade(ROOF, .7)); }
}
// Courses of shingles read as thin shadow lines on the two long slopes.
for (let i = 1; i < 14; i++) { const t = i / 14, y = EAVE + RISE * t + .03, z = (Z + OVER) * (1 - t), x = X + OVER - (Z + OVER) * t; for (const s of [-1, 1]) if (!(s > 0 && t < .5)) { const q = [[-x * s, y, s * z], [x * s, y, s * z], [x * s, y + .015, s * (z - .07)], [-x * s, y + .015, s * (z - .07)]]; b.pushQuad(0, ...q, shade(ROOF, .8)); } }
const slope = wallFrame('front', 0);
for (const x of [-7.9, -.1, 7.9]) { const z = 10.6, y = EAVE + (Math.abs(x) > XM ? K * (Z + OVER - z) : K * 6 / (6 + OUT) * (Z + OVER + OUT - z)); gabledDormer(b, slope, x, y - .02, z, 2.15, 1.25, K, { roof: shade(ROOF, .95), trim: WHITE }); }

// Terrace with junipers clipped in storeys, its railing, and the concrete steps for spectators that go down to the field.
const T0 = Z + OUT + 5.4, CON = 0xa3a39f;
addBox(b, -X, X + 1.2, -5, 0, Z - .5, T0, 0x8c8272);
for (let i = 0; i < 4; i++) { const z = T0 + i * .85, y = -.42 * (i + 1); addBox(b, -X, X + 1.2, -5, y, z, z + .85, jitter(b, CON, .04)); b.pushQuad(0, [-X, y + .005, z + .85], [X + 1.2, y + .005, z + .85], [X + 1.2, y + .005, z + .77], [-X, y + .005, z + .77], 0xd6d6d2); }
bar(b, wallFrame('front', T0 - .3), -X, X + 1.2, 0, .22, 0, .3, CON);
handrail(b, [[-X, .22, T0 - .12], [X + 1.1, .22, T0 - .12]], { h: 1, step: 2.6, hex: 0xb8bcbb, r: .03 });
[-13.6, -9.3, -4.8, -.7, 3.9, 8.1, 12.5].forEach((x, i) => clippedJuniper(b, x, Z + 2.9, 3.1 + (i % 3) * .2, { r: 1.05, seed: i + 2, tiers: 4 }));
for (let i = 0; i < 14; i++) shrub(k, -14.6 + i * 2.25, Z + 4.5, .75, { h: .5, seed: i + 3, sub: 0, hex: i % 4 ? '#56703b' : '#9a5a4a' });

await publish(b, {
  id: 'suncheon-maesan-hall', record: '79-0001230000000-36', name: '순천 매산중학교 매산관', en: 'Maesan Hall, Maesan Middle School, Suncheon', gu: '순천', enGu: 'Suncheon',
  ...placeAt([34.958785, 127.481829], 0, [.5, -1.9]), ry: .5262, yOff: .9,
  footprint: [[-X - .4, -Z - 1.8], [X + .5, -Z - 1.8], [X + 1.4, T0 + 3.6], [-X - .2, T0 + 3.6]],
  coll: [[-X, X, -Z, Z, EAVE + 1], [-XM, XM, Z, Z + OUT, EAVE], [-X, X + 1.2, Z, T0 - .3, 0], [-X, X + 1.2, T0 - .3, T0, 1.2], ...[0, 1, 2, 3].map(i => [-X, X + 1.2, T0 + i * .85, T0 + (i + 1) * .85, -.42 * (i + 1)]), [-2, 2, -Z - 1.6, -Z, .12]],
  documented: 'Mission school of the Southern Presbyterian Church, founded as the Watts Memorial Boys\' School in a brick building of 1910 and rebuilt in stone in 1930; walls of granite from the Suncheon and Okcheon area, the middle set slightly forward, dormers in the roof for light and air; basement and two storeys, 1,616.53 m2.',
  estimated: 'heights, sides and rear (not photographed) with the entrance at the rear, the depth of the roof, the fall of the spectator steps, and the basement, which is not shown.',
});
