// Safari World: the road of the bus past bears, tigers, hyenas and lions, with gates between their fields, climbing frames and pools.
// ESTIMATED: everything but the course of the road.
import { GLASS, bar, box, flat, lathe } from './kit.mjs';
import { circle } from './plan.mjs';
import { FENCES, FRAMES, POOLS, ROCKS } from './safari-layout.mjs';
import { rock } from './safari-rocks.mjs';
import { AT, safariRoad } from './tour-routes.mjs';
import { fence, gate, platform, road } from './tour-road.mjs';

const near = ([x, z]) => [x - AT[0], z - AT[1]];
/** Points of the road where one field ends and the next begins, with the colour of the gate */
const GATES = [[20, '#6f7f4a'], [96, '#b8763a'], [143, '#a8573a'], [160, '#c79a3f'], [235, '#a8573a'], [290, '#b8763a'], [326, '#b8763a'], [452, '#6f7f4a']];

function climb(b, x, z, y, turn) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u, h, v) => [x + u * c - v * s, y + h, z + u * s + v * c];
  for (const u of [-1.6, 1.6]) for (const v of [-1.2, 1.2]) bar(b, at(u, -1.2, v), at(u, 2.6, v), .15, '#7d5a36');
  for (const [h, w] of [[1, .8], [2.1, -.4]]) { bar(b, at(-2, h, w), at(2, h, w), .8, '#98724a', { r2: .1, caps: true }); }
  bar(b, at(-3.4, -.2, .8), at(-1.8, 1, .8), .22, '#8a6540');
}
export function safariWorld(b) {
  const R = safariRoad(), { g } = R;
  road(b, R);
  for (const [i, hex] of GATES) gate(b, R, i, hex);
  for (const r of ROCKS) if (r.part === 'safari') rock(b, r, g, AT);
  for (const line of FENCES.safari) fence(b, line.map(near), R);
  FRAMES.forEach((p, i) => { const [x, z] = near(p); climb(b, x, z, g(x, z), i * 1.1); });
  for (const [x, z, r] of POOLS) { const [u, v] = near([x, z]), y = g(u, v) + .28; lathe(b, u, v, [[r + .9, y - 1.6], [r + .5, y + .16], [r, y + .12], [r - .05, y - .3]], ['#8f7a5e', '#a08a6b', '#8f7a5e'], { sides: 12 }); flat(b, circle(r, 12, u, v), y, '#6fa3a0', { bucket: GLASS }); }
  platform(b, R, 2, 12, 1, '#7a4f2a');
  const [x, z] = near([338, 262]); box(b, x - 1.4, x + 1.4, g(x, z) - 1.5, g(x, z) + 2.6, z - 1.4, z + 1.4, '#d8b678', { roofHex: '#8f5a3a' });
}
