// Leaves of flood gates, closed. u, v: middle of the sill in the frame of the part, v to the valley, y: the sill.
//   tainter: a skin bent round a pivot, held by arms from the valley side    lift: a flat plate on rollers in slots of the piers
// ESTIMATED: radius 1.15 times the height (as public/waterworks/gates.js), ribs, thickness.
import { tint } from '../../nature/kit.js';

export function tainter(far, near, { u, v, y, wide, high, colour }) {
  const radius = high * 1.15;
  const pivot = [v + radius * .86, y + high * .5];
  const angles = [-.48, -.16, .16, .48].map(a => a * high / radius / .48 * .5);
  const edge = angles.map(a => [pivot[0] - radius * Math.cos(a), pivot[1] + radius * Math.sin(a)]);
  const [a, b] = [u - wide / 2, u + wide / 2];
  for (let k = 0; k + 1 < edge.length; k++) {
    const [[z0, y0], [z1, y1]] = [edge[k], edge[k + 1]];
    far.quad([b, y0, z0], [a, y0, z0], [a, y1, z1], [b, y1, z1], colour); // to the lake
    far.quad([a, y0, z0 + .3], [b, y0, z0 + .3], [b, y1, z1 + .3], [a, y1, z1 + .3], tint(colour, .84));
    near.box(u, (y0 + y1) / 2 - .1, (z0 + z1) / 2 + .5, wide, .2, .4, tint(colour, 1.12), { bottom: true });
  }
  const [zt, yt] = edge.at(-1);
  far.quad([a, yt, zt + .3], [b, yt, zt + .3], [b, yt, zt], [a, yt, zt], tint(colour, 1.2));
  for (const e of [-1, 1]) {
    for (const k of [0, 3]) near.bar([u + e * wide * .4, edge[k][1], edge[k][0] + .4], [u + e * wide * .45, pivot[1], pivot[0]], .16, .22, 4, tint(colour, .8));
    near.box(u + e * wide * .47, pivot[1] - .4, pivot[0], .3, .8, .8, tint(colour, .7), { bottom: true });
  }
}

export function lift(far, near, { u, v, y, wide, high, colour }) {
  far.box(u, y, v, wide, high, .35, colour, { top: tint(colour, 1.2) });
  const n = Math.max(2, Math.round(high / 1.2));
  for (let k = 0; k < n; k++) for (const e of [-1, 1]) near.box(u, y + (k + .4) * high / n, v + e * .24, wide, .16, .16, tint(colour, 1.1), { bottom: true });
}
