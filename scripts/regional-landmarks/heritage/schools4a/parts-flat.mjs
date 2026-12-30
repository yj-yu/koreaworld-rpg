// Flat roofs of the 1950s blocks as seen from the air: a waterproofed deck inside a low upstand, stair heads, tanks and cooling units.
import { addBox, addStrut, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { flat, parapet } from '../../../lib/modern-kit.mjs';

/** Deck of the outline P at height y with its upstand. */
export function deck(b, P, y, { hex, wall, cope, h = .5, t = .3 }) { flat(b, P, y, hex); parapet(b, P, y, h, wall, { t, copeHex: cope }); }

/** Stair head on the roof under an oversailing slab, with a row of small windows to the front. */
export function stairHead(b, x, z, w, d, y, h, { wall, cap, lights = 0, over = .35, door = false } = {}) {
  addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, wall); addBox(b, x - w / 2 - over, x + w / 2 + over, y + h, y + h + .22, z - d / 2 - over, z + d / 2 + over, cap, 0, { bottom: true });
  const f = wallFrame('front', d / 2, x, z);
  for (let i = 0; i < lights; i++) { const u = (i - (lights - 1) / 2) * w / (lights + .8); panel(b, f, u - .38, u + .38, y + h * .5, y + h * .78, .02, 0x3c4a52, 1); }
  if (door) panel(b, f, w * .15, w * .15 + .9, y + .1, y + 2.1, .02, shade(cap, .7));
}

/** Cooling unit: pale box with a dark fan disc in front, on two feet. */
export function coolingUnit(b, x, y, z, { w = .95, h = .8, d = .4, hex = 0xd9d8d2 } = {}) {
  addBox(b, x - w / 2, x + w / 2, y + .1, y + h + .1, z - d / 2, z + d / 2, hex, 0, { bottom: true }); addBox(b, x - w / 2 + .1, x + w / 2 - .1, y - .05, y + .1, z - .1, z + .1, 0x77797a);
  const n = 8, r = h * .4, P = i => [x - w * .12 + r * Math.cos(i / n * 2 * Math.PI), y + .1 + h / 2 + r * Math.sin(i / n * 2 * Math.PI), z + d / 2 + .015];
  for (let i = 0; i < n; i++) b.pushTri(0, [x - w * .12, y + .1 + h / 2, z + d / 2 + .015], P(i), P(i + 1), i % 2 ? 0x4b4f51 : 0x5a5e60);
}

/** Water tank of moulded panels on a steel frame. */
export function tank(b, x, z, w, d, y, h, hex = 0xc9cdcc) {
  for (const s of [-1, 1]) addBox(b, x - w / 2, x + w / 2, y, y + .5, z + s * d * .35 - .08, z + s * d * .35 + .08, 0x8a8f90);
  addBox(b, x - w / 2, x + w / 2, y + .5, y + .5 + h, z - d / 2, z + d / 2, hex, 0, { bottom: true });
  for (const s of [-1, 1]) for (let i = 1; i < 3; i++) { addStrut(b, [x - w / 2 + w * i / 3, y + .5, z + s * d / 2], [x - w / 2 + w * i / 3, y + .5 + h, z + s * d / 2], .03, shade(hex, .7)); addStrut(b, [x - w / 2, y + .5 + h * i / 3, z + s * d / 2], [x + w / 2, y + .5 + h * i / 3, z + s * d / 2], .03, shade(hex, .7)); }
}
