// Brick church walls: bonded faces in varied tones round real openings, and the pieces brick churches share.
import { bond, ringArch } from '../industry/parts-brick.mjs';
import { pierce } from '../churches-east/parts-walls.mjs';
import { dress } from './parts-openings.mjs';

/** Wall P of brick with openings: reveals, bond above the height `from`, dressing. brick = { tones, h, w, joint, line } of one course block. */
export function brickWall(f, P, holes, brick, { t = .32, dressed = true, from = -.7, ...o } = {}) {
  pierce(f, P, holes, brick.tones[0], { t }); bond(f, P.map(([u, y]) => [u, Math.max(y, from)]), holes, { h: .55, w: 2.2, joint: 0, amt: .045, ...brick }); if (dressed) dress(f, holes, o);
}
/** Ring of headers over the round head of an opening u, w wide, whose top is at top. */
export const headers = (f, u, w, top, brick, o = {}) => ringArch(f, u, top - w / 2, w / 2, w / 2, { t: .26, n: 10, d: .035, tones: brick.tones.concat(brick.tones), ...o });
/** Brick chimney with corbelled head and pots. */
export function chimney(k, x, z, y0, y1, w, d, brick, { cope = '#8f8a80', pots = 1 } = {}) {
  k.box(x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2, brick.tones[0], { skip: 'bt' });
  for (let y = y0 + .45; y < y1 - .1; y += .45) k.box(x - w / 2 - .006, x + w / 2 + .006, y, y + .03, z - d / 2 - .006, z + d / 2 + .006, brick.line ?? '#b09a88', { skip: 'bt' });
  k.box(x - w / 2 - .07, x + w / 2 + .07, y1 - .32, y1 - .12, z - d / 2 - .07, z + d / 2 + .07, brick.tones[1], { skip: '' }); k.box(x - w / 2 - .04, x + w / 2 + .04, y1 - .02, y1 + .08, z - d / 2 - .04, z + d / 2 + .04, cope);
  for (let i = 0; i < pots; i++) k.cyl(x + (i - (pots - 1) / 2) * w * .5, z, y1 + .08, y1 + .5, .15, .12, 8, brick.tones[2], { cap: true });
}
