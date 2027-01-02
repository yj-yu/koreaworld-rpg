// The house of the animals at the back of a pen: walls, a wide opening to the front, a roof with a slope to the back. Its size comes with the data.
import { tint } from '../nature/kit.js';
import { CONCRETE, DOORWAY, GREY_STEEL, OLD_TIMBER, PLASTER, SHEET_ROOF, STRAW, TILE, TIMBER } from './colours.js';
import { local } from './format.js';

const { max, min } = Math;
const HEIGHT = { giraffe: 6, elephant: 4.6, bison: 3, camel: 3.2, zebra: 2.7 };
const TIMBERED = ['deer', 'buck', 'llama', 'donkey', 'pony', 'zebra', 'ostrich', 'dog'];

export function* buildShelter(site, env, out) {
  const [w, d] = [site.a * 2, site.b * 2];
  const h = HEIGHT[site.breed] || 2.4;
  const world = local(site);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => world(u * w / 2, v * d / 2));
  if (!env.free(site.x, site.z, max(w, d) / 2)) return; // a house of the map stands there already
  const hs = corners.map(p => env.H(...p));
  const [low, y] = [min(...hs), max(...hs) + .08];
  if (y - low > 1.4) return;
  const wood = TIMBERED.includes(site.breed);
  const wall = wood ? TIMBER : PLASTER;
  const roof = wood ? SHEET_ROOF : TILE;
  const [far, near] = [out.far, out.near].map(S => S.at(site.x, y, site.z, site.yaw));
  far.box(0, low - y - .2, 0, w + .3, .22 + y - low, d + .3, tint(CONCRETE, .9));
  far.box(0, 0, -.08, w, h, d - .16, wall);
  // the roof: higher at the front
  const [a, b, front, back] = [w / 2 + .35, h + .5, d / 2 + .6, -d / 2 - .3];
  const T = [[-a, h, back], [a, h, back], [a, b, front], [-a, b, front]];
  far.quad(T[3], T[2], T[1], T[0], roof).quad(...T, tint(roof, .6));
  far.quad([-a, b - .22, front], [a, b - .22, front], [a, b, front], [-a, b, front], tint(roof, .85));
  yield;
  const door = min(w * .5, max(1.3, h * .55));
  const face = d / 2 - .16 + .045;
  far.quad([-door / 2, 0, face], [door / 2, 0, face], [door / 2, h * .8, face], [-door / 2, h * .8, face], DOORWAY);
  for (const s of [-1, 1]) near.box(s * (door / 2 + .07), 0, face, .14, h * .8 + .14, .12, wood ? OLD_TIMBER : GREY_STEEL);
  near.box(0, h * .8, face, door + .28, .14, .13, wood ? OLD_TIMBER : GREY_STEEL, { bottom: true });
  for (const s of [-1, 1]) near.bar([s * (w / 2 - .1), 0, front - .25], [s * (w / 2 - .1), b - .2, front - .25], .07, .07, 5, wood ? OLD_TIMBER : GREY_STEEL);
  // boards of a wooden wall, or the slit of light under the roof
  if (wood) for (let i = 1; i * .55 < w; i++) {
    const x = -w / 2 + i * .55;
    if (Math.abs(x) > door / 2 + .2) near.box(x, .02, d / 2 - .16, .05, h - .05, .06, tint(TIMBER, .7));
  } else for (const s of [-1, 1]) {
    const x = s * (door / 2 + w / 2) / 2;
    const half = (w - door) / 4 - .15;
    if (half > .15) near.quad([x - half, h * .72, face], [x + half, h * .72, face], [x + half, h * .86, face], [x - half, h * .86, face], DOORWAY);
  }
  near.box(0, .01, face + .35, door * .9, .07, .6, STRAW);
  const n = Math.ceil(w / d);
  for (let i = 0; i < n; i++) {
    const u = -w / 2 + (i + .5) * w / n;
    const [x, z] = world(u, 0);
    out.solid(x, z, min(d, w / n) / 2, y + h);
  }
}
